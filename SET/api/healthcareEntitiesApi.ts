import { apiGet, apiPost, apiPatch } from '../../../app/apiClient'

export type HealthcareEntityType = {
  id: number
  code: string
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
  sort_order: number
  is_active: boolean
}

export type HealthcareEntityPayload = {
  healthcare_entity_type_id: string
  code: string
  name_ar: string
  name_en: string
  license_no: string
  phone: string
  address: string
  sort_order: string
  is_active?: boolean
}

export function getHealthcareEntitiesSettings() {
  return apiGet<{ types: HealthcareEntityType[]; data: HealthcareEntity[] }>('/SET/healthcare-entities')
}

export function createHealthcareEntity(payload: HealthcareEntityPayload) {
  return apiPost<{ id: number }>('/SET/healthcare-entities', payload)
}

export function updateHealthcareEntity(id: number, payload: HealthcareEntityPayload) {
  return apiPatch<Record<string, never>>(`/SET/healthcare-entities/${id}`, payload)
}

export function deactivateHealthcareEntity(id: number) {
  return apiPatch<Record<string, never>>(`/SET/healthcare-entities/${id}/deactivate`, {})
}
