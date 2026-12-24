#!/usr/bin/env bash
# umrah-handover-reset.sh — paste one line into AWS CloudShell.
#
# Clears the test data from the Umrah app database and creates one real
# account per role. Runs entirely on the server over SSH with the key that
# already lives in CloudShell (~/umrah-infrastructure/umrah-server-key.pem).
#
#   what it does, in order:
#     1. prints every row it is about to delete (users, bookings, child tables)
#     2. mysqldump to /var/www/umrah-app/backups/db-<stamp>.sql  (+ restore line)
#     3. deletes: bookings + every booking child table, permissions_log,
#        every user except admin@umrah.app, app_records rows in demo collections
#     4. creates/updates the four role accounts with pre-set password hashes
#     5. prints the after-counts. Passwords are NOT printed anywhere: they are
#        already saved in the Vault and match these hashes.
#   untouched: programs (60 offers), offers, site_settings, admin@umrah.app's
#              own password and role.
#
#   DRY=1 bash umrah-handover-reset.sh             -> prints the plan, changes nothing
#   KEEP_BOOKINGS=5 bash umrah-handover-reset.sh   -> leaves booking #5 in place
set -euo pipefail

HOST="${HOST:-ubuntu@13.60.63.53}"
WORK_DIR="${WORK_DIR:-$HOME/umrah-infrastructure}"
KEY="${KEY:-$WORK_DIR/umrah-server-key.pem}"
DRY="${DRY:-0}"
KEEP_BOOKINGS="${KEEP_BOOKINGS:-}"
STAMP="$(date +%Y%m%d-%H%M%S)"

[ -f "$KEY" ] || { echo "FAILED: SSH key not found at $KEY (set KEY=/path/to/key.pem)"; exit 1; }
chmod 400 "$KEY" 2>/dev/null || true

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

cat > "$TMP/reset.php" <<'PHP'
<?php
$dir = getenv('LARAVEL_DIR');
require $dir . '/vendor/autoload.php';
$app = require $dir . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$dry   = getenv('DRY') === '1';
$keepB = array_values(array_filter(array_map('intval', explode(',', (string) getenv('KEEP_BOOKINGS')))));
$keep  = 'admin@umrah.app';
$db    = \Illuminate\Support\Facades\DB::class;
$say   = function ($s) { echo $s . "\n"; };
$count = function ($t) use ($db) { return $db::table($t)->count(); };

$child  = ['booking_stages','price_modifications','guest_docs','ratings','whatsapp_logs','proxy_certificates','proxy_requests'];
$clear  = array_merge(['bookings'], $child, ['permissions_log']);

$say('== WHAT WILL BE DELETED');
$users = $db::table('users')->orderBy('id')->get(['id','name','email','role']);
$say('users total: ' . count($users) . '  (keeping only ' . $keep . ')');
$say('bookings kept: ' . ($keepB ? implode(', ', array_map(fn($i) => '#' . $i, $keepB)) : 'none'));
foreach ($users as $u) {
    $mark = $u->email === $keep ? 'KEEP ' : 'DEL  ';
    $say(sprintf('  %s#%d  %-28s %-18s %s', $mark, $u->id, $u->email, $u->role, $u->name));
}
foreach ($clear as $t) {
    $say(sprintf('  %-20s %d rows', $t, $count($t)));
}
$bookings = $db::table('bookings')->orderBy('id')->get(['id','guest_name','status','final_price']);
foreach ($bookings as $b) {
    $say(sprintf('    booking #%d  %-16s %-10s %s', $b->id, $b->guest_name, $b->status, $b->final_price));
}
$colls = $db::table('app_records')->select('collection', $db::raw('count(*) as n'))->groupBy('collection')->get();
$say('app_records collections: ' . (count($colls) ? '' : '(empty)'));
foreach ($colls as $c) { $say(sprintf('  %-20s %d rows', $c->collection, $c->n)); }
$say(sprintf('untouched: programs %d, offers %d, site_settings %d',
    $count('programs'), $count('offers'), $count('site_settings')));

if ($dry) { $say('== DRY RUN — nothing changed'); exit(0); }

$say('== DELETING');
foreach ($child as $t) {
    $q = $db::table($t);
    if ($keepB && \Illuminate\Support\Facades\Schema::hasColumn($t, 'booking_id')) { $q->whereNotIn('booking_id', $keepB); }
    $n = $q->delete();
    $say(sprintf('  %-20s deleted %d', $t, $n));
}
$q = $db::table('bookings');
if ($keepB) { $q->whereNotIn('id', $keepB); }
$say(sprintf('  %-20s deleted %d%s', 'bookings', $q->delete(), $keepB ? ' (kept #' . implode(', #', $keepB) . ')' : ''));
$say(sprintf('  %-20s deleted %d', 'permissions_log', $db::table('permissions_log')->delete()));
$keepColls = ['programs','offers','site_settings','delegates','proxy_performers'];
$gone = $db::table('app_records')->whereNotIn('collection', $keepColls)->delete();
$say(sprintf('  %-20s deleted %d', 'app_records', $gone));

$ids = $db::table('users')->where('email', '<>', $keep)->pluck('id')->all();
if ($ids) {
    $db::table('personal_access_tokens')->whereIn('tokenable_id', $ids)->delete();
    $db::table('users')->whereIn('id', $ids)->delete();
}
$say(sprintf('  %-20s deleted %d (kept %s)', 'users', count($ids), $keep));

$say('== ACCOUNTS');
$accounts = [
  ['name'=>'مدير إدارة الحجوزات','email'=>'bookings@umrah.app','role'=>'bookings_manager','hash'=>'$2b$12$GjLf/sH5d.oAIC7Mp.IBXuAZeDBY1TbzpSKJZPAhtxLpUxKyOT2MK'],
  ['name'=>'مندوب الفندق','email'=>'delegate@umrah.app','role'=>'delegate','hash'=>'$2b$12$UH3A0IriU6Zq7.GOLR7WZuuxkh7bw8HcLAJNJ8Aksn1PIWHM7T8ga'],
  ['name'=>'المحاسب','email'=>'accountant@umrah.app','role'=>'accountant','hash'=>'$2b$12$O3cDrJj6RUYOae1Mgy1CWeNe5khsMm.7tHU//rkfPmrleVpoKHujq'],
  ['name'=>'مشاهد','email'=>'viewer@umrah.app','role'=>'viewer','hash'=>'$2b$12$gvZYGMfn1GGNvuOsQdqHA.eO5LgqLz6ViHLgYkOs2IFeb5G.NRuRS']
];
foreach ($accounts as $a) {
    $row = $db::table('users')->where('email', $a['email'])->first();
    $now = now();
    if ($row) {
        $db::table('users')->where('id', $row->id)
            ->update(['name' => $a['name'], 'role' => $a['role'], 'password' => $a['hash'], 'updated_at' => $now]);
        $say(sprintf('  updated  %-22s %-16s %s', $a['email'], $a['role'], $a['name']));
    } else {
        $db::table('users')->insert([
            'name' => $a['name'], 'email' => $a['email'], 'password' => $a['hash'],
            'role' => $a['role'], 'email_verified_at' => $now,
            'created_at' => $now, 'updated_at' => $now,
        ]);
        $say(sprintf('  created  %-22s %-16s %s', $a['email'], $a['role'], $a['name']));
    }
}

$say('== AFTER');
$say('users:');
foreach ($db::table('users')->orderBy('id')->get(['id','email','role','name']) as $u) {
    $say(sprintf('  #%d  %-28s %-18s %s', $u->id, $u->email, $u->role, $u->name));
}
foreach ($clear as $t) { $say(sprintf('  %-20s %d rows', $t, $count($t))); }
$say(sprintf('programs %d, offers %d (unchanged)', $count('programs'), $count('offers')));
PHP

echo "== copying the script to the server"
scp -q -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" \
  "$TMP/reset.php" "$HOST:/tmp/umrah-handover-reset.php" \
  || { echo "FAILED: could not copy to the server"; exit 1; }

echo "== running on the server"
ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -i "$KEY" "$HOST" \
  "DRY='$DRY' KEEP_BOOKINGS='$KEEP_BOOKINGS' STAMP='$STAMP' bash -s" <<'REMOTE'
set -euo pipefail
LARAVEL_DIR="$(find /var/www -maxdepth 4 -name artisan -not -path '*/vendor/*' 2>/dev/null | head -1 | xargs -r dirname || true)"
[ -n "$LARAVEL_DIR" ] || { echo "FAILED: could not find laravel_app under /var/www"; exit 1; }
[ -f "$LARAVEL_DIR/.env" ] || { echo "FAILED: $LARAVEL_DIR/.env not found"; exit 1; }
BACKUPS="/var/www/umrah-app/backups"
sudo mkdir -p "$BACKUPS"

if [ "${DRY}" != "1" ]; then
  DB_NAME="$(sudo grep -E '^DB_DATABASE=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"
  DB_USER="$(sudo grep -E '^DB_USERNAME=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"
  DB_PASS="$(sudo grep -E '^DB_PASSWORD=' "$LARAVEL_DIR/.env" | cut -d= -f2- | tr -d '"' | tr -d "'")"

  echo "== mysqldump $DB_NAME -> $BACKUPS/db-$STAMP.sql"
  sudo mysqldump -u"$DB_USER" -p"$DB_PASS" --single-transaction "$DB_NAME" > "$BACKUPS/db-$STAMP.sql"
  sudo chmod 600 "$BACKUPS/db-$STAMP.sql"
  echo "   $(sudo du -h "$BACKUPS/db-$STAMP.sql" | cut -f1)"
  echo "   restore: sudo mysql -u$DB_USER -p $DB_NAME < $BACKUPS/db-$STAMP.sql"
fi

sudo -u www-data env LARAVEL_DIR="$LARAVEL_DIR" DRY="$DRY" KEEP_BOOKINGS="$KEEP_BOOKINGS" php /tmp/umrah-handover-reset.php
sudo rm -f /tmp/umrah-handover-reset.php
REMOTE
