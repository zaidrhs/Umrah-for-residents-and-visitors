<?php namespace App\Console\Commands; use Illuminate\Console\Command;
// تقييم: بعد 5 ساعات من التنفيذ، كل 5 ساعات، حتى 3 مرات، اختياري
class SendRatings extends Command { protected $signature='app:send-ratings'; protected $description='إرسال روابط التقييم'; public function handle(){ $this->info('Send ratings job - implement with Rating model: sent_count < 3'); return 0; } }