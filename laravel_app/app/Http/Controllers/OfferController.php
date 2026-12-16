<?php namespace App\Http\Controllers; use App\Models\Offer; use Illuminate\Http\Request;
// أضف عرضك معنا: يُحفظ PENDING حتى توافق الإدارة — لا نشر مباشر
class OfferController extends Controller {
 public function store(Request $req){
   $req->validate(['owner_name'=>'required','offer_type'=>'required','hotel_name'=>'required','city'=>'required','phone'=>'required']);
   $o = Offer::create([...$req->all(),'status'=>'PENDING']);
   return response()->json(['ok'=>true,'id'=>$o->id,'message'=>'تم إرسال عرضك للإدارة — سيتواصل معك فريق عمرة المقيم والزائر']);
 }
 public function approve(Offer $offer){ $offer->update(['status'=>'APPROVED']); return response()->json(['ok'=>true]); }
}