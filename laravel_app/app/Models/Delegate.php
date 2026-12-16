<?php namespace App\Models; use Illuminate\Database\Eloquent\Model;
class Delegate extends Model { protected $fillable=['name','phone','section','avg_rating','total_bookings','active']; }