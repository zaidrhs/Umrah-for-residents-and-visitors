#!/usr/bin/env bash
set -euo pipefail

APP_NAME="umrah-app"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="/var/www/${APP_NAME}"
DOMAIN="${DOMAIN:-_}"

if [[ $EUID -ne 0 ]]; then
  echo "شغّل السكربت كـ root: sudo ./setup-server.sh"
  exit 1
fi

echo "تثبيت الحزم الأساسية..."
apt-get update
apt-get install -y curl wget git unzip ca-certificates gnupg mariadb-server nginx

if ! command -v php >/dev/null 2>&1; then
  apt-get install -y software-properties-common
  add-apt-repository -y ppa:ondrej/php >/dev/null 2>&1 || true
  apt-get update
  apt-get install -y php8.2 php8.2-cli php8.2-fpm php8.2-mysql php8.2-mbstring \
    php8.2-xml php8.2-curl php8.2-zip php8.2-bcmath
fi

if ! command -v composer >/dev/null 2>&1; then
  curl -fsSL https://getcomposer.org/installer -o /tmp/composer-install.php
  php /tmp/composer-install.php --install-dir=/usr/local/bin --filename=composer
fi

if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

systemctl enable --now mariadb nginx php8.2-fpm

read -rp "اسم قاعدة البيانات [umrah_app]: " DB_DATABASE
DB_DATABASE="${DB_DATABASE:-umrah_app}"
read -rp "اسم مستخدم قاعدة البيانات [umrah_app]: " DB_USERNAME
DB_USERNAME="${DB_USERNAME:-umrah_app}"
read -rsp "كلمة مرور قاعدة البيانات: " DB_PASSWORD
echo

mysql -uroot <<SQL
CREATE DATABASE IF NOT EXISTS \`${DB_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USERNAME}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USERNAME}'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON \`${DB_DATABASE}\`.* TO '${DB_USERNAME}'@'localhost';
FLUSH PRIVILEGES;
SQL

mkdir -p "$APP_DIR"
cp -a "$SCRIPT_DIR/laravel_app/." "$APP_DIR/"
mkdir -p "$APP_DIR/frontend"
cp -a "$SCRIPT_DIR/.react_app/." "$APP_DIR/frontend/"

cd "$APP_DIR"
composer install --no-dev --prefer-dist --optimize-autoloader

if [[ ! -f .env ]]; then
  cp .env.example .env
fi
php artisan key:generate --force

sed -i "s/^APP_ENV=.*/APP_ENV=production/" .env
sed -i "s/^APP_DEBUG=.*/APP_DEBUG=false/" .env
sed -i "s/^APP_URL=.*/APP_URL=http:\/\/${DOMAIN}/" .env
sed -i "s/^DB_HOST=.*/DB_HOST=127.0.0.1/" .env
sed -i "s/^DB_PORT=.*/DB_PORT=3306/" .env
sed -i "s/^DB_DATABASE=.*/DB_DATABASE=${DB_DATABASE}/" .env
sed -i "s/^DB_USERNAME=.*/DB_USERNAME=${DB_USERNAME}/" .env
sed -i "s/^DB_PASSWORD=.*/DB_PASSWORD=${DB_PASSWORD}/" .env
sed -i "s/^CORS_ALLOWED_ORIGINS=.*/CORS_ALLOWED_ORIGINS=http:\/\/${DOMAIN},https:\/\/${DOMAIN}/" .env

php artisan config:clear
php artisan migrate --seed --force
php artisan storage:link || true
php artisan config:cache
php artisan route:cache
php artisan view:cache

cd "$APP_DIR/frontend"
npm ci
cat > .env.production <<EOF
VITE_API_URL=/api
EOF
npm run build

chown -R www-data:www-data "$APP_DIR"
find "$APP_DIR" -type d -exec chmod 755 {} +
find "$APP_DIR" -type f -exec chmod 644 {} +
chmod -R ug+rwx "$APP_DIR/storage" "$APP_DIR/bootstrap/cache"

cat > /etc/nginx/sites-available/${APP_NAME} <<NGINX
server {
    listen 80;
    server_name ${DOMAIN};

    root ${APP_DIR}/frontend/dist;
    index index.html;

    location ^~ /api/ {
        include fastcgi_params;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME ${APP_DIR}/public/index.php;
        fastcgi_param SCRIPT_NAME /index.php;
        fastcgi_param REQUEST_URI \$request_uri;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME ${APP_DIR}/public/index.php;
    }
}
NGINX

ln -sf "/etc/nginx/sites-available/${APP_NAME}" "/etc/nginx/sites-enabled/${APP_NAME}"
nginx -t
systemctl reload nginx

echo "تم التثبيت."
echo "Laravel:  ${APP_DIR}"
echo "React:    ${APP_DIR}/frontend/dist"
echo "الموقع:   http://${DOMAIN}"
