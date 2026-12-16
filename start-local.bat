@echo off
setlocal EnableExtensions

set "ROOT=%~dp0"
set "PHP=C:\xampp\php\php.exe"
set "MYSQL_START=C:\xampp\mysql_start.bat"
set "CLOUDFLARED=C:\Program Files (x86)\cloudflared\cloudflared.exe"
set "LANDING_URL=http://127.0.0.1:5173"

echo ============================================
echo عمرة المقيم والزائر - التشغيل المحلي
echo ============================================

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js غير مثبت. ثبّت Node.js 20 او احدث ثم أعد تشغيل الملف.
  pause
  exit /b 1
)

if not exist "%PHP%" (
  echo PHP غير موجود في C:\xampp\php\php.exe
  echo ثبّت XAMPP او عدّل متغير PHP في هذا الملف.
  pause
  exit /b 1
)

if exist "%MYSQL_START%" (
  echo تشغيل MySQL/XAMPP...
  start "" /min cmd /c ""%MYSQL_START%""
) else (
  echo لم يتم العثور على mysql_start.bat في XAMPP.
)

if not exist "%ROOT%laravel_app\vendor\autoload.php" (
  echo تثبيت مكتبات Laravel...
  cd /d "%ROOT%laravel_app"
  "%PHP%" "%ROOT%.tools\composer\composer.phar" install --no-interaction --prefer-dist --no-dev
)

if not exist "%ROOT%laravel_app\.env" (
  copy /y "%ROOT%laravel_app\.env.example" "%ROOT%laravel_app\.env" >nul
)

cd /d "%ROOT%laravel_app"
"%PHP%" artisan key:generate --force
"%PHP%" artisan migrate --seed --force
"%PHP%" artisan storage:link

echo تشغيل Laravel على 8000...
start "Laravel API" cmd /k "cd /d ""%ROOT%laravel_app"" && ""%PHP%"" artisan serve --host=127.0.0.1 --port=8000"

cd /d "%ROOT%.react_app"
if not exist "%ROOT%.react_app\node_modules" (
  echo تثبيت مكتبات React...
  call npm install
)
call npm run build
echo تشغيل React على 5173...
start "React App" cmd /k "cd /d ""%ROOT%.react_app"" && npm run dev -- --host 127.0.0.1 --port 5173"

timeout /t 8 /nobreak >nul
start "" "%LANDING_URL%"

if exist "%CLOUDFLARED%" (
  echo فتح رابط Cloudflare Tunnel مؤقت...
  start "Cloudflare Tunnel" "%CLOUDFLARED%" tunnel --url http://127.0.0.1:5173 --protocol http2
) else (
  if not exist "%ROOT%.tools\cloudflared.exe" (
    echo تنزيل cloudflared...
    curl.exe -L "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -o "%ROOT%.tools\cloudflared.exe"
  )
  if exist "%ROOT%.tools\cloudflared.exe" (
    start "Cloudflare Tunnel" "%ROOT%.tools\cloudflared.exe" tunnel --url http://127.0.0.1:5173 --protocol http2
  ) else (
    echo تعذر تنزيل cloudflared.
  )
)

echo.
echo تم التشغيل:
echo React:   http://127.0.0.1:5173
echo Laravel: http://127.0.0.1:8000
echo افتح نافذة Cloudflare Tunnel للحصول على الرابط trycloudflare المؤقت.
pause
