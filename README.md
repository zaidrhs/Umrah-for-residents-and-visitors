# عمرة المقيم والزائر

مشروع Full-Stack لحجوزات العمرة والزيارة:

- Laravel 12 Backend
- React + TypeScript Frontend
- MySQL/MariaDB
- Sanctum authentication
- AWS EC2 provisioning Bash script

## التشغيل المحلي

راجع ملفات البيئة داخل كل مشروع:

- `laravel_app/.env.example`
- `.react_app/.env.example`

Backend:

```bash
cd laravel_app
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

Frontend:

```bash
cd .react_app
npm install
npm run dev
npm run build
```

## AWS EC2

الملف الموحد موجود في:

```text
aws/setup-umrah-ec2.sh
```
