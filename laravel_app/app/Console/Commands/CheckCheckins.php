<?php namespace App\Console\Commands; use Illuminate\Console\Command;
// تأكيد دخول: بعد ساعة من الدخول، تذكير ثانٍ بعد 30 دقيقة
class CheckCheckins extends Command { protected $signature='app:check-checkins'; protected $description='تأكيد الدخول'; public function handle(){ $this->info('Check checkins job'); return 0; } }