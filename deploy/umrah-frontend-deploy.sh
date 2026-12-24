#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-frontend-deploy.sh — paste one line into AWS CloudShell.
#
# Ships ONE thing: the rebuilt frontend (deploy/artifacts/dist.tar.gz).
# No PHP files, no migration, no mysqldump, no database write of any kind.
#
# What this build contains (frontend only, the backend is already live):
#  1. the dashboard speaks 9 languages (ar, en, ur, id, fr, bn, tr, fa, sw)
#  2. the role and its departments come from the signed-in server account -
#     the in-page role picker and its demo rows are gone
#  3. the session lives in sessionStorage; localStorage is not used at all
#  4. the page itself is Arabic and RTL: <html lang="ar" dir="rtl"> with the
#     Arabic title and meta description
#
# No bundle filename is hardcoded: the JS name is read out of the archive and
# then out of the served index.html, and the two must agree.
# No `command | grep -q` anywhere: under `set -o pipefail` the writer can die of
# SIGPIPE after grep -q finds its match, which turns a pass into a FAILED.
# Every listing goes to a file and is grepped from there.
#
# Server order: discover root -> backup dist -> unpack -> chown -> checks
# Any stop leaves the rollback line on screen.
#
# Dry run: DRY=1 bash umrah-frontend-deploy.sh   (prints the plan, changes nothing)
# Writes nothing to ~/.bashrc, ~/.bash_profile, ~/.profile or any startup file.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="${PIN:-3e5968397e010316cd360b1a19d488e4626414e5}"            # artifact commit; override only if you re-cut the build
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
  [ "$n" -gt 1000 ] || { echo "FAILED: $2 is only $n bytes"; exit 1; }
  echo "   $2: $n bytes"
}

echo "== downloading"
fetch "$RAW/deploy/artifacts/dist.tar.gz" dist.tar.gz
echo "   sha256: $(sha256sum "$TMP/dist.tar.gz" | cut -d' ' -f1)"

echo "== verifying the archive locally"
tar -tzf "$TMP/dist.tar.gz" > "$TMP/list.txt" 2>/dev/null || { echo "FAILED: dist.tar.gz is not a valid archive"; exit 1; }
JSFILE="$(grep -o 'assets/[^/]*\.js' "$TMP/list.txt" | head -1 | sed 's#assets/##' || true)"
[ -n "$JSFILE" ] || { echo "FAILED: the archive carries no assets/*.js bundle. It contains:"; cat "$TMP/list.txt"; exit 1; }
echo "   bundle in the archive: assets/$JSFILE"

mkdir -p "$TMP/www"
tar -xzf "$TMP/dist.tar.gz" -C "$TMP/www" || { echo "FAILED: could not extract dist.tar.gz"; exit 1; }
[ -f "$TMP/www/index.html" ] || { echo "FAILED: the archive has no index.html"; exit 1; }
grep -q "assets/$JSFILE" "$TMP/www/index.html" || { echo "FAILED: the archive's index.html does not reference assets/$JSFILE"; exit 1; }
grep -q 'lang="ar"' "$TMP/www/index.html" || { echo "FAILED: the archive's index.html is not lang=ar"; exit 1; }
grep -q 'dir="rtl"'  "$TMP/www/index.html" || { echo "FAILED: the archive's index.html is not dir=rtl"; exit 1; }
grep -q 'عمرة المقيم والزائر' "$TMP/www/index.html" || { echo "FAILED: the archive's index.html has no Arabic title"; exit 1; }

for marker in "bookings/guest" "offer_id" "sessionStorage" "مدير إدارة الحجوزات" "ur:{" "sw:{"; do
  n="$(grep -c -- "$marker" "$TMP/www/assets/$JSFILE" || true)"; n="${n:-0}"
  echo "   $marker in assets/$JSFILE: $n"
  [ "$n" -ge 1 ] || { echo "FAILED: the bundle does not carry $marker - this artifact is not this build"; exit 1; }
done
LS="$(grep -c "localStorage" "$TMP/www/assets/$JSFILE" || true)"; LS="${LS:-0}"
echo "   localStorage in assets/$JSFILE: $LS (must be 0)"
[ "$LS" = "0" ] || { echo "FAILED: the bundle still uses localStorage"; exit 1; }
echo "   archive verified locally: RTL Arabic page, 9 languages, server-role labels, no localStorage"

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/dist.tar.gz" "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' EXPECT_JS='$JSFILE' bash -s" <<'REMOTE'
set -euo pipefail
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUPS="/var/www/umrah-app/backups"

# ---------- discover the served directory from nginx ----------
CANDIDATES="$( (sudo nginx -T 2>/dev/null || true) | awk '/^[[:space:]]*root[[:space:]]/ {print $2}' \
  | sed 's/;$//' | tr -d '"' | tr -d "'" | sort -u || true)"
[ -n "$CANDIDATES" ] || { echo "FAILED: no root directive in nginx -T"; exit 1; }
ROOT=""
for c in $CANDIDATES; do [ -d "$c" ] && [ -f "$c/index.html" ] && ROOT="$c" && break; done
[ -n "$ROOT" ] || { echo "FAILED: none of these exist on disk: $CANDIDATES"; exit 1; }
echo "   ROOT = $ROOT"

if [ "${DRY:-0}" = "1" ]; then
  cat <<PLAN

== DRY RUN - nothing changed. It would run:

  backup:  sudo tar -czf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT .
  dist:    sudo tar -xzf /tmp/dist.tar.gz -C $ROOT
           sudo chown -R www-data:www-data $ROOT
  checks:  GET /                     -> 200, lang=ar dir=rtl, Arabic title
           the served index.html references assets/$EXPECT_JS (read from the page)
           GET /assets/$EXPECT_JS    -> 200, carries the 9 languages and the role labels
           GET /api/bookings         -> 401 (still gated)
           POST /api/bookings/guest  -> 422 on an empty body (route alive, nothing written)
  rollback: sudo tar -xzf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT
  database: untouched - this script has no migrate, no dump, no SQL at all
PLAN
  exit 0
fi

# ---------- backup first, print rollback before any change ----------
sudo mkdir -p "$BACKUPS"
sudo tar -czf "$BACKUPS/dist-$STAMP.tar.gz" -C "$ROOT" .
echo "   backup: $BACKUPS/dist-$STAMP.tar.gz"
echo "   ROLLBACK ANY TIME:"
echo "     sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
echo "     sudo chown -R www-data:www-data '$ROOT'"

# ---------- swap the build ----------
echo "== unpacking the new build into $ROOT"
sudo tar -xzf /tmp/dist.tar.gz -C "$ROOT"
sudo chown -R www-data:www-data "$ROOT"

# ---------- checks ----------
echo "== smoke checks"
CODE="$(curl -s -o /tmp/idx.html -w '%{http_code}' http://127.0.0.1/ || true)"
echo "   GET /                        -> $CODE (must be 200)"
[ "$CODE" = "200" ] || { echo "FAILED: / returned $CODE"; exit 1; }

SERVED_JS="$(grep -o 'assets/[^"]*\.js' /tmp/idx.html | head -1 | sed 's#assets/##' || true)"
[ -n "$SERVED_JS" ] || { echo "FAILED: the served index.html references no bundle"; exit 1; }
echo "   / serves assets/$SERVED_JS"
if [ "$SERVED_JS" != "$EXPECT_JS" ]; then
  echo "FAILED: / serves assets/$SERVED_JS but the archive carried assets/$EXPECT_JS - the swap did not take."
  echo "        Rollback: sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
  exit 1
fi

for marker in 'lang="ar"' 'dir="rtl"' 'عمرة المقيم والزائر'; do
  n="$(grep -c -- "$marker" /tmp/idx.html || true)"; n="${n:-0}"
  echo "   served index.html carries $marker: $n"
  [ "$n" -ge 1 ] || { echo "FAILED: the served index.html is missing $marker"; exit 1; }
done

ACODE="$(curl -s -o /tmp/bundle.js -w '%{http_code}' "http://127.0.0.1/assets/$SERVED_JS" || true)"
echo "   GET /assets/$SERVED_JS -> $ACODE (must be 200)"
[ "$ACODE" = "200" ] || { echo "FAILED: the new bundle is not being served"; exit 1; }

for marker in "bookings/guest" "offer_id" "sessionStorage" "مدير إدارة الحجوزات" "ur:{" "sw:{"; do
  n="$(grep -c -- "$marker" /tmp/bundle.js || true)"; n="${n:-0}"
  echo "   served bundle carries $marker: $n"
  [ "$n" -ge 1 ] || { echo "FAILED: the served bundle does not carry $marker"; exit 1; }
done
LS="$(grep -c "localStorage" /tmp/bundle.js || true)"; LS="${LS:-0}"
echo "   served bundle localStorage: $LS (must be 0)"
[ "$LS" = "0" ] || { echo "FAILED: the served bundle still uses localStorage"; exit 1; }

GATE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/bookings || true)"
echo "   GET /api/bookings (no token) -> $GATE (must be 401)"
[ "$GATE" = "401" ] || { echo "FAILED: admin reads not gated ($GATE)"; exit 1; }

GUEST="$(curl -s -o /tmp/guest.json -w '%{http_code}' -X POST http://127.0.0.1/api/bookings/guest \
  -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}' || true)"
echo "   POST /api/bookings/guest {}  -> $GUEST (must be 422)"
[ "$GUEST" = "422" ] || { echo "FAILED: guest booking route returned $GUEST instead of 422"; exit 1; }

rm -f /tmp/dist.tar.gz /tmp/idx.html /tmp/bundle.js /tmp/guest.json

echo
echo "SUCCESS: the new frontend is live (assets/$SERVED_JS). Nothing in the database was touched."
echo "Rollback:"
echo "  sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
echo "  sudo chown -R www-data:www-data '$ROOT'"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  - Arabic RTL page, 9 languages, roles from the server account."
echo "Admin: http://13.60.63.53/#admin"
echo "Use http, not https: the site listens on port 80 with no certificate for the IP."
