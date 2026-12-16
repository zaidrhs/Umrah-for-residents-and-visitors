# Deployment Guide

## Hostinger

1. Use PHP 8.2 or newer and MySQL 8/MariaDB 10.4+.
2. Point DocumentRoot to Laravel's `public/` directory.
3. Copy `.env.example` to `.env` and set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `DB_*`, and `CORS_ALLOWED_ORIGINS`.
4. Run `composer install --no-dev --optimize-autoloader`.
5. Run `php artisan key:generate --force`.
6. Run `php artisan migrate --seed --force`.
7. Run `php artisan config:cache`, `php artisan route:cache`, `php artisan view:cache`, and `php artisan storage:link`.

## React

1. Set `VITE_API_URL=https://domain.tld/api`.
2. Run `npm ci && npm run build`.
3. Upload `dist/` and configure SPA fallback to `index.html`.

## Security

- Never commit `.env`, tokens, passwords, or database credentials.
- Use HTTPS in production.
- Create a dedicated database user and restrict privileges.
- Configure CORS only for the production React domain.
