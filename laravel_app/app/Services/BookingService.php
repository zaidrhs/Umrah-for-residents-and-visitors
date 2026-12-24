<?php namespace App\Services; use App\Enums\RoomType; use App\Models\Booking; use App\Models\Program;
// كل قواعد العمل هنا - الـ Controller يستدعي فقط
class BookingService {
 /* سعر الوحدة من صف البرنامج في قاعدة البيانات، لا من الطلب:
    details.offer_id يربط العرض بالكتالوج، أو program_id مباشرة. */
 public static function serverBasePrice(array $data): ?float {
   $offerId = (string) (($data['details']['offer_id'] ?? '') ?: '');
   $programId = $data['program_id'] ?? null;
   $row = null;
   if ($offerId !== '') {
     $row = Program::query()->where('status','active')->where('details->offer_id', $offerId)->first();
   }
   if (!$row && $programId) {
     $row = Program::query()->where('status','active')->find((int) $programId);
   }
   if (!$row) return null;
   $details = is_array($row->details) ? $row->details : [];
   $base = (float) ($details['baseBedPrice'] ?? 0);
   if ($base <= 0) $base = (float) ($details['privateRoomPrice'] ?? 0);
   return $base > 0 ? $base : null;
 }
 public static function create(array $data): array {
   $room = RoomType::fromArabic($data['room_type'] ?? 'رباعية');
   $beds = max(1, (int)($data['beds'] ?? 1));
   $nights = max(1, (int)($data['nights'] ?? 1));
   $serverBase = self::serverBasePrice($data);
   if ($serverBase !== null) {
     /* سعر البرنامج كما هو معروض في الكارت: الوحدة × الكمية × الليالي، بلا أي معامل إضافي */
     $basePrice = $serverBase;
     $bedPrice = $serverBase;
     $final = round($serverBase * $beds * $nights, 2);
   } else {
     $basePrice = (float) ($data['base_price'] ?? 100);
     $bedPrice = PricingService::bedPrice($basePrice, $room);
     $final = PricingService::total($basePrice, $room, $beds, $nights);
   }
   return array_merge($data, ['base_price'=>$basePrice,'bed_price'=>$bedPrice,'final_price'=>$final,'status'=>'BOOKED']);
 }
 public static function guestDecision(string $decision): string { return match($decision){ 'APPROVE'=>'GUEST_APPROVED','REJECT'=>'GUEST_REJECTED', default=>'REBOOK' }; }
 public const ACCEPT_WINDOW_SECONDS = 6*3600; // الإنابة: قبول خلال 6 ساعات
 public static function isAcceptExpired(\DateTime $sentAt): bool { return time() - $sentAt->getTimestamp() > self::ACCEPT_WINDOW_SECONDS; }
 public static function ratingDue(\DateTime $executedAt): bool { return time() - $executedAt->getTimestamp() >= 8*3600; } // بعد 8 ساعات
 public static function validateRating(string $note): bool { return mb_strlen($note) <= 100; } // حد 100 حرف
 public static function validateBirth(int $d,int $m,int $y): bool { return $d>=1&&$d<=31&&$m>=1&&$m<=12&&$y>=1900&&$y<=2030; }
}
