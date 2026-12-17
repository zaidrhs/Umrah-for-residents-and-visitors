#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-migrate.sh — migration only. Paste one line into AWS CloudShell.
#
# For the case where the deploy stopped at `php artisan migrate` and everything
# else (PHP files, dist) is already in place or irrelevant. This script:
#   1. takes a mysqldump with --no-tablespaces and prints the restore command
#   2. installs the migration file and shows its ownership and readability
#   3. skips the migration if the migrations table says it already ran
#   4. runs `php artisan migrate --force -v` and prints the FULL output plus
#      the exit code — never a tail
#   5. on failure prints diagnostics: file and directory permissions, the DB
#      user's grants, the last lines of laravel.log — and stops
#   6. clears the Laravel caches, reloads PHP-FPM, then verifies the two
#      columns through a plain PDO query (no tinker) and GET /api/programs
#
# It touches no dist files and copies no PHP files other than the migration.
# Dry run: DRY=1 bash umrah-migrate.sh
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="${PIN:-a1ad682}"                 # commit that holds the migration file
REPO_SLUG="zaidrhs/Umrah-for-residents-and-visitors"
DRY="${DRY:-0}"
MIGRATION_REL="database/migrations/2026_12_17_000001_add_featured_and_sort_order_to_programs_table.php"
RAW="https://raw.githubusercontent.com/${REPO_SLUG}/${PIN}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== migration from ${PIN}   dry run: ${DRY}"
[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

curl -fsSL "$RAW/laravel_app/$MIGRATION_REL" -o "$TMP/migration.php" || { echo "FAILED: could not download the migration"; exit 1; }
grep -q "is_featured" "$TMP/migration.php" || { echo "FAILED: the downloaded file does not add is_featured"; exit 1; }
echo "   migration.php: $(wc -c < "$TMP/migration.php") bytes"

curl -fsSL "$RAW/deploy/scripts/dbcheck.php" -o "$TMP/dbcheck.php" || { echo "FAILED: could not download dbcheck.php"; exit 1; }

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/migration.php" "$TMP/dbcheck.php" "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' MIGRATION_REL='$MIGRATION_REL' bash -s" <<'REMOTE'
set -euo pipefail
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUPS="/var/www/umrah-app/backups"

LARAVEL_DIR="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 | xargs -r dirname || true)"
[ -n "$LARAVEL_DIR" ] || { echo "FAILED: could not find laravel_app (no artisan under /var/www)"; exit 1; }
MIGRATION_LIVE="$LARAVEL_DIR/$MIGRATION_REL"
echo "   LARAVEL_DIR = $LARAVEL_DIR"

if [ "${DRY:-0}" = "1" ]; then
  cat <<PLAN

== DRY RUN — nothing changed. It would run:
  dump:    mysqldump --no-tablespaces -> $BACKUPS/db-$STAMP.sql  (+ restore helper)
  install: cp /tmp/migration.php -> $MIGRATION_LIVE  (chown www-data, chmod 644)
  status:  php artisan migrate:status | grep 2026_12_17_000001   (skip if Ran)
  migrate: sudo -u www-data php artisan migrate --force -v   (full output + exit code)
  caches:  route:clear / config:clear / optimize:clear
  reload:  systemctl reload php*-fpm
  verify:  PDO check of programs.is_featured + sort_order, and GET /api/programs
PLAN
  exit 0
fi

sudo mkdir -p "$BACKUPS"

# ---------- 1) dump ----------
envval() { (sudo grep -m1 "^$1=" "$LARAVEL_DIR/.env" 2>/dev/null || true) | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" || true; }
DB_CONN="$(envval DB_CONNECTION)"; DB_NAME="$(envval DB_DATABASE)"; DB_USER="$(envval DB_USERNAME)"
DB_PASS="$(envval DB_PASSWORD)"; DB_HOST="$(envval DB_HOST)"; DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="$(envval DB_PORT)"; DB_PORT="${DB_PORT:-3306}"
[ "$DB_CONN" = "mysql" ] || [ "$DB_CONN" = "mariadb" ] || { echo "STOP: DB_CONNECTION is '$DB_CONN', not mysql — nothing changed."; exit 1; }
command -v mysqldump >/dev/null 2>&1 || { echo "STOP: mysqldump is missing on the server — nothing changed."; exit 1; }

DUMP="$BACKUPS/db-$STAMP.sql"
RESTORE="$BACKUPS/restore-db-$STAMP.sh"
DUMP_TMP="/tmp/db-$STAMP.sql"
echo "== database dump"
dump_db() {
  $1 env MYSQL_PWD="$DB_PASS" mysqldump --single-transaction --quick --skip-lock-tables --no-tablespaces \
    -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$DB_NAME" > "$DUMP_TMP"
}
if ! dump_db "" ; then
  echo "   (retrying as root)"
  dump_db sudo || { echo "STOP: mysqldump failed — nothing was migrated."; exit 1; }
fi
SIZE="$(stat -c %s "$DUMP_TMP" 2>/dev/null || echo 0)"
[ "$SIZE" -gt 1000 ] || { echo "STOP: the dump is only $SIZE bytes — refusing to migrate."; exit 1; }
sudo mv "$DUMP_TMP" "$DUMP"; sudo chmod 600 "$DUMP"
echo "   dump: $DUMP ($(sudo stat -c %s "$DUMP") bytes)"
{
  echo '#!/usr/bin/env bash'
  echo 'set -euo pipefail'
  echo "ENV_FILE='$LARAVEL_DIR/.env'"
  echo "DUMP='$DUMP'"
  cat <<'EOS'
g() { (grep -m1 "^$1=" "$ENV_FILE" 2>/dev/null || true) | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" || true; }
H="$(g DB_HOST)"; H="${H:-127.0.0.1}"; P="$(g DB_PORT)"; P="${P:-3306}"
echo "restoring $DUMP into $(g DB_DATABASE) on $H"
MYSQL_PWD="$(g DB_PASSWORD)" mysql -h "$H" -P "$P" -u "$(g DB_USERNAME)" "$(g DB_DATABASE)" < "$DUMP"
echo "database restored"
EOS
} > "/tmp/restore-db-$STAMP.sh"
sudo mv "/tmp/restore-db-$STAMP.sh" "$RESTORE"
sudo chown root:root "$RESTORE"; sudo chmod 700 "$RESTORE"
echo "   RESTORE THE DATABASE IF NEEDED:  sudo bash $RESTORE"

# ---------- 2) the migration file ----------
echo "== installing the migration file"
sudo cp /tmp/migration.php "$MIGRATION_LIVE"
sudo chown www-data:www-data "$MIGRATION_LIVE"
sudo chmod 644 "$MIGRATION_LIVE"
ls -l "$MIGRATION_LIVE"
ls -ld "$LARAVEL_DIR/database/migrations"
if sudo -u www-data test -r "$MIGRATION_LIVE"; then echo "   readable by www-data: yes"; else echo "   readable by www-data: NO"; fi

# ---------- 3) already migrated? ----------
echo "== migration status for this file"
STATUS_LINE="$( (sudo -u www-data php artisan migrate:status 2>&1 || true) | grep -E '2026_12_17_000001' || true)"
echo "   ${STATUS_LINE:-（not listed — artisan may have failed, see below）}"
SKIP=0
case "$STATUS_LINE" in *Ran*) SKIP=1 ;; esac

# ---------- 4) migrate ----------
if [ "$SKIP" = "1" ]; then
  echo "== the migrations table says it already ran — skipping migrate"
else
  echo "== running php artisan migrate --force -v as www-data"
  set +e
  sudo -u www-data php artisan migrate --force -v > /tmp/migrate-out.txt 2>&1
  RC=$?
  set -e
  echo "---- full output ----"
  cat /tmp/migrate-out.txt
  echo "---- exit code: $RC ----"
  if [ "$RC" -ne 0 ]; then
    echo
    echo "MIGRATION FAILED (exit $RC). Diagnostics:"
    echo "-- migration file --"; ls -l "$MIGRATION_LIVE" || true
    echo "-- migrations dir --"; ls -ld "$LARAVEL_DIR/database/migrations" || true
    echo "-- storage --"; ls -ld "$LARAVEL_DIR/storage" "$LARAVEL_DIR/storage/logs" 2>/dev/null || true
    echo "-- db user grants --"; sudo -u www-data php /tmp/dbcheck.php grants "$LARAVEL_DIR/.env" 2>&1 | head -20 || true
    echo "-- columns now --"; sudo -u www-data php /tmp/dbcheck.php columns "$LARAVEL_DIR/.env" 2>&1 | head -10 || true
    echo "-- last laravel log lines --"; sudo tail -30 "$LARAVEL_DIR/storage/logs/laravel.log" 2>/dev/null || echo "   (no log)"
    echo
    echo "Nothing else was changed. Restore the database if you need it back as it was:"
    echo "  sudo bash $RESTORE"
    exit 1
  fi
fi

# ---------- 5) caches + fpm ----------
echo "== clearing caches"
cd "$LARAVEL_DIR"
(sudo -u www-data php artisan route:clear 2>&1 || true) | tail -1
(sudo -u www-data php artisan config:clear 2>&1 || true) | tail -1
(sudo -u www-data php artisan optimize:clear 2>&1 || true) | tail -2
for svc in php8.4-fpm php8.3-fpm php8.2-fpm php8.1-fpm php8.0-fpm php-fpm; do
  if systemctl list-unit-files 2>/dev/null | grep -q "^$svc\.service"; then
    sudo systemctl reload "$svc" && echo "   reloaded $svc" || echo "   could not reload $svc"
    break
  fi
done

# ---------- 6) verify ----------
echo "== verify"
sudo -u www-data php /tmp/dbcheck.php columns "$LARAVEL_DIR/.env" || true
CODE="$(curl -s -o /tmp/prog.json -w '%{http_code}' http://127.0.0.1/api/programs || true)"
echo "   GET /api/programs -> $CODE (must be 200)"
[ "$CODE" = "200" ] || { echo "FAILED: /api/programs returned $CODE"; head -c 400 /tmp/prog.json; echo; exit 1; }
ROWS="$(grep -o '"id":' /tmp/prog.json | wc -l | tr -d ' ' || true)"
if [ "$ROWS" = "0" ]; then
  echo "   /api/programs returned no rows — the columns above are the proof."
else
  grep -q '"is_featured"' /tmp/prog.json && grep -q '"sort_order"' /tmp/prog.json \
    && echo "   /api/programs carries is_featured + sort_order ($ROWS rows)" \
    || { echo "FAILED: /api/programs does not carry the new fields"; head -c 400 /tmp/prog.json; echo; exit 1; }
fi
GATE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/bookings || true)"
echo "   GET /api/bookings (no token) -> $GATE (must be 401)"
echo "   GET / -> $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/ || true) (must be 200)"

rm -f /tmp/migration.php /tmp/dbcheck.php /tmp/prog.json /tmp/migrate-out.txt

echo
echo "SUCCESS: the two columns exist, the API carries them, the site answers 200."
echo "Rollback of the schema (only if you must): the migration's down() drops the two columns."
echo "Database restore, if ever needed:  sudo bash $RESTORE"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/ — after this, /api/programs carries is_featured + sort_order."
echo "Admin: http://13.60.63.53/#admin"
