import { apiGet, apiPost, apiPatch } from '../../../app/apiClient'

export type HealthConditionType = {
  id: number
  code?: string | null
  condition_category?: 'disease' | 'disability' | string | null
  name_ar: string
  name_en?: string | null
}

export type HealthConditionDegree = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
}

export type HealthcareEntity = {
  id: number
  healthcare_entity_type_id?: number | null
  healthcare_entity_type_code?: string | null
  healthcare_entity_type_name?: string | null
  code?: string | null
  name_ar: string
  name_en?: string | null
  license_no?: string | null
  phone?: string | null
  address?: string | null
}

export type HealthConditionLookups = {
  condition_types: HealthConditionType[]
  condition_degrees: HealthConditionDegree[]
  healthcare_entity_types?: Array<{ id: number; code: string; name_ar: string }>
  healthcare_entities: HealthcareEntity[]
  hospitals?: HealthcareEntity[]
}

export type PersonHealthCondition = {
  id: number
  beneficiary_id: number
  dependent_id?: number | null
  dependent_name?: string | null
  person_type?: string | null
  health_condition_type_id: number
  condition_category?: string | null
  condition_type_name?: string | null
  health_condition_degree_id?: number | null
  condition_degree_name?: string | null
  diagnosis_date?: string | null
  needs_followup: boolean
  healthcare_entity_id?: number | null
  healthcare_entity_name?: string | null
  healthcare_entity_type_name?: string | null
  notes?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export type HealthConditionPayload = {
  dependent_id: string
  health_condition_type_id: string
  health_condition_degree_id: string
  diagnosis_date: string
  needs_followup: boolean
  healthcare_entity_id: string
  notes: string
}

export function getHealthConditionLookups() {
  return apiGet<{ lookups: HealthConditionLookups }>('/BEN/health-condition-lookups')
}

export function getBeneficiaryHealthConditions(
  beneficiaryId: string,
  options?: { dependentId?: string | number; selfOnly?: boolean },
) {
  const query = options?.dependentId
    ? `?dependent_id=${encodeURIComponent(String(options.dependentId))}`
    : options?.selfOnly
      ? '?self_only=1'
      : ''

  return apiGet<{ data: PersonHealthCondition[] }>(
    `/BEN/beneficiaries/${encodeURIComponent(beneficiaryId)}/health-conditions${query}`,
  )
}

export function createBeneficiaryHealthCondition(beneficiaryId: string, payload: HealthConditionPayload) {
  return apiPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(beneficiaryId)}/health-conditions`, payload)
}

export function updateBeneficiaryHealthCondition(beneficiaryId: string, conditionId: number, payload: HealthConditionPayload) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(beneficiaryId)}/health-conditions/${conditionId}`, payload)
}

export function deactivateBeneficiaryHealthCondition(beneficiaryId: string, conditionId: number) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(beneficiaryId)}/health-conditions/${conditionId}/deactivate`, {})
}
