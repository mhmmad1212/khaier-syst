<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class BeneficiarySettingsController extends Controller
{
    private array $sections = [
        'beneficiary-categories' => [
            'table' => 'LK_beneficiary_categories',
            'title' => 'تصنيفات المستفيدين',
        ],
        'beneficiary-classifications' => [
            'table' => 'LK_beneficiary_classifications',
            'title' => 'فئات المستفيدين',
        ],
        'housing-classifications' => [
            'table' => 'LK_housing_classifications',
            'title' => 'تصنيفات السكن',
        ],
            'payment-methods' => [
                'table' => 'LK_payment_methods',
                'title' => 'طرق الدفع',
            ],
            'housing-conditions' => [
                'table' => 'LK_housing_conditions',
                'title' => 'حالات السكن',
            ],
        'income-types' => [
            'table' => 'LK_financial_income_types',
            'title' => 'أنواع الدخل',
        ],
        'expense-types' => [
            'table' => 'LK_financial_expense_types',
            'title' => 'أنواع المصروفات',
        ],
    ];

    public function fixed(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'lookups' => [
                'file_statuses' => $db->table('LK_beneficiary_file_statuses')
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'is_active', 'is_system', 'is_final', 'is_visible']),

                'entity_types' => $db->table('LK_entity_types')
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'is_active', 'is_system']),

                'housing_types' => $db->table('LK_housing_types')
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'is_active', 'is_system']),
            ],
        ]);
    }

    public function index(Request $request, string $section): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if ($section === 'attachment-types') {
            return $this->attachmentTypesIndex();
        }

        $config = $this->sectionConfig($section);
        if ($config instanceof JsonResponse) return $config;

        $rows = DB::connection('tenant')
            ->table($config['table'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'name_ar', 'name_en', 'is_active', 'sort_order']);

        return response()->json([
            'ok' => true,
            'data' => $rows,
            'title' => $config['title'],
        ]);
    }

    public function store(Request $request, string $section): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if ($section === 'attachment-types') {
            return $this->attachmentTypesStore($request);
        }

        $config = $this->sectionConfig($section);
        if ($config instanceof JsonResponse) return $config;

        $nameAr = trim((string) $request->input('name_ar'));
        $nameEn = trim((string) $request->input('name_en'));

        if ($nameAr === '') {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => [
                    'name_ar' => 'الاسم بالعربي مطلوب.',
                ],
            ], 422);
        }

        $db = DB::connection('tenant');

        $exists = $db->table($config['table'])
            ->where('name_ar', $nameAr)
            ->exists();

        if ($exists) {
            return response()->json([
                'ok' => false,
                'message' => 'هذا الاسم مضاف مسبقًا.',
                'errors' => [
                    'name_ar' => 'هذا الاسم مضاف مسبقًا.',
                ],
            ], 422);
        }

        $maxSort = (int) $db->table($config['table'])->max('sort_order');

        $id = $db->table($config['table'])->insertGetId(
            $this->onlyExistingColumns($config['table'], [
                'name_ar' => $nameAr,
                'name_en' => $nameEn ?: null,
                'is_active' => true,
                'sort_order' => $maxSort + 1,
                'created_at' => now(),
                'updated_at' => now(),
            ])
        );

        return response()->json([
            'ok' => true,
            'message' => 'تمت الإضافة بنجاح.',
            'id' => $id,
        ]);
    }

    public function toggle(Request $request, string $section, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if ($section === 'attachment-types') {
            return $this->toggleAttachmentType($id);
        }

        $config = $this->sectionConfig($section);
        if ($config instanceof JsonResponse) return $config;

        $db = DB::connection('tenant');

        $row = $db->table($config['table'])->where('id', $id)->first();

        if (! $row) {
            return response()->json([
                'ok' => false,
                'message' => 'السجل غير موجود.',
            ], 404);
        }

        $db->table($config['table'])
            ->where('id', $id)
            ->update([
                'is_active' => ! (bool) $row->is_active,
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم تحديث الحالة.',
        ]);
    }

    private function attachmentTypesIndex(): JsonResponse
    {
        $rows = DB::connection('tenant')
            ->table('ATT_attachment_types as a')
            ->leftJoin('LK_entity_types as et', 'et.id', '=', 'a.applies_to_entity_type_id')
            ->orderBy('a.module_code')
            ->orderBy('a.classification')
            ->orderBy('a.sort_order')
            ->orderBy('a.id')
            ->get([
                'a.id',
                'a.module_code',
                'a.classification',
                'a.name_ar',
                'a.name_en',
                'a.is_required',
                'a.is_active',
                'a.applies_to_beneficiary_type',
                'a.applies_to_entity_type_id',
                'et.name_ar as entity_type_name',
                'a.sort_order',
            ]);

        return response()->json([
            'ok' => true,
            'data' => $rows,
            'title' => 'أنواع المرفقات المطلوبة',
        ]);
    }

    private function attachmentTypesStore(Request $request): JsonResponse
    {
        $nameAr = trim((string) $request->input('name_ar'));
        $classification = trim((string) $request->input('classification', 'beneficiary_file'));
        $moduleCode = trim((string) $request->input('module_code', 'BEN'));
        $isRequired = (bool) $request->input('is_required', false);
        $appliesToBeneficiaryType = $request->input('applies_to_beneficiary_type') ?: null;
        $appliesToEntityTypeId = $request->input('applies_to_entity_type_id') ?: null;

        $errors = [];

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم المرفق مطلوب.';
        }

        if (! in_array($classification, ['beneficiary_file', 'entity_file', 'housing', 'health', 'financial'], true)) {
            $errors['classification'] = 'تصنيف المرفق غير صحيح.';
        }

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $db = DB::connection('tenant');

        $exists = $db->table('ATT_attachment_types')
            ->where('module_code', $moduleCode)
            ->where('classification', $classification)
            ->where('name_ar', $nameAr)
            ->exists();

        if ($exists) {
            return response()->json([
                'ok' => false,
                'message' => 'هذا المرفق مضاف مسبقًا.',
                'errors' => [
                    'name_ar' => 'هذا المرفق مضاف مسبقًا.',
                ],
            ], 422);
        }

        $maxSort = (int) $db->table('ATT_attachment_types')
            ->where('module_code', $moduleCode)
            ->where('classification', $classification)
            ->max('sort_order');

        $data = [
            'module_code' => $moduleCode,
            'classification' => $classification,
            'name_ar' => $nameAr,
            'name_en' => $request->input('name_en') ?: null,
            'is_required' => $isRequired,
            'is_active' => true,
            'applies_to_beneficiary_type' => $appliesToBeneficiaryType,
            'applies_to_entity_type_id' => $appliesToEntityTypeId,
            'sort_order' => $maxSort + 1,
            'created_at' => now(),
            'updated_at' => now(),
        ];

        $id = $db->table('ATT_attachment_types')->insertGetId(
            $this->onlyExistingColumns('ATT_attachment_types', $data)
        );

        return response()->json([
            'ok' => true,
            'message' => 'تمت إضافة نوع المرفق بنجاح.',
            'id' => $id,
        ]);
    }

    private function toggleAttachmentType(int $id): JsonResponse
    {
        $db = DB::connection('tenant');

        $row = $db->table('ATT_attachment_types')->where('id', $id)->first();

        if (! $row) {
            return response()->json([
                'ok' => false,
                'message' => 'السجل غير موجود.',
            ], 404);
        }

        $db->table('ATT_attachment_types')
            ->where('id', $id)
            ->update([
                'is_active' => ! (bool) $row->is_active,
                'updated_at' => now(),
            ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم تحديث الحالة.',
        ]);
    }

    private function serverError(Throwable $e, string $context): JsonResponse
    {
        Log::error($context, [
            'message' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
        ]);

        return response()->json([
            'ok' => false,
            'message' => 'حدث خطأ في الخادم أثناء حفظ الإعداد. تم تسجيل الخطأ في السجل.',
            'errors' => [
                '_server' => $e->getMessage(),
            ],
        ], 500);
    }

    private function sectionConfig(string $section): array|JsonResponse
    {
        if (! isset($this->sections[$section])) {
            return response()->json([
                'ok' => false,
                'message' => 'قسم الإعدادات غير صحيح.',
            ], 404);
        }

        return $this->sections[$section];
    }

    private function onlyExistingColumns(string $table, array $data): array
    {
        $columns = Schema::connection('tenant')->getColumnListing($table);

        return collect($data)
            ->filter(fn ($value, $key) => in_array($key, $columns, true))
            ->all();
    }

    private function resolveTenantUser(Request $request): array|JsonResponse
    {
        $accessId = trim((string) ($request->header('X-Dithar-Access-Id') ?: $request->query('access_id', '')));
        $authorization = (string) $request->header('Authorization', '');
        $token = trim(Str::replaceFirst('Bearer', '', $authorization));

        if ($accessId === '' || $token === '') {
            return response()->json([
                'ok' => false,
                'message' => 'بيانات الجلسة غير مكتملة.',
            ], 401);
        }

        $association = DB::table('SYS_associations')
            ->select(['id', 'access_id', 'name_ar', 'database_name', 'status', 'subscription_status'])
            ->where('access_id', $accessId)
            ->first();

        if (! $association || $association->status !== 'active' || $association->subscription_status !== 'active') {
            return response()->json([
                'ok' => false,
                'message' => 'الجمعية غير فعالة أو غير موجودة.',
            ], 403);
        }

        $this->configureTenantConnection($association->database_name);

        $loginToken = DB::connection('tenant')
            ->table('USR_login_tokens')
            ->where('token_hash', hash('sha256', $token))
            ->where(function ($query) {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->first();

        if (! $loginToken) {
            return response()->json([
                'ok' => false,
                'message' => 'انتهت الجلسة أو التوكن غير صحيح.',
            ], 401);
        }

        return ['association' => $association];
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
