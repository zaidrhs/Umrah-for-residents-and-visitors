<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProxyRequest extends Model
{
    protected $fillable = [
        'user_id', 'performer_id', 'program_id', 'service', 'status',
        'price', 'details', 'execution_date',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'details' => 'array',
            'execution_date' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function performer()
    {
        return $this->belongsTo(ProxyPerformer::class, 'performer_id');
    }

    public function program()
    {
        return $this->belongsTo(Program::class);
    }
}
