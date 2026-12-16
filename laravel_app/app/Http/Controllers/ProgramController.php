<?php

namespace App\Http\Controllers;

use App\Models\Program;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProgramController extends Controller
{
    public function index() { return response()->json(Program::latest()->paginate(15)); }
    public function show(Program $program) { return response()->json($program); }

    public function store(Request $request)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'slug' => ['nullable','string','max:255','unique:programs,slug'],
            'description' => ['nullable','string','max:5000'],
            'status' => ['nullable','in:active,inactive,hidden'],
            'details' => ['nullable','array'],
        ]);
        $data['slug'] = $data['slug'] ?? Str::slug($data['name']);
        $data['status'] = $data['status'] ?? 'active';
        return response()->json(Program::create($data), 201);
    }

    public function update(Request $request, Program $program)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'name' => ['sometimes','string','max:255'],
            'slug' => ['nullable','string','max:255','unique:programs,slug,' . $program->id],
            'description' => ['nullable','string','max:5000'],
            'status' => ['sometimes','in:active,inactive,hidden'],
            'details' => ['nullable','array'],
        ]);
        $program->update($data);
        return response()->json($program);
    }

    public function destroy(Request $request, Program $program)
    {
        $this->authorizeAdmin($request);
        $program->delete();
        return response()->json(['message' => 'تم حذف البرنامج']);
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['admin','super_admin','bookings_manager'], true)) abort(403);
    }
}
