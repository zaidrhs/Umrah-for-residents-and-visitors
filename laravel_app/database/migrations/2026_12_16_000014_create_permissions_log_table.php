<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('permissions_log', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('admin_name')->nullable();
            $table->string('admin_role')->nullable();
            $table->string('action');
            $table->string('department')->nullable();
            $table->unsignedBigInteger('booking_id')->nullable();
            $table->json('details')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
            $table->index(['department', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('permissions_log');
    }
};
