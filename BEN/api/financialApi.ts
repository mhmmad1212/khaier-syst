export type LookupOption = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  is_active?: boolean
}

export type FinancialRecordType = 'income' | 'expense'

export type FinancialRecord = {
  id: number
  beneficiary_id: number
  record_type: FinancialRecordType
  income_type_id?: number | null
  expense_type_id?: number | null
  income_type_name?: string | null
  expense_type_name?: string | null
  amount: number | string
  notes?: string | null
}

export type FinancialPayload = {
  record_type: FinancialRecordType
  income_type_id?: number | string | null
  expense_type_id?: number | string | null
  amount: number | string
  notes?: string | null
}

function tokenValue() {
  return (
    localStorage.getItem('dithar_token') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('dithar_token') ||
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    ''
  )
}

async function apiRequest(path: string, options: RequestInit = {}) {
  const token = tokenValue()

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  return response.json().catch(() => ({
    ok: false,
    message: 'تعذر قراءة رد الخادم.',
  }))
}

export async function getIncomeTypes() {
  return apiRequest('/SET/beneficiary-settings/income-types')
}

export async function getExpenseTypes() {
  return apiRequest('/SET/beneficiary-settings/expense-types')
}

export async function getFinancialRecords(beneficiaryId: number | string) {
  return apiRequest(`/BEN/beneficiaries/${beneficiaryId}/financial-records`)
}

export async function createFinancialRecord(beneficiaryId: number | string, payload: FinancialPayload) {
  return apiRequest(`/BEN/beneficiaries/${beneficiaryId}/financial-records`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateFinancialRecord(
  beneficiaryId: number | string,
  recordId: number | string,
  payload: FinancialPayload,
) {
  return apiRequest(`/BEN/beneficiaries/${beneficiaryId}/financial-records/${recordId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteFinancialRecord(beneficiaryId: number | string, recordId: number | string) {
  return apiRequest(`/BEN/beneficiaries/${beneficiaryId}/financial-records/${recordId}`, {
    method: 'DELETE',
  })
}
