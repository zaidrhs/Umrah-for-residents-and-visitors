<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\PermissionsLogController;
use App\Http\Controllers\ProgramController;
use App\Http\Controllers\ProxyPerformerController;
use App\Http\Controllers\ProxyRequestController;
use App\Http\Controllers\ProxyController;
use App\Http\Controllers\RatingController;
use App\Http\Controllers\RecordsController;
use App\Http\Controllers\SiteSettingsController;
use App\Http\Controllers\WhatsAppWebhookController;
use Illuminate\Support\Facades\Route;

Route::get('/webhook/whatsapp', [WhatsAppWebhookController::class, 'verify'])->name('webhook.whatsapp.verify');
Route::post('/webhook/whatsapp', [WhatsAppWebhookController::class, 'receive'])->name('webhook.whatsapp.receive');

/* التسجيل عام: بلا حد كان أي زائر ينشئ حسابات بلا نهاية */
Route::post('/auth/register', [AuthController::class, 'register'])
    ->middleware('throttle:5,1')
    ->name('auth.register');
/* الدخول محدود: خمس محاولات في الدقيقة لكل (إيميل + IP) عبر محدد login في AppServiceProvider */
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:login')
    ->name('auth.login');

Route::get('/programs', [ProgramController::class, 'index'])->name('programs.index');
Route::get('/programs/{program}', [ProgramController::class, 'show'])->name('programs.show');
Route::get('/proxy-performers', [ProxyPerformerController::class, 'index'])->middleware('auth:sanctum')->name('proxy-performers.index');
Route::get('/proxy-performers/{performer}', [ProxyPerformerController::class, 'show'])->middleware('auth:sanctum')->name('proxy-performers.show');
Route::get('/settings', [SiteSettingsController::class, 'index'])->middleware('auth:sanctum')->name('settings.index');
Route::get('/settings/{setting}', [SiteSettingsController::class, 'show'])->middleware('auth:sanctum')->name('settings.show');

// حجز الزائر بلا حساب: راوت عام، بتحقق وخنق، ولا يعيد أي بيانات ضيوف أخرى.
// مسار منفصل عن POST /bookings المحمي لأن المسار نفسه لا يمكن أن يخدم الحالتين.
Route::post('/bookings/guest', [BookingController::class, 'storeGuest'])
    ->middleware('throttle:10,1')
    ->name('bookings.guest');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');

    Route::post('/actions', [RecordsController::class, 'handle'])->name('actions.handle');

    Route::get('/bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::get('/bookings/{booking}', [BookingController::class, 'show'])->name('bookings.show');
    Route::post('/bookings', [BookingController::class, 'store'])->name('bookings.store');
    Route::patch('/bookings/{booking}', [BookingController::class, 'update'])->name('bookings.update');
    Route::delete('/bookings/{booking}', [BookingController::class, 'cancel'])->name('bookings.cancel');
    Route::post('/bookings/{booking}/cancel', [BookingController::class, 'cancel'])->name('bookings.cancel.post');
    Route::post('/bookings/{booking}/price', [BookingController::class, 'updatePrice'])->name('bookings.price');
    Route::post('/bookings/{booking}/decision', [BookingController::class, 'guestDecision'])->name('bookings.decision');
    Route::post('/ratings', [RatingController::class, 'store'])->name('ratings.store');
    Route::post('/proxy/certificate', [ProxyController::class, 'certificate'])->name('proxy.certificate');

    Route::apiResource('proxy-requests', ProxyRequestController::class)
        ->parameters(['proxy-requests' => 'proxyRequest'])
        ->names([
            'index' => 'proxy-requests.index',
            'store' => 'proxy-requests.store',
            'show' => 'proxy-requests.show',
            'update' => 'proxy-requests.update',
            'destroy' => 'proxy-requests.destroy',
        ]);

    Route::post('/programs', [ProgramController::class, 'store'])->name('programs.store');
    Route::patch('/programs/{program}', [ProgramController::class, 'update'])->name('programs.update');
    Route::delete('/programs/{program}', [ProgramController::class, 'destroy'])->name('programs.destroy');

    Route::post('/proxy-performers', [ProxyPerformerController::class, 'store'])->name('proxy-performers.store');
    Route::patch('/proxy-performers/{performer}', [ProxyPerformerController::class, 'update'])->name('proxy-performers.update');
    Route::delete('/proxy-performers/{performer}', [ProxyPerformerController::class, 'destroy'])->name('proxy-performers.destroy');

    Route::get('/permissions-log', [PermissionsLogController::class, 'index'])->name('permissions-log.index');
    Route::post('/permissions-log', [PermissionsLogController::class, 'store'])->name('permissions-log.store');
    Route::patch('/settings', [SiteSettingsController::class, 'update'])->name('settings.update');
});
