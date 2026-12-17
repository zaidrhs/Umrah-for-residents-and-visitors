#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-merge-deploy.sh — paste one line into AWS CloudShell (see the report).
#
# The server has no outbound network, so it cannot pull from GitHub. CloudShell
# fetches the artifacts and scp's them over; the server only unpacks and swaps.
#
# This run ships: the frontend build, five PHP files (offers wired to the
# database: is_featured + sort_order, and a login rate limit) and one new,
# additive migration. Because the database is touched, it takes a mysqldump
# first and prints the restore command next to the rollback lines.
#
# Server order: backups -> PHP guard -> mysqldump -> migration file -> migrate
#               -> PHP files -> dist -> caches -> checks
# Any stop leaves the rollback lines on screen.
#
# Dry run: DRY=1 bash umrah-deploy.sh   (prints everything, changes nothing)
# Writes nothing to ~/.bashrc, ~/.bash_profile, ~/.profile or any startup file.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="a1ad682"                 # artifact commit; override if you re-cut the build
REPO_SLUG="zaidrhs/Umrah-for-residents-and-visitors"
DRY="${DRY:-0}"
RAW="https://raw.githubusercontent.com/${REPO_SLUG}/${PIN}"
MIGRATION="database/migrations/2026_12_17_000001_add_featured_and_sort_order_to_programs_table.php"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== artifacts from ${PIN}   dry run: ${DRY}"
[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

fetch() {  # url, local name
  curl -fsSL "$1" -o "$TMP/$2" || { echo "FAILED: could not download $1"; exit 1; }
  local n; n="$(wc -c < "$TMP/$2")"
  [ "$n" -gt 100 ] || { echo "FAILED: $2 is only $n bytes"; exit 1; }
  echo "   $2: $n bytes"
}

echo "== downloading"
fetch "$RAW/deploy/artifacts/dist.tar.gz" dist.tar.gz
fetch "$RAW/laravel_app/$MIGRATION"       migration.php
fetch "$RAW/deploy/scripts/dbcheck.php"    dbcheck.php
: > "$TMP/manifest.txt"
for rel in \
  "routes/api.php" \
  "app/Http/Controllers/ProgramController.php" \
  "app/Http/Controllers/RecordsController.php" \
  "app/Models/Program.php" \
  "app/Providers/AppServiceProvider.php" ; do
  slug="$(basename "$rel")"
  fetch "$RAW/laravel_app/$rel"              "new-$slug"
  fetch "$RAW/deploy/artifacts/ref/$slug"    "ref-$slug"
  echo "$rel|$slug" >> "$TMP/manifest.txt"
done

tar -tzf "$TMP/dist.tar.gz" >/dev/null || { echo "FAILED: dist.tar.gz is not a valid archive"; exit 1; }
grep -q "is_featured" "$TMP/new-ProgramController.php" || { echo "FAILED: downloaded controller has no is_featured"; exit 1; }
grep -q "sort_order"  "$TMP/new-Program.php"           || { echo "FAILED: downloaded model has no sort_order"; exit 1; }
grep -q "throttle:login" "$TMP/new-api.php"            || { echo "FAILED: downloaded api.php has no login throttle"; exit 1; }
grep -q "is_featured" "$TMP/migration.php"             || { echo "FAILED: migration does not add is_featured"; exit 1; }
echo "   artifacts verified locally"

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/dist.tar.gz" "$TMP/migration.php" "$TMP/dbcheck.php" "$TMP/manifest.txt" \
  "$TMP"/new-*.php "$TMP"/ref-*.php "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" "DRY='$DRY' MIGRATION_REL='$MIGRATION' bash -s" <<'REMOTE'
set -euo pipefail
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUPS="/var/www/umrah-app/backups"

# ---------- discover ----------
CANDIDATES="$(sudo nginx -T 2>/dev/null | awk '/^[[:space:]]*root[[:space:]]/ {print $2}' \
  | sed 's/;$//' | tr -d '"' | tr -d "'" | sort -u)"
[ -n "$CANDIDATES" ] || { echo "FAILED: no root directive in nginx -T"; exit 1; }
ROOT=""
for c in $CANDIDATES; do [ -d "$c" ] && [ -f "$c/index.html" ] && ROOT="$c" && break; done
[ -n "$ROOT" ] || { echo "FAILED: none of these exist on disk: $CANDIDATES"; exit 1; }

LARAVEL_DIR="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 | xargs -r dirname || true)"
[ -n "$LARAVEL_DIR" ] || { echo "FAILED: could not find laravel_app (no artisan under /var/www)"; exit 1; }
MIGRATION_LIVE="$LARAVEL_DIR/$MIGRATION_REL"

echo "   ROOT        = $ROOT"
echo "   LARAVEL_DIR = $LARAVEL_DIR"
[ -d "$LARAVEL_DIR/routes" ] || { echo "FAILED: $LARAVEL_DIR/routes not found"; exit 1; }
[ -f "$LARAVEL_DIR/.env" ]   || { echo "FAILED: $LARAVEL_DIR/.env not found (needed for the database dump)"; exit 1; }
MANIFEST_ROWS=()
while IFS='|' read -r rel slug; do [ -n "$rel" ] && MANIFEST_ROWS+=("$rel|$slug"); done < /tmp/manifest.txt
[ ${#MANIFEST_ROWS[@]} -gt 0 ] || { echo "FAILED: empty manifest"; exit 1; }

if [ "${DRY:-0}" = "1" ]; then
  cat <<PLAN

== DRY RUN — nothing changed. It would run:

  backup:  tar -czf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT .
           cp -a <each of the 5 PHP files> <file>.bak-$STAMP
  guard:   per PHP file: server == new file -> skip the copy ; == pre-merge reference -> install ; otherwise STOP
  db dump: mysqldump of \$DB_DATABASE -> $BACKUPS/db-$STAMP.sql
           plus a restore helper at $BACKUPS/restore-db-$STAMP.sh
  migrate: sudo -u www-data php artisan migrate --force   (prints the migration it applies)
  php:     install the 5 files that are not already up to date
  dist:    tar -xzf /tmp/dist.tar.gz -C $ROOT
  caches:  php artisan route:clear / config:clear / optimize:clear as www-data
  checks:  GET / -> 200 ; GET /api/bookings -> 401 ; POST /api/bookings/guest {} -> 422
           schema: programs.is_featured + programs.sort_order exist
           GET /api/programs -> 200 and carries is_featured + sort_order
  rollback: restore dist tar, put the .bak files back, and (if needed) restore the database dump
PLAN
  exit 0
fi

# ---------- backup first, print rollback before any change ----------
sudo mkdir -p "$BACKUPS"
sudo tar -czf "$BACKUPS/dist-$STAMP.tar.gz" -C "$ROOT" .
echo "   backup: $BACKUPS/dist-$STAMP.tar.gz"
for row in "${MANIFEST_ROWS[@]}"; do
  rel="${row%%|*}"
  [ -f "$LARAVEL_DIR/$rel" ] || { echo "FAILED: $LARAVEL_DIR/$rel not found"; exit 1; }
  sudo cp -a "$LARAVEL_DIR/$rel" "$LARAVEL_DIR/$rel.bak-$STAMP"
done
echo "   ROLLBACK ANY TIME:"
echo "     sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
for row in "${MANIFEST_ROWS[@]}"; do
  rel="${row%%|*}"
  echo "     sudo cp -a '$LARAVEL_DIR/$rel.bak-$STAMP' '$LARAVEL_DIR/$rel'"
done
echo "     sudo chown -R www-data:www-data '$ROOT' '$LARAVEL_DIR/routes' '$LARAVEL_DIR/app'"

# ---------- PHP files: already deployed / reference / anything else ----------
# Three cases per file:
#   1. server file == the new file            -> already deployed: skip the copy, carry on
#   2. server file == the pre-merge reference -> safe: install the new file
#   3. neither                                -> STOP with the diff, nothing overwritten
SKIP_PHP=""
check_php() {  # live, incoming, reference, label
  php_live="$1"; php_new="$2"; php_ref="$3"; php_label="$4"
  if cmp -s "$php_live" "$php_new"; then
    echo "   $php_label: already the new file on the server -> skipping the copy"
    SKIP_PHP="$SKIP_PHP $php_live"
    return 0
  fi
  if cmp -s "$php_live" "$php_ref"; then
    echo "   $php_label: matches the pre-merge reference -> installing the new file"
    return 0
  fi
  echo
  echo "STOP: $php_label on the server is neither the new file nor the pre-merge reference."
  echo "      Someone edited it there. Nothing was overwritten."
  echo "      Diff (reference -> server):"
  diff -u "$php_ref" "$php_live" | head -60 || true
  echo
  echo "      Merge that by hand, or restore it from the backup above, then run again."
  exit 1
}
for row in "${MANIFEST_ROWS[@]}"; do
  rel="${row%%|*}"; slug="${row##*|}"
  check_php "$LARAVEL_DIR/$rel" "/tmp/new-$slug" "/tmp/ref-$slug" "$rel"
done

# ---------- database dump (before anything touches the schema) ----------
envval() { sudo grep -m1 "^$1=" "$LARAVEL_DIR/.env" | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
DB_CONN="$(envval DB_CONNECTION)"
DB_NAME="$(envval DB_DATABASE)"
DB_USER="$(envval DB_USERNAME)"
DB_PASS="$(envval DB_PASSWORD)"
DB_HOST="$(envval DB_HOST)"; DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="$(envval DB_PORT)"; DB_PORT="${DB_PORT:-3306}"
DUMP="$BACKUPS/db-$STAMP.sql"
RESTORE="$BACKUPS/restore-db-$STAMP.sh"

if [ "$DB_CONN" != "mysql" ] && [ "$DB_CONN" != "mariadb" ]; then
  echo "STOP: DB_CONNECTION is '$DB_CONN', not mysql/mariadb — no dump possible, nothing changed."
  exit 1
fi
command -v mysqldump >/dev/null 2>&1 || { echo "STOP: mysqldump is not installed on the server — no dump possible, nothing changed."; exit 1; }
[ -n "$DB_NAME" ] && [ -n "$DB_USER" ] || { echo "STOP: DB_DATABASE/DB_USERNAME missing in .env — nothing changed."; exit 1; }

echo "== database dump before the migration"
DUMP_TMP="/tmp/db-$STAMP.sql"
dump_db() {  # $1 = sudo to run the client as root, empty to run as the login user
  $1 env MYSQL_PWD="$DB_PASS" mysqldump --single-transaction --quick --skip-lock-tables --no-tablespaces \
    -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$DB_NAME" > "$DUMP_TMP"
}
if ! dump_db "" ; then
  echo "   (retrying the dump as root — the login user may lack table grants)"
  dump_db sudo || { echo "STOP: mysqldump failed — nothing was migrated or replaced."; exit 1; }
fi
DUMP_SIZE="$(stat -c %s "$DUMP_TMP" 2>/dev/null || echo 0)"
[ "$DUMP_SIZE" -gt 1000 ] || { echo "STOP: the dump is only $DUMP_SIZE bytes — refusing to migrate. Nothing changed."; exit 1; }
sudo mv "$DUMP_TMP" "$DUMP"
sudo chmod 600 "$DUMP"
echo "   db dump: $DUMP ($(sudo stat -c %s "$DUMP") bytes)"
{
  echo '#!/usr/bin/env bash'
  echo 'set -euo pipefail'
  echo "ENV_FILE='$LARAVEL_DIR/.env'"
  echo "DUMP='$DUMP'"
  cat <<'EOS'
g() { grep -m1 "^$1=" "$ENV_FILE" | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
H="$(g DB_HOST)"; H="${H:-127.0.0.1}"; P="$(g DB_PORT)"; P="${P:-3306}"
echo "restoring $DUMP into $(g DB_DATABASE) on $H"
MYSQL_PWD="$(g DB_PASSWORD)" mysql -h "$H" -P "$P" -u "$(g DB_USERNAME)" "$(g DB_DATABASE)" < "$DUMP"
echo "database restored"
EOS
} > "/tmp/restore-db-$STAMP.sh"
sudo mv "/tmp/restore-db-$STAMP.sh" "$RESTORE"
sudo chown root:root "$RESTORE"
sudo chmod 700 "$RESTORE"
echo "   RESTORE THE DATABASE:  sudo bash $RESTORE"

# ---------- the new migration file ----------
if [ -f "$MIGRATION_LIVE" ] && ! cmp -s "$MIGRATION_LIVE" /tmp/migration.php; then
  echo "STOP: $MIGRATION_REL already exists on the server with different content. Nothing changed."
  exit 1
fi
sudo cp /tmp/migration.php "$MIGRATION_LIVE"
sudo chown www-data:www-data "$MIGRATION_LIVE"
sudo chmod 644 "$MIGRATION_LIVE"
echo "== migration file in place: $MIGRATION_REL"

# ---------- migrate ----------
cd "$LARAVEL_DIR"
echo "== pending migrations before this run"
sudo -u www-data php artisan migrate:status 2>/dev/null | grep -i pending | tail -5 || echo "   (none listed)"
COLS="$( (sudo -u www-data php artisan tinker --execute='echo (\Illuminate\Support\Facades\Schema::hasColumn("programs","is_featured") && \Illuminate\Support\Facades\Schema::hasColumn("programs","sort_order")) ? "present" : "missing";' 2>/dev/null || true) | tail -1 || true)"
if [ "$COLS" = "present" ]; then
  echo "   the two columns already exist — migrate will only record the migration, no DDL"
fi
echo "== running php artisan migrate --force as www-data"
if ! sudo -u www-data php artisan migrate --force 2>&1 | tee /tmp/migrate-$STAMP.log; then
  echo
  echo "STOP: the migration failed. Nothing else was replaced."
  echo "      Log: /tmp/migrate-$STAMP.log"
  echo "      If the schema is in doubt, restore the database first:"
  echo "        sudo bash $RESTORE"
  echo "      Then the rollback lines printed above."
  exit 1
fi
echo "== migrations applied in this run"
grep -E "DONE|Migrating|Nothing to migrate" /tmp/migrate-$STAMP.log | tail -10 || true

# ---------- install the PHP files that need it ----------
echo "== installing the PHP files"
install_php() {  # live, incoming, label
  php_live="$1"; php_new="$2"; php_label="$3"
  case " $SKIP_PHP " in
    *" $php_live "*)
      echo "   $php_label: already up to date -> no copy needed" ;;
    *)
      sudo cp "$php_new" "$php_live"
      sudo chown www-data:www-data "$php_live"
      sudo chmod 644 "$php_live"
      echo "   $php_label: installed" ;;
  esac
}
for row in "${MANIFEST_ROWS[@]}"; do
  rel="${row%%|*}"; slug="${row##*|}"
  install_php "$LARAVEL_DIR/$rel" "/tmp/new-$slug" "$rel"
done

# ---------- reload the PHP workers so opcache picks up the new files ----------
for svc in php8.4-fpm php8.3-fpm php8.2-fpm php8.1-fpm php8.0-fpm php-fpm; do
  if systemctl list-unit-files 2>/dev/null | grep -q "^$svc\.service"; then
    sudo systemctl reload "$svc" && echo "   reloaded $svc (opcache cleared)" || echo "   could not reload $svc"
    break
  fi
done

# ---------- dist ----------
echo "== unpacking the new build into $ROOT"
sudo tar -xzf /tmp/dist.tar.gz -C "$ROOT"
sudo chown -R www-data:www-data "$ROOT"

# ---------- caches ----------
echo "== clearing Laravel caches"
sudo -u www-data php artisan route:clear 2>&1 | tail -1
sudo -u www-data php artisan config:clear 2>&1 | tail -1
sudo -u www-data php artisan optimize:clear 2>&1 | tail -2
echo "   booking routes:"
sudo -u www-data php artisan route:list 2>/dev/null | grep -i bookings || echo "   (none listed — the 422 check below will catch it)"
echo "   login route (throttle must show):"
sudo -u www-data php artisan route:list 2>/dev/null | grep -i "auth/login" || echo "   (not listed)"

# ---------- checks ----------
echo "== smoke checks"
CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/ || true)"
echo "   GET /                        -> $CODE (must be 200)"
[ "$CODE" = "200" ] || { echo "FAILED: / returned $CODE"; exit 1; }

GATE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/bookings || true)"
echo "   GET /api/bookings (no token) -> $GATE (must be 401)"
[ "$GATE" = "401" ] || { echo "FAILED: admin reads not gated ($GATE)"; exit 1; }

GUEST="$(curl -s -o /tmp/guest.json -w '%{http_code}' -X POST http://127.0.0.1/api/bookings/guest \
        -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}' || true)"
echo "   POST /api/bookings/guest {}  -> $GUEST (must be 422)"
[ "$GUEST" = "422" ] || { echo "FAILED: guest booking route returned $GUEST instead of 422"; exit 1; }
echo "   validation says:"; head -c 300 /tmp/guest.json; echo

SCHEMA="$(sudo -u www-data php /tmp/dbcheck.php columns "$LARAVEL_DIR/.env" 2>&1 || true)"
echo "   schema check:"; printf '%s\n' "$SCHEMA" | sed 's/^/     /'
printf '%s' "$SCHEMA" | grep -q 'is_featured: present' || { echo "FAILED: programs.is_featured is not on the table"; exit 1; }
printf '%s' "$SCHEMA" | grep -q 'sort_order: present'  || { echo "FAILED: programs.sort_order is not on the table"; exit 1; }

PROG="$(curl -s http://127.0.0.1/api/programs || true)"
PCODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/programs || true)"
echo "   GET /api/programs            -> $PCODE (must be 200)"
[ "$PCODE" = "200" ] || { echo "FAILED: /api/programs returned $PCODE"; exit 1; }
ROWS="$(printf '%s' "$PROG" | grep -o '"id":' | wc -l | tr -d ' ')"
if [ "$ROWS" = "0" ]; then
  echo "   /api/programs returned no rows — columns verified by the schema check above."
else
  printf '%s' "$PROG" | grep -q '"is_featured"' || { echo "FAILED: /api/programs does not carry is_featured"; exit 1; }
  printf '%s' "$PROG" | grep -q '"sort_order"'  || { echo "FAILED: /api/programs does not carry sort_order"; exit 1; }
  echo "   /api/programs carries is_featured + sort_order ($ROWS rows)"
fi

echo "== read-only: accounts in the users table (id | email | role | created_at)"
sudo -u www-data php artisan tinker --execute='foreach (\App\Models\User::orderBy("id")->get(["id","email","role","created_at"]) as $u) { echo $u->id." | ".$u->email." | ".$u->role." | ".$u->created_at.PHP_EOL; }' 2>/dev/null | tail -20 || echo "   (could not read the users table)"

rm -f /tmp/dist.tar.gz /tmp/migration.php /tmp/dbcheck.php /tmp/new-*.php /tmp/ref-*.php /tmp/guest.json

echo
echo "SUCCESS: new build live, offers wired to the database, login throttled, admin reads gated."
echo "Rollback:"
echo "  sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
for row in "${MANIFEST_ROWS[@]}"; do
  rel="${row%%|*}"
  echo "  sudo cp -a '$LARAVEL_DIR/$rel.bak-$STAMP' '$LARAVEL_DIR/$rel'"
done
echo "  sudo bash $RESTORE          # only if you need the database back as it was"
echo "  sudo chown -R www-data:www-data '$ROOT' '$LARAVEL_DIR/routes' '$LARAVEL_DIR/app'"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  — guest page reads the offers from /api/programs."
echo "Admin: http://13.60.63.53/#admin  (login now throttled: 5 tries/min per email+IP)."
echo "Use http, not https: the site listens on port 80 with no certificate for the IP."
