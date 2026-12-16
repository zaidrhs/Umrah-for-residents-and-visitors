<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProxyPerformer extends Model
{
    protected $fillable = ['user_id', 'name', 'phone', 'nationality', 'section', 'active', 'details'];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'details' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function proxyRequests()
    {
        return $this->hasMany(ProxyRequest::class, 'performer_id');
    }
}
