<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PermissionsLog extends Model
{
    protected $table = 'permissions_log';
    protected $fillable = ['user_id','admin_name','admin_role','action','department','booking_id','details'];
    protected function casts(): array
    {
        return ['details' => 'array', 'created_at' => 'datetime', 'updated_at' => 'datetime'];
    }
    public function user() { return $this->belongsTo(User::class); }
}
