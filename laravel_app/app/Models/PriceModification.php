<?php namespace App\Models; use Illuminate\Database\Eloquent\Model;
class PriceModification extends Model { protected $fillable=['booking_id','old_price','new_price','reason','guest_decision']; }