<?php

namespace App\Http\Controllers;

use App\Models\PermissionsLog;
use Illuminate\Http\Request;

class PermissionsLogController extends Controller
{
    public function index(Request $request)
    {
        $this->authorizeAdmin($request);
        $query = PermissionsLog::with('user')->latest();
        if ($department = $request->string('department')->toString()) $query->where('department', $department);
        if ($action = $request->string('action')->toString()) $query->where('action', 'like', "%{$action}%");
        return response()->json($query->paginate((int) $request->integer('per_page', 25)));
    }

    public function store(Request $request)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'admin_name' => ['nullable','string','max:255'],
            'admin_role' => ['nullable','string','max:100'],
            'action' => ['required','string','max:255'],
            'department' => ['nullable','string','max:100'],
            'booking_id' => ['nullable','integer','exists:bookings,id'],
            'details' => ['nullable','array'],
        ]);
        $data['user_id'] = $request->user()->id;
        $data['admin_name'] = $data['admin_name'] ?? $request->user()->name;
        $data['admin_role'] = $data['admin_role'] ?? $request->user()->role;
        return response()->json(PermissionsLog::create($data), 201);
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['admin','super_admin','bookings_manager'], true)) abort(403);
    }
}
