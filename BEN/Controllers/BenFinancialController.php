<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenFinancialController extends Controller
{
    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'lookups' => [
                'income_types' => $db->table('LK_financial_income_types')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'sort_order', 'is_active']),

                'expense_types' => $db->table('LK_financial_expense_types')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'sort_order', 'is_active']),
            ],
        ]);
    }

    public function index(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $rows = DB::connection('tenant')
            ->table('BN_FIN_financial_records as r')
            ->leftJoin('LK_financial_income_types as it', 'it.id', '=', 'r.income_type_id')
            ->leftJoin('LK_financial_expense_types as et', 'et.id', '=', 'r.expense_type_id')
            ->where('r.beneficiary_id', $id)
            ->where('r.is_active', true)
            ->orderByDesc('r.record_date')
            ->orderByDesc('r.id')
            ->get([
                'r.id',
                'r.beneficiary_id',
                'r.record_type',
                'r.income_type_id',
                'r.expense_type_id',
                DB::raw("CASE WHEN r.record_type = 'income' THEN it.name_ar ELSE et.name_ar END as type_name"),
                'r.amount',
                'r.record_date',
                'r.notes',
                'r.created_at',
                'r.updated_at',
            ]);

        $incomeTotal = $rows->where('record_type', 'income')->sum('amount');
        $expenseTotal = $rows->where('record_type', 'expense')->sum('amount');

        return response()->json([
            'ok' => true,
            'data' => $rows,
            'summary' => [
                'income_total' => (float) $incomeTotal,
                'expense_total' => (float) $expenseTotal,
                'net_total' => (float) $incomeTotal - (float) $expenseTotal,
            ],
        ]);
    }

    public function store(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        [$payload, $errors] = $this->validatedPayload($request, $id);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $db = DB::connection('tenant');

        $recordId = $db->table('BN_FIN_financial_records')
            ->insertGetId(array_merge($payload, [
                'created_at' => now(),
                'updated_at' => now(),
            ]));

        $newRow = (array) $db->table('BN_FIN_financial_records')->where('id', $recordId)->first();

        $this->logChange(
            $request,
            $id,
            $context['user_id'] ?? null,
            'beneficiary.financial.created',
            'BN_FIN_financial_records',
            (string) $recordId,
            null,
            $newRow
        );

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة السجل المالي بنجاح.',
            'id' => $recordId,
        ]);
    }

    public function update(Request $request, int $id, int $recordId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table('BN_FIN_financial_records')
            ->where('id', $recordId)
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'السجل المالي غير موجود أو غير نشط.'], 404);
        }

        [$payload, $errors] = $this->validatedPayload($request, $id);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $oldRow = (array) $row;

        $db->table('BN_FIN_financial_records')
            ->where('id', $recordId)
            ->update(array_merge($payload, [
                'updated_at' => now(),
            ]));

        $newRow = (array) $db->table('BN_FIN_financial_records')->where('id', $recordId)->first();

        $this->logChange(
            $request,
            $id,
            $context['user_id'] ?? null,
            'beneficiary.financial.updated',
            'BN_FIN_financial_records',
            (string) $recordId,
            $oldRow,
            $newRow
        );

        return response()->json([
            'ok' => true,
            'message' => 'تم تعديل السجل المالي بنجاح.',
        ]);
    }

    public function deactivate(Request $request, int $id, int $recordId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table('BN_FIN_financial_records')
            ->where('id', $recordId)
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'السجل المالي غير موجود أو غير نشط.'], 404);
        }

        $oldRow = (array) $row;

        $db->table('BN_FIN_financial_records')
            ->where('id', $recordId)
            ->update([
                'is_active' => false,
                'updated_at' => now(),
            ]);

        $newRow = (array) $db->table('BN_FIN_financial_records')->where('id', $recordId)->first();

        $this->logChange(
            $request,
            $id,
            $context['user_id'] ?? null,
            'beneficiary.financial.deactivated',
            'BN_FIN_financial_records',
            (string) $recordId,
            $oldRow,
            $newRow
        );

        return response()->json([
            'ok' => true,
            'message' => 'تم إيقاف السجل المالي بنجاح.',
        ]);
    }

    private function validatedPayload(Request $request, int $beneficiaryId): array
    {
        $db = DB::connection('tenant');

        $recordType = trim((string) $request->input('record_type'));
        $incomeTypeId = $request->input('income_type_id') ?: null;
        $expenseTypeId = $request->input('expense_type_id') ?: null;
        $amount = $request->input('amount');
        $recordDate = $request->input('record_date') ?: now()->toDateString();
        $notes = $request->input('notes') ?: null;

        $errors = [];

        if (! in_array($recordType, ['income', 'expense'], true)) {
            $errors['record_type'] = 'نوع السجل المالي مطلوب.';
        }

        if ($recordType === 'income') {
            if (! $incomeTypeId) {
                $errors['income_type_id'] = 'نوع الدخل مطلوب.';
            } elseif (! $db->table('LK_financial_income_types')->where('id', $incomeTypeId)->where('is_active', true)->exists()) {
                $errors['income_type_id'] = 'نوع الدخل المختار غير صحيح.';
            }

            $expenseTypeId = null;
        }

        if ($recordType === 'expense') {
            if (! $expenseTypeId) {
                $errors['expense_type_id'] = 'نوع المصروف مطلوب.';
            } elseif (! $db->table('LK_financial_expense_types')->where('id', $expenseTypeId)->where('is_active', true)->exists()) {
                $errors['expense_type_id'] = 'نوع المصروف المختار غير صحيح.';
            }

            $incomeTypeId = null;
        }

        if ($amount === null || $amount === '') {
            $errors['amount'] = 'المبلغ مطلوب.';
        } elseif (! is_numeric($amount) || (float) $amount <= 0) {
            $errors['amount'] = 'المبلغ يجب أن يكون رقمًا أكبر من صفر.';
        }

        return [[
            'beneficiary_id' => $beneficiaryId,
            'record_type' => $recordType,
            'income_type_id' => $incomeTypeId ? (int) $incomeTypeId : null,
            'expense_type_id' => $expenseTypeId ? (int) $expenseTypeId : null,
            'amount' => round((float) $amount, 2),
            'record_date' => $recordDate,
            'notes' => $notes,
            'is_active' => true,
        ], $errors];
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
