<?php

namespace App\Modules\BEN\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;

class BenDataController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'summary' => [
                'beneficiaries_total' => $db->table('BN_beneficiary')->whereNull('deleted_at')->whereIn('beneficiary_type', ['permanent', 'temporary'])->count(),
                'permanent_total' => $db->table('BN_beneficiary')->whereNull('deleted_at')->where('beneficiary_type', 'permanent')->count(),
                'temporary_total' => $db->table('BN_beneficiary')->whereNull('deleted_at')->where('beneficiary_type', 'temporary')->count(),
                'entities_total' => $db->table('BN_beneficiary')->whereNull('deleted_at')->where('beneficiary_type', 'entity')->count(),
                'mosques_total' => $this->countEntitiesByCode('mosque'),
                'cemeteries_total' => $this->countEntitiesByCode('cemetery'),
                'charities_total' => $this->countEntitiesByCode('charity'),
                'active_total' => $db->table('BN_beneficiary as b')
                    ->whereNull('b.deleted_at')
                    ->where('b.file_status_id', 4)
                    ->count(),
                'needs_update_total' => $db->table('BN_beneficiary')
                    ->whereNull('deleted_at')
                    ->whereNotNull('next_update_at')
                    ->whereDate('next_update_at', '<=', now()->toDateString())
                    ->count(),
            ],
        ]);
    }

    public function beneficiaries(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $rows = DB::connection('tenant')
            ->table('BN_beneficiary as b')
            ->leftJoin('LK_beneficiary_file_statuses as fs', 'fs.id', '=', 'b.file_status_id')
            ->leftJoin('LK_countries as c', 'c.id', '=', 'b.nationality_id')
            ->leftJoin('LK_beneficiary_categories as bc', 'bc.id', '=', 'b.beneficiary_category_id')
            ->leftJoin('LK_beneficiary_classifications as bcl', 'bcl.id', '=', 'b.beneficiary_classification_id')
            ->leftJoin('LK_sa_regions as r', 'r.id', '=', 'b.region_id')
            ->leftJoin('LK_sa_governorates as g', 'g.id', '=', 'b.governorate_id')
            ->leftJoin('LK_sa_localities as l', 'l.id', '=', 'b.locality_id')
            ->whereNull('b.deleted_at')
            ->where(function ($q) { $q->whereNull('b.file_status_id')->orWhere('b.file_status_id', '<>', 20); })
            ->whereIn('b.beneficiary_type', ['permanent', 'temporary'])
            ->orderByDesc('b.id')
            ->limit(100)
            ->get([
                'b.id',
                'b.name_ar',
                'b.identity_no',
                'b.mobile',
                'b.beneficiary_type',
                'b.gender_code',
                'b.district',
                'b.address',
                'b.updated_at',
                'fs.name_ar as file_status_name',
                'fs.ui_color as file_status_color',
                'fs.ui_icon as file_status_icon',
                'fs.ui_badge_class as file_status_badge_class',
                'c.nationality_ar',
                'bc.name_ar as beneficiary_category_name',
                'bcl.name_ar as beneficiary_classification_name',
                'r.name_ar as region_name',
                'g.name_ar as governorate_name',
                'l.name_ar as locality_name',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $row = DB::connection('tenant')
            ->table('BN_beneficiary as b')
            ->leftJoin('LK_beneficiary_file_statuses as fs', 'fs.id', '=', 'b.file_status_id')
            ->leftJoin('LK_countries as c', 'c.id', '=', 'b.nationality_id')
            ->leftJoin('LK_genders as gd', 'gd.code', '=', 'b.gender_code')
            ->leftJoin('LK_beneficiary_categories as bc', 'bc.id', '=', 'b.beneficiary_category_id')
            ->leftJoin('LK_beneficiary_classifications as bcl', 'bcl.id', '=', 'b.beneficiary_classification_id')
            ->leftJoin('LK_sa_regions as r', 'r.id', '=', 'b.region_id')
            ->leftJoin('LK_sa_governorates as g', 'g.id', '=', 'b.governorate_id')
            ->leftJoin('LK_sa_localities as l', 'l.id', '=', 'b.locality_id')
            ->where('b.id', $id)
            ->whereNull('b.deleted_at')
            ->where(function ($q) {
                $q->whereNull('b.file_status_id')->orWhere('b.file_status_id', '<>', 20);
            })
            ->first([
                'b.id',
                'b.name_ar',
                'b.name_en',
                'b.identity_no',
                'b.mobile',
                'b.email',
                'b.birth_date',
                'b.gender_code',
                'b.beneficiary_type',
                'b.registration_at',
                'b.file_status_id',
                'b.beneficiary_category_id',
                'b.beneficiary_classification_id',
                'b.nationality_id',
                'b.region_id',
                'b.governorate_id',
                'b.locality_id',
                'b.district',
                'b.address',
                'b.notes',
                'b.created_at',
                'b.updated_at',
                'fs.code as file_status_code',
                'fs.name_ar as file_status_name',
                'fs.ui_color as file_status_color',
                'fs.ui_icon as file_status_icon',
                'fs.ui_badge_class as file_status_badge_class',
                'c.nationality_ar',
                'c.name_ar as country_name',
                'gd.name_ar as gender_name',
                'bc.name_ar as beneficiary_category_name',
                'bcl.name_ar as beneficiary_classification_name',
                'r.name_ar as region_name',
                'g.name_ar as governorate_name',
                'l.name_ar as locality_name',
            ]);

        if (! $row) {
            return response()->json([
                'ok' => false,
                'message' => 'ملف المستفيد غير موجود.',
            ], 404);
        }

        return response()->json([
            'ok' => true,
            'beneficiary' => $row,
        ]);
    }

    public function entities(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $rows = DB::connection('tenant')
            ->table('BN_beneficiary as b')
            ->leftJoin('LK_entity_types as et', 'et.id', '=', 'b.entity_type_id')
            ->leftJoin('LK_beneficiary_file_statuses as fs', 'fs.id', '=', 'b.file_status_id')
            ->leftJoin('BN_MSQ_mosques as msq', 'msq.beneficiary_id', '=', 'b.id')
            ->leftJoin('BN_CEM_cemeteries as cem', 'cem.beneficiary_id', '=', 'b.id')
            ->leftJoin('BN_ORG_organizations as org', 'org.beneficiary_id', '=', 'b.id')
            ->whereNull('b.deleted_at')
            ->where(function ($q) { $q->whereNull('b.file_status_id')->orWhere('b.file_status_id', '<>', 20); })
            ->where('b.beneficiary_type', 'entity')
            ->orderByDesc('b.id')
            ->limit(100)
            ->select([
                'b.id',
                'b.name_ar',
                'b.identity_no',
                'b.mobile',
                'b.email',
                'b.updated_at',
                'et.code as entity_type_code',
                'et.name_ar as entity_type_name',
                'fs.name_ar as file_status_name',
                'fs.ui_color as file_status_color',
                'fs.ui_icon as file_status_icon',
                'fs.ui_badge_class as file_status_badge_class',
            ])
            ->selectRaw('COALESCE(msq.imam_name, cem.supervisor_name, org.responsible_person_name) as responsible_name')
            ->selectRaw('COALESCE(msq.imam_mobile, cem.supervisor_mobile, org.responsible_person_mobile) as responsible_mobile')
            ->get();

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'lookups' => [
                'countries' => $db->table('LK_countries')
                    ->where('is_active', true)
                    ->orderByRaw("CASE WHEN iso2 = 'SA' THEN 0 ELSE 1 END")
                    ->orderBy('name_ar')
                    ->get(['id', 'iso2', 'name_ar', 'name_en', 'nationality_ar', 'nationality_en']),

                'nationalities' => $db->table('LK_countries')
                    ->where('is_active', true)
                    ->orderByRaw("CASE WHEN iso2 = 'SA' THEN 0 ELSE 1 END")
                    ->orderBy('nationality_ar')
                    ->get(['id', 'iso2', 'name_ar', 'nationality_ar']),

                'genders' => $db->table('LK_genders')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'ui_color', 'ui_icon', 'ui_badge_class']),

                'beneficiary_categories' => $db->table('LK_beneficiary_categories')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(['id', 'name_ar', 'name_en']),

                'beneficiary_classifications' => $db->table('LK_beneficiary_classifications')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->get(['id', 'name_ar', 'name_en']),

                'sa_regions' => $db->table('LK_sa_regions')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'ui_color', 'ui_icon', 'ui_badge_class']),

                'entity_types' => $db->table('LK_entity_types')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'ui_color', 'ui_icon', 'ui_badge_class']),

                'file_statuses' => $db->table('LK_beneficiary_file_statuses')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en', 'ui_color', 'ui_icon', 'ui_badge_class']),
            ],
        ]);
    }

    public function saGovernorates(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $regionId = (int) $request->query('region_id');

        $rows = DB::connection('tenant')
            ->table('LK_sa_governorates')
            ->where('is_active', true)
            ->when($regionId > 0, fn ($q) => $q->where('region_id', $regionId))
            ->orderBy('sort_order')
            ->orderBy('name_ar')
            ->get(['id', 'region_id', 'name_ar', 'name_en', 'category']);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    public function saLocalities(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $regionId = (int) $request->query('region_id');
        $governorateId = (int) $request->query('governorate_id');

        $rows = DB::connection('tenant')
            ->table('LK_sa_localities')
            ->where('is_active', true)
            ->when($regionId > 0, fn ($q) => $q->where('region_id', $regionId))
            ->when($governorateId > 0, fn ($q) => $q->where('governorate_id', $governorateId))
            ->orderBy('sort_order')
            ->orderBy('name_ar')
            ->get([
                'id',
                'region_id',
                'governorate_id',
                'name_ar',
                'name_en',
                'locality_type',
                'source',
            ]);

        return response()->json(['ok' => true, 'data' => $rows]);
    }

    private function countEntitiesByCode(string $code): int
    {
        return DB::connection('tenant')
            ->table('BN_beneficiary as b')
            ->join('LK_entity_types as et', 'et.id', '=', 'b.entity_type_id')
            ->whereNull('b.deleted_at')
            ->where(function ($q) { $q->whereNull('b.file_status_id')->orWhere('b.file_status_id', '<>', 20); })
            ->where('b.beneficiary_type', 'entity')
            ->where('et.code', $code)
            ->count();
    }

    private function resolveTenantUser(Request $request): array|JsonResponse
    {
        $accessId = trim((string) ($request->header('X-Dithar-Access-Id') ?: $request->query('access_id', '')));
        $authorization = (string) $request->header('Authorization', '');
        $token = trim(str_replace('Bearer', '', $authorization));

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
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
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
