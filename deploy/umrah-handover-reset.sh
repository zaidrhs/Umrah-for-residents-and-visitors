#!/usr/bin/env bash
# umrah-handover-reset.sh — paste one line into AWS CloudShell.
#
# Clears ONLY named test data from the Umrah app database and creates one real
# account per role. Nothing is deleted by pattern: every row it removes is
# named by id or email in an allowlist below, and the dry run prints each one.
#
#   DRY=1 bash umrah-handover-reset.sh     -> prints every row it would touch, changes nothing
#   VERIFY=1 bash umrah-handover-reset.sh  -> takes the dump, proves it restores into a scratch
#                                             database, prints the row counts, then stops
#   bash umrah-handover-reset.sh           -> dump + restore proof, then does the reset
#
# Account passwords are NOT in this file and never were. It reads a credentials
# file (email, name, role, bcrypt hash) from CREDS_FILE, default
# /tmp/umrah-creds.json, which you copy over next to this script. The passwords
# themselves live only in the Vault.
#
# Allowlists (override with env vars):
#   TEST_BOOKINGS  booking ids that are test rows            default 1,2,3,4
#   TEST_USERS     user emails that are test accounts        default qa-check@umrah.app
#   TEST_LOG_IDS   permissions_log ids from the QA session   default 1,2,3,4,5,6
# Everything else is kept: booking #5, its owner, the 60 programs, offers,
# site settings, and admin@umrah.app.
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
DRY="${DRY:-0}"
VERIFY="${VERIFY:-0}"
CREDS_FILE="${CREDS_FILE:-/tmp/umrah-creds.json}"
TEST_BOOKINGS="${TEST_BOOKINGS:-1,2,3,4}"
TEST_USERS="${TEST_USERS:-qa-check@umrah.app}"
TEST_LOG_IDS="${TEST_LOG_IDS:-1,2,3,4,5,6}"
BACKUPS="${BACKUPS:-/root/umrah-backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"

case "$BACKUPS" in
  /var/www/*|/var/www) echo "FAILED: BACKUPS=$BACKUPS is inside the web tree"; exit 1 ;;
esac

[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
[ -f "$CREDS_FILE" ] || { echo "FAILED: credentials file not found at $CREDS_FILE"; echo "         copy umrah-creds.json there first, or set CREDS_FILE=/path/to/umrah-creds.json"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

cat > "$TMP/reset.php" <<'PHP'
<?php
$dir = getenv('LARAVEL_DIR');
require $dir . '/vendor/autoload.php';
$app = require $dir . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$DB     = \Illuminate\Support\Facades\DB::class;
$Schema = \Illuminate\Support\Facades\Schema::class;
$dry    = getenv('DRY') === '1';
$say    = function ($s) { echo $s . "\n"; };
$split  = function ($s) { return array_values(array_filter(array_map('trim', preg_split('/[\s,]+/', (string) $s)))); };

$testBookings = array_map('intval', $split(getenv('TEST_BOOKINGS')));
$testLogs     = array_map('intval', $split(getenv('TEST_LOG_IDS')));
$testUsers    = array_map('strtolower', $split(getenv('TEST_USERS')));
$credsFile    = (string) getenv('CREDS_FILE');

$say('== PLAN   dry run: ' . ($dry ? 'YES - nothing will change' : 'no - this will delete'));
$say('   bookings to delete:        ' . ($testBookings ? '#' . implode(', #', $testBookings) : 'none'));
$say('   user accounts to delete:   ' . ($testUsers ? implode(', ', $testUsers) : 'none'));
$say('   permissions_log ids:       ' . ($testLogs ? implode(', ', $testLogs) : 'none'));

$keptOwners = [];
if ($testBookings) {
    $keptOwners = $DB::table('bookings')->whereNotIn('id', $testBookings)
        ->whereNotNull('user_id')->pluck('user_id')->map(fn ($v) => (int) $v)->all();
}

$say('');
$say('-- bookings');
foreach ($DB::table('bookings')->orderBy('id')->get(['id','guest_name','status','final_price','user_id','created_at']) as $b) {
    $del = in_array((int) $b->id, $testBookings, true);
    $say(sprintf('   %s  #%-3d %-20s %-9s %9s  user_id=%-4s %s',
        $del ? 'DELETE' : 'keep  ', $b->id, mb_substr((string) $b->guest_name, 0, 20),
        (string) $b->status, (string) $b->final_price,
        $b->user_id === null ? '-' : (string) $b->user_id, substr((string) $b->created_at, 0, 10)));
}

$say('');
$say('-- users');
foreach ($DB::table('users')->orderBy('id')->get(['id','email','role','name','created_at']) as $u) {
    $del = in_array(strtolower((string) $u->email), $testUsers, true);
    if ($del && in_array((int) $u->id, $keptOwners, true)) { $del = false; }
    $say(sprintf('   %s  #%-3d %-28s %-16s %-26s %s',
        $del ? 'DELETE' : 'keep  ', $u->id, $u->email, (string) $u->role,
        mb_substr((string) $u->name, 0, 26), substr((string) $u->created_at, 0, 10)));
}

$say('');
$say('-- booking child tables (rows linked to the deleted bookings)');
foreach (['booking_stages','price_modifications','guest_docs','ratings','whatsapp_logs','proxy_certificates','proxy_requests'] as $t) {
    $linked = 0;
    if ($testBookings && $Schema::hasColumn($t, 'booking_id')) {
        $linked = $DB::table($t)->whereIn('booking_id', $testBookings)->count();
    }
    $say(sprintf('   %-20s %3d linked  (table holds %d)', $t, $linked, $DB::table($t)->count()));
}

$say('');
$say('-- permissions_log');
foreach ($DB::table('permissions_log')->orderBy('id')->get(['id','admin_name','admin_role','action','created_at']) as $r) {
    $del = in_array((int) $r->id, $testLogs, true);
    $say(sprintf('   %s  #%-3d %-12s %-14s %-18s %s',
        $del ? 'DELETE' : 'keep  ', $r->id, mb_substr((string) $r->admin_name, 0, 12),
        (string) $r->admin_role, mb_substr((string) $r->action, 0, 18), substr((string) $r->created_at, 0, 16)));
}

$say('');
$say('-- app_records (nothing is deleted here; listed so you can see it is empty)');
$colls = $DB::table('app_records')->select('collection', $DB::raw('count(*) as n'))->groupBy('collection')->get();
if (!count($colls)) { $say('   (no rows at all)'); }
foreach ($colls as $c) { $say(sprintf('   %-20s %d rows', $c->collection, $c->n)); }

$say('');
$say('-- untouched');
$say(sprintf('   programs %d, offers %d, site_settings %d, delegates %d, proxy_performers %d',
    $DB::table('programs')->count(), $DB::table('offers')->count(), $DB::table('site_settings')->count(),
    $DB::table('delegates')->count(), $DB::table('proxy_performers')->count()));

if ($dry) { $say(''); $say('== DRY RUN - nothing was changed.'); exit(0); }

$say('');
$say('== DELETING');
if ($testBookings) {
    foreach (['booking_stages','price_modifications','guest_docs','ratings','whatsapp_logs','proxy_certificates','proxy_requests'] as $t) {
        if (!$Schema::hasColumn($t, 'booking_id')) { continue; }
        $n = $DB::table($t)->whereIn('booking_id', $testBookings)->delete();
        $say(sprintf('   %-20s deleted %d', $t, $n));
    }
    $say(sprintf('   %-20s deleted %d', 'bookings', $DB::table('bookings')->whereIn('id', $testBookings)->delete()));
}
if ($testLogs) {
    $say(sprintf('   %-20s deleted %d', 'permissions_log', $DB::table('permissions_log')->whereIn('id', $testLogs)->delete()));
}
if ($testUsers) {
    $ids = $DB::table('users')->whereIn('email', $testUsers)->pluck('id')->map(fn ($v) => (int) $v)->all();
    $ids = array_values(array_diff($ids, $keptOwners));
    if ($ids) {
        $DB::table('personal_access_tokens')->whereIn('tokenable_id', $ids)->delete();
        $DB::table('users')->whereIn('id', $ids)->delete();
    }
    $say(sprintf('   %-20s deleted %d', 'users', count($ids)));
}

$say('');
$say('== ACCOUNTS');
if (!is_file($credsFile)) { $say('   FAILED: credentials file not found: ' . $credsFile); exit(1); }
$creds = json_decode((string) file_get_contents($credsFile), true);
if (!is_array($creds) || !count($creds)) { $say('   FAILED: credentials file is not a JSON list'); exit(1); }
$allowed = ['super_admin','bookings_manager','delegate','accountant','viewer'];
$clean = [];
foreach ($creds as $c) {
    $email = strtolower(trim((string) ($c['email'] ?? '')));
    $name  = trim((string) ($c['name'] ?? ''));
    $role  = (string) ($c['role'] ?? '');
    $hash  = (string) ($c['hash'] ?? '');
    if ($email === '' || $name === '' || !in_array($role, $allowed, true)
        || !preg_match('/^\$2[aby]\$[0-9]{2}\$[.\/A-Za-z0-9]{53}$/', $hash)) {
        $say('   FAILED: bad credentials entry for ' . ($email !== '' ? $email : '(no email)'));
        exit(1);
    }
    $clean[] = compact('email', 'name', 'role', 'hash');
}
foreach ($clean as $a) {
    $row = $DB::table('users')->where('email', $a['email'])->first();
    $now = now();
    if ($row) {
        $DB::table('users')->where('id', $row->id)
            ->update(['name' => $a['name'], 'role' => $a['role'], 'password' => $a['hash'], 'updated_at' => $now]);
        $say(sprintf('   updated  %-24s %-16s %s', $a['email'], $a['role'], $a['name']));
    } else {
        $DB::table('users')->insert([
            'name' => $a['name'], 'email' => $a['email'], 'password' => $a['hash'],
            'role' => $a['role'], 'email_verified_at' => $now,
            'created_at' => $now, 'updated_at' => $now,
        ]);
        $say(sprintf('   created  %-24s %-16s %s', $a['email'], $a['role'], $a['name']));
    }
}

$say('');
$say('== AFTER');
foreach ($DB::table('users')->orderBy('id')->get(['id','email','role','name']) as $u) {
    $say(sprintf('   #%-3d %-28s %-16s %s', $u->id, $u->email, (string) $u->role, $u->name));
}
$say(sprintf('   bookings left: %d   programs: %d   offers: %d',
    $DB::table('bookings')->count(), $DB::table('programs')->count(), $DB::table('offers')->count()));
PHP

echo "== copying to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/reset.php" "$CREDS_FILE" "$HOST:/tmp/" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

echo "== running on the server"
ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' VERIFY='$VERIFY' STAMP='$STAMP' BACKUPS='$BACKUPS' TEST_BOOKINGS='$TEST_BOOKINGS' TEST_USERS='$TEST_USERS' TEST_LOG_IDS='$TEST_LOG_IDS' bash -s" <<'REMOTE'
set -euo pipefail
LARAVEL_DIR="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 | xargs -r dirname || true)"
[ -n "$LARAVEL_DIR" ] || { echo "FAILED: could not find laravel_app under /var/www"; exit 1; }
[ -f "$LARAVEL_DIR/.env" ] || { echo "FAILED: $LARAVEL_DIR/.env not found"; exit 1; }
WEBROOT="$( (sudo nginx -T 2>/dev/null || true) | awk '/^[[:space:]]*root[[:space:]]/ {print $2}' | sed 's/;$//' | tr -d '"' | tr -d "'" | sort -u | tr '\n' ' ')"
echo "   LARAVEL_DIR = $LARAVEL_DIR"
echo "   web roots   = $WEBROOT"
case "$BACKUPS" in
  /var/www/*|/var/www) echo "FAILED: BACKUPS=$BACKUPS is inside the web tree"; exit 1 ;;
esac

CREDS="$(basename "$CREDS_FILE")"
if [ "${DRY}" != "1" ]; then
  sudo mkdir -p "$BACKUPS"; sudo chmod 700 "$BACKUPS"
  DB_NAME="$(sudo grep -E '^DB_DATABASE=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"
  DB_USER="$(sudo grep -E '^DB_USERNAME=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"
  DB_PASS="$(sudo grep -E '^DB_PASSWORD=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"
  CNF="$BACKUPS/my-$STAMP.cnf"
  sudo env DB_USER="$DB_USER" DB_PASS="$DB_PASS" CNF="$CNF" bash -c 'umask 077; printf "[client]\nuser=%s\npassword=%s\n" "$DB_USER" "$DB_PASS" > "$CNF"'
  DUMP="$BACKUPS/db-$STAMP.sql"
  echo "== mysqldump $DB_NAME -> $DUMP"
  sudo mysqldump --defaults-extra-file="$CNF" --single-transaction --routines --triggers "$DB_NAME" | sudo tee "$DUMP" > /dev/null
  sudo chmod 600 "$DUMP"
  TABLES="$(sudo grep -c '^CREATE TABLE' "$DUMP" || true)"
  sudo grep -q 'CREATE TABLE `users`' "$DUMP" || { echo "FAILED: dump has no users table - stopping"; exit 1; }
  sudo grep -q 'CREATE TABLE `bookings`' "$DUMP" || { echo "FAILED: dump has no bookings table - stopping"; exit 1; }
  [ "${TABLES:-0}" -ge 5 ] || { echo "FAILED: only $TABLES tables in the dump - stopping"; exit 1; }
  echo "   verified: $TABLES tables, $(sudo du -h "$DUMP" | cut -f1), root-only, outside the web tree"
  echo "   RESTORE IF NEEDED:"
  echo "     sudo mysql --defaults-extra-file=$CNF $DB_NAME < $DUMP"

  SCRATCH="umrah_restore_check_$(echo "$STAMP" | tr -d '-')"
  cat > /tmp/umrah-restore-proof.sh <<'EOS'
#!/usr/bin/env bash
set -euo pipefail
CNF="$1"; DUMP="$2"; SCRATCH="$3"; LIVE="$4"
if mysql -N -B -e "SELECT 1" >/dev/null 2>&1; then MYSQL="mysql"; else MYSQL="mysql --defaults-extra-file=$CNF"; fi
$MYSQL -e "DROP DATABASE IF EXISTS \`$SCRATCH\`; CREATE DATABASE \`$SCRATCH\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
$MYSQL "$SCRATCH" < "$DUMP"
rc=0
for t in users bookings programs; do
  a="$($MYSQL -N -B -e "SELECT COUNT(*) FROM \`$LIVE\`.\`$t\`")"
  b="$($MYSQL -N -B -e "SELECT COUNT(*) FROM \`$SCRATCH\`.\`$t\`")"
  echo "   $t: live=$a restored=$b"
  [ "$a" = "$b" ] || { echo "   FAILED: $t counts differ"; rc=1; }
done
$MYSQL -e "DROP DATABASE IF EXISTS \`$SCRATCH\`;"
[ "$rc" = "0" ] && echo "   restore proof PASSED - scratch database $SCRATCH dropped"
exit "$rc"
EOS
  echo "== restore proof: importing the dump into a scratch database"
  sudo bash /tmp/umrah-restore-proof.sh "$CNF" "$DUMP" "$SCRATCH" "$DB_NAME" \
    || { echo "FAILED: the dump did not restore cleanly - stopping before any delete"; sudo rm -f /tmp/umrah-restore-proof.sh; exit 1; }
  sudo rm -f /tmp/umrah-restore-proof.sh

  if [ "${VERIFY:-0}" = "1" ]; then
    echo "== VERIFY ONLY - dump and restore proof done, nothing was changed. The plan below is what a real run would do:"
    sudo chmod 644 "/tmp/$CREDS"
    sudo -u www-data env LARAVEL_DIR="$LARAVEL_DIR" DRY=1 CREDS_FILE="/tmp/$CREDS" \
      TEST_BOOKINGS="$TEST_BOOKINGS" TEST_USERS="$TEST_USERS" TEST_LOG_IDS="$TEST_LOG_IDS" \
      php /tmp/umrah-handover-reset.php
    sudo rm -f /tmp/umrah-handover-reset.php "/tmp/$CREDS"
    exit 0
  fi
fi

sudo chmod 644 "/tmp/$CREDS"
sudo -u www-data env LARAVEL_DIR="$LARAVEL_DIR" DRY="$DRY" CREDS_FILE="/tmp/$CREDS" \
  TEST_BOOKINGS="$TEST_BOOKINGS" TEST_USERS="$TEST_USERS" TEST_LOG_IDS="$TEST_LOG_IDS" \
  php /tmp/umrah-handover-reset.php
sudo rm -f /tmp/umrah-handover-reset.php "/tmp/$CREDS"
REMOTE
