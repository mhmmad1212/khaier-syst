<?php

namespace App\Modules\BEN\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class BenHousingController extends Controller
{
    public function lookups(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'lookups' => [
                'housing_types' => $this->activeLookup('LK_housing_types', ['id', 'code', 'name_ar', 'name_en']),
                'housing_classifications' => $this->activeLookup('LK_housing_classifications', ['id', 'name_ar', 'name_en']),
                'housing_conditions' => $this->activeLookup('LK_housing_conditions', ['id', 'name_ar', 'name_en']),
                'payment_methods' => $this->activeLookup('LK_payment_methods', ['id', 'name_ar', 'name_en']),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $beneficiary = $this->findActiveBeneficiary($id);

        if (! $beneficiary) {
            return response()->json([
                'ok' => false,
                'message' => 'المستفيد غير موجود أو محذوف.',
            ], 404);
        }

        $housing = DB::connection('tenant')
            ->table('BN_HOU_housing as h')
            ->leftJoin('LK_housing_types as ht', 'ht.id', '=', 'h.housing_type_id')
            ->leftJoin('LK_housing_classifications as hc', 'hc.id', '=', 'h.housing_classification_id')
            ->leftJoin('LK_housing_conditions as hcon', 'hcon.id', '=', 'h.housing_condition_id')
            ->leftJoin('LK_payment_methods as pm', 'pm.id', '=', 'h.payment_method_id')
            ->where('h.beneficiary_id', $id)
            ->where('h.is_active', true)
            ->whereNull('h.deleted_at')
            ->select([
                'h.id',
                'h.beneficiary_id',
                'h.housing_type_id',
                'ht.code as housing_type_code',
                'ht.name_ar as housing_type_name',
                'h.housing_classification_id',
                'hc.name_ar as housing_classification_name',
                'h.housing_condition_id',
                'hcon.name_ar as housing_condition_name',
                'h.rent_amount',
                'h.rent_period',
                'h.ejar_contract_no',
                'h.ejar_invoice_no',
                'h.payment_method_id',
                'pm.name_ar as payment_method_name',
                'h.payment_amount',
                'h.rent_starts_at',
                'h.rent_ends_at',
                'h.rent_contract_starts_at',
                'h.rent_contract_ends_at',
                'h.landlord_name',
                'h.landlord_mobile',
                'h.address',
                'h.notes',
                'h.updated_at',
            ])
            ->orderByDesc('h.id')
            ->first();

        return response()->json([
            'ok' => true,
            'housing' => $housing,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $beneficiary = $this->findActiveBeneficiary($id);

        if (! $beneficiary) {
            return response()->json([
                'ok' => false,
                'message' => 'المستفيد غير موجود أو محذوف.',
            ], 404);
        }

        $validated = $request->validate([
            'housing_type_id' => ['required', 'integer', Rule::exists('tenant.LK_housing_types', 'id')],
            'housing_classification_id' => ['nullable', 'integer', Rule::exists('tenant.LK_housing_classifications', 'id')],
            'housing_condition_id' => ['nullable', 'integer', Rule::exists('tenant.LK_housing_conditions', 'id')],
            'rent_amount' => ['nullable', 'numeric', 'min:0'],
            'rent_period' => ['nullable', 'string', 'max:50'],
            'ejar_contract_no' => ['nullable', 'string', 'max:100'],
            'ejar_invoice_no' => ['nullable', 'string', 'max:100'],
            'payment_method_id' => ['nullable', 'integer', Rule::exists('tenant.LK_payment_methods', 'id')],
            'payment_amount' => ['nullable', 'numeric', 'min:0'],
            'rent_starts_at' => ['nullable', 'date'],
            'rent_ends_at' => ['nullable', 'date', 'after_or_equal:rent_starts_at'],
            'rent_contract_starts_at' => ['nullable', 'date'],
            'rent_contract_ends_at' => ['nullable', 'date', 'after_or_equal:rent_contract_starts_at'],
            'landlord_name' => ['nullable', 'string', 'max:255'],
            'landlord_mobile' => ['nullable', 'string', 'regex:/^0[0-9]{9}$/'],
            'address' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ], [
            'housing_type_id.required' => 'نوع السكن مطلوب.',
            'housing_type_id.exists' => 'نوع السكن غير صحيح.',
            'housing_classification_id.exists' => 'تصنيف السكن غير صحيح.',
            'housing_condition_id.exists' => 'حالة السكن غير صحيحة.',
            'payment_method_id.exists' => 'طريقة الدفع غير صحيحة.',
            'rent_amount.numeric' => 'مبلغ الإيجار يجب أن يكون رقمًا.',
            'payment_amount.numeric' => 'مبلغ الدفع يجب أن يكون رقمًا.',
            'rent_ends_at.after_or_equal' => 'تاريخ نهاية الإيجار يجب أن يكون بعد أو يساوي تاريخ البداية.',
            'rent_contract_ends_at.after_or_equal' => 'تاريخ نهاية العقد يجب أن يكون بعد أو يساوي تاريخ بداية العقد.',
            'landlord_mobile.regex' => 'جوال المؤجر يجب أن يتكون من 10 أرقام ويبدأ بصفر.',
        ]);

        $housingType = DB::connection('tenant')
            ->table('LK_housing_types')
            ->where('id', $validated['housing_type_id'])
            ->first();

        $isRent = $housingType && $housingType->code === 'rent';

        if (! $isRent) {
            $validated['rent_amount'] = null;
            $validated['rent_period'] = null;
            $validated['ejar_contract_no'] = null;
            $validated['ejar_invoice_no'] = null;
            $validated['payment_method_id'] = null;
            $validated['payment_amount'] = null;
            $validated['rent_starts_at'] = null;
            $validated['rent_ends_at'] = null;
            $validated['rent_contract_starts_at'] = null;
            $validated['rent_contract_ends_at'] = null;
            $validated['landlord_name'] = null;
            $validated['landlord_mobile'] = null;
        }

        if ($isRent && empty($validated['rent_amount'])) {
            return response()->json([
                'ok' => false,
                'message' => 'مبلغ الإيجار مطلوب عند اختيار نوع السكن إيجار.',
                'errors' => [
                    'rent_amount' => ['مبلغ الإيجار مطلوب عند اختيار نوع السكن إيجار.'],
                ],
            ], 422);
        }

        $existing = DB::connection('tenant')
            ->table('BN_HOU_housing')
            ->where('beneficiary_id', $id)
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->orderByDesc('id')
            ->first();

        $payload = array_merge($validated, [
            'beneficiary_id' => $id,
            'is_active' => true,
            'updated_at' => now(),
        ]);

        if ($existing) {
            DB::connection('tenant')
                ->table('BN_HOU_housing')
                ->where('id', $existing->id)
                ->update($payload);

            $housingId = $existing->id;
        } else {
            $payload['created_at'] = now();

            $housingId = DB::connection('tenant')
                ->table('BN_HOU_housing')
                ->insertGetId($payload);
        }

        return response()->json([
            'ok' => true,
            'message' => 'تم حفظ بيانات السكن بنجاح.',
            'id' => $housingId,
        ]);
    }

    private function activeLookup(string $table, array $columns): array
    {
        $schema = DB::connection('tenant')->getSchemaBuilder();

        if (! $schema->hasTable($table)) {
            return [];
        }

        $query = DB::connection('tenant')
            ->table($table)
            ->select($columns)
            ->where('is_active', true);

        if ($schema->hasColumn($table, 'sort_order')) {
            $query->orderBy('sort_order');
        }

        return $query
            ->orderBy('id')
            ->get()
            ->all();
    }

    private function findActiveBeneficiary(int $id): ?object
    {
        return DB::connection('tenant')
            ->table('BN_beneficiary')
            ->where('id', $id)
            ->where(function ($query) {
                $query->whereNull('file_status_id')
                    ->orWhere('file_status_id', '<>', 20);
            })
            ->whereNull('deleted_at')
            ->first();
    }
}
