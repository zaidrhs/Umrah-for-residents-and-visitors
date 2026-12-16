<?php namespace App\Models; use Illuminate\Database\Eloquent\Model;
class BookingStage extends Model { protected $fillable=['booking_id','stage','actor','action','reason']; }