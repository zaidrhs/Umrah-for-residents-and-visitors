<?php
/* Read-only check helper used by the deploy scripts.
   usage: php dbcheck.php columns|grants /path/to/.env
   Prints the two new columns, the migrations row, or the DB user's grants.
   No framework, no tinker: plain PDO so it works even when artisan does not. */
$mode = $argv[1] ?? 'columns';
$envFile = $argv[2] ?? '';
$env = [];
foreach (@file($envFile) ?: [] as $line) {
    if (preg_match('/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/', $line, $m)) {
        $env[$m[1]] = trim($m[2], " \t\n\r\0\x0B\"'");
    }
}
$dsn = 'mysql:host=' . ($env['DB_HOST'] ?? '127.0.0.1') . ';port=' . ($env['DB_PORT'] ?? '3306')
     . ';dbname=' . ($env['DB_DATABASE'] ?? '');
try {
    $pdo = new PDO($dsn, $env['DB_USERNAME'] ?? '', $env['DB_PASSWORD'] ?? '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (Throwable $e) {
    echo 'DB CONNECT FAILED: ' . $e->getMessage() . PHP_EOL;
    exit(2);
}
if ($mode === 'grants') {
    foreach ($pdo->query('SHOW GRANTS FOR CURRENT_USER()') as $row) { echo $row[0] . PHP_EOL; }
    exit(0);
}
foreach (['is_featured', 'sort_order'] as $col) {
    $q = $pdo->prepare('SHOW COLUMNS FROM programs LIKE ?');
    $q->execute([$col]);
    echo $col . ': ' . ($q->fetch() ? 'present' : 'MISSING') . PHP_EOL;
}
$row = $pdo->query("SELECT migration FROM migrations WHERE migration LIKE '2026_12_17_000001%'")->fetch();
echo 'migrations row: ' . ($row ? $row[0] : '(none)') . PHP_EOL;
