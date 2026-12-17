#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-security-deploy.sh — paste one line into AWS CloudShell (see the report).
#
# Ships the security batch: 11 PHP files, two deleted dead controllers, and the
# rebuilt frontend. No migration, no database change, no data touched.
#
# Every incoming PHP file is syntax-checked with php -l ON THE SERVER before it
# replaces anything. If one fails, nothing is installed and the run stops.
#
# A shared token is generated for the WhatsApp webhook (only when
# WHATSAPP_APP_SECRET is not set) and printed at the end with the exact test URL.
#
# Dry run: DRY=1 bash umrah-security-deploy.sh   (prints the plan, changes nothing)
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="${PIN:-45f64b2}"
REPO_SLUG="zaidrhs/Umrah-for-residents-and-visitors"
DRY="${DRY:-0}"
RAW="https://raw.githubusercontent.com/${REPO_SLUG}/${PIN}"

FILES=(
  "app/Http/Controllers/WhatsAppWebhookController.php"
  "app/Http/Controllers/RecordsController.php"
  "app/Http/Controllers/ProxyController.php"
  "app/Http/Controllers/RatingController.php"
  "app/Http/Controllers/SiteSettingsController.php"
  "app/Http/Controllers/ProxyPerformerController.php"
  "app/Services/BookingService.php"
  "app/Http/Middleware/SecurityHeaders.php"
  "config/whatsapp.php"
  "bootstrap/app.php"
  "routes/api.php"
)
DELETE=(
  "app/Http/Controllers/GuestController.php"
  "app/Http/Controllers/OfferController.php"
)

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== artifacts from ${PIN}   dry run: ${DRY}"
[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

fetch() {
  curl -fsSL "$1" -o "$TMP/$2" || { echo "FAILED: could not download $1"; exit 1; }
  local n; n="$(wc -c < "$TMP/$2")"
  [ "$n" -gt 200 ] || { echo "FAILED: $2 is only $n bytes"; exit 1; }
  echo "   $2: $n bytes"
}

echo "== downloading"
fetch "$RAW/deploy/artifacts/dist.tar.gz" dist.tar.gz
tar -tzf "$TMP/dist.tar.gz" > "$TMP/list.txt" 2>/dev/null || { echo "FAILED: dist.tar.gz is not a valid archive"; exit 1; }
JSFILE="$(grep -o 'assets/[^/]*\.js' "$TMP/list.txt" | head -1 | sed 's#assets/##' || true)"
[ -n "$JSFILE" ] || { echo "FAILED: the archive carries no assets/*.js bundle"; cat "$TMP/list.txt"; exit 1; }
echo "   bundle in the archive: assets/$JSFILE"
mkdir -p "$TMP/www"
tar -xzf "$TMP/dist.tar.gz" -C "$TMP/www"
grep -q "assets/$JSFILE" "$TMP/www/index.html" || { echo "FAILED: archive index.html does not reference assets/$JSFILE"; exit 1; }
for marker in "offer_id" "records.delete" "umrah_guest_lang" "bookings/guest"; do
  n="$(grep -c "$marker" "$TMP/www/assets/$JSFILE" || true)"; n="${n:-0}"
  echo "   $marker: $n"
  [ "$n" -ge 1 ] || { echo "FAILED: bundle does not carry $marker"; exit 1; }
done

: > "$TMP/manifest.txt"
i=0
for rel in "${FILES[@]}"; do
  i=$((i+1))
  fetch "$RAW/laravel_app/$rel" "new-$i.php"
  echo "$rel|new-$i.php" >> "$TMP/manifest.txt"
done
grep -q "hash_equals" "$TMP/new-1.php" || { echo "FAILED: webhook file has no signature check"; exit 1; }
grep -q "صلاحيات الإدارة مطلوبة" "$TMP/new-2.php" || { echo "FAILED: records controller has no staff gate"; exit 1; }
grep -q "serverBasePrice" "$TMP/new-7.php" || { echo "FAILED: booking service has no server price"; exit 1; }
echo "   sources verified locally"

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/dist.tar.gz" "$TMP/manifest.txt" "$TMP"/new-*.php "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' JSFILE='$JSFILE' bash -s" <<'REMOTE'
set -euo pipefail
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUPS="/var/www/umrah-app/backups"

CANDIDATES="$( (sudo nginx -T 2>/dev/null || true) | awk '/^[[:space:]]*root[[:space:]]/ {print $2}' | sed 's/;$//' | tr -d '"' | tr -d "'" | sort -u || true)"
[ -n "$CANDIDATES" ] || { echo "FAILED: no root directive in nginx -T"; exit 1; }
ROOT=""
for c in $CANDIDATES; do [ -d "$c" ] && [ -f "$c/index.html" ] && ROOT="$c" && break; done
[ -n "$ROOT" ] || { echo "FAILED: none of these exist on disk: $CANDIDATES"; exit 1; }
LARAVEL_DIR="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 | xargs -r dirname || true)"
[ -n "$LARAVEL_DIR" ] || { echo "FAILED: could not find laravel_app (no artisan under /var/www)"; exit 1; }
echo "   ROOT        = $ROOT"
echo "   LARAVEL_DIR = $LARAVEL_DIR"

ROWS=()
while IFS='|' read -r rel slug; do [ -n "$rel" ] && ROWS+=("$rel|$slug"); done < /tmp/manifest.txt
[ ${#ROWS[@]} -gt 0 ] || { echo "FAILED: empty manifest"; exit 1; }

if [ "${DRY:-0}" = "1" ]; then
  cat <<PLAN

== DRY RUN — nothing changed. It would run:
  backup:   sudo tar -czf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT .
            sudo cp -a <each of ${#ROWS[@]} PHP files> <file>.bak-$STAMP
  syntax:   php -l on every incoming file; any failure stops the run
  install:  ${#ROWS[@]} files, then delete GuestController.php and OfferController.php (backed up)
  env:      add WHATSAPP_WEBHOOK_TOKEN to .env only if WHATSAPP_APP_SECRET and it are both missing
  reload:   php-fpm reload (opcache)
  checks:   GET / 200 and references assets/$JSFILE ; bundle carries the new markers
            GET /api/settings -> 401 ; GET /api/proxy-performers -> 401
            POST /api/webhook/whatsapp without a token -> 403
            POST /api/webhook/whatsapp with the token -> 200
            POST /api/bookings/guest {} -> 422 ; POST /api/actions without a token -> 401
  rollback: restore dist tar and the .bak files
PLAN
  exit 0
fi

sudo mkdir -p "$BACKUPS"
sudo tar -czf "$BACKUPS/dist-$STAMP.tar.gz" -C "$ROOT" .
echo "   backup: $BACKUPS/dist-$STAMP.tar.gz"
echo "   ROLLBACK ANY TIME:"
echo "     sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
for row in "${ROWS[@]}"; do
  rel="${row%%|*}"
  if [ -f "$LARAVEL_DIR/$rel" ]; then sudo cp -a "$LARAVEL_DIR/$rel" "$LARAVEL_DIR/$rel.bak-$STAMP"; echo "     sudo cp -a '$LARAVEL_DIR/$rel.bak-$STAMP' '$LARAVEL_DIR/$rel'"; fi
done
for rel in app/Http/Controllers/GuestController.php app/Http/Controllers/OfferController.php; do
  if [ -f "$LARAVEL_DIR/$rel" ]; then sudo cp -a "$LARAVEL_DIR/$rel" "$LARAVEL_DIR/$rel.bak-$STAMP"; echo "     sudo cp -a '$LARAVEL_DIR/$rel.bak-$STAMP' '$LARAVEL_DIR/$rel'"; fi
done

echo "== syntax check every incoming file"
for row in "${ROWS[@]}"; do
  rel="${row%%|*}"; slug="${row##*|}"
  if ! php -l "/tmp/$slug" > /tmp/lint.out 2>&1; then
    echo "FAILED: $rel does not parse — nothing was installed:"
    cat /tmp/lint.out
    exit 1
  fi
done
echo "   all ${#ROWS[@]} files parse"

echo "== installing"
for row in "${ROWS[@]}"; do
  rel="${row%%|*}"; slug="${row##*|}"
  target="$LARAVEL_DIR/$rel"
  sudo mkdir -p "$(dirname "$target")"
  sudo cp "/tmp/$slug" "$target"
  sudo chown www-data:www-data "$target"
  sudo chmod 644 "$target"
  echo "   $rel"
done

echo "== removing the two unrouted controllers"
for rel in app/Http/Controllers/GuestController.php app/Http/Controllers/OfferController.php; do
  if [ -f "$LARAVEL_DIR/$rel" ]; then sudo rm -f "$LARAVEL_DIR/$rel"; echo "   deleted $rel (backup kept)"; fi
done

echo "== webhook credential"
ENV_FILE="$LARAVEL_DIR/.env"
[ -f "$ENV_FILE" ] || { echo "FAILED: .env not found"; exit 1; }
HAS_SECRET="$( (sudo grep -c '^WHATSAPP_APP_SECRET=.' "$ENV_FILE" 2>/dev/null || true) )"; HAS_SECRET="${HAS_SECRET:-0}"
HAS_TOKEN="$( (sudo grep -c '^WHATSAPP_WEBHOOK_TOKEN=.' "$ENV_FILE" 2>/dev/null || true) )"; HAS_TOKEN="${HAS_TOKEN:-0}"
TOKEN=""
if [ "$HAS_SECRET" = "0" ] && [ "$HAS_TOKEN" = "0" ]; then
  TOKEN="$(openssl rand -hex 24 2>/dev/null || head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  printf '\nWHATSAPP_WEBHOOK_TOKEN=%s\n' "$TOKEN" | sudo tee -a "$ENV_FILE" > /dev/null
  echo "   generated WHATSAPP_WEBHOOK_TOKEN and wrote it to .env"
elif [ "$HAS_TOKEN" != "0" ]; then
  TOKEN="$( (sudo grep -m1 '^WHATSAPP_WEBHOOK_TOKEN=' "$ENV_FILE" | cut -d= -f2-) )"
  echo "   WHATSAPP_WEBHOOK_TOKEN already present, reusing it"
else
  echo "   WHATSAPP_APP_SECRET is set: Meta signature verification is active, no shared token needed"
fi

for svc in php8.4-fpm php8.3-fpm php8.2-fpm php8.1-fpm php-fpm; do
  if systemctl list-unit-files 2>/dev/null | grep -q "^$svc\.service"; then
    sudo systemctl reload "$svc" && echo "   reloaded $svc" || echo "   could not reload $svc"
    break
  fi
done

echo "== unpacking the new build"
sudo tar -xzf /tmp/dist.tar.gz -C "$ROOT"
sudo chown -R www-data:www-data "$ROOT"

echo "== caches"
cd "$LARAVEL_DIR"
(sudo -u www-data php artisan config:clear 2>&1 || true) | tail -1
(sudo -u www-data php artisan route:clear 2>&1 || true) | tail -1
(sudo -u www-data php artisan optimize:clear 2>&1 || true) | tail -1

echo "== checks"
CODE="$(curl -s -o /tmp/idx.html -w '%{http_code}' http://127.0.0.1/ || true)"
echo "   GET /                          -> $CODE (must be 200)"
[ "$CODE" = "200" ] || { echo "FAILED: / returned $CODE"; exit 1; }
grep -q "assets/$JSFILE" /tmp/idx.html || { echo "FAILED: / does not reference assets/$JSFILE"; exit 1; }
echo "   / references assets/$JSFILE"

# 401 = the route is behind auth (no token sent); 403 = authenticated but not an admin.
# Either one proves the route is no longer public; only 200 would be a failure.
S="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/settings || true)"
echo "   GET /api/settings              -> $S (must be 401 or 403, 200 = still public)"
case "$S" in 401|403) ;; *) echo "FAILED: settings still public ($S)"; exit 1;; esac

P="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/proxy-performers || true)"
echo "   GET /api/proxy-performers      -> $P (must be 401 or 403, 200 = still public)"
case "$P" in 401|403) ;; *) echo "FAILED: performer list still public ($P)"; exit 1;; esac

W="$(curl -s -o /dev/null -w '%{http_code}' -X POST http://127.0.0.1/api/webhook/whatsapp -H 'Content-Type: application/json' -d '{"entry":[]}' || true)"
echo "   POST webhook, no credentials   -> $W (must be 403)"
[ "$W" = "403" ] || { echo "FAILED: webhook still accepts anonymous calls ($W)"; exit 1; }

if [ -n "$TOKEN" ]; then
  WT="$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1/api/webhook/whatsapp?token=$TOKEN" -H 'Content-Type: application/json' -d '{"entry":[]}' || true)"
  echo "   POST webhook, with token       -> $WT (must be 200)"
  [ "$WT" = "200" ] || { echo "FAILED: the token path does not work ($WT)"; exit 1; }
fi

G="$(curl -s -o /dev/null -w '%{http_code}' -X POST http://127.0.0.1/api/bookings/guest -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}' || true)"
echo "   POST /api/bookings/guest {}    -> $G (must be 422)"
[ "$G" = "422" ] || { echo "FAILED: guest booking route returned $G"; exit 1; }

A="$(curl -s -o /dev/null -w '%{http_code}' -X POST http://127.0.0.1/api/actions -H 'Content-Type: application/json' -d '{}' || true)"
echo "   POST /api/actions, no token    -> $A (must be 401)"
[ "$A" = "401" ] || { echo "FAILED: /api/actions answered $A"; exit 1; }

H="$(curl -s -D - -o /dev/null http://127.0.0.1/api/programs | grep -ci 'x-content-type-options' || true)"
echo "   security headers on /api/*     -> $H (must be 1)"
[ "${H:-0}" -ge 1 ] || { echo "FAILED: security headers missing"; exit 1; }

rm -f /tmp/dist.tar.gz /tmp/manifest.txt /tmp/new-*.php /tmp/idx.html /tmp/lint.out

echo
echo "SUCCESS: security batch live (assets/$JSFILE)."
if [ -n "$TOKEN" ]; then
  echo "Webhook test URL (works now, replaces the anonymous call):"
  echo "  curl -s -o /dev/null -w '%{http_code}\\n' -X POST 'http://13.60.63.53/api/webhook/whatsapp?token=$TOKEN' -H 'Content-Type: application/json' -d '{\"entry\":[]}'"
  echo "  expected: 200. Without the token: 403."
fi
echo "Rollback:"
echo "  sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
for row in "${ROWS[@]}"; do
  rel="${row%%|*}"
  echo "  sudo cp -a '$LARAVEL_DIR/$rel.bak-$STAMP' '$LARAVEL_DIR/$rel'"
done
echo "  sudo systemctl reload php8.4-fpm   # or whichever php-fpm is running"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  — unchanged for the guest, same panel for Zaid."
echo "Use http, not https: no certificate for the IP yet."
