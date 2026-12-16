<?php namespace App\Services; use Illuminate\Support\Facades\Http;
// Adapter واتساب - غيّر هذا الملف فقط لو غيرت مزود الواتساب
class WhatsAppService {
 protected static function send(array $payload){ return Http::withToken(config('whatsapp.token'))->post('https://graph.facebook.com/v21.0/'.config('whatsapp.phone_number_id').'/messages', array_merge(['messaging_product'=>'whatsapp'],$payload))->json(); }
 public static function sendText(string $to, string $body){ return self::send(['to'=>$to,'type'=>'text','text'=>['body'=>$body]]); }
 public static function sendApproveReject(string $to, string $bookingId, float $old, float $new, string $reason){
   $body = "تم تعديل سعر حجزك من {$old} إلى {$new} ريال\nالسبب: {$reason}\nاضغط: موافق / رفض / إعادة حجز";
   return self::send(['to'=>$to,'type'=>'interactive','interactive'=>['type'=>'button','header'=>['type'=>'text','text'=>'تم تعديل سعر حجزك من الإدارة'],'body'=>['text'=>$body],'action'=>['buttons'=>[
     ['type'=>'reply','reply'=>['id'=>"APPROVE_{$bookingId}",'title'=>'موافق ✓']],
     ['type'=>'reply','reply'=>['id'=>"REJECT_{$bookingId}",'title'=>'رفض ✕']],
     ['type'=>'reply','reply'=>['id'=>"REBOOK_{$bookingId}",'title'=>'إعادة حجز ↻']]]]]]);
 }
 public static function sendCheckin(string $delegatePhone, string $bookingId, string $guestName){ return self::sendText($delegatePhone, "تأكيد دخول: هل وصل الضيف {$guestName} لحجزه #{$bookingId}؟ نعم وصل / لا لم يصل"); }
 public static function sendRating(string $guestPhone, string $bookingId, string $delegateName){ return self::sendText($guestPhone, "قيّم مندوب البرنامج {$delegateName} من هنا: ".config('app.url')."/rate?booking={$bookingId} - التقييم اختياري - نجوم + ملاحظة 100 حرف"); }
}