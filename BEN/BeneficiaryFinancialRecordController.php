<?php

namespace App\Http\Controllers\Api\BEN;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;

class BeneficiaryFinancialRecordController extends Controller
{
    private string $recordsTable = 'BN_beneficiary_financial_records';

    private function ok($data = [], string $message = '')
    {
        return response()->json([
            'ok' => true,
            'data' => $data,
            'message' => $message,
        ]);
    }

    private function fail(string $message, int $status = 422, array $extra = [])
    {
        return response()->json(array_merge([
            'ok' => false,
            'message' => $message,
        ], $extra), $status);
    }

    private function candidateTables(string $type): array
    {
        $preferred = $type === 'income'
            ? [
                'LK_income_types',
                'LK_beneficiary_income_types',
                'LK_financial_income_types',
                'SET_income_types',
                'BN_income_types',
                'income_types',
            ]
            : [
                'LK_expense_types',
                'LK_beneficiary_expense_types',
                'LK_financial_expense_types',
                'SET_expense_types',
                'BN_expense_types',
                'expense_types',
            ];

        $keyword = $type === 'income' ? 'income' : 'expense';

        $discovered = collect(DB::select("
            select table_name
            from information_schema.tables
            where table_schema = 'public'
              and lower(table_name) like ?
            order by table_name
        ", ['%' . $keyword . '%']))
            ->pluck('table_name')
            ->filter(fn ($table) => str_contains(strtolower($table), 'type'))
            ->values()
            ->all();

        return array_values(array_unique(array_merge($preferred, $discovered)));
    }

    private function nameColumn(string $table): ?string
    {
        foreach (['name_ar', 'name', 'title_ar', 'title', 'label_ar', 'label'] as $column) {
            if (Schema::hasColumn($table, $column)) {
                return $column;
            }
        }

        return null;
    }

    private function truthy($value): bool
    {
        if (is_bool($value)) return $value;
        if (is_int($value)) return $value === 1;
        if (is_string($value)) return in_array(strtolower($value), ['1', 'true', 't', 'yes', 'active', 'مفعل'], true);

        return false;
    }

    private function activeRows(string $table, string $nameColumn)
    {
        $query = DB::table($table)->select('id', $nameColumn . ' as name_ar');

        if (Schema::hasColumn($table, 'is_active')) {
            $columnType = null;

            try {
                $columnType = Schema::getColumnType($table, 'is_active');
            } catch (\Throwable $e) {
                $columnType = null;
            }

            if ($columnType === 'boolean') {
                $query->where('is_active', true);
            } else {
                $query->whereIn('is_active', [1, '1', 'true', 't', 'yes', 'active', 'مفعل']);
            }
        }

        if (Schema::hasColumn($table, 'sort_order')) {
            $query->orderBy('sort_order');
        }

        $rows = $query->orderBy('id')->get();

        if ($rows->count() > 0) {
            return $rows->map(fn ($row) => [
                'id' => $row->id,
                'name_ar' => $row->name_ar,
                'is_active' => true,
            ])->values()->all();
        }

        // Fallback: if the table has rows but active detection failed, return all rows.
        $fallback = DB::table($table)->select('id', $nameColumn . ' as name_ar');

        if (Schema::hasColumn($table, 'sort_order')) {
            $fallback->orderBy('sort_order');
        }

        return $fallback->orderBy('id')->get()->map(function ($row) {
            return [
                'id' => $row->id,
                'name_ar' => $row->name_ar,
                'is_active' => true,
            ];
        })->values()->all();
    }

    private function lookupRows(string $type): array
    {
        foreach ($this->candidateTables($type) as $table) {
            if (! Schema::hasTable($table)) {
                continue;
            }

            if (! Schema::hasColumn($table, 'id')) {
                continue;
            }

            $nameColumn = $this->nameColumn($table);

            if (! $nameColumn) {
                continue;
            }

            $rows = $this->activeRows($table, $nameColumn);

            if (count($rows) > 0) {
                return $rows;
            }
        }

        return [];
    }

    public function lookups($beneficiaryId = null)
    {
        return $this->ok([
            'income_types' => $this->lookupRows('income'),
            'expense_types' => $this->lookupRows('expense'),
        ]);
    }

    private function lookupNameMap(string $type): array
    {
        return collect($this->lookupRows($type))->pluck('name_ar', 'id')->toArray();
    }

    private function lookupExists(string $type, $id): bool
    {
        return collect($this->lookupRows($type))->contains(fn ($row) => (string) $row['id'] === (string) $id);
    }

    private function recordQuery(int $beneficiaryId)
    {
        $query = DB::table($this->recordsTable)->where('beneficiary_id', $beneficiaryId);

        if (Schema::hasColumn($this->recordsTable, 'deleted_at')) {
            $query->whereNull('deleted_at');
        }

        return $query;
    }

    private function formatRecords($records): array
    {
        $incomeNames = $this->lookupNameMap('income');
        $expenseNames = $this->lookupNameMap('expense');

        return $records->map(function ($record) use ($incomeNames, $expenseNames) {
            $row = (array) $record;

            $row['income_type_name'] = $record->income_type_id
                ? ($incomeNames[$record->income_type_id] ?? null)
                : null;

            $row['expense_type_name'] = $record->expense_type_id
                ? ($expenseNames[$record->expense_type_id] ?? null)
                : null;

            return $row;
        })->values()->all();
    }

    public function index($beneficiaryId)
    {
        if (! Schema::hasTable($this->recordsTable)) {
            return $this->ok([
                'records' => [],
                'totals' => ['income' => 0, 'expense' => 0, 'net' => 0],
            ]);
        }

        $records = $this->recordQuery((int) $beneficiaryId)->orderByDesc('id')->get();

        $income = (float) $records->where('record_type', 'income')->sum('amount');
        $expense = (float) $records->where('record_type', 'expense')->sum('amount');

        return $this->ok([
            'records' => $this->formatRecords($records),
            'totals' => [
                'income' => $income,
                'expense' => $expense,
                'net' => $income - $expense,
            ],
        ]);
    }

    public function store(Request $request, $beneficiaryId)
    {
        $validator = Validator::make($request->all(), [
            'record_type' => ['required', 'in:income,expense'],
            'income_type_id' => ['nullable', 'integer'],
            'expense_type_id' => ['nullable', 'integer'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'notes' => ['nullable', 'string'],
        ]);

        if ($validator->fails()) {
            return $this->fail('تحقق من الحقول المحددة.', 422, [
                'errors' => $validator->errors(),
            ]);
        }

        $type = $request->input('record_type');

        if ($type === 'income' && ! $this->lookupExists('income', $request->input('income_type_id'))) {
            return $this->fail('نوع الدخل غير موجود.', 422, [
                'errors' => ['income_type_id' => ['نوع الدخل غير موجود.']],
            ]);
        }

        if ($type === 'expense' && ! $this->lookupExists('expense', $request->input('expense_type_id'))) {
            return $this->fail('نوع المصروف غير موجود.', 422, [
                'errors' => ['expense_type_id' => ['نوع المصروف غير موجود.']],
            ]);
        }

        $id = DB::table($this->recordsTable)->insertGetId([
            'beneficiary_id' => (int) $beneficiaryId,
            'record_type' => $type,
            'income_type_id' => $type === 'income' ? $request->input('income_type_id') : null,
            'expense_type_id' => $type === 'expense' ? $request->input('expense_type_id') : null,
            'amount' => $request->input('amount'),
            'notes' => $request->input('notes'),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $this->ok(['id' => $id], 'تم حفظ السجل بنجاح.');
    }

    public function update(Request $request, $beneficiaryId, $recordId)
    {
        if (! $this->recordQuery((int) $beneficiaryId)->where('id', $recordId)->exists()) {
            return $this->fail('السجل غير موجود.', 404);
        }

        $validator = Validator::make($request->all(), [
            'record_type' => ['required', 'in:income,expense'],
            'income_type_id' => ['nullable', 'integer'],
            'expense_type_id' => ['nullable', 'integer'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'notes' => ['nullable', 'string'],
        ]);

        if ($validator->fails()) {
            return $this->fail('تحقق من الحقول المحددة.', 422, [
                'errors' => $validator->errors(),
            ]);
        }

        $type = $request->input('record_type');

        DB::table($this->recordsTable)
            ->where('beneficiary_id', (int) $beneficiaryId)
            ->where('id', $recordId)
            ->update([
                'record_type' => $type,
                'income_type_id' => $type === 'income' ? $request->input('income_type_id') : null,
                'expense_type_id' => $type === 'expense' ? $request->input('expense_type_id') : null,
                'amount' => $request->input('amount'),
                'notes' => $request->input('notes'),
                'updated_at' => now(),
            ]);

        return $this->ok([], 'تم تعديل السجل بنجاح.');
    }

    public function destroy($beneficiaryId, $recordId)
    {
        $query = DB::table($this->recordsTable)
            ->where('beneficiary_id', (int) $beneficiaryId)
            ->where('id', $recordId);

        if (! $query->exists()) {
            return $this->fail('السجل غير موجود.', 404);
        }

        if (Schema::hasColumn($this->recordsTable, 'deleted_at')) {
            $query->update([
                'deleted_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $query->delete();
        }

        return $this->ok([], 'تم حذف السجل بنجاح.');
    }
}
