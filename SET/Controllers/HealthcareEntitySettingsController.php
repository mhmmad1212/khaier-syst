<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HealthcareEntitySettingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $types = $db->table('LK_healthcare_entity_types')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'name_ar', 'name_en']);

        $rows = $db->table('LK_healthcare_entities as h')
            ->leftJoin('LK_healthcare_entity_types as t', 't.id', '=', 'h.healthcare_entity_type_id')
            ->orderByDesc('h.is_active')
            ->orderBy('h.sort_order')
            ->orderBy('h.name_ar')
            ->get([
                'h.id',
                'h.healthcare_entity_type_id',
                't.code as healthcare_entity_type_code',
                't.name_ar as healthcare_entity_type_name',
                'h.code',
                'h.name_ar',
                'h.name_en',
                'h.license_no',
                'h.phone',
                'h.address',
                'h.sort_order',
                'h.is_active',
                'h.created_at',
                'h.updated_at',
            ]);

        return response()->json([
            'ok' => true,
            'types' => $types,
            'data' => $rows,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');
        $errors = $this->validatePayload($request);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $code = trim((string) $request->input('code', ''));

        if ($code !== '' && $db->table('LK_healthcare_entities')->where('code', $code)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'كود الجهة الصحية مستخدم مسبقًا.',
                'errors' => ['code' => 'كود الجهة الصحية مستخدم مسبقًا.'],
            ], 422);
        }

        $id = $db->table('LK_healthcare_entities')->insertGetId([
            'healthcare_entity_type_id' => $request->input('healthcare_entity_type_id') ?: null,
            'code' => $code ?: null,
            'name_ar' => trim((string) $request->input('name_ar')),
            'name_en' => $request->input('name_en') ?: null,
            'license_no' => $request->input('license_no') ?: null,
            'phone' => $request->input('phone') ?: null,
            'address' => $request->input('address') ?: null,
            'sort_order' => (int) $request->input('sort_order', 0),
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة الجهة الصحية بنجاح.',
            'id' => $id,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $row = $db->table('LK_healthcare_entities')->where('id', $id)->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'الجهة الصحية غير موجودة.'], 404);
        }

        $errors = $this->validatePayload($request);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $code = trim((string) $request->input('code', ''));

        if ($code !== '' && $db->table('LK_healthcare_entities')->where('code', $code)->where('id', '<>', $id)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'كود الجهة الصحية مستخدم مسبقًا.',
                'errors' => ['code' => 'كود الجهة الصحية مستخدم مسبقًا.'],
            ], 422);
        }

        $db->table('LK_healthcare_entities')
            ->where('id', $id)
            ->update([
                'healthcare_entity_type_id' => $request->input('healthcare_entity_type_id') ?: null,
                'code' => $code ?: null,
                'name_ar' => trim((string) $request->input('name_ar')),
                'name_en' => $request->input('name_en') ?: null,
                'license_no' => $request->input('license_no') ?: null,
                'phone' => $request->input('phone') ?: null,
                'address' => $request->input('address') ?: null,
                'sort_order' => (int) $request->input('sort_order', 0),
                'is_active' => (bool) $request->input('is_active', true),
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم تعديل الجهة الصحية بنجاح.',
        ]);
    }

    public function deactivate(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $row = $db->table('LK_healthcare_entities')->where('id', $id)->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'الجهة الصحية غير موجودة.'], 404);
        }

        $db->table('LK_healthcare_entities')
            ->where('id', $id)
            ->update([
                'is_active' => false,
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إيقاف الجهة الصحية بنجاح.',
        ]);
    }

    private function validatePayload(Request $request): array
    {
        $db = DB::connection('tenant');
        $errors = [];

        $typeId = $request->input('healthcare_entity_type_id') ?: null;
        $nameAr = trim((string) $request->input('name_ar', ''));
        $phone = trim((string) $request->input('phone', ''));

        if (! $typeId) {
            $errors['healthcare_entity_type_id'] = 'نوع الجهة الصحية مطلوب.';
        } elseif (! $db->table('LK_healthcare_entity_types')->where('id', $typeId)->where('is_active', true)->exists()) {
            $errors['healthcare_entity_type_id'] = 'نوع الجهة الصحية المختار غير صحيح.';
        }

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم الجهة الصحية مطلوب.';
        }

        if ($phone !== '' && ! preg_match('/^[0-9+\-\s]{7,20}$/', $phone)) {
            $errors['phone'] = 'رقم الهاتف غير صحيح.';
        }

        return $errors;
    }

    private function resolveTenantUser(Request $request): array|JsonResponse
    {
        $accessId = trim((string) ($request->header('X-Dithar-Access-Id') ?: $request->query('access_id', '')));
        $authorization = (string) $request->header('Authorization', '');
        $token = trim(Str::replaceFirst('Bearer', '', $authorization));

        if ($accessId === '' || $token === '') {
            return response()->json(['ok' => false, 'message' => 'بيانات الجلسة غير مكتملة.'], 401);
        }

        $association = DB::table('SYS_associations')
            ->select(['id', 'access_id', 'name_ar', 'database_name', 'status', 'subscription_status'])
            ->where('access_id', $accessId)
            ->first();

        if (! $association || $association->status !== 'active' || $association->subscription_status !== 'active') {
            return response()->json(['ok' => false, 'message' => 'الجمعية غير فعالة أو غير موجودة.'], 403);
        }

        $this->configureTenantConnection($association->database_name);

        $loginToken = DB::connection('tenant')
            ->table('USR_login_tokens')
            ->where('token_hash', hash('sha256', $token))
            ->where(function ($query) {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->first();

        if (! $loginToken) {
            return response()->json(['ok' => false, 'message' => 'انتهت الجلسة أو التوكن غير صحيح.'], 401);
        }

        return ['association' => $association, 'user_id' => $loginToken->user_id ?? null];
    }

    private function configureTenantConnection(string $databaseName): void
    {
        $central = Config::get('database.connections.pgsql');

        Config::set('database.connections.tenant', array_merge($central, [
            'database' => $databaseName,
        ]));

        DB::purge('tenant');
        DB::reconnect('tenant');
    }
}
