<?php namespace Database\Seeders; use Illuminate\Database\Seeder; use App\Models\Delegate;
class DatabaseSeeder extends Seeder { public function run(): void {
 Delegate::insert([['name'=>'مندوب الفندق','phone'=>'966535886495','section'=>'فنادق وعمائر'],['name'=>'مندوب برنامج الزيارة','phone'=>'966535886495','section'=>'زيارة المدينة'],['name'=>'مندوب برنامج العمرة','phone'=>'966535886495','section'=>'عمرة من المدينة']]);
}}