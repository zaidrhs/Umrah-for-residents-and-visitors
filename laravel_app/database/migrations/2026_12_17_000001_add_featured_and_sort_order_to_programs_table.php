<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/* إضافة عمودين فقط لجدول programs: علم «مختار ومفضل من الإدارة» وترتيب العرض.
   لا حذف ولا إعادة تسمية لأي عمود. القيم الافتراضية تجعل الصفوف الموجودة صالحة بلا تعبئة. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('programs', function (Blueprint $table) {
            if (!Schema::hasColumn('programs', 'is_featured')) {
                $table->boolean('is_featured')->default(false);
            }
            if (!Schema::hasColumn('programs', 'sort_order')) {
                $table->unsignedInteger('sort_order')->default(0);
            }
        });
    }

    public function down(): void
    {
        Schema::table('programs', function (Blueprint $table) {
            if (Schema::hasColumn('programs', 'is_featured')) {
                $table->dropColumn('is_featured');
            }
            if (Schema::hasColumn('programs', 'sort_order')) {
                $table->dropColumn('sort_order');
            }
        });
    }
};
