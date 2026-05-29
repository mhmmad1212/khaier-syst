import { apiGet, apiPatch, apiPost } from '../../../app/apiClient'

export type HrLookupSection = 'job-titles' | 'departments'

export type HrLookupRow = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  sort_order: number
  is_active: boolean
  created_at?: string | null
  updated_at?: string | null
}

export type HrLookupPayload = {
  code: string
  name_ar: string
  name_en: string
  sort_order: string
}

export function getHrLookupRows(section: HrLookupSection) {
  return apiGet<{ data: HrLookupRow[]; title: string; section: string }>(`/SET/hr/${section}`)
}

export function createHrLookupRow(section: HrLookupSection, payload: HrLookupPayload) {
  return apiPost<{ id: number }>(`/SET/hr/${section}`, payload)
}

export function updateHrLookupRow(section: HrLookupSection, id: number, payload: HrLookupPayload) {
  return apiPatch<Record<string, never>>(`/SET/hr/${section}/${id}`, payload)
}

export function toggleHrLookupRow(section: HrLookupSection, id: number) {
  return apiPatch<Record<string, never>>(`/SET/hr/${section}/${id}/toggle`, {})
}
