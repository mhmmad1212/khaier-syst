import { apiGet, apiPost } from '../../../app/apiClient'

export type SetLookupItem = {
  id: number
  region_id?: number
  code?: string
  name_ar: string
  name_en?: string | null
  category?: string | null
}

export type SetLocationRow = {
  id: number
  region_id: number
  governorate_id: number
  name_ar: string
  name_en?: string | null
  locality_type: string
  is_active: boolean
  source?: string | null
  region_name?: string | null
  governorate_name?: string | null
}

export type SetLocationPayload = {
  region_id: string
  governorate_id: string
  name_ar: string
  name_en?: string
  locality_type: 'city' | 'village' | 'hijrah' | 'center'
}

export function getSetLocationLookups() {
  return apiGet<{ lookups: { regions: SetLookupItem[]; governorates: SetLookupItem[] } }>('/SET/locations/lookups')
}

export function getSetLocations(regionId = '', governorateId = '') {
  const params = new URLSearchParams()
  if (regionId) params.set('region_id', regionId)
  if (governorateId) params.set('governorate_id', governorateId)

  return apiGet<{ data: SetLocationRow[] }>(`/SET/locations?${params.toString()}`)
}

export function createSetLocation(payload: SetLocationPayload) {
  return apiPost<{ id: number }>('/SET/locations', payload)
}
