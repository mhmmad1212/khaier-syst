<?php

namespace App\Modules\SET\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DatabaseBrowserController extends Controller
{
    public function tables(Request $request): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $rows = DB::connection('tenant')->select("
            SELECT
                t.table_name,
                obj_description(c.oid) AS table_comment,
                COALESCE(c.reltuples::bigint, 0) AS estimated_rows,
                CASE
                    WHEN t.table_name LIKE 'LK_%' THEN 'lookup'
                    WHEN t.table_name LIKE 'BN_%' THEN 'beneficiary'
                    WHEN t.table_name LIKE 'USR_%' THEN 'users'
                    WHEN t.table_name LIKE 'SYS_%' THEN 'system'
                    ELSE 'other'
                END AS table_group
            FROM information_schema.tables t
            JOIN pg_class c ON c.relname = t.table_name
            JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.table_schema
            WHERE t.table_schema = 'public'
              AND t.table_type = 'BASE TABLE'
            ORDER BY
                CASE
                    WHEN t.table_name LIKE 'LK_%' THEN 1
                    WHEN t.table_name LIKE 'BN_%' THEN 2
                    WHEN t.table_name LIKE 'USR_%' THEN 3
                    WHEN t.table_name LIKE 'SYS_%' THEN 4
                    ELSE 5
                END,
                t.table_name
        ");

        return response()->json([
            'ok' => true,
            'data' => $rows,
        ]);
    }

    public function structure(Request $request, string $table): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $table = $this->assertTable($table);
        if (! $table) {
            return response()->json(['ok' => false, 'message' => 'الجدول غير موجود.'], 404);
        }

        $columns = DB::connection('tenant')->select("
            SELECT
                c.ordinal_position,
                c.column_name,
                c.data_type,
                c.udt_name,
                c.character_maximum_length,
                c.numeric_precision,
                c.numeric_scale,
                c.is_nullable,
                c.column_default,
                pgd.description AS column_comment
            FROM information_schema.columns c
            LEFT JOIN pg_class pc ON pc.relname = c.table_name
            LEFT JOIN pg_namespace pn ON pn.oid = pc.relnamespace AND pn.nspname = c.table_schema
            LEFT JOIN pg_attribute pa ON pa.attrelid = pc.oid AND pa.attname = c.column_name
            LEFT JOIN pg_description pgd ON pgd.objoid = pc.oid AND pgd.objsubid = pa.attnum
            WHERE c.table_schema = 'public'
              AND c.table_name = ?
            ORDER BY c.ordinal_position
        ", [$table]);

        $primaryKeys = DB::connection('tenant')->select("
            SELECT
                tc.constraint_name,
                kcu.column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema = kcu.table_schema
            WHERE tc.table_schema = 'public'
              AND tc.table_name = ?
              AND tc.constraint_type = 'PRIMARY KEY'
            ORDER BY kcu.ordinal_position
        ", [$table]);

        $foreignKeys = DB::connection('tenant')->select("
            SELECT
                tc.constraint_name,
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
              ON tc.constraint_name = kcu.constraint_name
             AND tc.table_schema = kcu.table_schema
            JOIN information_schema.constraint_column_usage ccu
              ON ccu.constraint_name = tc.constraint_name
             AND ccu.table_schema = tc.table_schema
            WHERE tc.table_schema = 'public'
              AND tc.table_name = ?
              AND tc.constraint_type = 'FOREIGN KEY'
            ORDER BY kcu.column_name
        ", [$table]);

        $indexes = DB::connection('tenant')->select("
            SELECT indexname, indexdef
            FROM pg_indexes
            WHERE schemaname = 'public'
              AND tablename = ?
            ORDER BY indexname
        ", [$table]);

        $tableComment = DB::connection('tenant')->selectOne("
            SELECT obj_description(c.oid) AS table_comment
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public'
              AND c.relname = ?
        ", [$table]);

        return response()->json([
            'ok' => true,
            'table' => [
                'name' => $table,
                'comment' => $tableComment->table_comment ?? null,
            ],
            'columns' => $columns,
            'primary_keys' => $primaryKeys,
            'foreign_keys' => $foreignKeys,
            'indexes' => $indexes,
        ]);
    }

    public function rows(Request $request, string $table): JsonResponse
    {
        $context = $this->resolveTenantUser($request);
        if ($context instanceof JsonResponse) return $context;

        $table = $this->assertTable($table);
        if (! $table) {
            return response()->json(['ok' => false, 'message' => 'الجدول غير موجود.'], 404);
        }

        $limit = (int) $request->query('limit', 50);
        $offset = (int) $request->query('offset', 0);

        $limit = max(1, min($limit, 100));
        $offset = max(0, min($offset, 10000));

        $quotedTable = $this->quoteIdentifier($table);

        $columns = collect(DB::connection('tenant')->select("
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = ?
            ORDER BY ordinal_position
        ", [$table]))->pluck('column_name')->all();

        $order = in_array('id', $columns, true) ? ' ORDER BY "id" DESC ' : '';

        $totalRow = DB::connection('tenant')->selectOne("SELECT COUNT(*)::bigint AS total FROM {$quotedTable}");

        $rows = DB::connection('tenant')->select("
            SELECT *
            FROM {$quotedTable}
            {$order}
            LIMIT ?
            OFFSET ?
        ", [$limit, $offset]);

        $safeRows = array_map(fn ($row) => $this->maskSensitive((array) $row), $rows);

        return response()->json([
            'ok' => true,
            'table' => $table,
            'limit' => $limit,
            'offset' => $offset,
            'total' => (int) ($totalRow->total ?? 0),
            'columns' => $columns,
            'data' => $safeRows,
        ]);
    }

    private function assertTable(string $table): ?string
    {
        $table = trim($table);

        if (! preg_match('/^[A-Za-z0-9_]+$/', $table)) {
            return null;
        }

        $found = DB::connection('tenant')->selectOne("
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_type = 'BASE TABLE'
              AND table_name = ?
        ", [$table]);

        return $found->table_name ?? null;
    }

    private function quoteIdentifier(string $identifier): string
    {
        return '"' . str_replace('"', '""', $identifier) . '"';
    }

    private function maskSensitive(array $row): array
    {
        $masked = [];

        foreach ($row as $key => $value) {
            if (preg_match('/password|token|secret|hash|remember|api_key|private_key/i', (string) $key)) {
                $masked[$key] = $value === null ? null : '*** مخفي ***';
            } else {
                $masked[$key] = $value;
            }
        }

        return $masked;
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
