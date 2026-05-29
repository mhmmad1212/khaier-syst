<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class BenWriteController extends Controller
{
    public function storeBeneficiary(Request $request): JsonResponse
    {
        try {
            $context = $this->resolveTenantUser($request);
            if ($context instanceof JsonResponse) {
                return $context;
            }

            $type = (string) $request->input('beneficiary_type', 'permanent');
            $nameAr = trim((string) $request->input('name_ar', ''));
            $identityNo = trim((string) $request->input('identity_no', ''));
            $mobile = trim((string) $request->input('mobile', ''));
            $nationalityId = $request->input('nationality_id');
            $genderCode = trim((string) $request->input('gender_code', ''));
            $beneficiaryCategoryId = $request->input('beneficiary_category_id') ?: null;
            $beneficiaryClassificationId = $request->input('beneficiary_classification_id') ?: null;

            $errors = [];

            if (! in_array($type, ['permanent', 'temporary'], true)) {
                $errors['beneficiary_type'] = 'نوع المستفيد غير صحيح.';
            }

            if ($nameAr === '') {
                $errors['name_ar'] = 'اسم المستفيد مطلوب.';
            }

            if (! preg_match('/^\d{10}$/', $identityNo)) {
                $errors['identity_no'] = 'رقم الهوية يجب أن يتكون من 10 أرقام فقط.';
            }

            if ($mobile !== '' && ! $this->isValidSaudiMobile($mobile)) {
                $errors['mobile'] = 'رقم الجوال يجب أن يتكون من 10 أرقام ويبدأ بصفر.';
            }

            if (! $nationalityId) {
                $errors['nationality_id'] = 'الجنسية مطلوبة.';
            }

            if ($genderCode === '') {
                $errors['gender_code'] = 'الجنس مطلوب.';
            }

            if ($errors) {
                return $this->validationError($errors);
            }

            $db = DB::connection('tenant');

            if (! Schema::connection('tenant')->hasTable('LK_countries')) {
                return response()->json([
                    'ok' => false,
                    'message' => 'جدول الجنسيات غير موجود. يرجى مراجعة الإعدادات.',
                    'errors' => [
                        'nationality_id' => 'جدول الجنسيات غير موجود.',
                    ],
                ], 422);
            }

            if (! $db->table('LK_countries')->where('id', $nationalityId)->where('is_active', true)->exists()) {
                return $this->validationError([
                    'nationality_id' => 'الجنسية المختارة غير صحيحة.',
                ]);
            }

            if (! Schema::connection('tenant')->hasTable('LK_genders')) {
                return response()->json([
                    'ok' => false,
                    'message' => 'جدول الجنس غير موجود. يرجى مراجعة الإعدادات.',
                    'errors' => [
                        'gender_code' => 'جدول الجنس غير موجود.',
                    ],
                ], 422);
            }

            if (! $db->table('LK_genders')->where('code', $genderCode)->where('is_active', true)->exists()) {
                return $this->validationError([
                    'gender_code' => 'الجنس المختار غير صحيح.',
                ]);
            }

            if ($beneficiaryCategoryId && ! $db->table('LK_beneficiary_categories')->where('id', $beneficiaryCategoryId)->where('is_active', true)->exists()) {
                return $this->validationError([
                    'beneficiary_category_id' => 'تصنيف المستفيد المختار غير صحيح.',
                ]);
            }

            if ($beneficiaryClassificationId && ! $db->table('LK_beneficiary_classifications')->where('id', $beneficiaryClassificationId)->where('is_active', true)->exists()) {
                return $this->validationError([
                    'beneficiary_classification_id' => 'فئة المستفيد المختارة غير صحيحة.',
                ]);
            }

            $existsQuery = $db->table('BN_beneficiary')
                ->where('identity_no', $identityNo);

            if (Schema::connection('tenant')->hasColumn('BN_beneficiary', 'deleted_at')) {
                $existsQuery->whereNull('deleted_at');
            }

            if ($existsQuery->exists()) {
                return $this->validationError([
                    'identity_no' => 'رقم الهوية/التصريح مسجل مسبقًا.',
                ]);
            }

            $id = $db->transaction(function () use ($db, $request, $type, $nameAr, $identityNo, $mobile, $nationalityId, $genderCode, $beneficiaryCategoryId, $beneficiaryClassificationId) {
                $now = now();

                $data = [
                    'beneficiary_type' => $type,
                    'name_ar' => $nameAr,
                    'name_en' => $request->input('name_en'),
                    'identity_no' => $identityNo,
                    'nationality_id' => $nationalityId,
                    'gender_code' => $genderCode,
                    'beneficiary_category_id' => $beneficiaryCategoryId,
                    'beneficiary_classification_id' => $beneficiaryClassificationId,
                    'mobile' => $mobile ?: null,
                    'email' => $request->input('email'),
                    'region_id' => $request->input('region_id') ?: null,
                    'governorate_id' => $request->input('governorate_id') ?: null,
                    'locality_id' => $request->input('locality_id') ?: null,
                    'district' => $request->input('district'),
                    'address' => $request->input('address'),
                    'file_status_id' => $this->defaultFileStatusId(),
                    'registration_at' => $now,
                    'notes' => $request->input('notes'),
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                return $db->table('BN_beneficiary')->insertGetId(
                    $this->onlyExistingColumns('BN_beneficiary', $data)
                );
            });

            return response()->json([
                'ok' => true,
                'message' => 'تم إضافة المستفيد بنجاح.',
                'id' => $id,
            ]);
        } catch (Throwable $e) {
            Log::error('BEN storeBeneficiary failed', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'ok' => false,
                'message' => 'حدث خطأ في الخادم أثناء حفظ المستفيد. تم تسجيل الخطأ في السجل.',
                'errors' => [
                    '_server' => $e->getMessage(),
                ],
            ], 500);
        }
    }


    public function updateClassification(Request $request, int $id): JsonResponse
    {
        try {
            $context = $this->resolveTenantUser($request);
            if ($context instanceof JsonResponse) {
                return $context;
            }

            $db = DB::connection('tenant');

            $beneficiary = $db->table('BN_beneficiary')
                ->where('id', $id)
                ->whereNull('deleted_at')
                ->where(function ($query) {
                    $query->whereNull('file_status_id')
                        ->orWhere('file_status_id', '<>', 20);
                })
                ->first();

            if (! $beneficiary) {
                return response()->json([
                    'ok' => false,
                    'message' => 'ملف المستفيد غير موجود.',
                ], 404);
            }

            $categoryId = $request->input('beneficiary_category_id') ?: null;
            $classificationId = $request->input('beneficiary_classification_id') ?: null;

            $errors = [];

            if ($categoryId && ! $db->table('LK_beneficiary_categories')->where('id', $categoryId)->where('is_active', true)->exists()) {
                $errors['beneficiary_category_id'] = 'تصنيف المستفيد المختار غير صحيح.';
            }

            if ($classificationId && ! $db->table('LK_beneficiary_classifications')->where('id', $classificationId)->where('is_active', true)->exists()) {
                $errors['beneficiary_classification_id'] = 'فئة المستفيد المختارة غير صحيحة.';
            }

            if ($errors) {
                return $this->validationError($errors);
            }

            $db->table('BN_beneficiary')
                ->where('id', $id)
                ->update([
                    'beneficiary_category_id' => $categoryId,
                    'beneficiary_classification_id' => $classificationId,
                    'updated_at' => now(),
                ]);

            return response()->json([
                'ok' => true,
                'message' => 'تم تحديث تصنيف المستفيد بنجاح.',
            ]);
        } catch (Throwable $e) {
            Log::error('BEN updateClassification failed', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'ok' => false,
                'message' => 'حدث خطأ في الخادم أثناء تحديث التصنيف.',
                'errors' => [
                    '_server' => $e->getMessage(),
                ],
            ], 500);
        }
    }

    public function storeEntity(Request $request): JsonResponse
    {
        try {
            $context = $this->resolveTenantUser($request);
            if ($context instanceof JsonResponse) {
                return $context;
            }

            $entityType = (string) $request->input('entity_type', '');
            $nameAr = trim((string) $request->input('name_ar', ''));
            $identityNo = trim((string) $request->input('identity_no', ''));
            $mobile = trim((string) $request->input('mobile', ''));
            $responsibleMobile = trim((string) $request->input('responsible_mobile', ''));

            $errors = [];

            if (! in_array($entityType, ['mosque', 'cemetery', 'charity', 'hospital'], true)) {
                $errors['entity_type'] = 'نوع الجهة غير صحيح.';
            }

            if ($nameAr === '') {
                $errors['name_ar'] = 'اسم الجهة مطلوب.';
            }

            if ($identityNo === '') {
                $errors['identity_no'] = 'الرقم التعريفي مطلوب.';
            }

            if ($mobile !== '' && ! $this->isValidSaudiMobile($mobile)) {
                $errors['mobile'] = 'رقم الجوال العام يجب أن يتكون من 10 أرقام ويبدأ بصفر.';
            }

            if ($responsibleMobile !== '' && ! $this->isValidSaudiMobile($responsibleMobile)) {
                $errors['responsible_mobile'] = 'رقم جوال المسؤول يجب أن يتكون من 10 أرقام ويبدأ بصفر.';
            }

            if ($errors) {
                return $this->validationError($errors);
            }

            $db = DB::connection('tenant');

            $entityTypeId = $db->table('LK_entity_types')
                ->where('code', $entityType)
                ->value('id');

            if (! $entityTypeId) {
                return $this->validationError([
                    'entity_type' => 'نوع الجهة غير موجود في الإعدادات.',
                ]);
            }

            $existsQuery = $db->table('BN_beneficiary')
                ->where('identity_no', $identityNo);

            if (Schema::connection('tenant')->hasColumn('BN_beneficiary', 'deleted_at')) {
                $existsQuery->whereNull('deleted_at');
            }

            if ($existsQuery->exists()) {
                return $this->validationError([
                    'identity_no' => 'رقم الهوية/التصريح مسجل مسبقًا.',
                ]);
            }

            $id = $db->transaction(function () use ($db, $request, $entityType, $entityTypeId, $nameAr, $identityNo, $mobile, $responsibleMobile) {
                $now = now();

                $mainData = [
                    'beneficiary_type' => 'entity',
                    'entity_type_id' => $entityTypeId,
                    'name_ar' => $nameAr,
                    'name_en' => $request->input('name_en'),
                    'identity_no' => $identityNo,
                    'mobile' => $mobile ?: null,
                    'email' => $request->input('email'),
                    'file_status_id' => $this->defaultFileStatusId(),
                    'registration_at' => $now,
                    'notes' => $request->input('notes'),
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                $beneficiaryId = $db->table('BN_beneficiary')->insertGetId(
                    $this->onlyExistingColumns('BN_beneficiary', $mainData)
                );

                if ($entityType === 'mosque') {
                    $this->insertDetail('BN_MSQ_mosques', [
                        'beneficiary_id' => $beneficiaryId,
                        'permit_no' => $identityNo,
                        'imam_name' => $request->input('responsible_name'),
                        'imam_mobile' => $responsibleMobile ?: null,
                        'city' => $request->input('city'),
                        'district' => $request->input('district'),
                        'address' => $request->input('address'),
                        'notes' => $request->input('detail_notes'),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                if ($entityType === 'cemetery') {
                    $this->insertDetail('BN_CEM_cemeteries', [
                        'beneficiary_id' => $beneficiaryId,
                        'permit_no' => $identityNo,
                        'supervisor_name' => $request->input('responsible_name'),
                        'supervisor_mobile' => $responsibleMobile ?: null,
                        'city' => $request->input('city'),
                        'district' => $request->input('district'),
                        'address' => $request->input('address'),
                        'notes' => $request->input('detail_notes'),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                if ($entityType === 'charity') {
                    $this->insertDetail('BN_ORG_organizations', [
                        'beneficiary_id' => $beneficiaryId,
                        'license_no' => $identityNo,
                        'responsible_person_name' => $request->input('responsible_name'),
                        'responsible_person_mobile' => $responsibleMobile ?: null,
                        'responsible_person_email' => $request->input('responsible_email'),
                        'city' => $request->input('city'),
                        'district' => $request->input('district'),
                        'address' => $request->input('address'),
                        'notes' => $request->input('detail_notes'),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                if ($entityType === 'hospital') {
                    // تم إلغاء استخدام جدول المستشفيات القديم. الجهات الصحية والمستشفيات تعتمد على جدول الجهات الصحية فقط.

                }

                return $beneficiaryId;
            });

            return response()->json([
                'ok' => true,
                'message' => 'تم إضافة الجهة بنجاح.',
                'id' => $id,
            ]);
        } catch (Throwable $e) {
            Log::error('BEN storeEntity failed', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'ok' => false,
                'message' => 'حدث خطأ في الخادم أثناء حفظ الجهة. تم تسجيل الخطأ في السجل.',
                'errors' => [
                    '_server' => $e->getMessage(),
                ],
            ], 500);
        }
    }

    private function validationError(array $errors): JsonResponse
    {
        return response()->json([
            'ok' => false,
            'message' => 'تحقق من الحقول المطلوبة.',
            'errors' => $errors,
        ], 422);
    }

    private function isValidSaudiMobile(string $mobile): bool
    {
        return (bool) preg_match('/^0\d{9}$/', $mobile);
    }

    private function insertDetail(string $table, array $data): void
    {
        if (! Schema::connection('tenant')->hasTable($table)) {
            return;
        }

        DB::connection('tenant')->table($table)->insert(
            $this->onlyExistingColumns($table, $data)
        );
    }

    private function onlyExistingColumns(string $table, array $data): array
    {
        $columns = Schema::connection('tenant')->getColumnListing($table);

        return collect($data)
            ->filter(fn ($value, $key) => in_array($key, $columns, true))
            ->all();
    }

    private function defaultFileStatusId(): ?int
    {
        if (! Schema::connection('tenant')->hasTable('LK_beneficiary_file_statuses')) {
            return null;
        }

        return DB::connection('tenant')
            ->table('LK_beneficiary_file_statuses')
            ->where('code', 'new')
            ->value('id')
            ?: 1;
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

        $user = DB::connection('tenant')
            ->table('USR_users')
            ->where('id', $loginToken->user_id)
            ->where('is_active', true)
            ->first();

        if (! $user) {
            return response()->json([
                'ok' => false,
                'message' => 'المستخدم غير فعال.',
            ], 401);
        }

        return [
            'association' => $association,
            'user' => $user,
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
