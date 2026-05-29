<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;

class DitharPermissionMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $requiredPermissions = $this->requiredPermissions($request);

        if ($requiredPermissions === null) {
            return $next($request);
        }

        $context = $this->authenticateTenantUser($request);

        if ($context instanceof \Illuminate\Http\JsonResponse) {
            return $context;
        }

        $permissionList = is_array($requiredPermissions) ? $requiredPermissions : [$requiredPermissions];

        if (! $this->hasAnyPermission((int) $context['user_id'], $permissionList)) {
            return response()->json([
                'ok' => false,
                'message' => 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
                'required_permissions' => $permissionList,
            ], 403);
        }

        return $next($request);
    }

    private function requiredPermissions(Request $request): string|array|null
    {
        $method = strtoupper($request->method());
        $path = trim($request->path(), '/');

        if (str_starts_with($path, 'api/')) {
            $path = substr($path, 4);
        }

        $rules = [
            // Dashboard
            ['GET', '#^BEN/dashboard$#', 'dashboard.view'],

            // Beneficiary shared lookups
            ['GET', '#^BEN/lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.create', 'ben.beneficiaries.edit']],
            ['GET', '#^BEN/sa-governorates#', ['ben.beneficiaries.view', 'ben.beneficiaries.create', 'ben.beneficiaries.edit']],
            ['GET', '#^BEN/sa-localities#', ['ben.beneficiaries.view', 'ben.beneficiaries.create', 'ben.beneficiaries.edit']],

            // Beneficiaries main file
            ['GET', '#^BEN/beneficiaries$#', 'ben.beneficiaries.view'],
            ['POST', '#^BEN/beneficiaries$#', 'ben.beneficiaries.create'],
            ['GET', '#^BEN/beneficiaries/\d+$#', 'ben.beneficiaries.view'],
            ['PATCH', '#^BEN/beneficiaries/\d+$#', 'ben.beneficiaries.edit'],
            ['PATCH', '#^BEN/beneficiaries/\d+/(delete|deactivate)$#', 'ben.beneficiaries.delete'],

            // Beneficiary classification
            ['GET', '#^BEN/beneficiary-classification-lookups$#', 'ben.beneficiaries.view'],
            ['GET', '#^BEN/beneficiaries/\d+/classification$#', 'ben.beneficiaries.view'],
            ['PATCH', '#^BEN/beneficiaries/\d+/classification$#', 'ben.beneficiaries.classification.manage'],

            // Beneficiary bank
            ['GET', '#^BEN/bank-lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.bank.manage']],
            ['GET', '#^BEN/beneficiaries/\d+/bank$#', 'ben.beneficiaries.view'],
            ['PATCH', '#^BEN/beneficiaries/\d+/bank$#', 'ben.beneficiaries.bank.manage'],

            // Beneficiary family / dependents
            ['GET', '#^BEN/dependent-lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.dependents.manage']],
            ['GET', '#^BEN/beneficiaries/\d+/family$#', 'ben.beneficiaries.view'],
            ['POST', '#^BEN/beneficiaries/\d+/family$#', 'ben.beneficiaries.dependents.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/family/\d+$#', 'ben.beneficiaries.dependents.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/family/\d+/(delete|deactivate)$#', 'ben.beneficiaries.dependents.manage'],
            ['DELETE', '#^BEN/beneficiaries/\d+/family#', 'ben.beneficiaries.dependents.manage'],

            // Beneficiary health
            ['GET', '#^BEN/health-condition-lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.health.manage']],
            ['GET', '#^BEN/beneficiaries/\d+/(health|health-conditions)$#', 'ben.beneficiaries.view'],
            ['POST', '#^BEN/beneficiaries/\d+/(health|health-conditions)$#', 'ben.beneficiaries.health.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/(health|health-conditions)/\d+$#', 'ben.beneficiaries.health.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/(health|health-conditions)/\d+/(delete|deactivate)$#', 'ben.beneficiaries.health.manage'],
            ['DELETE', '#^BEN/beneficiaries/\d+/(health|health-conditions)/\d+$#', 'ben.beneficiaries.health.manage'],

            // Beneficiary housing
            ['GET', '#^BEN/housing-lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.housing.manage']],
            ['GET', '#^BEN/beneficiaries/\d+/housing$#', 'ben.beneficiaries.view'],
            ['PATCH', '#^BEN/beneficiaries/\d+/housing$#', 'ben.beneficiaries.housing.manage'],

            // Beneficiary attachments
            ['GET', '#^BEN/beneficiaries/\d+/attachments$#', 'ben.beneficiaries.view'],
            ['POST', '#^BEN/beneficiaries/\d+/attachments$#', 'ben.beneficiaries.attachments.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/attachments/\d+$#', 'ben.beneficiaries.attachments.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/attachments/\d+/(delete|deactivate)$#', 'ben.beneficiaries.attachments.manage'],
            ['DELETE', '#^BEN/beneficiaries/\d+/attachments#', 'ben.beneficiaries.attachments.manage'],

            // Beneficiary financial
            ['GET', '#^BEN/financial-lookups$#', ['ben.beneficiaries.view', 'ben.beneficiaries.financial.manage']],
            ['GET', '#^BEN/beneficiaries/\d+/financial$#', 'ben.beneficiaries.view'],
            ['POST', '#^BEN/beneficiaries/\d+/financial$#', 'ben.beneficiaries.financial.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/financial/\d+$#', 'ben.beneficiaries.financial.manage'],
            ['PATCH', '#^BEN/beneficiaries/\d+/financial/\d+/(delete|deactivate)$#', 'ben.beneficiaries.financial.manage'],
            ['DELETE', '#^BEN/beneficiaries/\d+/financial#', 'ben.beneficiaries.financial.manage'],

            // Beneficiary entities
            ['GET', '#^BEN/entities$#', 'ben.entities.view'],
            ['POST', '#^BEN/entities$#', 'ben.entities.create'],
            ['GET', '#^BEN/entities/\d+$#', 'ben.entities.view'],
            ['PATCH', '#^BEN/entities/\d+$#', 'ben.entities.edit'],
            ['PATCH', '#^BEN/entities/\d+/(delete|deactivate)$#', 'ben.entities.delete'],
            ['DELETE', '#^BEN/entities/\d+$#', 'ben.entities.delete'],

            // Database browser - read only
            ['GET', '#^SET/database-browser#', 'set.database_browser.view'],

            // Locations
            ['GET', '#^SET/locations/lookups$#', ['set.locations.manage', 'ben.beneficiaries.create', 'ben.beneficiaries.edit']],
            ['GET', '#^SET/locations$#', 'set.locations.manage'],
            ['POST', '#^SET/locations$#', 'set.locations.manage'],
            ['PATCH', '#^SET/locations/\d+$#', 'set.locations.manage'],
            ['PATCH', '#^SET/locations/\d+/(toggle|deactivate)$#', 'set.locations.manage'],

            // Beneficiary settings
            ['GET', '#^SET/beneficiaries#', 'set.beneficiaries.manage'],
            ['GET', '#^SET/(beneficiary-categories|beneficiary-classifications|housing-classifications|income-types|expense-types|attachment-types|healthcare-entities|education-institutions)#', 'set.beneficiaries.manage'],
            ['POST', '#^SET/(beneficiaries/)?(beneficiary-categories|beneficiary-classifications|housing-classifications|income-types|expense-types|attachment-types|healthcare-entities|education-institutions)$#', 'set.beneficiaries.manage'],
            ['PATCH', '#^SET/(beneficiaries/)?(beneficiary-categories|beneficiary-classifications|housing-classifications|income-types|expense-types|attachment-types|healthcare-entities|education-institutions)/\d+$#', 'set.beneficiaries.manage'],
            ['PATCH', '#^SET/(beneficiaries/)?(beneficiary-categories|beneficiary-classifications|housing-classifications|income-types|expense-types|attachment-types|healthcare-entities|education-institutions)/\d+/(toggle|deactivate)$#', 'set.beneficiaries.manage'],

            // HR settings
            ['GET', '#^SET/hr#', 'hr.settings.manage'],
            ['POST', '#^SET/hr/[^/]+$#', 'hr.settings.manage'],
            ['PATCH', '#^SET/hr/[^/]+/\d+$#', 'hr.settings.manage'],
            ['PATCH', '#^SET/hr/[^/]+/\d+/toggle$#', 'hr.settings.manage'],
            ['DELETE', '#^SET/hr#', 'hr.settings.manage'],

            // HR employees
            ['GET', '#^HR/employees/lookups$#', ['hr.employees.view', 'hr.employees.create', 'hr.employees.edit']],
            ['GET', '#^HR/employees$#', 'hr.employees.view'],
            ['POST', '#^HR/employees$#', 'hr.employees.create'],
            ['GET', '#^HR/employees/\d+$#', 'hr.employees.view'],
            ['PATCH', '#^HR/employees/\d+/delete$#', 'hr.employees.delete'],
            ['PATCH', '#^HR/employees/\d+$#', 'hr.employees.edit'],

            // Users and permission groups
            ['GET', '#^SET/users$#', 'usr.users.view'],
            ['GET', '#^SET/users/permissions/lookups$#', 'usr.permission_groups.manage'],
            ['GET', '#^SET/users/permission-groups$#', 'usr.users.view'],
            ['POST', '#^SET/users/permission-groups$#', 'usr.permission_groups.manage'],
            ['GET', '#^SET/users/permission-groups/\d+$#', 'usr.permission_groups.manage'],
            ['PATCH', '#^SET/users/permission-groups/\d+$#', 'usr.permission_groups.manage'],

            ['GET', '#^SET/users/app-users/lookups$#', 'usr.users.view'],
            ['GET', '#^SET/users/app-users$#', 'usr.users.view'],
            ['POST', '#^SET/users/app-users$#', 'usr.app_users.create'],
            ['PATCH', '#^SET/users/app-users/\d+$#', ['usr.app_users.edit', 'usr.app_users.deactivate']],
        ];

        foreach ($rules as [$ruleMethod, $pattern, $permission]) {
            if (($ruleMethod === '*' || $ruleMethod === $method) && preg_match($pattern, $path)) {
                return $permission;
            }
        }

        return null;
    }

    private function authenticateTenantUser(Request $request): array|\Illuminate\Http\JsonResponse
    {
        $accessId = trim((string) ($request->header('X-Dithar-Access-Id') ?: $request->query('access_id', '')));
        $authorization = (string) $request->header('Authorization', '');
        $token = trim((string) preg_replace('/^Bearer\s+/i', '', $authorization));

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
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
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
            ->whereNull('deleted_at')
            ->first();

        if (! $user) {
            return response()->json([
                'ok' => false,
                'message' => 'المستخدم غير موجود.',
            ], 401);
        }

        if (! (bool) $user->is_active) {
            return response()->json([
                'ok' => false,
                'message' => 'المستخدم غير نشط.',
            ], 403);
        }

        if (! empty($user->account_expires_at) && Carbon::parse($user->account_expires_at)->endOfDay()->lt(now())) {
            return response()->json([
                'ok' => false,
                'message' => 'انتهت صلاحية حساب المستخدم.',
            ], 403);
        }

        return [
            'association' => $association,
            'user_id' => (int) $user->id,
            'user' => $user,
        ];
    }

    private function hasAnyPermission(int $userId, array $permissionCodes): bool
    {
        if (count($permissionCodes) === 0) {
            return false;
        }

        return DB::connection('tenant')
            ->table('USR_user_roles as ur')
            ->join('USR_roles as r', 'r.id', '=', 'ur.role_id')
            ->join('USR_role_permissions as rp', 'rp.role_id', '=', 'r.id')
            ->join('USR_permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ur.user_id', $userId)
            ->where('r.is_active', true)
            ->whereIn('p.code', $permissionCodes)
            ->exists();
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
