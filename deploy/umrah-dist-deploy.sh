#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-dist-deploy.sh — paste one line into AWS CloudShell (see the report).
#
# Ships ONE thing: the rebuilt frontend (deploy/artifacts/dist.tar.gz).
# No PHP files, no migration, no database dump — the backend is already live.
#
# What changed in this build (frontend only):
#  1. the guest booking form now calls the public route POST /api/bookings/guest
#     instead of the authenticated POST /api/bookings (which answered 401
#     Unauthenticated to every visitor, so no guest booking could ever be saved).
#     api.ts gained bookingApi.createGuest; bookingApi.create is untouched for
#     the admin side.
#  2. the Hijri date renders a single era marker (8 رجب 1448 هـ, not هـ هـ),
#     in the calendar chips and in the saved booking_date_hijri.
#  3. the site opens in Arabic when the visitor has no stored language choice;
#     an explicit choice is remembered and still wins.
#
# Server order: discover root -> backup dist -> unpack -> chown -> checks
# Any stop leaves the rollback line on screen.
#
# Dry run: DRY=1 bash umrah-dist-deploy.sh   (prints the plan, changes nothing)
# Writes nothing to ~/.bashrc, ~/.bash_profile, ~/.profile or any startup file.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
PIN="${PIN:-026007e}"   # artifact commit; override if you re-cut the build
REPO_SLUG="zaidrhs/Umrah-for-residents-and-visitors"
DRY="${DRY:-0}"
RAW="https://raw.githubusercontent.com/${REPO_SLUG}/${PIN}"
ASSET="index-C60FqKJ0.js"        # the bundle this build produced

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
tar -tzf "$TMP/dist.tar.gz" >/dev/null || { echo "FAILED: dist.tar.gz is not a valid archive"; exit 1; }
tar -tzf "$TMP/dist.tar.gz" | grep -qx "./assets/$ASSET" || { echo "FAILED: the archive does not contain assets/$ASSET"; exit 1; }
echo "   archive verified locally: carries assets/$ASSET"

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/dist.tar.gz" "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' ASSET='$ASSET' bash -s" <<'REMOTE'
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

== DRY RUN — nothing changed. It would run:

  backup:  sudo tar -czf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT .
  dist:    sudo tar -xzf /tmp/dist.tar.gz -C $ROOT
           sudo chown -R www-data:www-data $ROOT
  checks:  GET /                    -> 200 and references assets/$ASSET
           GET /assets/$ASSET       -> 200 and carries /bookings/guest
           GET /api/bookings        -> 401 (still gated)
           POST /api/bookings/guest -> 422 on an empty body (route alive)
  rollback: sudo tar -xzf $BACKUPS/dist-$STAMP.tar.gz -C $ROOT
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

if ! grep -q "assets/$ASSET" /tmp/idx.html; then
  echo "FAILED: / does not reference assets/$ASSET — the old build is still being served."
  echo "        Rollback: sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
  exit 1
fi
echo "   / references assets/$ASSET"

ACODE="$(curl -s -o /tmp/bundle.js -w '%{http_code}' "http://127.0.0.1/assets/$ASSET" || true)"
echo "   GET /assets/$ASSET -> $ACODE (must be 200)"
[ "$ACODE" = "200" ] || { echo "FAILED: the new bundle is not being served"; exit 1; }

HITS="$(grep -c 'bookings/guest' /tmp/bundle.js || true)"
HITS="${HITS:-0}"
echo "   served bundle carries /bookings/guest: $HITS occurrence(s)"
[ "$HITS" -ge 1 ] || { echo "FAILED: the served bundle does not call /bookings/guest"; exit 1; }

LANGHITS="$(grep -c 'umrah_guest_lang' /tmp/bundle.js || true)"
LANGHITS="${LANGHITS:-0}"
echo "   served bundle carries the language default: $LANGHITS occurrence(s)"
[ "$LANGHITS" -ge 1 ] || { echo "FAILED: the served bundle is not the one with the language fix"; exit 1; }

GATE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/bookings || true)"
echo "   GET /api/bookings (no token) -> $GATE (must be 401)"
[ "$GATE" = "401" ] || { echo "FAILED: admin reads not gated ($GATE)"; exit 1; }

GUEST="$(curl -s -o /tmp/guest.json -w '%{http_code}' -X POST http://127.0.0.1/api/bookings/guest \
  -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}' || true)"
echo "   POST /api/bookings/guest {}  -> $GUEST (must be 422)"
[ "$GUEST" = "422" ] || { echo "FAILED: guest booking route returned $GUEST instead of 422"; exit 1; }

rm -f /tmp/dist.tar.gz /tmp/idx.html /tmp/bundle.js /tmp/guest.json

echo
echo "SUCCESS: the guest-booking fix is live."
echo "Rollback:"
echo "  sudo tar -xzf '$BACKUPS/dist-$STAMP.tar.gz' -C '$ROOT'"
echo "  sudo chown -R www-data:www-data '$ROOT'"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  — guest booking saves via /api/bookings/guest, Arabic by default, single Hijri era."
echo "Admin: http://13.60.63.53/#admin  (unchanged build path for the dashboard)."
echo "Use http, not https: the site listens on port 80 with no certificate for the IP."
