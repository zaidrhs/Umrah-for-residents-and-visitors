<?php

namespace App\Http\Controllers;

use App\Models\SiteSetting;
use Illuminate\Http\Request;

class SiteSettingsController extends Controller
{
    /* إعدادات الموقع لم تعد عامة: كانت تُقرأ من أي زائر بلا داعٍ (الصفحة لا تستخدمها) */
    public function index(Request $request) { $this->authorizeAdmin($request); return response()->json(SiteSetting::orderBy('key')->get()); }
    public function show(Request $request, SiteSetting $setting) { $this->authorizeAdmin($request); return response()->json($setting); }

    public function update(Request $request)
    {
        $this->authorizeAdmin($request);
        $data = $request->validate([
            'settings' => ['required','array','min:1'],
            'settings.*.key' => ['required','string','max:100'],
            'settings.*.value' => ['nullable'],
            'settings.*.type' => ['nullable','in:text,number,boolean,json,url,email'],
            'settings.*.details' => ['nullable','array'],
        ]);
        foreach ($data['settings'] as $setting) {
            $value = is_array($setting['value'] ?? null)
                ? json_encode($setting['value'], JSON_UNESCAPED_UNICODE)
                : (string) ($setting['value'] ?? '');
            SiteSetting::updateOrCreate(
                ['key' => $setting['key']],
                ['value' => $value, 'type' => $setting['type'] ?? 'text', 'details' => $setting['details'] ?? null]
            );
        }
        return response()->json(SiteSetting::orderBy('key')->get());
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        if (!$user || !in_array($user->role, ['admin','super_admin'], true)) abort(403);
    }
}
