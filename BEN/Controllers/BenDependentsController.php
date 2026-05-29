<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenDependentsController extends Controller
{
    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'lookups' => [
                'relationships' => $db->table('LK_relationships')
                    ->where('is_active', true)
                    ->orderBy('sort_order')->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en']),

                'genders' => $db->table('LK_genders')
                    ->where('is_active', true)
                    ->orderBy('sort_order')->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en']),

                'education_stages' => $db->table('LK_education_stages')
                    ->where('is_active', true)
                    ->orderBy('sort_order')->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en']),

                'education_institutions' => $db->table('LK_education_institutions')
                    ->where('is_active', true)
                    ->orderBy('sort_order')->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en']),

                'banks' => $db->table('LK_banks')
                    ->where('is_active', true)
                    ->orderBy('sort_order')->orderBy('id')
                    ->get(['id', 'code', 'bank_code', 'name_ar', 'name_en', 'account_number_length', 'iban_length', 'iban_prefix']),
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
            ->table('BN_DEP_dependents as d')
            ->leftJoin('LK_relationships as r', 'r.id', '=', 'd.relationship_id')
            ->leftJoin('LK_genders as g', 'g.code', '=', 'd.gender_code')
            ->leftJoin('LK_education_stages as es', 'es.id', '=', 'd.education_stage_id')
            ->leftJoin('LK_education_institutions as ei', 'ei.id', '=', 'd.education_institution_id')
            ->leftJoin('LK_banks as b', 'b.id', '=', 'd.bank_id')
            ->where('d.beneficiary_id', $id)
            ->where('d.is_active', true)
            ->orderByDesc('d.id')
            ->get([
                'd.id',
                'd.name_ar',
                'd.identity_no',
                'd.relationship_id',
                'r.name_ar as relationship_name',
                'd.gender_code',
                'g.name_ar as gender_name',
                'd.birth_date',
                'd.mobile',
                'd.is_orphan',
                'd.is_student',
                'd.breadwinner_death_date',
                'd.education_stage_id',
                'es.name_ar as education_stage_name',
                'd.education_institution_id',
                'ei.name_ar as education_institution_name',
                'd.bank_id',
                'b.name_ar as bank_name',
                'd.bank_account_no',
                'd.notes',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function store(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');
        [$payload, $errors] = $this->validatedPayload($request, $id);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $newId = $db->table('BN_DEP_dependents')->insertGetId(array_merge($payload, [
            'beneficiary_id' => $id,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        $newData = (array) $db->table('BN_DEP_dependents')->where('id', $newId)->first();

        $this->logChange($request, $id, $context['user_id'] ?? null, 'dependent.created', 'BN_DEP_dependents', (string) $newId, null, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة التابع بنجاح.',
            'id' => $newId,
        ]);
    }

    public function update(Request $request, int $id, int $dependentId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table('BN_DEP_dependents')
            ->where('id', $dependentId)
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'التابع غير موجود أو غير نشط.'], 404);
        }

        [$payload, $errors] = $this->validatedPayload($request, $id);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $oldData = (array) $row;

        $db->table('BN_DEP_dependents')
            ->where('id', $dependentId)
            ->update(array_merge($payload, [
                'updated_at' => now(),
            ]));

        $newData = (array) $db->table('BN_DEP_dependents')->where('id', $dependentId)->first();

        $this->logChange($request, $id, $context['user_id'] ?? null, 'dependent.updated', 'BN_DEP_dependents', (string) $dependentId, $oldData, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم تعديل التابع بنجاح.',
        ]);
    }

    public function deactivate(Request $request, int $id, int $dependentId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $row = $db->table('BN_DEP_dependents')
            ->where('id', $dependentId)
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->first();

        if (! $row) {
            return response()->json(['ok' => false, 'message' => 'التابع غير موجود أو غير نشط.'], 404);
        }

        $oldData = (array) $row;

        $db->table('BN_DEP_dependents')
            ->where('id', $dependentId)
            ->update([
                'is_active' => false,
                'updated_at' => now(),
            ]);

        $newData = (array) $db->table('BN_DEP_dependents')->where('id', $dependentId)->first();

        $this->logChange($request, $id, $context['user_id'] ?? null, 'dependent.deactivated', 'BN_DEP_dependents', (string) $dependentId, $oldData, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم حذف/إيقاف التابع بنجاح.',
        ]);
    }

    private function validatedPayload(Request $request, int $beneficiaryId): array
    {
        $db = DB::connection('tenant');

        $nameAr = trim((string) $request->input('name_ar'));
        $identityNo = trim((string) $request->input('identity_no'));
        $relationshipId = $request->input('relationship_id') ?: null;
        $genderCode = trim((string) $request->input('gender_code', ''));
        $birthDate = $request->input('birth_date') ?: null;
        $mobile = trim((string) $request->input('mobile', ''));
        $isOrphan = (bool) $request->input('is_orphan', false);
        $isStudent = (bool) $request->input('is_student', false);
        $breadwinnerDeathDate = $request->input('breadwinner_death_date') ?: null;
        $educationStageId = $request->input('education_stage_id') ?: null;
        $educationInstitutionId = $request->input('education_institution_id') ?: null;
        $bankId = $request->input('bank_id') ?: null;
        $bankAccountNo = strtoupper(trim((string) $request->input('bank_account_no', '')));
        $bankAccountNo = preg_replace('/\s+/', '', $bankAccountNo);
        $notes = $request->input('notes') ?: null;

        if (! $isStudent) {
            $educationStageId = null;
            $educationInstitutionId = null;
        }

        $errors = [];

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم التابع مطلوب.';
        }

        if ($identityNo === '') {
            $errors['identity_no'] = 'رقم هوية التابع مطلوب.';
        } elseif (! preg_match('/^\d{10}$/', $identityNo)) {
            $errors['identity_no'] = 'رقم هوية التابع يجب أن يتكون من 10 أرقام.';
        }

        if (! $relationshipId) {
            $errors['relationship_id'] = 'صلة القرابة مطلوبة.';
        } elseif (! $db->table('LK_relationships')->where('id', $relationshipId)->where('is_active', true)->exists()) {
            $errors['relationship_id'] = 'صلة القرابة المختارة غير صحيحة.';
        }

        if ($genderCode === '') {
            $errors['gender_code'] = 'الجنس مطلوب.';
        } elseif (! $db->table('LK_genders')->where('code', $genderCode)->where('is_active', true)->exists()) {
            $errors['gender_code'] = 'الجنس المختار غير صحيح.';
        }

        if ($mobile !== '' && ! preg_match('/^0\d{9}$/', $mobile)) {
            $errors['mobile'] = 'رقم الجوال يجب أن يتكون من 10 أرقام ويبدأ بصفر.';
        }

        if ($isOrphan && ! $breadwinnerDeathDate) {
            $errors['breadwinner_death_date'] = 'تاريخ وفاة العائل مطلوب إذا كان التابع يتيمًا.';
        }

        if ($educationStageId && ! $db->table('LK_education_stages')->where('id', $educationStageId)->where('is_active', true)->exists()) {
            $errors['education_stage_id'] = 'المرحلة التعليمية المختارة غير صحيحة.';
        }

        if ($educationInstitutionId && ! $db->table('LK_education_institutions')->where('id', $educationInstitutionId)->where('is_active', true)->exists()) {
            $errors['education_institution_id'] = 'المؤسسة التعليمية المختارة غير صحيحة.';
        }

        if ($bankId && ! $db->table('LK_banks')->where('id', $bankId)->where('is_active', true)->exists()) {
            $errors['bank_id'] = 'البنك المختار غير صحيح.';
        }

        if ($bankAccountNo !== '' && ! preg_match('/^SA[A-Z0-9]{22}$/', $bankAccountNo)) {
            $errors['bank_account_no'] = 'آيبان التابع يجب أن يكون 24 خانة ويبدأ بـ SA.';
        }

        $relationshipName = $relationshipId ? $db->table('LK_relationships')->where('id', $relationshipId)->value('name_ar') : null;
        $educationStageName = $educationStageId ? $db->table('LK_education_stages')->where('id', $educationStageId)->value('name_ar') : null;
        $educationInstitutionName = $educationInstitutionId ? $db->table('LK_education_institutions')->where('id', $educationInstitutionId)->value('name_ar') : null;
        $bankName = $bankId ? $db->table('LK_banks')->where('id', $bankId)->value('name_ar') : null;

        return [[
            'name_ar' => $nameAr,
            'identity_no' => $identityNo,
            'relationship_id' => $relationshipId,
            'relationship' => $relationshipName,
            'gender_code' => $genderCode,
            'birth_date' => $birthDate,
            'mobile' => $mobile ?: null,
            'is_orphan' => $isOrphan,
            'is_student' => $isStudent,
            'breadwinner_death_date' => $isOrphan ? $breadwinnerDeathDate : null,
            'education_stage_id' => $educationStageId,
            'education_stage' => $educationStageName,
            'education_institution_id' => $educationInstitutionId,
            'education_institution' => $educationInstitutionName,
            'bank_id' => $bankId,
            'bank_name' => $bankName,
            'bank_account_no' => $bankAccountNo ?: null,
            'notes' => $notes,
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
