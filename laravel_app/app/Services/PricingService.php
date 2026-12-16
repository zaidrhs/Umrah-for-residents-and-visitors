<?php namespace App\Services; use App\Enums\RoomType;
// كل معادلة السعر هنا فقط - لا توجد معادلة في أي Controller أو View
class PricingService {
 public static function bedPrice(float $base, RoomType $room): float { return round($base * $room->multiplier(), 2); }
 public static function total(float $base, RoomType $room, int $beds, int $nights): float { return self::bedPrice($base,$room) * $beds * $nights; }
}