<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SettingsLocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $regionId = (int) $request->query('region_id');
        $governorateId = (int) $request->query('governorate_id');

        $rows = DB::connection('tenant')
            ->table('LK_sa_localities as l')
            ->leftJoin('LK_sa_regions as r', 'r.id', '=', 'l.region_id')
            ->leftJoin('LK_sa_governorates as g', 'g.id', '=', 'l.governorate_id')
            ->where('l.source', 'manual')
            ->when($regionId > 0, fn ($q) => $q->where('l.region_id', $regionId))
            ->when($governorateId > 0, fn ($q) => $q->where('l.governorate_id', $governorateId))
            ->orderBy('r.sort_order')
            ->orderBy('g.sort_order')
            ->orderBy('l.name_ar')
            ->get([
                'l.id',
                'l.region_id',
                'l.governorate_id',
                'l.name_ar',
                'l.name_en',
                'l.locality_type',
                'l.is_active',
                'l.source',
                'r.name_ar as region_name',
                'g.name_ar as governorate_name',
            ]);

        return response()->json([
            'ok' => true,
            'data' => $rows,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $regionId = (int) $request->input('region_id');
        $governorateId = (int) $request->input('governorate_id');
        $nameAr = trim((string) $request->input('name_ar'));
        $localityType = (string) $request->input('locality_type', 'city');

        $errors = [];

        if ($regionId <= 0) {
            $errors['region_id'] = 'المنطقة مطلوبة.';
        }

        if ($governorateId <= 0) {
            $errors['governorate_id'] = 'المحافظة مطلوبة.';
        }

        if ($nameAr === '') {
            $errors['name_ar'] = 'اسم المدينة / القرية / الهجرة مطلوب.';
        }

        if (! in_array($localityType, ['city', 'village', 'hijrah', 'center'], true)) {
            $errors['locality_type'] = 'نوع الموقع غير صحيح.';
        }

        if ($errors) {
            return response()->json([
                'ok' => false,
                'message' => 'تحقق من الحقول المطلوبة.',
                'errors' => $errors,
            ], 422);
        }

        $db = DB::connection('tenant');

        if (! $db->table('LK_sa_regions')->where('id', $regionId)->where('is_active', true)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'المنطقة المختارة غير صحيحة.',
                'errors' => ['region_id' => 'المنطقة المختارة غير صحيحة.'],
            ], 422);
        }

        if (! $db->table('LK_sa_governorates')->where('id', $governorateId)->where('region_id', $regionId)->where('is_active', true)->exists()) {
            return response()->json([
                'ok' => false,
                'message' => 'المحافظة المختارة غير صحيحة.',
                'errors' => ['governorate_id' => 'المحافظة المختارة غير صحيحة.'],
            ], 422);
        }

        $exists = $db->table('LK_sa_localities')
            ->where('region_id', $regionId)
            ->where('governorate_id', $governorateId)
            ->where('name_ar', $nameAr)
            ->where('locality_type', $localityType)
            ->exists();

        if ($exists) {
            return response()->json([
                'ok' => false,
                'message' => 'هذا الموقع مضاف مسبقًا.',
                'errors' => ['name_ar' => 'هذا الموقع مضاف مسبقًا.'],
            ], 422);
        }

        $maxSort = (int) $db->table('LK_sa_localities')
            ->where('region_id', $regionId)
            ->where('governorate_id', $governorateId)
            ->max('sort_order');

        $id = $db->table('LK_sa_localities')->insertGetId([
            'region_id' => $regionId,
            'governorate_id' => $governorateId,
            'name_ar' => $nameAr,
            'name_en' => $request->input('name_en'),
            'locality_type' => $localityType,
            'is_active' => true,
            'sort_order' => $maxSort + 1,
            'source' => 'manual',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'تم إضافة الموقع بنجاح.',
            'id' => $id,
        ]);
    }

    public function lookups(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $db = DB::connection('tenant');

        return response()->json([
            'ok' => true,
            'lookups' => [
                'regions' => $db->table('LK_sa_regions')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['id', 'code', 'name_ar', 'name_en']),

                'governorates' => $db->table('LK_sa_governorates')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('name_ar')
                    ->get(['id', 'region_id', 'name_ar', 'name_en', 'category']),
            ],
        ]);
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
