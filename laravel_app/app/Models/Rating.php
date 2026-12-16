<?php namespace App\Models; use Illuminate\Database\Eloquent\Model;
class Rating extends Model { protected $fillable=['booking_id','delegate_id','stars','note','sent_count','status']; }