import { apiGet, apiPost, apiPatch } from '../../../app/apiClient'

export type SettingRow = {
  id: number
  name_ar: string
  name_en?: string | null
  is_active: boolean
  sort_order?: number
}

export type AttachmentTypeRow = {
  id: number
  module_code: string
  classification: string
  name_ar: string
  name_en?: string | null
  is_required: boolean
  is_active: boolean
  applies_to_beneficiary_type?: string | null
  applies_to_entity_type_id?: number | null
  entity_type_name?: string | null
  sort_order?: number
}

export type FixedLookupRow = {
  id: number
  code: string
  name_ar: string
  name_en?: string | null
  is_active: boolean
  is_system?: boolean
  is_final?: boolean
  is_visible?: boolean
}

export type FixedBenSettings = {
  file_statuses: FixedLookupRow[]
  entity_types: FixedLookupRow[]
  housing_types: FixedLookupRow[]
}

export function getFixedBenSettings() {
  return apiGet<{ lookups: FixedBenSettings }>('/SET/beneficiary-settings/fixed')
}

export function getSettingRows(section: string) {
  return apiGet<{ data: SettingRow[]; title: string }>(`/SET/beneficiary-settings/${section}`)
}

export function createSettingRow(section: string, payload: { name_ar: string; name_en?: string }) {
  return apiPost<{ id: number }>(`/SET/beneficiary-settings/${section}`, payload)
}

export function toggleSettingRow(section: string, id: number) {
  return apiPatch<Record<string, never>>(`/SET/beneficiary-settings/${section}/${id}/toggle`, {})
}

export function getAttachmentTypes() {
  return apiGet<{ data: AttachmentTypeRow[]; title: string }>('/SET/beneficiary-settings/attachment-types')
}

export function createAttachmentType(payload: {
  module_code: string
  classification: string
  name_ar: string
  name_en?: string
  is_required: boolean
  applies_to_beneficiary_type?: string
  applies_to_entity_type_id?: string
}) {
  return apiPost<{ id: number }>('/SET/beneficiary-settings/attachment-types', payload)
}

export function toggleAttachmentType(id: number) {
  return apiPatch<Record<string, never>>(`/SET/beneficiary-settings/attachment-types/${id}/toggle`, {})
}
