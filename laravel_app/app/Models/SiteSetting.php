<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    protected $fillable = ['key','value','type','details'];
    protected function casts(): array
    {
        return ['details' => 'array', 'created_at' => 'datetime', 'updated_at' => 'datetime'];
    }
}
