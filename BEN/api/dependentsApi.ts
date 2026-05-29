import { apiGet, apiPost, apiPatch } from '../../../app/apiClient'

export type LookupItem = {
  id: number
  code?: string | null
  bank_code?: string | null
  name_ar: string
  name_en?: string | null
  account_number_length?: number | null
  iban_length?: number | null
  iban_prefix?: string | null
}

export type DependentLookups = {
  relationships: LookupItem[]
  genders: LookupItem[]
  education_stages: LookupItem[]
  education_institutions: LookupItem[]
  banks: LookupItem[]
}

export type FamilyMemberRow = {
  id: number
  name_ar: string
  identity_no: string
  relationship_id?: number | null
  relationship_name?: string | null
  gender_code?: string | null
  gender_name?: string | null
  birth_date?: string | null
  mobile?: string | null
  is_orphan: boolean
  is_student: boolean
  breadwinner_death_date?: string | null
  education_stage_id?: number | null
  education_stage_name?: string | null
  education_institution_id?: number | null
  education_institution_name?: string | null
  bank_id?: number | null
  bank_name?: string | null
  bank_account_no?: string | null
  notes?: string | null
}

export type FamilyMemberPayload = {
  name_ar: string
  identity_no: string
  relationship_id: string
  gender_code: string
  birth_date: string
  mobile: string
  is_orphan: boolean
  is_student: boolean
  breadwinner_death_date: string
  education_stage_id: string
  education_institution_id: string
  bank_id: string
  bank_account_no: string
  notes: string
}

export function getDependentLookups() {
  return apiGet<{ lookups: DependentLookups }>('/BEN/dependent-lookups')
}

export function getBeneficiaryFamily(id: string) {
  return apiGet<{ data: FamilyMemberRow[] }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family`)
}

export function createBeneficiaryFamilyMember(id: string, payload: FamilyMemberPayload) {
  return apiPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family`, payload)
}

export function updateBeneficiaryFamilyMember(id: string, dependentId: number, payload: FamilyMemberPayload) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family/${dependentId}`, payload)
}

export function deactivateBeneficiaryFamilyMember(id: string, dependentId: number) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family/${dependentId}/deactivate`, {})
}
