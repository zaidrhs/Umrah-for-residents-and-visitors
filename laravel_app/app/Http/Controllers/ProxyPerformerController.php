<?php

namespace App\Http\Controllers;

use App\Models\ProxyPerformer;
use Illuminate\Http\Request;

class ProxyPerformerController extends Controller
{
    public function index(Request $request)
    {
        /* أسماء وأرقام المناديب لم تعد عامة */
        $this->authorizeAdmin($request);
        $query = ProxyPerformer::latest();
        if ($request->boolean('active_only')) $query->where('active', true);
        if ($search = $request->string('search')->toString()) {
            $query->where(fn($q) => $q->where('name','like',"{$search}%")->orWhere('phone','like',"{$search}%"));
        }
        return response()->json($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function show(Request $request, ProxyPerformer $performer) { $this->authorizeAdmin($request); return response()->json($performer); }

    public function store(Request $request)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'phone' => ['required','string','max:30','unique:proxy_performers,phone'],
            'nationality' => ['nullable','string','max:100'],
            'section' => ['nullable','string','max:255'],
            'active' => ['nullable','boolean'],
            'details' => ['nullable','array'],
        ]);
        $data['active'] = $data['active'] ?? true;
        return response()->json(ProxyPerformer::create($data), 201);
    }

    public function update(Request $request, ProxyPerformer $performer)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'name' => ['sometimes','string','max:255'],
            'phone' => ['sometimes','string','max:30','unique:proxy_performers,phone,' . $performer->id],
            'nationality' => ['nullable','string','max:100'],
            'section' => ['nullable','string','max:255'],
            'active' => ['sometimes','boolean'],
            'details' => ['nullable','array'],
        ]);
        $performer->update($data);
        return response()->json($performer);
    }

    public function destroy(Request $request, ProxyPerformer $performer)
    {
        $this->authorizeAdmin($request);
        $performer->delete();
        return response()->json(['message' => 'تم حذف المؤدي']);
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['admin','super_admin','bookings_manager'], true)) abort(403);
    }
}
