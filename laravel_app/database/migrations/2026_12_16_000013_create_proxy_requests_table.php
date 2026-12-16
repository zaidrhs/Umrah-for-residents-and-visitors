<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proxy_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('performer_id')->nullable()->constrained('proxy_performers')->nullOnDelete();
            $table->foreignId('program_id')->nullable()->constrained('programs')->nullOnDelete();
            $table->string('service')->default('عمرة بالإنابة');
            $table->string('status')->default('awaiting_payment');
            $table->decimal('price', 10, 2)->nullable();
            $table->json('details')->nullable();
            $table->date('execution_date')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'status']);
            $table->index(['performer_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proxy_requests');
    }
};
