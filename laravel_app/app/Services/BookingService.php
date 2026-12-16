<?php namespace App\Services; use App\Enums\RoomType; use App\Models\Booking;
// كل قواعد العمل هنا - الـ Controller يستدعي فقط
class BookingService {
 public static function create(array $data): array {
   $room = RoomType::fromArabic($data['room_type'] ?? 'رباعية');
   $basePrice = (float) ($data['base_price'] ?? 100);
   $bedPrice = PricingService::bedPrice($basePrice, $room);
   $final = PricingService::total($basePrice, $room, (int)($data['beds']??1), (int)($data['nights']??1));
   return array_merge($data, ['bed_price'=>$bedPrice,'final_price'=>$final,'status'=>'BOOKED']);
 }
 public static function guestDecision(string $decision): string { return match($decision){ 'APPROVE'=>'GUEST_APPROVED','REJECT'=>'GUEST_REJECTED', default=>'REBOOK' }; }
 public const ACCEPT_WINDOW_SECONDS = 6*3600; // الإنابة: قبول خلال 6 ساعات
 public static function isAcceptExpired(\DateTime $sentAt): bool { return time() - $sentAt->getTimestamp() > self::ACCEPT_WINDOW_SECONDS; }
 public static function ratingDue(\DateTime $executedAt): bool { return time() - $executedAt->getTimestamp() >= 8*3600; } // بعد 8 ساعات
 public static function validateRating(string $note): bool { return mb_strlen($note) <= 100; } // حد 100 حرف
 public static function validateBirth(int $d,int $m,int $y): bool { return $d>=1&&$d<=31&&$m>=1&&$m<=12&&$y>=1900&&$y<=2030; }
}