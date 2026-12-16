<?php namespace App\Http\Controllers; use App\Models\Rating; use App\Services\BookingService; use Illuminate\Http\Request;
class RatingController extends Controller {
 public function store(Request $req){
   $req->validate(['booking_id'=>'required','delegate_id'=>'required','stars'=>'required|integer|min:1|max:5','note'=>'nullable|string']);
   if(!BookingService::validateRating($req->note ?? '')) return response()->json(['error'=>'الملاحظة أكثر من 100 حرف'],422);
   return response()->json(Rating::create([...$req->only(['booking_id','delegate_id','stars','note']), 'sent_count'=>1,'status'=>'مقيّم']));
 }
}