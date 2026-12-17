<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Program extends Model
{
    protected $fillable = ['name', 'slug', 'description', 'status', 'details', 'is_featured', 'sort_order'];

    protected function casts(): array
    {
        return [
            'details' => 'array',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function proxyRequests()
    {
        return $this->hasMany(ProxyRequest::class);
    }
}
