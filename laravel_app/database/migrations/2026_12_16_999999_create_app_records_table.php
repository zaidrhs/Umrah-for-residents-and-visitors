<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('app_records', function (Blueprint $table) {
            $table->id();
            $table->string('collection');
            $table->string('record_id');
            $table->longText('value');
            $table->timestamps();
            $table->unique(['collection', 'record_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_records');
    }
};
