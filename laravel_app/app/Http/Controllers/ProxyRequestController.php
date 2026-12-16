<?php

namespace App\Http\Controllers;

use App\Models\ProxyRequest;
use Illuminate\Http\Request;

class ProxyRequestController extends Controller
{
    public function index(Request $request)
    {
        $query = ProxyRequest::with(['performer','program'])->latest();
        $user = $request->user();
        if (!$this->isAdmin($user)) $query->where('user_id', $user->id);
        if ($status = $request->string('status')->toString()) $query->where('status', $status);
        return response()->json($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function show(Request $request, ProxyRequest $proxyRequest)
    {
        $this->authorizeOwner($request, $proxyRequest);
        return response()->json($proxyRequest->load(['performer','program']));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'program_id' => ['nullable','integer','exists:programs,id'],
            'performer_id' => ['nullable','integer','exists:proxy_performers,id'],
            'service' => ['nullable','string','max:255'],
            'status' => ['nullable','string','max:50'],
            'price' => ['nullable','numeric','min:0'],
            'details' => ['nullable','array'],
            'execution_date' => ['nullable','date'],
        ]);
        $data['user_id'] = $request->user()->id;
        $data['service'] = $data['service'] ?? 'عمرة بالإنابة';
        $data['status'] = $data['status'] ?? 'awaiting_payment';
        return response()->json(ProxyRequest::create($data), 201);
    }

    public function update(Request $request, ProxyRequest $proxyRequest)
    {
        $this->authorizeOwner($request, $proxyRequest);
        $data = $request->validate([
            'performer_id' => ['nullable','integer','exists:proxy_performers,id'],
            'program_id' => ['nullable','integer','exists:programs,id'],
            'status' => ['sometimes','string','max:50'],
            'price' => ['nullable','numeric','min:0'],
            'details' => ['nullable','array'],
            'execution_date' => ['nullable','date'],
        ]);
        $proxyRequest->update($data);
        return response()->json($proxyRequest);
    }

    public function destroy(Request $request, ProxyRequest $proxyRequest)
    {
        $this->authorizeOwner($request, $proxyRequest);
        $proxyRequest->update(['status' => 'cancelled']);
        return response()->json(['message' => 'تم إلغاء طلب العمرة بالإنابة']);
    }

    private function authorizeOwner(Request $request, ProxyRequest $proxyRequest): void
    {
        $user = $request->user();
        if (!$this->isAdmin($user) && $proxyRequest->user_id !== $user?->id) abort(403);
    }

    private function isAdmin($user): bool
    {
        return $user && in_array($user->role, ['admin','super_admin','bookings_manager'], true);
    }
}
