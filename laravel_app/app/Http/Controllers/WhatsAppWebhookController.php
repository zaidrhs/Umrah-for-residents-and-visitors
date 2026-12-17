<?php namespace App\Http\Controllers; use App\Models\Booking; use App\Services\BookingService; use Illuminate\Http\Request; use Illuminate\Support\Facades\Log;
class WhatsAppWebhookController extends Controller {
 public function verify(Request $req){
   if($req->query('hub.mode')==='subscribe' && $req->query('hub.verify_token')===config('whatsapp.verify_token')) return response($req->query('hub.challenge'));
   return response('failed',403);
 }
 /* كل طلب لازم يثبت إنه من ميتا: توقيع X-Hub-Signature-256 لما السر متحدد،
    وإلا توكن مشترك من الإعدادات. أي متصل عشوائي ياخد 403 ومحدش يقدر يغيّر حالة حجز. */
 private function authorized(Request $req): bool {
   $secret = (string) config('whatsapp.app_secret');
   if ($secret !== '') {
     $given = (string) $req->header('X-Hub-Signature-256', '');
     $expected = 'sha256=' . hash_hmac('sha256', $req->getContent(), $secret);
     return $given !== '' && hash_equals($expected, $given);
   }
   $token = (string) config('whatsapp.webhook_token');
   if ($token === '') return false;
   $given = (string) ($req->header('X-Webhook-Token') ?: $req->query('token', ''));
   return $given !== '' && hash_equals($token, $given);
 }
 public function receive(Request $req){
   if (!$this->authorized($req)) {
     Log::warning('WhatsApp webhook rejected: unsigned/unauthenticated call from ' . $req->ip());
     return response('forbidden', 403);
   }
   $msgs = $req->input('entry.0.changes.0.value.messages', []);
   foreach($msgs as $m){
     if(($m['type']??'')==='interactive'){
       $id = $m['interactive']['button_reply']['id'] ?? ''; // APPROVE_123
       if (!str_contains($id, '_')) continue;
       [$action,$bookingId] = [strtok($id,'_'), substr($id, strpos($id,'_')+1)];
       if (!ctype_digit((string) $bookingId)) continue;
       $decision = BookingService::guestDecision($action);
       Booking::where('id',$bookingId)->update(['status'=>$decision]);
       Log::info("WhatsApp decision {$action} booking {$bookingId} from {$m['from']}");
     }
   }
   return response('OK');
 }
}
