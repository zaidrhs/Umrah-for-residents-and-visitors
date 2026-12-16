<?php namespace App\Http\Controllers; use App\Models\Booking; use App\Services\BookingService; use Illuminate\Http\Request; use Illuminate\Support\Facades\Log;
class WhatsAppWebhookController extends Controller {
 public function verify(Request $req){
   if($req->query('hub.mode')==='subscribe' && $req->query('hub.verify_token')===config('whatsapp.verify_token')) return response($req->query('hub.challenge'));
   return response('failed',403);
 }
 public function receive(Request $req){
   $msgs = $req->input('entry.0.changes.0.value.messages', []);
   foreach($msgs as $m){
     if(($m['type']??'')==='interactive'){
       $id = $m['interactive']['button_reply']['id'] ?? ''; // APPROVE_123
       [$action,$bookingId] = [strtok($id,'_'), substr($id, strpos($id,'_')+1)];
       $decision = BookingService::guestDecision($action);
       Booking::where('id',$bookingId)->update(['status'=>$decision]);
       Log::info("WhatsApp decision {$action} booking {$bookingId} from {$m['from']}");
     }
   }
   return response('OK');
 }
}