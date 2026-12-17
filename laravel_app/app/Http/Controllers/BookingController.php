<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Services\BookingService;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Booking::query()->latest();

        if (!$this->isAdmin($user)) {
            $query->where('user_id', $user->id);
        }

        return response()->json($query->get());
    }

    public function show(Request $request, Booking $booking)
    {
        $this->authorizeBooking($request, $booking);

        return response()->json($booking->load(['stages', 'modifications', 'guests']));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'guest_name' => 'required|string|max:255',
            'guest_phone' => 'required|string|max:30',
            'service' => 'required|string|max:255',
            'room_type' => 'required|string|max:50',
            'nights' => 'required|integer|min:1',
            'beds' => 'required|integer|min:1',
            'base_price' => 'required|numeric|min:0',
            'booking_date_greg' => 'nullable|date',
            'booking_date_hijri' => 'nullable|string',
            'details' => 'nullable|array',
        ]);

        $data = BookingService::create($validated);
        $user = $request->user();
        $data['user_id'] = $user?->id;
        $data['details'] = $validated['details'] ?? [];

        $booking = Booking::create($data);
        $booking->stages()->create([
            'stage' => 'حجز',
            'actor' => 'ضيف',
            'action' => 'تم إنشاء الحجز',
        ]);

        return response()->json($booking, 201);
    }

    /**
     * حجز الزائر بلا حساب — راوت عام.
     * يقبل بيانات النموذج فقط، يتحقق منها بصرامة، ويُنشئ الحجز بحالة النظام الافتراضية.
     * لا يعيد إلا معرّف الحجز وحالته وسعره النهائي: لا بيانات ضيوف أخرى بأي شكل.
     */
    public function storeGuest(Request $request)
    {
        $validated = $request->validate([
            'guest_name' => 'required|string|min:2|max:120',
            'guest_phone' => ['required', 'string', 'max:30', 'regex:/^\+[1-9][0-9]{7,14}$/'],
            'service' => 'required|string|max:255',
            'room_type' => 'required|string|max:50',
            'nights' => 'required|integer|min:1|max:30',
            'beds' => 'required|integer|min:1|max:50',
            'base_price' => 'required|numeric|min:0|max:1000000',
            'booking_date_greg' => 'nullable|date',
            'booking_date_hijri' => 'nullable|string|max:120',
            'details' => 'nullable|array|max:20',
        ]);

        $details = $validated['details'] ?? [];
        if (!is_array($details) || !isset($details['nationality']) || trim((string) $details['nationality']) === '') {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'details.nationality' => ['الجنسية مطلوبة.'],
            ]);
        }

        $data = BookingService::create($validated);
        $data['user_id'] = null;
        $data['details'] = $details;

        $booking = Booking::create($data);
        $booking->stages()->create([
            'stage' => 'حجز',
            'actor' => 'ضيف',
            'action' => 'تم إنشاء الحجز من صفحة الزائر',
        ]);

        return response()->json([
            'id' => $booking->id,
            'status' => $booking->status,
            'final_price' => $booking->final_price,
        ], 201);
    }

    public function update(Request $request, Booking $booking)
    {
        $this->authorizeBooking($request, $booking);

        $validated = $request->validate([
            'guest_name' => 'sometimes|string|max:255',
            'guest_phone' => 'sometimes|string|max:30',
            'nights' => 'sometimes|integer|min:1',
            'beds' => 'sometimes|integer|min:1',
            'room_type' => 'sometimes|string|max:50',
            'booking_date_greg' => 'nullable|date',
            'booking_date_hijri' => 'nullable|string',
            'details' => 'nullable|array',
        ]);

        if (array_key_exists('details', $validated)) {
            $booking->details = array_merge($booking->details ?? [], $validated['details']);
            unset($validated['details']);
        }

        $booking->fill($validated);
        $booking->save();

        $booking->stages()->create([
            'stage' => 'تعديل',
            'actor' => 'المستخدم',
            'action' => 'تم تحديث الحجز',
        ]);

        return response()->json($booking);
    }

    public function cancel(Request $request, Booking $booking)
    {
        $this->authorizeBooking($request, $booking);

        $validated = $request->validate([
            'reason' => 'nullable|string|max:255',
        ]);

        $booking->update([
            'status' => 'CANCELLED',
            'cancel_reason' => $validated['reason'] ?? null,
            'cancelled_at' => now(),
        ]);

        $booking->stages()->create([
            'stage' => 'إلغاء',
            'actor' => 'المستخدم',
            'action' => 'تم إلغاء الحجز',
            'reason' => $validated['reason'] ?? null,
        ]);

        return response()->json($booking);
    }

    public function updatePrice(Request $request, Booking $booking)
    {
        $this->authorizeAdmin($request);
        $request->validate([
            'new_price' => 'required|numeric|min:0',
            'reason' => 'nullable|string|max:255',
        ]);

        $old = (float) $booking->final_price;
        $booking->update(['final_price' => $request->new_price, 'status' => 'pending_guest']);
        $booking->modifications()->create([
            'old_price' => $old,
            'new_price' => $request->new_price,
            'reason' => $request->reason,
        ]);

        WhatsAppService::sendApproveReject(
            $booking->guest_phone,
            (string) $booking->id,
            $old,
            (float) $request->new_price,
            $request->reason ?? ''
        );

        return response()->json(['ok' => true, 'old_price' => $old, 'new_price' => $request->new_price]);
    }

    public function guestDecision(Request $request, Booking $booking)
    {
        $this->authorizeBooking($request, $booking);
        $request->validate([
            'decision' => 'required|in:APPROVE,REJECT,REBOOK',
        ]);

        $decision = BookingService::guestDecision($request->decision);
        $booking->update(['status' => $decision]);
        $booking->modifications()->latest()->first()?->update(['guest_decision' => $decision]);

        return response()->json(['ok' => true, 'status' => $decision]);
    }

    private function authorizeBooking(Request $request, Booking $booking): void
    {
        $user = $request->user();
        if (!$this->isAdmin($user) && $booking->user_id !== $user?->id) {
            abort(403, 'غير مصرح لك بالوصول إلى هذا الحجز');
        }
    }

    private function authorizeAdmin(Request $request): void
    {
        if (!$this->isAdmin($request->user())) {
            abort(403, 'صلاحيات الإدارة مطلوبة');
        }
    }

    private function isAdmin($user): bool
    {
        return $user && in_array($user->role, ['admin', 'super_admin', 'bookings_manager'], true);
    }
}
