<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HrSettingsController extends Controller
{
    private array $sections = [
        'job-titles' => [
            'table' => 'HR_job_titles',
            'title' => 'المسميات الوظيفية',
        ],
        'departments' => [
            'table' => 'HR_departments',
            'title' => 'الأقسام',
        ],
    ];

    public function index(Request $request, string $section): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $config = $this->sectionConfig($section);
        if (! $config) {
            return response()->json(['ok' => false, 'message' => 'قسم إعدادات الموارد البشرية غير صحيح.'], 404);
        }

        $rows = DB::connection('tenant')
            ->table($config['table'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'name_ar', 'name_en', 'sort_order', 'is_active', 'created_at', 'updated_at']);

        return response()->json([
            'ok' => true,
            'section' => $section,
            'title' => $config['title'],
            'data' => $rows,
        ]);
    }

    public function store(Request $request, string $section): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $config = $this->sectionConfig($section);
        if (! $config) {
            return response()->json(['ok' => false, 'message' => 'قسم إعدادات الموارد البشرية غير صحيح.'], 404);
        }

        $payload = $this->validatedPayload($request, $config['table']);

        if ($payload['errors']) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $payload['errors'],
            ], 422);
        }

        $id = DB::connection('tenant')->table($config['table'])->insertGetId([
            'code' => $payload['code'],
            'name_ar' => $payload['name_ar'],
            'name_en' => $payload['name_en'],
            'sort_order' => $payload['sort_order'],
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'id' => $id,
            'message' => 'تمت الإضافة بنجاح.',
        ]);
    }

    public function update(Request $request, string $section, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $config = $this->sectionConfig($section);
        if (! $config) {
            return response()->json(['ok' => false, 'message' => 'قسم إعدادات الموارد البشرية غير صحيح.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table($config['table'])->where('id', $id)->first();
        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'السجل غير موجود.'], 404);
        }

        $payload = $this->validatedPayload($request, $config['table'], $id);

        if ($payload['errors']) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $payload['errors'],
            ], 422);
        }

        $db->table($config['table'])->where('id', $id)->update([
            'code' => $payload['code'],
            'name_ar' => $payload['name_ar'],
            'name_en' => $payload['name_en'],
            'sort_order' => $payload['sort_order'],
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم التعديل بنجاح.',
        ]);
    }

    public function toggle(Request $request, string $section, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $config = $this->sectionConfig($section);
        if (! $config) {
            return response()->json(['ok' => false, 'message' => 'قسم إعدادات الموارد البشرية غير صحيح.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table($config['table'])->where('id', $id)->first();
        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'السجل غير موجود.'], 404);
        }

        $db->table($config['table'])->where('id', $id)->update([
            'is_active' => ! (bool) $row->is_active,
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => (bool) $row->is_active ? 'تم إيقاف السجل.' : 'تم تفعيل السجل.',
        ]);
    }

    private function sectionConfig(string $section): ?array
    {
        return $this->sections[$section] ?? null;
    }

    private function validatedPayload(Request $request, string $table, ?int $ignoreId = null): array
    {
        $db = DB::connection('tenant');

        $code = trim((string) $request->input('code', ''));
        $nameAr = trim((string) $request->input('name_ar', ''));
        $nameEn = trim((string) $request->input('name_en', ''));
        $sortOrder = (int) $request->input('sort_order', 0);

        $errors = [];

        if ($nameAr === '') {
            $errors['name_ar'] = 'الاسم بالعربي مطلوب.';
        }

        if ($code !== '') {
            $query = $db->table($table)->where('code', $code);
            if ($ignoreId) {
                $query->where('id', '<>', $ignoreId);
            }

            if ($query->exists()) {
                $errors['code'] = 'الكود مستخدم سابقًا.';
            }
        }

        return [
            'code' => $code ?: null,
            'name_ar' => $nameAr,
            'name_en' => $nameEn ?: null,
            'sort_order' => $sortOrder,
            'errors' => $errors,
        ];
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

        return [
            'association' => $association,
            'user_id' => $loginToken->user_id ?? null,
        ];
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
