<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\PermissionsLog;
use App\Models\Program;
use App\Models\ProxyPerformer;
use App\Models\ProxyRequest;
use App\Models\SiteSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RecordsController extends Controller
{
    public function handle(Request $request)
    {
        $data = $request->validate([
            'action' => ['required', 'string'],
            'args' => ['required', 'array'],
        ]);

        $action = $data['action'];
        $args = $data['args'];
        $collection = (string) ($args['collection'] ?? '');

        /* هذا المسار كله لوحة إدارة: مجموعات app_records كانت تُقرأ وتُكتب من أي حساب مسجّل،
           وأي زائر ينشئ حسابًا من /auth/register. لا يمر منه شيء لحساب دوره user. */
        $user = $request->user();
        if (!$user || !in_array($user->role, ['admin', 'super_admin', 'bookings_manager', 'delegate', 'accountant', 'viewer'], true)) {
            return response()->json(['error' => 'صلاحيات الإدارة مطلوبة'], 403);
        }

        if (!preg_match('/^[a-zA-Z0-9_]+$/', $collection)) {
            return response()->json(['error' => 'مجموعة غير صالحة'], 422);
        }

        if ($collection === 'bookings') {
            return $this->handleBookings($request, $action, $args);
        }
        if (in_array($collection, ['programs', 'proxy_performers', 'proxy_requests', 'permissions_log', 'site_settings'], true)) {
            return $this->handleRealCollection($request, $action, $args, $collection);
        }

        try {
            if ($action === 'records.list') {
                $records = DB::table('app_records')
                    ->where('collection', $collection)
                    ->orderByDesc('id')
                    ->get()
                    ->map(fn ($row) => ['id' => $row->record_id, 'value' => json_decode($row->value, true)])
                    ->values();

                return response()->json(['data' => ['records' => $records]]);
            }

            if ($action === 'records.create') {
                $recordId = (string) ($args['id'] ?? uniqid('rec_', true));
                DB::table('app_records')->insert([
                    'collection' => $collection,
                    'record_id' => $recordId,
                    'value' => json_encode($args['value'] ?? [], JSON_UNESCAPED_UNICODE),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                return response()->json(['data' => ['id' => $recordId, 'value' => $args['value'] ?? []]], 201);
            }

            if ($action === 'records.replace') {
                $recordId = (string) ($args['id'] ?? '');
                DB::table('app_records')
                    ->where('collection', $collection)
                    ->where('record_id', $recordId)
                    ->update([
                        'value' => json_encode($args['value'] ?? [], JSON_UNESCAPED_UNICODE),
                        'updated_at' => now(),
                    ]);

                return response()->json(['data' => ['id' => $recordId, 'value' => $args['value'] ?? []]]);
            }

            if ($action === 'records.delete') {
                DB::table('app_records')
                    ->where('collection', $collection)
                    ->where('record_id', (string) ($args['id'] ?? ''))
                    ->delete();

                return response()->json(['data' => ['ok' => true]]);
            }
        } catch (\Throwable $exception) {
            report($exception);
            return response()->json(['error' => 'تعذر تنفيذ العملية'], 500);
        }

        return response()->json(['error' => 'الإجراء غير مدعوم'], 400);
    }

    private function handleRealCollection(Request $request, string $action, array $args, string $collection)
    {
        $user = $request->user();
        $isAdmin = $user && in_array($user->role, ['admin', 'super_admin', 'bookings_manager'], true);

        $modelMap = [
            'programs' => Program::class,
            'proxy_performers' => ProxyPerformer::class,
            'proxy_requests' => ProxyRequest::class,
            'permissions_log' => PermissionsLog::class,
            'site_settings' => SiteSetting::class,
        ];
        $model = $modelMap[$collection];

        if (in_array($collection, ['permissions_log', 'programs', 'proxy_performers', 'site_settings'], true) && !$isAdmin && $action !== 'records.list') {
            return response()->json(['error' => 'صلاحيات الإدارة مطلوبة'], 403);
        }

        if ($action === 'records.list') {
            $query = $model::query()->latest();
            if ($collection === 'proxy_requests' && !$isAdmin) {
                $query->where('user_id', $user->id);
            }
            $records = $query->get()->map(fn ($item) => [
                'id' => (string) $item->id,
                'value' => array_merge($item->details ?? [], $item->toArray()),
            ]);
            return response()->json(['data' => ['records' => $records]]);
        }

        if ($action === 'records.create') {
            $value = $args['value'] ?? [];
            $data = $this->realCollectionCreateData($collection, $value, $user);
            if (!$data) {
                return response()->json(['error' => 'بيانات غير صالحة للمجموعة'], 422);
            }
            $item = $model::create($data);
            return response()->json(['data' => ['id' => (string) $item->id, 'value' => $item->toArray()]], 201);
        }

        if ($action === 'records.replace') {
            $item = $model::find((int) ($args['id'] ?? 0));
            if (!$item) {
                return response()->json(['error' => 'السجل غير موجود'], 404);
            }
            if ($collection === 'proxy_requests' && !$isAdmin && $item->user_id !== $user->id) {
                return response()->json(['error' => 'غير مصرح لك بتعديل هذا الطلب'], 403);
            }
            $value = $args['value'] ?? [];
            $data = $this->realCollectionCreateData($collection, array_merge($item->toArray(), $value), $user);
            if (!$data) {
                return response()->json(['error' => 'بيانات غير صالحة للمجموعة'], 422);
            }
            $item->update($data);
            return response()->json(['data' => ['id' => (string) $item->id, 'value' => $item->toArray()]]);
        }

        if ($action === 'records.delete') {
            $item = $model::find((int) ($args['id'] ?? 0));
            if (!$item) {
                return response()->json(['error' => 'السجل غير موجود'], 404);
            }
            if ($collection === 'proxy_requests' && !$isAdmin && $item->user_id !== $user->id) {
                return response()->json(['error' => 'غير مصرح لك بإلغاء هذا الطلب'], 403);
            }
            $item->delete();
            return response()->json(['data' => ['ok' => true]]);
        }

        return response()->json(['error' => 'الإجراء غير مدعوم'], 400);
    }

    private function realCollectionCreateData(string $collection, array $value, $user): ?array
    {
        if ($collection === 'programs') {
            $name = trim((string) ($value['name'] ?? ''));
            if ($name === '') return null;
            /* بقية الحقول تُحفظ في details: القسم والأسعار والليالي والتفعيل.
               نستبعد أعمدة الجدول نفسها حتى لا تتكرر داخل details. */
            $base = is_array($value['details'] ?? null) ? $value['details'] : [];
            $flat = $value;
            foreach (['id', 'slug', 'name', 'description', 'status', 'details', 'is_featured', 'sort_order', 'created_at', 'updated_at'] as $column) {
                unset($flat[$column]);
            }
            $details = array_merge($base, $flat);
            return [
                'name' => $name,
                'slug' => $value['slug'] ?? null,
                'description' => $value['description'] ?? null,
                'status' => $value['status'] ?? 'active',
                'is_featured' => (bool) ($value['is_featured'] ?? false),
                'sort_order' => (int) ($value['sort_order'] ?? 0),
                'details' => $details ?: null,
            ];
        }
        if ($collection === 'proxy_performers') {
            $name = trim((string) ($value['name'] ?? ''));
            $phone = trim((string) ($value['phone'] ?? ''));
            if ($name === '' || $phone === '') return null;
            return [
                'name' => $name,
                'phone' => $phone,
                'nationality' => $value['nationality'] ?? null,
                'section' => $value['section'] ?? $value['sectionLabel'] ?? null,
                'active' => (bool) ($value['active'] ?? true),
                'details' => $value['details'] ?? $value,
            ];
        }
        if ($collection === 'proxy_requests') {
            return [
                'user_id' => $value['user_id'] ?? $user->id,
                'performer_id' => $value['performer_id'] ?? null,
                'program_id' => $value['program_id'] ?? null,
                'service' => $value['service'] ?? 'عمرة بالإنابة',
                'status' => $value['status'] ?? $value['proxyStage'] ?? 'awaiting_payment',
                'price' => isset($value['price']) ? (float) $value['price'] : null,
                'details' => $value,
                'execution_date' => $value['execution_date'] ?? null,
            ];
        }
        if ($collection === 'permissions_log') {
            $action = trim((string) ($value['action'] ?? ''));
            if ($action === '') return null;
            return [
                'user_id' => $user->id,
                'admin_name' => $value['admin_name'] ?? $user->name,
                'admin_role' => $value['admin_role'] ?? $user->role,
                'action' => $action,
                'department' => $value['department'] ?? null,
                'booking_id' => isset($value['booking_id']) && is_numeric($value['booking_id']) ? (int) $value['booking_id'] : null,
                'details' => $value,
            ];
        }
        if ($collection === 'site_settings') {
            $key = trim((string) ($value['key'] ?? $value['name'] ?? ''));
            if ($key === '') return null;
            return [
                'key' => $key,
                'value' => is_array($value['value'] ?? null) ? json_encode($value['value'], JSON_UNESCAPED_UNICODE) : (string) ($value['value'] ?? ''),
                'type' => $value['type'] ?? 'text',
                'details' => $value['details'] ?? $value,
            ];
        }
        return null;
    }

    private function handleBookings(Request $request, string $action, array $args)
    {
        $user = $request->user();
        $isAdmin = $user && in_array($user->role, ['admin', 'super_admin', 'bookings_manager'], true);

        if ($action === 'records.list') {
            $query = Booking::query()->latest();
            if (!$isAdmin) {
                $query->where('user_id', $user->id);
            }

            $records = $query->get()->map(fn (Booking $booking) => [
                'id' => (string) $booking->id,
                'value' => array_merge($booking->details ?? [], [
                    'guest_name' => $booking->guest_name,
                    'guestPhone' => $booking->guest_phone,
                    'service' => $booking->service,
                    'room' => $booking->room_type,
                    'nights' => $booking->nights,
                    'beds' => $booking->beds,
                    'total' => (float) $booking->final_price,
                    'currentPrice' => (float) $booking->final_price,
                    'bookingStatus' => strtolower($booking->status) === 'cancelled' ? 'cancelled' : $booking->status,
                    'createdAt' => $booking->created_at?->toISOString(),
                ]),
            ]);

            return response()->json(['data' => ['records' => $records]]);
        }

        if ($action === 'records.create') {
            $value = $args['value'] ?? [];
            $booking = Booking::create([
                'user_id' => $user->id,
                'guest_name' => $value['firstName'] ?? $value['guest_name'] ?? 'ضيف',
                'guest_phone' => $value['phone'] ?? $value['guest_phone'] ?? '',
                'service' => $value['service'] ?? '',
                'room_type' => $value['room'] ?? $value['room_type'] ?? 'رباعية',
                'nights' => (int) ($value['nights'] ?? 1),
                'beds' => (int) ($value['beds'] ?? 1),
                'base_price' => (float) ($value['offerPrice'] ?? $value['base_price'] ?? $value['total'] ?? 100),
                'bed_price' => (float) ($value['perBedPrice'] ?? $value['bed_price'] ?? 100),
                'final_price' => (float) ($value['total'] ?? $value['final_price'] ?? 100),
                'status' => $value['bookingStatus'] ?? 'PENDING',
                'booking_date_greg' => $value['checkInGreg'] ?? $value['booking_date_greg'] ?? null,
                'booking_date_hijri' => $value['checkInHijri'] ?? $value['booking_date_hijri'] ?? null,
                'checkout_date' => $value['checkoutGreg'] ?? null,
                'details' => $value,
            ]);
            $booking->stages()->create(['stage' => 'حجز', 'actor' => 'ضيف', 'action' => 'تم إنشاء الحجز']);

            return response()->json(['data' => [
                'id' => (string) $booking->id,
                'value' => array_merge($value, ['createdAt' => $booking->created_at?->toISOString()]),
            ]], 201);
        }

        if ($action === 'records.replace') {
            $booking = Booking::find((int) ($args['id'] ?? 0));
            if (!$booking) {
                return response()->json(['error' => 'الحجز غير موجود'], 404);
            }
            if (!$isAdmin && $booking->user_id !== $user->id) {
                return response()->json(['error' => 'غير مصرح لك بتعديل هذا الحجز'], 403);
            }

            $value = $args['value'] ?? [];
            $booking->fill([
                'guest_name' => $value['firstName'] ?? $value['guest_name'] ?? $booking->guest_name,
                'guest_phone' => $value['phone'] ?? $value['guest_phone'] ?? $booking->guest_phone,
                'nights' => (int) ($value['nights'] ?? $booking->nights),
                'beds' => (int) ($value['beds'] ?? $booking->beds),
                'final_price' => (float) ($value['total'] ?? $value['final_price'] ?? $booking->final_price),
                'status' => $value['bookingStatus'] ?? $booking->status,
                'details' => $value,
            ]);
            $booking->save();

            return response()->json(['data' => ['id' => (string) $booking->id, 'value' => $value]]);
        }

        if ($action === 'records.delete') {
            $booking = Booking::find((int) ($args['id'] ?? 0));
            if (!$booking) {
                return response()->json(['error' => 'الحجز غير موجود'], 404);
            }
            if (!$isAdmin && $booking->user_id !== $user->id) {
                return response()->json(['error' => 'غير مصرح لك بإلغاء هذا الحجز'], 403);
            }
            $booking->update([
                'status' => 'CANCELLED',
                'cancelled_at' => now(),
            ]);

            return response()->json(['data' => ['ok' => true]]);
        }

        return response()->json(['error' => 'الإجراء غير مدعوم للحجوزات'], 400);
    }
}
