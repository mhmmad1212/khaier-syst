<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenBankController extends Controller
{
    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $banks = DB::connection('tenant')
            ->table('LK_banks')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get([
                'id',
                'code',
                'bank_code',
                'name_ar',
                'name_en',
                'account_number_length',
                'iban_length',
                'iban_prefix',
            ]);

        return response()->json([
            'ok' => true,
            'lookups' => [
                'banks' => $banks,
            ],
        ]);
    }

    public function bank(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $row = DB::connection('tenant')
            ->table('BN_beneficiary as b')
            ->leftJoin('LK_banks as bank', 'bank.id', '=', 'b.bank_id')
            ->where('b.id', $id)
            ->whereNull('b.deleted_at')
            ->where(function ($query) {
                $query->whereNull('b.file_status_id')->orWhere('b.file_status_id', '<>', 20);
            })
            ->first([
                'b.id',
                'b.bank_id',
                'bank.name_ar as bank_name',
                'b.bank_iban as iban',
                'b.bank_account_no as account_no',
                'b.is_bank_account_for_beneficiary as is_account_for_beneficiary',
                'b.bank_account_holder_name as account_holder_name',
                'b.bank_account_holder_identity_no as account_holder_identity_no',
                'b.bank_notes as notes',
                'b.updated_at',
            ]);

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        return response()->json([
            'ok' => true,
            'bank' => $row,
        ]);
    }

    public function saveBank(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $beneficiary = $db->table('BN_beneficiary')
            ->where('id', $id)
            ->whereNull('deleted_at')
            ->where(function ($query) {
                $query->whereNull('file_status_id')->orWhere('file_status_id', '<>', 20);
            })
            ->first();

        if (! $beneficiary) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $bankId = $request->input('bank_id') ?: null;
        $iban = strtoupper(trim((string) $request->input('iban', '')));
        $iban = preg_replace('/\s+/', '', $iban);
        $accountNo = trim((string) $request->input('account_no', ''));
        $isAccountForBeneficiary = (bool) $request->input('is_account_for_beneficiary', true);
        $accountHolderName = trim((string) $request->input('account_holder_name', ''));
        $accountHolderIdentityNo = trim((string) $request->input('account_holder_identity_no', ''));
        $notes = $request->input('notes') ?: null;

        $errors = [];

        if (! $bankId) {
            $errors['bank_id'] = 'اسم البنك مطلوب.';
        } elseif (! $db->table('LK_banks')->where('id', $bankId)->where('is_active', true)->exists()) {
            $errors['bank_id'] = 'البنك المختار غير صحيح.';
        }

        if ($iban === '' && $accountNo === '') {
            $errors['iban'] = 'أدخل الآيبان أو رقم الحساب.';
            $errors['account_no'] = 'أدخل الآيبان أو رقم الحساب.';
        }

        if ($iban !== '' && ! preg_match('/^SA[0-9A-Z]{22}$/', $iban)) {
            $errors['iban'] = 'الآيبان السعودي يجب أن يبدأ بـ SA ويتكون من 24 خانة.';
        }

        if (! $isAccountForBeneficiary) {
            if ($accountHolderName === '') {
                $errors['account_holder_name'] = 'اسم صاحب الحساب مطلوب إذا لم يكن الحساب باسم المستفيد.';
            }

            if ($accountHolderIdentityNo === '') {
                $errors['account_holder_identity_no'] = 'رقم هوية صاحب الحساب مطلوب إذا لم يكن الحساب باسم المستفيد.';
            } elseif (! preg_match('/^\d{10}$/', $accountHolderIdentityNo)) {
                $errors['account_holder_identity_no'] = 'رقم هوية صاحب الحساب يجب أن يتكون من 10 أرقام.';
            }
        }

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $oldRow = $db->table('BN_beneficiary')->where('id', $id)->first();

        $db->table('BN_beneficiary')
            ->where('id', $id)
            ->update([
                'bank_id' => (int) $bankId,
                'bank_iban' => $iban ?: null,
                'bank_account_no' => $accountNo ?: null,
                'is_bank_account_for_beneficiary' => $isAccountForBeneficiary,
                'bank_account_holder_name' => $isAccountForBeneficiary ? null : $accountHolderName,
                'bank_account_holder_identity_no' => $isAccountForBeneficiary ? null : $accountHolderIdentityNo,
                'bank_notes' => $notes,
                'updated_at' => now(),
            ]);

        $newRow = $db->table('BN_beneficiary')->where('id', $id)->first();

        $this->logChange(
            $request,
            $id,
            $context['user_id'] ?? null,
            'beneficiary.bank.updated',
            'BN_beneficiary',
            (string) $id,
            $oldRow ? (array) $oldRow : null,
            $newRow ? (array) $newRow : null
        );

        return response()->json([
            'ok' => true,
            'message' => 'تم حفظ بيانات البنك بنجاح.',
        ]);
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
