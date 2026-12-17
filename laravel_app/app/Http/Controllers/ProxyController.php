<?php namespace App\Http\Controllers; use App\Models\ProxyCertificate; use Illuminate\Http\Request;
class ProxyController extends Controller {
 public function certificate(Request $req){
   /* لا نمرّر $req->all() إلى create: كان يسمح بكتابة أي عمود من العميل. */
   $data = $req->validate([
     'booking_id' => ['required','integer','exists:bookings,id'],
     'deceased_name' => ['required','string','max:255'],
     'performer_id' => ['required','integer','exists:proxy_performers,id'],
     'requester_name' => ['required','string','max:255'],
     'execution_date_greg' => ['nullable','date'],
     'execution_date_hijri' => ['nullable','string','max:120'],
   ]);
   $data['certificate_number'] = 'CERT-'.strtoupper(bin2hex(random_bytes(4)));
   return response()->json(ProxyCertificate::create($data),201);
 }
}
