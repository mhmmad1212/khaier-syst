<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenHealthConditionsController extends Controller
{
    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $types = $db->table('LK_health_condition_types')
            ->where('is_active', true)
            ->orderBy('condition_category')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'condition_category', 'name_ar', 'name_en']);

        $degrees = $db->table('LK_health_condition_degrees')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'name_ar', 'name_en']);

        $healthcareEntityTypes = $db->table('LK_healthcare_entity_types')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'name_ar', 'name_en']);

        $healthcareEntities = $db->table('LK_healthcare_entities as h')
            ->leftJoin('LK_healthcare_entity_types as t', 't.id', '=', 'h.healthcare_entity_type_id')
            ->where('h.is_active', true)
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
            ]);

        return response()->json([
            'ok' => true,
            'lookups' => [
                'condition_types' => $types,
                'condition_degrees' => $degrees,
                'healthcare_entity_types' => $healthcareEntityTypes,
                'healthcare_entities' => $healthcareEntities,

                // توافق مؤقت للواجهة القديمة إن كانت تقرأ hospitals
                'hospitals' => $healthcareEntities,
            ],
        ]);
    }

    public function index(Request $request, int $beneficiaryId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        if (! $this->findBeneficiary($beneficiaryId)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $dependentId = $request->query('dependent_id');

        $query = $db->table('BN_HEA_health_conditions as h')
            ->leftJoin('LK_health_condition_types as t', 't.id', '=', 'h.health_condition_type_id')
            ->leftJoin('LK_health_condition_degrees as d', 'd.id', '=', 'h.health_condition_degree_id')
            ->leftJoin('BN_DEP_dependents as dep', 'dep.id', '=', 'h.dependent_id')
            ->leftJoin('LK_healthcare_entities as he', 'he.id', '=', 'h.healthcare_entity_id')
            ->leftJoin('LK_healthcare_entity_types as het', 'het.id', '=', 'he.healthcare_entity_type_id')
            ->where('h.beneficiary_id', $beneficiaryId)
            ->where('h.is_active', true);

        if ($request->boolean('self_only')) {
            $query->whereNull('h.dependent_id');
        } elseif ($dependentId !== null && $dependentId !== '') {
            $query->where('h.dependent_id', (int) $dependentId);
        }

        $rows = $query
            ->orderByDesc('h.id')
            ->get([
                'h.id',
                'h.beneficiary_id',
                'h.dependent_id',
                'dep.name_ar as dependent_name',
                'h.person_type',
                'h.health_condition_type_id',
                't.condition_category',
                't.name_ar as condition_type_name',
                'h.health_condition_degree_id',
                'd.name_ar as condition_degree_name',
                'h.diagnosis_date',
                'h.needs_followup',
                'h.healthcare_entity_id',
                'he.name_ar as healthcare_entity_name',
                'het.name_ar as healthcare_entity_type_name',
                'h.notes',
                'h.created_at',
                'h.updated_at',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function store(Request $request, int $beneficiaryId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        if (! $this->findBeneficiary($beneficiaryId)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $errors = $this->validatePayload($request, $beneficiaryId);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $dependentId = $request->input('dependent_id') ?: null;
        $typeId = (int) $request->input('health_condition_type_id');

        $duplicate = $db->table('BN_HEA_health_conditions')
            ->where('beneficiary_id', $beneficiaryId)
            ->where('health_condition_type_id', $typeId)
            ->where('is_active', true)
            ->when($dependentId, fn ($q) => $q->where('dependent_id', $dependentId), fn ($q) => $q->whereNull('dependent_id'))
            ->exists();

        if ($duplicate) {
            return response()->json([
                'ok' => false,
                'message' => 'هذا المرض أو الإعاقة مسجل مسبقًا لهذا الشخص.',
                'errors' => ['health_condition_type_id' => 'هذا المرض أو الإعاقة مسجل مسبقًا لهذا الشخص.'],
            ], 422);
        }

        $healthcareEntityId = $request->input('healthcare_entity_id') ?: $request->input('hospital_entity_id') ?: null;

        $newId = $db->table('BN_HEA_health_conditions')->insertGetId([
            'beneficiary_id' => $beneficiaryId,
            'dependent_id' => $dependentId,
            'person_type' => $dependentId ? 'dependent' : 'beneficiary',
            'person_id' => $dependentId ?: $beneficiaryId,
            'health_condition_type_id' => $typeId,
            'health_condition_degree_id' => $request->input('health_condition_degree_id') ?: null,
            'diagnosis_date' => $request->input('diagnosis_date') ?: null,
            'needs_followup' => (bool) $request->input('needs_followup', false),
            'healthcare_entity_id' => $healthcareEntityId,
            'hospital_entity_id' => null,
            'notes' => $request->input('notes') ?: null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $newData = (array) $db->table('BN_HEA_health_conditions')->where('id', $newId)->first();

        $this->logChange($request, $beneficiaryId, $context['user_id'] ?? null, 'health_condition.created', 'BN_HEA_health_conditions', (string) $newId, null, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة المرض أو الإعاقة بنجاح.',
            'id' => $newId,
        ]);
    }

    public function update(Request $request, int $beneficiaryId, int $conditionId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $record = $db->table('BN_HEA_health_conditions')
            ->where('id', $conditionId)
            ->where('beneficiary_id', $beneficiaryId)
            ->where('is_active', true)
            ->first();

        if (! $record) {
            return response()->json(['ok' => false, 'message' => 'سجل المرض أو الإعاقة غير موجود.'], 404);
        }

        $errors = $this->validatePayload($request, $beneficiaryId, $conditionId);

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $dependentId = $request->input('dependent_id') ?: null;
        $typeId = (int) $request->input('health_condition_type_id');

        $duplicate = $db->table('BN_HEA_health_conditions')
            ->where('beneficiary_id', $beneficiaryId)
            ->where('health_condition_type_id', $typeId)
            ->where('is_active', true)
            ->where('id', '<>', $conditionId)
            ->when($dependentId, fn ($q) => $q->where('dependent_id', $dependentId), fn ($q) => $q->whereNull('dependent_id'))
            ->exists();

        if ($duplicate) {
            return response()->json([
                'ok' => false,
                'message' => 'هذا المرض أو الإعاقة مسجل مسبقًا لهذا الشخص.',
                'errors' => ['health_condition_type_id' => 'هذا المرض أو الإعاقة مسجل مسبقًا لهذا الشخص.'],
            ], 422);
        }

        $oldData = (array) $record;
        $healthcareEntityId = $request->input('healthcare_entity_id') ?: $request->input('hospital_entity_id') ?: null;

        $db->table('BN_HEA_health_conditions')
            ->where('id', $conditionId)
            ->update([
                'dependent_id' => $dependentId,
                'person_type' => $dependentId ? 'dependent' : 'beneficiary',
                'person_id' => $dependentId ?: $beneficiaryId,
                'health_condition_type_id' => $typeId,
                'health_condition_degree_id' => $request->input('health_condition_degree_id') ?: null,
                'diagnosis_date' => $request->input('diagnosis_date') ?: null,
                'needs_followup' => (bool) $request->input('needs_followup', false),
                'healthcare_entity_id' => $healthcareEntityId,
                'hospital_entity_id' => null,
                'notes' => $request->input('notes') ?: null,
                'updated_at' => now(),
            ]);

        $newData = (array) $db->table('BN_HEA_health_conditions')->where('id', $conditionId)->first();

        $this->logChange($request, $beneficiaryId, $context['user_id'] ?? null, 'health_condition.updated', 'BN_HEA_health_conditions', (string) $conditionId, $oldData, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم تعديل المرض أو الإعاقة بنجاح.',
        ]);
    }

    public function destroy(Request $request, int $beneficiaryId, int $conditionId): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        $record = $db->table('BN_HEA_health_conditions')
            ->where('id', $conditionId)
            ->where('beneficiary_id', $beneficiaryId)
            ->where('is_active', true)
            ->first();

        if (! $record) {
            return response()->json(['ok' => false, 'message' => 'سجل المرض أو الإعاقة غير موجود.'], 404);
        }

        $oldData = (array) $record;

        $db->table('BN_HEA_health_conditions')
            ->where('id', $conditionId)
            ->update([
                'is_active' => false,
                'updated_at' => now(),
            ]);

        $newData = (array) $db->table('BN_HEA_health_conditions')->where('id', $conditionId)->first();

        $this->logChange($request, $beneficiaryId, $context['user_id'] ?? null, 'health_condition.deactivated', 'BN_HEA_health_conditions', (string) $conditionId, $oldData, $newData);

        return response()->json([
            'ok' => true,
            'message' => 'تم إيقاف سجل المرض أو الإعاقة بنجاح.',
        ]);
    }

    private function validatePayload(Request $request, int $beneficiaryId, ?int $currentId = null): array
    {
        $db = DB::connection('tenant');
        $errors = [];

        $dependentId = $request->input('dependent_id') ?: null;
        $typeId = $request->input('health_condition_type_id') ?: null;
        $degreeId = $request->input('health_condition_degree_id') ?: null;
        $healthcareEntityId = $request->input('healthcare_entity_id') ?: $request->input('hospital_entity_id') ?: null;

        if ($dependentId && ! $db->table('BN_DEP_dependents')->where('id', $dependentId)->where('beneficiary_id', $beneficiaryId)->where('is_active', true)->exists()) {
            $errors['dependent_id'] = 'التابع المختار غير صحيح أو لا يتبع هذا المستفيد.';
        }

        if (! $typeId) {
            $errors['health_condition_type_id'] = 'نوع المرض أو الإعاقة مطلوب.';
        } elseif (! $db->table('LK_health_condition_types')->where('id', $typeId)->where('is_active', true)->exists()) {
            $errors['health_condition_type_id'] = 'نوع المرض أو الإعاقة المختار غير صحيح.';
        }

        if (! $degreeId) {
            $errors['health_condition_degree_id'] = 'حالة المرض أو الإعاقة مطلوبة.';
        } elseif (! $db->table('LK_health_condition_degrees')->where('id', $degreeId)->where('is_active', true)->exists()) {
            $errors['health_condition_degree_id'] = 'حالة المرض أو الإعاقة المختارة غير صحيحة.';
        }

        if ($healthcareEntityId && ! $db->table('LK_healthcare_entities')->where('id', $healthcareEntityId)->where('is_active', true)->exists()) {
            $errors['healthcare_entity_id'] = 'الجهة الصحية المختارة غير صحيحة.';
        }

        return $errors;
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
