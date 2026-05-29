import { apiGet, apiPost, apiPatch } from '../../../app/apiClient'

export type EducationInstitution = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  sort_order: number
  is_active: boolean
}

export type EducationInstitutionPayload = {
  code: string
  name_ar: string
  name_en: string
  sort_order: string
  is_active?: boolean
}

export function getEducationInstitutionsSettings() {
  return apiGet<{ data: EducationInstitution[] }>('/SET/education-institutions')
}

export function createEducationInstitution(payload: EducationInstitutionPayload) {
  return apiPost<{ id: number }>('/SET/education-institutions', payload)
}

export function updateEducationInstitution(id: number, payload: EducationInstitutionPayload) {
  return apiPatch<Record<string, never>>(`/SET/education-institutions/${id}`, payload)
}

export function deactivateEducationInstitution(id: number) {
  return apiPatch<Record<string, never>>(`/SET/education-institutions/${id}/deactivate`, {})
}
