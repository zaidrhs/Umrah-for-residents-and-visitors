#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-merge-deploy.sh — paste one line into AWS CloudShell (see the report).
#
# The server has no outbound network, so it cannot pull from GitHub. CloudShell
# fetches the artifacts and scp's them over; the server only unpacks and swaps.
#
# CloudShell fetches (pinned commit): dist.tar.gz + the two backend files +
# their pre-merge reference copies.
# Server: discover paths -> backup dist -> back up the two PHP files -> refuse to
# overwrite a PHP file that differs from what main had -> unpack dist -> install
# PHP -> clear artisan caches -> 200 / 401 / 422 checks.
#
# Dry run: DRY=1 bash umrah-deploy.sh   (prints everything, changes nothing)
# Writes nothing to ~/.bashrc, ~/.bash_profile, ~/.profile or any startup file.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="b2a53d8"                 # artifact commit; override if you re-cut the build
REPO_SLUG="zaidrhs/Umrah-for-residents-and-visitors"
DRY="${DRY:-0}"
RAW="https://raw.githubusercontent.com/${REPO_SLUG}/${PIN}"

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
fetch "$RAW/deploy/artifacts/dist.tar.gz"                        dist.tar.gz
fetch "$RAW/laravel_app/routes/api.php"                          api.php
fetch "$RAW/laravel_app/app/Http/Controllers/BookingController.php" BookingController.php
fetch "$RAW/deploy/artifacts/ref-api.php"                        ref-api.php
fetch "$RAW/deploy/artifacts/ref-BookingController.php"          ref-BookingController.php

tar -tzf "$TMP/dist.tar.gz" >/dev/null || { echo "FAILED: dist.tar.gz is not a valid archive"; exit 1; }
grep -q "bookings/guest" "$TMP/api.php" || { echo "FAILED: downloaded api.php has no guest booking route"; exit 1; }
grep -q "storeGuest" "$TMP/BookingController.php" || { echo "FAILED: downloaded controller has no storeGuest"; exit 1; }
echo "   artifacts verified locally"

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/dist.tar.gz" "$TMP/api.php" "$TMP/BookingController.php" \
  "$TMP/ref-api.php" "$TMP/ref-BookingController.php" "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" "DRY='$DRY' bash -s" <<'REMOTE'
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

API_LIVE="$LARAVEL_DIR/routes/api.php"
CTRL_LIVE="$LARAVEL_DIR/app/Http/Controllers/BookingController.php"
echo "   ROOT        = $ROOT"
echo "   LARAVEL_DIR = $LARAVEL_DIR"
[ -f "$API_LIVE" ] || { echo "FAILED: $API_LIVE not found"; exit 1; }
[ -f "$CTRL_LIVE" ] || { echo "FAILED: $CTRL_LIVE not found"; exit 1; }

if [ "${DRY:-0}" = "1" ]; then
  cat <<PLAN

== DRY RUN — nothing changed. It would run:

  backup:  tar -czf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT .
           cp -a $API_LIVE  $API_LIVE.bak-$STAMP
           cp -a $CTRL_LIVE $CTRL_LIVE.bak-$STAMP
  guard:   per PHP file: server == new file -> skip the copy ; == pre-merge reference -> install ; otherwise STOP
  dist:    tar -xzf /tmp/dist.tar.gz -C $ROOT
  php:     cp /tmp/api.php -> $API_LIVE ; cp /tmp/BookingController.php -> $CTRL_LIVE
  perms:   chown www-data:www-data on both files and $ROOT
  caches:  php artisan route:clear / config:clear / optimize:clear as www-data
  checks:  GET / -> 200 ; GET /api/bookings -> 401 ; POST /api/bookings/guest {} -> 422
  rollback: restore dist tar, then put both .bak-$STAMP files back
PLAN
  exit 0
fi

# ---------- backup first, print rollback before any change ----------
sudo mkdir -p "$BACKUPS"
sudo tar -czf "$BACKUPS/dist-$STAMP.tar.gz" -C "$ROOT" .
sudo cp -a "$API_LIVE"  "$API_LIVE.bak-$STAMP"
sudo cp -a "$CTRL_LIVE" "$CTRL_LIVE.bak-$STAMP"
echo "   backup: $BACKUPS/dist-$STAMP.tar.gz"
echo "   ROLLBACK ANY TIME:"
echo "     sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
echo "     sudo cp -a '$API_LIVE.bak-$STAMP'  '$API_LIVE'"
echo "     sudo cp -a '$CTRL_LIVE.bak-$STAMP' '$CTRL_LIVE'"
echo "     sudo chown -R www-data:www-data '$ROOT' '$API_LIVE' '$CTRL_LIVE'"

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

check_php "$API_LIVE"  /tmp/api.php               /tmp/ref-api.php               "routes/api.php"
check_php "$CTRL_LIVE" /tmp/BookingController.php /tmp/ref-BookingController.php "app/Http/Controllers/BookingController.php"

# ---------- dist ----------
echo "== unpacking the new build into $ROOT"
sudo tar -xzf /tmp/dist.tar.gz -C "$ROOT"
sudo chown -R www-data:www-data "$ROOT"

# ---------- php ----------
echo "== installing the two backend files"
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
install_php "$API_LIVE"  /tmp/api.php               "routes/api.php"
install_php "$CTRL_LIVE" /tmp/BookingController.php "app/Http/Controllers/BookingController.php"

# ---------- caches ----------
echo "== clearing Laravel caches"
cd "$LARAVEL_DIR"
sudo -u www-data php artisan route:clear 2>&1 | tail -1
sudo -u www-data php artisan config:clear 2>&1 | tail -1
sudo -u www-data php artisan optimize:clear 2>&1 | tail -2
echo "   booking routes:"
sudo -u www-data php artisan route:list 2>/dev/null | grep -i bookings || echo "   (none listed — the 422 check below will catch it)"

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

rm -f /tmp/dist.tar.gz /tmp/api.php /tmp/BookingController.php /tmp/ref-api.php /tmp/ref-BookingController.php

echo
echo "SUCCESS: new build live, backend files installed, admin reads gated, guest route validates."
echo "Rollback:"
echo "  sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
echo "  sudo cp -a '$API_LIVE.bak-$STAMP'  '$API_LIVE'"
echo "  sudo cp -a '$CTRL_LIVE.bak-$STAMP' '$CTRL_LIVE'"
echo "  sudo chown -R www-data:www-data '$ROOT' '$API_LIVE' '$CTRL_LIVE'"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  — new guest page; admin via the \"لوحة الإدارة\" button at the bottom."
echo "Use http, not https: the site listens on port 80 with no certificate for the IP."
