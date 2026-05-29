import { apiGet, apiPatch, apiPost } from '../../../app/apiClient'

export type FinancialLookup = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  sort_order?: number
  is_active?: boolean
}

export type FinancialRecordRow = {
  id: number
  beneficiary_id: number
  record_type: 'income' | 'expense'
  income_type_id?: number | null
  expense_type_id?: number | null
  type_name?: string | null
  amount: number | string
  record_date?: string | null
  notes?: string | null
}

export type FinancialSummary = {
  income_total: number
  expense_total: number
  net_total: number
}

export type FinancialPayload = {
  record_type: 'income' | 'expense'
  income_type_id: string
  expense_type_id: string
  amount: string
  record_date: string
  notes: string
}

export function getFinancialLookups() {
  return apiGet<{ lookups: { income_types: FinancialLookup[]; expense_types: FinancialLookup[] } }>('/BEN/financial-lookups')
}

export function getBeneficiaryFinancialRecords(id: string) {
  return apiGet<{ data: FinancialRecordRow[]; summary: FinancialSummary }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/financial`)
}

export function createBeneficiaryFinancialRecord(id: string, payload: FinancialPayload) {
  return apiPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/financial`, payload)
}

export function updateBeneficiaryFinancialRecord(id: string, recordId: number, payload: FinancialPayload) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/financial/${recordId}`, payload)
}

export function deactivateBeneficiaryFinancialRecord(id: string, recordId: number) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/financial/${recordId}/deactivate`, {})
}
