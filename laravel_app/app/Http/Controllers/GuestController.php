<?php namespace App\Http\Controllers; use App\Models\GuestDoc; use App\Services\BookingService; use Illuminate\Http\Request;
// الوثائق: اسم + نوع + رقم + جنسية + جوال + ميلاد يوم/شهر/سنة
class GuestController extends Controller {
 public function store(Request $req){
   $req->validate(['booking_id'=>'required','name'=>'required','doc_type'=>'required','doc_number'=>'required','nationality'=>'required','phone'=>'required','birth_day'=>'required|integer','birth_month'=>'required|integer','birth_year'=>'required|integer']);
   if(!BookingService::validateBirth((int)$req->birth_day,(int)$req->birth_month,(int)$req->birth_year)) return response()->json(['error'=>'تاريخ ميلاد غير صحيح'],422);
   return response()->json(GuestDoc::create([...$req->all(),'status'=>'مكتملة']),201);
 }
}