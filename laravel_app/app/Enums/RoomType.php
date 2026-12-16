<?php namespace App\Enums;
enum RoomType: string { case QUAD='رباعية'; case QUINT='خماسية'; case TRIPLE='ثلاثية'; case DOUBLE='ثنائية';
 public function multiplier(): float { return match($this){ self::QUAD=>1.00, self::QUINT=>0.90, self::TRIPLE=>1.30, self::DOUBLE=>1.50 }; }
 public static function fromArabic(string $v): self { return match($v){ 'خماسية'=>self::QUINT,'ثلاثية'=>self::TRIPLE,'ثنائية'=>self::DOUBLE, default=>self::QUAD }; }
}