import { apiGet, apiPatch } from '../../../app/apiClient'

export type BankLookup = {
  id: number
  code?: string | null
  bank_code?: string | null
  name_ar: string
  name_en?: string | null
  account_number_length?: number | null
  iban_length?: number | null
  iban_prefix?: string | null
}

export type BeneficiaryBank = {
  id?: number
  bank_id?: number | null
  bank_name?: string | null
  iban?: string | null
  account_no?: string | null
  account_holder_name?: string | null
  account_holder_identity_no?: string | null
  is_account_for_beneficiary?: boolean
  notes?: string | null
}

export type BeneficiaryBankPayload = {
  bank_id: string
  iban: string
  account_no: string
  is_account_for_beneficiary: boolean
  account_holder_name: string
  account_holder_identity_no: string
  notes: string
}

export function getBeneficiaryBankLookups() {
  return apiGet<{ lookups: { banks: BankLookup[] } }>('/BEN/bank-lookups')
}

export function getBeneficiaryBank(id: string) {
  return apiGet<{ bank: BeneficiaryBank | null }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/bank`)
}

export function saveBeneficiaryBank(id: string, payload: BeneficiaryBankPayload) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/bank`, payload)
}
