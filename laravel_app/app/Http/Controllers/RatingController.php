<?php namespace App\Http\Controllers; use App\Models\Booking; use App\Models\Rating; use App\Services\BookingService; use Illuminate\Http\Request;
class RatingController extends Controller {
 public function store(Request $req){
   $data = $req->validate(['booking_id'=>'required|integer|exists:bookings,id','delegate_id'=>'required|integer','stars'=>'required|integer|min:1|max:5','note'=>'nullable|string']);
   if(!BookingService::validateRating($req->note ?? '')) return response()->json(['error'=>'الملاحظة أكثر من 100 حرف'],422);
   /* التقييم لحجز صاحبه فقط، أو من الإدارة */
   $user = $req->user();
   $booking = Booking::find($data['booking_id']);
   $isAdmin = $user && in_array($user->role, ['admin','super_admin','bookings_manager'], true);
   if (!$booking || (!$isAdmin && (int) $booking->user_id !== (int) $user->id)) {
     return response()->json(['error'=>'غير مصرح لك بتقييم هذا الحجز'],403);
   }
   return response()->json(Rating::create([...$req->only(['booking_id','delegate_id','stars','note']), 'sent_count'=>1,'status'=>'مقيّم']));
 }
}
