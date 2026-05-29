<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenBeneficiaryClassificationController extends Controller
{
    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $classificationTable = $this->findLookupTable('classification');
        $categoryTable = $this->findLookupTable('category');

        return response()->json([
            'ok' => true,
            'meta' => [
                'classification_table' => $classificationTable,
                'category_table' => $categoryTable,
            ],
            'lookups' => [
                'classifications' => $classificationTable ? $this->lookupRows($classificationTable) : [],
                'categories' => $categoryTable ? $this->lookupRows($categoryTable) : [],
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $row = $this->findBeneficiary($id);

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        return response()->json([
            'ok' => true,
            'data' => [
                'beneficiary_classification_id' => $row->beneficiary_classification_id ?? null,
                'beneficiary_category_id' => $row->beneficiary_category_id ?? null,
            ],
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $beneficiary = $this->findBeneficiary($id);

        if (! $beneficiary) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $classificationTable = $this->findLookupTable('classification');
        $categoryTable = $this->findLookupTable('category');

        $classificationId = $request->input('beneficiary_classification_id') ?: null;
        $categoryId = $request->input('beneficiary_category_id') ?: null;

        $errors = [];

        if ($classificationId && (! $classificationTable || ! $this->lookupExists($classificationTable, (int) $classificationId))) {
            $errors['beneficiary_classification_id'] = 'تصنيف المستفيد المختار غير صحيح.';
        }

        if ($categoryId && (! $categoryTable || ! $this->lookupExists($categoryTable, (int) $categoryId))) {
            $errors['beneficiary_category_id'] = 'فئة المستفيد المختارة غير صحيحة.';
        }

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $oldData = [
            'beneficiary_classification_id' => $beneficiary->beneficiary_classification_id ?? null,
            'beneficiary_category_id' => $beneficiary->beneficiary_category_id ?? null,
        ];

        $newData = [
            'beneficiary_classification_id' => $classificationId ? (int) $classificationId : null,
            'beneficiary_category_id' => $categoryId ? (int) $categoryId : null,
        ];

        $db->table('BN_beneficiary')
            ->where('id', $id)
            ->update(array_merge($newData, [
                'updated_at' => now(),
            ]));

        $this->logChange(
            $request,
            $id,
            $context['user_id'] ?? null,
            'beneficiary.classification.updated',
            'BN_beneficiary',
            (string) $id,
            $oldData,
            $newData
        );

        return response()->json([
            'ok' => true,
            'message' => 'تم حفظ تصنيف وفئة المستفيد بنجاح.',
        ]);
    }

    private function findLookupTable(string $kind): ?string
    {
        $db = DB::connection('tenant');

        $tables = collect($db->select("
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
        "))->pluck('table_name')->all();

        $classificationCandidates = [
            'LK_beneficiary_classifications',
            'LK_BEN_beneficiary_classifications',
            'SET_beneficiary_classifications',
            'BN_beneficiary_classifications',
            'beneficiary_classifications',
        ];

        $categoryCandidates = [
            'LK_beneficiary_categories',
            'LK_BEN_beneficiary_categories',
            'SET_beneficiary_categories',
            'BN_beneficiary_categories',
            'beneficiary_categories',
        ];

        foreach ($kind === 'classification' ? $classificationCandidates : $categoryCandidates as $candidate) {
            if (in_array($candidate, $tables, true)) {
                return $candidate;
            }
        }

        foreach ($tables as $table) {
            $lower = strtolower($table);

            if ($kind === 'classification') {
                if (str_contains($lower, 'beneficiary') && str_contains($lower, 'classification')) {
                    return $table;
                }
            }

            if ($kind === 'category') {
                if (str_contains($lower, 'beneficiary') && str_contains($lower, 'categor')) {
                    return $table;
                }
            }
        }

        return null;
    }

    private function lookupRows(string $table): array
    {
        $db = DB::connection('tenant');
        $columns = $this->columns($table);

        $select = ['id'];

        foreach (['code', 'name_ar', 'name_en', 'sort_order', 'is_active'] as $column) {
            if (in_array($column, $columns, true)) {
                $select[] = $column;
            }
        }

        $query = $db->table($table)->select($select);

        if (in_array('is_active', $columns, true)) {
            $query->where('is_active', true);
        }

        if (in_array('sort_order', $columns, true)) {
            $query->orderBy('sort_order');
        }

        $query->orderBy('id');

        return $query->get()->map(function ($row) {
            return [
                'id' => $row->id,
                'code' => $row->code ?? null,
                'name_ar' => $row->name_ar ?? ('#' . $row->id),
                'name_en' => $row->name_en ?? null,
                'sort_order' => $row->sort_order ?? 0,
                'is_active' => $row->is_active ?? true,
            ];
        })->values()->all();
    }

    private function lookupExists(string $table, int $id): bool
    {
        $columns = $this->columns($table);

        $query = DB::connection('tenant')
            ->table($table)
            ->where('id', $id);

        if (in_array('is_active', $columns, true)) {
            $query->where('is_active', true);
        }

        return $query->exists();
    }

    private function columns(string $table): array
    {
        return collect(DB::connection('tenant')->select("
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = ?
        ", [$table]))->pluck('column_name')->all();
    }

    private function findBeneficiary(int $id): ?object
    {
        return DB::connection('tenant')
            ->table('BN_beneficiary')
            ->where('id', $id)
            ->whereNull('deleted_at')
            ->where(function ($query) {
                $query->whereNull('file_status_id')->orWhere('file_status_id', '<>', 20);
            })
            ->first();
    }

    private function logChange(
        Request $request,
        int $beneficiaryId,
        ?int $userId,
        string $action,
        string $tableName,
        string $recordId,
        ?array $oldData,
        ?array $newData
    ): void {
        DB::connection('tenant')->table('BN_LOG_change_logs')->insert([
            'beneficiary_id' => $beneficiaryId,
            'user_id' => $userId,
            'action' => $action,
            'table_name' => $tableName,
            'record_id' => $recordId,
            'old_data_json' => $oldData ? json_encode($oldData, JSON_UNESCAPED_UNICODE) : null,
            'new_data_json' => $newData ? json_encode($newData, JSON_UNESCAPED_UNICODE) : null,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
            'created_at' => now(),
        ]);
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
