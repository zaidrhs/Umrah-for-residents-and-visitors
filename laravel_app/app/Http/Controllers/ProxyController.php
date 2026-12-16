<?php namespace App\Http\Controllers; use App\Models\ProxyCertificate; use Illuminate\Http\Request;
class ProxyController extends Controller {
 public function certificate(Request $req){
   $req->validate(['booking_id'=>'required','deceased_name'=>'required','performer_id'=>'required','requester_name'=>'required']);
   $cert = ProxyCertificate::create([...$req->all(), 'certificate_number'=>'CERT-'.time()]);
   return response()->json($cert,201);
 }
}