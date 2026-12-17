#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# umrah-merge-deploy.sh — paste this whole file into AWS CloudShell.
#
# Deploys the merged app (new guest page + admin dashboard) to 13.60.63.53.
# It DISCOVERS the paths from the server instead of assuming them:
#   ROOT       the directory nginx serves, parsed from nginx -T (semicolon/quotes stripped)
#   REACT_DIR  the Vite project = dirname(ROOT), must contain package.json
#   REPO_ROOT  the git checkout = dirname(REACT_DIR), must contain .git
#   LARAVEL    found by searching for artisan under REPO_ROOT
# It prints everything it found before touching anything.
#
# Safe to run twice. Writes nothing to ~/.bashrc, ~/.bash_profile, ~/.profile
# or any other shell startup file.
#
# Dry run (changes nothing, prints the discovered paths and every command):
#   DRY=1 bash umrah-merge-deploy.sh
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
BRANCH="${BRANCH:-main}"
DRY="${DRY:-0}"

echo "== branch: $BRANCH   dry run: $DRY"
[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
    "BRANCH='$BRANCH' DRY='$DRY' bash -s" <<'REMOTE'
set -euo pipefail

BACKUPS_HINT="/var/www/umrah-app/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"

# ---------- 1. discover the nginx root ----------
echo "== reading nginx configuration"
CANDIDATES="$(sudo nginx -T 2>/dev/null \
  | awk '/^[[:space:]]*root[[:space:]]/ {print $2}' \
  | sed 's/;$//' | tr -d '"' | tr -d "'" | sort -u)"
[ -n "$CANDIDATES" ] || { echo "FAILED: no root directive found in nginx -T"; exit 1; }
echo "   root directives found:"
printf '     %s\n' $CANDIDATES

ROOT=""
for c in $CANDIDATES; do
  if [ -d "$c" ] && [ -f "$c/index.html" ]; then ROOT="$c"; break; fi
done
if [ -z "$ROOT" ]; then
  for c in $CANDIDATES; do [ -d "$c" ] && ROOT="$c" && break; done
fi
[ -n "$ROOT" ] || { echo "FAILED: none of the root directives exists on disk"; exit 1; }

REACT_DIR="$(dirname "$ROOT")"
REPO_ROOT="$(dirname "$REACT_DIR")"

# if package.json is not next to the served dist, search for the Vite project
if [ ! -f "$REACT_DIR/package.json" ]; then
  echo "   no package.json in $REACT_DIR — searching under $REPO_ROOT"
  FOUND="$(find "$REPO_ROOT" -maxdepth 3 -name package.json -not -path '*/node_modules/*' 2>/dev/null | head -1 || true)"
  if [ -n "$FOUND" ]; then REACT_DIR="$(dirname "$FOUND")"; REPO_ROOT="$(dirname "$REACT_DIR")"; fi
fi

LARAVEL="$(find "$REPO_ROOT" -maxdepth 3 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 || true)"
[ -n "$LARAVEL" ] || LARAVEL="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 || true)"
LARAVEL_DIR=""; [ -n "$LARAVEL" ] && LARAVEL_DIR="$(dirname "$LARAVEL")"

echo "   ROOT        = $ROOT"
echo "   REACT_DIR   = $REACT_DIR   (package.json: $([ -f "$REACT_DIR/package.json" ] && echo yes || echo NO))"
echo "   REPO_ROOT   = $REPO_ROOT   (.git: $([ -d "$REPO_ROOT/.git" ] && echo yes || echo NO))"
echo "   LARAVEL_DIR = ${LARAVEL_DIR:-not found}"

[ -f "$REACT_DIR/package.json" ] || { echo "FAILED: no package.json in $REACT_DIR — cannot build. Send me this output."; exit 1; }
[ -d "$REPO_ROOT/.git" ] || echo "   note: $REPO_ROOT is not a git checkout — the pull step will be skipped"
[ -d "$ROOT" ] || { echo "FAILED: $ROOT is not a directory"; exit 1; }

# ---------- 2. dry run stops here ----------
if [ "$DRY" = "1" ]; then
  cat <<PLAN

== DRY RUN — nothing was changed. It would run:

  backup:   tar -czf $BACKUPS_HINT/dist-$STAMP.tar.gz -C $ROOT .
  git:      sudo git config --global --add safe.directory $REPO_ROOT   (root only, exact path)
  pull:     cd $REPO_ROOT && git fetch --all --prune && git checkout $BRANCH && git pull --ff-only origin $BRANCH
  guard:    stop if git status --porcelain --untracked-files=no is not empty
  build:    cd $REACT_DIR && npm ci && npm run build     (build script: $(sed -n 's/.*"build": *"\([^"]*\)".*/\1/p' "$REACT_DIR/package.json" | head -1))
  caches:   ${LARAVEL_DIR:-<no artisan found>} — php artisan route:clear / config:clear / optimize:clear as www-data
  swap:     cp $REACT_DIR/dist/* -> $ROOT   (skipped if they are the same directory), chown www-data
  checks:   GET / -> 200, GET /api/bookings -> 401, POST /api/bookings/guest (empty) -> 422
  rollback: sudo tar -xzf $BACKUPS_HINT/dist-$STAMP.tar.gz -C $ROOT && sudo chown -R www-data:www-data $ROOT

Re-run without DRY=1 to do it.
PLAN
  exit 0
fi

# ---------- 3. backup first, rollback printed before any change ----------
sudo mkdir -p "$BACKUPS_HINT"
sudo tar -czf "$BACKUPS_HINT/dist-$STAMP.tar.gz" -C "$ROOT" .
echo "   backup: $BACKUPS_HINT/dist-$STAMP.tar.gz"
echo "   ROLLBACK ANY TIME: sudo tar -xzf '$BACKUPS_HINT/dist-$STAMP.tar.gz' -C '$ROOT' && sudo chown -R www-data:www-data '$ROOT'"

# ---------- 4. pull ----------
if [ -d "$REPO_ROOT/.git" ]; then
  echo "== pulling $BRANCH in $REPO_ROOT"

  # git run under sudo sees the repo as foreign-owned. Allow exactly this path, for root only.
  sudo git config --global --add safe.directory "$REPO_ROOT"
  if [ -d "$REACT_DIR/.git" ] && [ "$REACT_DIR" != "$REPO_ROOT" ]; then
    sudo git config --global --add safe.directory "$REACT_DIR"
  fi
  if ! sudo git -C "$REPO_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "FAILED: git still refuses to operate on $REPO_ROOT (dubious ownership?). Nothing was built or swapped."
    echo "        Check: sudo git -C '$REPO_ROOT' rev-parse --is-inside-work-tree"
    exit 1
  fi
  echo "   safe.directory set for: $REPO_ROOT"

  cd "$REPO_ROOT"
  sudo git fetch --all --prune
  sudo git checkout "$BRANCH"
  sudo git pull --ff-only origin "$BRANCH"
  echo "   HEAD: $(sudo git log --oneline -1)"

  # Never build over his own edits. Tracked changes only: our build output is untracked.
  DIRTY="$(sudo git status --porcelain --untracked-files=no || true)"
  if [ -n "$DIRTY" ]; then
    echo "FAILED: $REPO_ROOT has local modifications to tracked files — stopping before the build."
    printf '%s\n' "$DIRTY" | head -20
    echo "        Nothing was built or swapped. Commit, stash or discard those edits, then run again."
    exit 1
  fi
  echo "   working tree clean (tracked files)"
fi

# ---------- 5. build with the project's own toolchain ----------
echo "== building in $REACT_DIR"
cd "$REACT_DIR"
[ -f .env.production ] || echo "VITE_API_URL=/api" | sudo tee .env.production >/dev/null
sudo npm ci --no-audit --no-fund 2>&1 | tail -3

# When the served directory IS the build output, build into a staging folder first so the
# live site is never empty while Vite clears dist.
BUILD_DIR="$REACT_DIR/dist"
if [ "$(cd "$ROOT" && pwd)" = "$(cd "$REACT_DIR/dist" && pwd)" ]; then
  BUILD_DIR="$REACT_DIR/dist.build"
  sudo rm -rf "$BUILD_DIR"
  echo "   served directory is the build output — building into $BUILD_DIR first"
  sudo npm run build -- --outDir "$BUILD_DIR" --emptyOutDir 2>&1 | tail -12
else
  sudo npm run build 2>&1 | tail -12
fi
[ -f "$BUILD_DIR/index.html" ] || { echo "FAILED: build produced no index.html — run the ROLLBACK line above"; exit 1; }

# build artifacts were created by root; give them back so the next pull/build does not fail
OWNER="$(stat -c '%U:%G' "$REPO_ROOT" 2>/dev/null || echo 'www-data:www-data')"
echo "   returning build artifacts to $OWNER"
sudo chown -R "$OWNER" "$REACT_DIR/node_modules" "$BUILD_DIR" 2>/dev/null || true
[ -f "$REACT_DIR/.env.production" ] && sudo chown "$OWNER" "$REACT_DIR/.env.production" 2>/dev/null || true

# ---------- 6. Laravel caches, only if artisan exists ----------
if [ -n "$LARAVEL_DIR" ]; then
  echo "== clearing Laravel caches in $LARAVEL_DIR (a cached route table would hide the new route)"
  cd "$LARAVEL_DIR"
  sudo -u www-data php artisan route:clear 2>&1 | tail -1
  sudo -u www-data php artisan config:clear 2>&1 | tail -1
  sudo -u www-data php artisan optimize:clear 2>&1 | tail -2
  echo "   booking routes as the server sees them:"
  sudo -u www-data php artisan route:list 2>/dev/null | grep -i bookings || echo "   (none listed — the 422 check below will catch it)"
else
  echo "== no artisan found — skipping cache clears (the 422 check below still proves the route)"
fi

# ---------- 7. swap ----------
echo "== swapping the build into $ROOT"
sudo find "$BUILD_DIR" -mindepth 1 -maxdepth 1 -exec cp -a {} "$ROOT"/ \;
echo "   copied $BUILD_DIR/* -> $ROOT"
sudo chown -R www-data:www-data "$ROOT"

# ---------- 8. smoke checks ----------
echo "== smoke checks"
WANT="$(md5sum "$BUILD_DIR/index.html" | cut -d' ' -f1)"
GOT="$(curl -s http://127.0.0.1/ | md5sum | cut -d' ' -f1)"
echo "   / build md5: want $WANT / got $GOT"
[ "$WANT" = "$GOT" ] || { echo "FAILED: / is not serving the new build — run the ROLLBACK line above"; exit 1; }

CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/ || true)"
echo "   GET /                          -> $CODE (must be 200)"
[ "$CODE" = "200" ] || { echo "FAILED: / returned $CODE — run the ROLLBACK line above"; exit 1; }

GATE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1/api/bookings || true)"
echo "   GET /api/bookings (no token)   -> $GATE (must be 401)"
[ "$GATE" = "401" ] || { echo "FAILED: admin reads are not gated ($GATE). Run the ROLLBACK line above"; exit 1; }

GUEST="$(curl -s -o /tmp/guest.json -w '%{http_code}' -X POST http://127.0.0.1/api/bookings/guest \
        -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}' || true)"
echo "   POST /api/bookings/guest {}    -> $GUEST (must be 422)"
[ "$GUEST" = "422" ] || { echo "FAILED: guest booking route returned $GUEST instead of 422 — the guest form could not save. Run the ROLLBACK line above"; exit 1; }

echo
echo "SUCCESS: merged build is live, admin reads still gated, guest route validates."
echo "Rollback: sudo tar -xzf '$BACKUPS_HINT/dist-$STAMP.tar.gz' -C '$ROOT' && sudo chown -R www-data:www-data '$ROOT'"
REMOTE

echo
echo "──────────────────────────────────────────────────────────────"
echo "http://13.60.63.53/  — new guest page; admin via the \"لوحة الإدارة\" button at the bottom."
echo "Use http, not https: the site listens on port 80 with no certificate for the IP."
