<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class EducationInstitutionSettingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $rows = DB::connection('tenant')
            ->table('LK_education_institutions')
            ->orderByDesc('is_active')
            ->orderBy('sort_order')
            ->orderBy('name_ar')
            ->get(['id', 'code', 'name_ar', 'name_en', 'sort_order', 'is_active', 'created_at', 'updated_at']);

        return response()->json([
            'ok' => true,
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

        if ($code !== '' && $db->table('LK_education_institutions')->where('code', $code)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'كود المؤسسة التعليمية مستخدم مسبقًا.',
                'errors' => ['code' => 'كود المؤسسة التعليمية مستخدم مسبقًا.'],
            ], 422);
        }

        $id = $db->table('LK_education_institutions')->insertGetId([
            'code' => $code ?: null,
            'name_ar' => trim((string) $request->input('name_ar')),
            'name_en' => $request->input('name_en') ?: null,
            'sort_order' => (int) $request->input('sort_order', 0),
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة المؤسسة التعليمية بنجاح.',
            'id' => $id,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');
        $row = $db->table('LK_education_institutions')->where('id', $id)->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'المؤسسة التعليمية غير موجودة.'], 404);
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

        if ($code !== '' && $db->table('LK_education_institutions')->where('code', $code)->where('id', '<>', $id)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'كود المؤسسة التعليمية مستخدم مسبقًا.',
                'errors' => ['code' => 'كود المؤسسة التعليمية مستخدم مسبقًا.'],
            ], 422);
        }

        $db->table('LK_education_institutions')
            ->where('id', $id)
            ->update([
                'code' => $code ?: null,
                'name_ar' => trim((string) $request->input('name_ar')),
                'name_en' => $request->input('name_en') ?: null,
                'sort_order' => (int) $request->input('sort_order', 0),
                'is_active' => (bool) $request->input('is_active', true),
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم تعديل المؤسسة التعليمية بنجاح.',
        ]);
    }

    public function deactivate(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');
        $row = $db->table('LK_education_institutions')->where('id', $id)->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'المؤسسة التعليمية غير موجودة.'], 404);
        }

        $db->table('LK_education_institutions')
            ->where('id', $id)
            ->update([
                'is_active' => false,
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إيقاف المؤسسة التعليمية بنجاح.',
        ]);
    }

    private function validatePayload(Request $request): array
    {
        $errors = [];
        $nameAr = trim((string) $request->input('name_ar', ''));

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم المؤسسة التعليمية مطلوب.';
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
