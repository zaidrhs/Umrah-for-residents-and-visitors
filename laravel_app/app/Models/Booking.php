<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $fillable = [
        'user_id', 'guest_name', 'guest_phone', 'service', 'room_type',
        'nights', 'beds', 'base_price', 'bed_price', 'final_price', 'status',
        'delegate_id', 'booking_date_greg', 'booking_date_hijri',
        'checkout_date', 'details', 'cancel_reason', 'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'details' => 'array',
            'cancelled_at' => 'datetime',
            'base_price' => 'decimal:2',
            'bed_price' => 'decimal:2',
            'final_price' => 'decimal:2',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function stages()
    {
        return $this->hasMany(BookingStage::class);
    }

    public function modifications()
    {
        return $this->hasMany(PriceModification::class);
    }

    public function guests()
    {
        return $this->hasMany(GuestDoc::class);
    }
}