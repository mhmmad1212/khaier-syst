<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BenProfileExtraController extends Controller
{
    public function family(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $rows = DB::connection('tenant')
            ->table('BN_DEP_dependents as d')
            ->leftJoin('LK_genders as g', 'g.code', '=', 'd.gender_code')
            ->where('d.beneficiary_id', $id)
            ->where('d.is_active', true)
            ->orderByDesc('d.id')
            ->get([
                'd.id',
                'd.name_ar',
                'd.identity_no',
                'd.relationship',
                'd.gender_code',
                'g.name_ar as gender_name',
                'd.birth_date',
                'd.mobile',
                'd.is_orphan',
                'd.breadwinner_death_date',
                'd.education_stage',
                'd.education_institution',
                'd.bank_name',
                'd.bank_account_no',
                'd.notes',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function storeFamily(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $nameAr = trim((string) $request->input('name_ar'));
        $relationship = trim((string) $request->input('relationship'));
        $identityNo = trim((string) $request->input('identity_no'));
        $mobile = trim((string) $request->input('mobile', ''));
        $genderCode = trim((string) $request->input('gender_code', ''));
        $birthDate = $request->input('birth_date') ?: null;
        $isOrphan = (bool) $request->input('is_orphan', false);
        $breadwinnerDeathDate = $request->input('breadwinner_death_date') ?: null;

        $errors = [];

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم التابع مطلوب.';
        }

        if ($identityNo === '') {
            $errors['identity_no'] = 'رقم هوية التابع مطلوب.';
        } elseif (! preg_match('/^\d{10}$/', $identityNo)) {
            $errors['identity_no'] = 'رقم الهوية يجب أن يتكون من 10 أرقام.';
        }

        if ($relationship === '') {
            $errors['relationship'] = 'صلة القرابة مطلوبة.';
        }

        if (! $birthDate) {
            $errors['birth_date'] = 'تاريخ الميلاد مطلوب.';
        }

        if ($mobile !== '' && ! preg_match('/^0\d{9}$/', $mobile)) {
            $errors['mobile'] = 'رقم الجوال يجب أن يتكون من 10 أرقام ويبدأ بصفر.';
        }

        if ($genderCode !== '' && ! $db->table('LK_genders')->where('code', $genderCode)->where('is_active', true)->exists()) {
            $errors['gender_code'] = 'الجنس المختار غير صحيح.';
        }

        if ($isOrphan && ! $breadwinnerDeathDate) {
            $errors['breadwinner_death_date'] = 'تاريخ وفاة العائل مطلوب إذا كان التابع يتيمًا.';
        }

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $newId = $db->table('BN_DEP_dependents')->insertGetId([
            'beneficiary_id' => $id,
            'name_ar' => $nameAr,
            'identity_no' => $identityNo,
            'relationship' => $relationship,
            'gender_code' => $genderCode ?: null,
            'birth_date' => $birthDate,
            'mobile' => $mobile ?: null,
            'is_orphan' => $isOrphan,
            'breadwinner_death_date' => $isOrphan ? $breadwinnerDeathDate : null,
            'education_stage' => $request->input('education_stage') ?: null,
            'education_institution' => $request->input('education_institution') ?: null,
            'bank_name' => $request->input('bank_name') ?: null,
            'bank_account_no' => $request->input('bank_account_no') ?: null,
            'notes' => $request->input('notes') ?: null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة التابع بنجاح.',
            'id' => $newId,
        ]);
    }

    public function bank(Request $request, int $id): JsonResponse
    {
        return app(\App\Modules\BEN\Controllers\BenBankController::class)->bank($request, $id);
    }


    public function saveBank(Request $request, int $id): JsonResponse
    {
        return app(\App\Modules\BEN\Controllers\BenBankController::class)->saveBank($request, $id);
    }


    public function health(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $rows = DB::connection('tenant')
            ->table('BN_HEA_health_conditions')
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->orderByDesc('id')
            ->get([
                'id',
                'health_status',
                'chronic_diseases',
                'disability_type',
                'needs_medical_support',
                'notes',
                'created_at',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function storeHealth(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $healthStatus = trim((string) $request->input('health_status'));

        if ($healthStatus === '') {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => ['health_status' => 'الحالة الصحية مطلوبة.'],
            ], 422);
        }

        $newId = DB::connection('tenant')->table('BN_HEA_health_conditions')->insertGetId([
            'beneficiary_id' => $id,
            'health_status' => $healthStatus,
            'chronic_diseases' => $request->input('chronic_diseases') ?: null,
            'disability_type' => $request->input('disability_type') ?: null,
            'needs_medical_support' => (bool) $request->input('needs_medical_support', false),
            'notes' => $request->input('notes') ?: null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['ok' => true, 'message' => 'تم إضافة السجل الصحي بنجاح.', 'id' => $newId]);
    }

    public function attachments(Request $request, int $id): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'types' => [],
            'attachments' => [],
            'data' => [],
            'message' => 'تم تعطيل المرفقات مؤقتًا إلى حين اعتماد تصميم Cloudflare R2.',
        ]);
    }



    public function uploadAttachment(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        if (! $this->findBeneficiary($id)) {
            return response()->json(['ok' => false, 'message' => 'ملف المستفيد غير موجود.'], 404);
        }

        $db = DB::connection('tenant');

        $attachmentTypeId = $request->input('attachment_type_id') ?: null;
        $file = $request->file('file');

        $errors = [];

        if (! $attachmentTypeId) $errors['attachment_type_id'] = 'نوع المرفق مطلوب.';

        if ($attachmentTypeId && ! $db->table('ATT_attachment_types')->where('id', $attachmentTypeId)->where('is_active', true)->exists()) {
            $errors['attachment_type_id'] = 'نوع المرفق المختار غير صحيح.';
        }

        if (! $file || ! $file->isValid()) {
            $errors['file'] = 'الملف مطلوب أو غير صالح.';
        }

        if ($file && $file->isValid() && $file->getSize() > 10 * 1024 * 1024) {
            $errors['file'] = 'حجم الملف يجب ألا يتجاوز 10MB.';
        }

        if ($errors) {
            return response()->json(['ok' => false, 'message' => 'تحقق من الحقول المطلوبة.', 'errors' => $errors], 422);
        }

        $dir = storage_path('app/dithar/beneficiary-attachments/' . $id);
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }

        $extension = $file->getClientOriginalExtension();
        $storedName = uniqid('att_', true) . ($extension ? '.' . $extension : '');
        $file->move($dir, $storedName);

        $storedPath = 'dithar/beneficiary-attachments/' . $id . '/' . $storedName;

        $newId = $db->table('ATT_attachments')->insertGetId([
            'beneficiary_id' => $id,
            'attachment_type_id' => $attachmentTypeId,
            'original_name' => $file->getClientOriginalName(),
            'stored_name' => $storedName,
            'stored_path' => $storedPath,
            'mime_type' => $file->getClientMimeType(),
            'size_bytes' => $file->getSize(),
            'notes' => $request->input('notes') ?: null,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['ok' => true, 'message' => 'تم رفع المرفق بنجاح.', 'id' => $newId]);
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
