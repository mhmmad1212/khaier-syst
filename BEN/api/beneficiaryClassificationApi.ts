import { apiGet, apiPatch } from '../../../app/apiClient'

export type BeneficiaryClassificationLookup = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
  sort_order?: number
  is_active?: boolean
}

export type BeneficiaryClassificationLookups = {
  classifications: BeneficiaryClassificationLookup[]
  categories: BeneficiaryClassificationLookup[]
}

export type BeneficiaryClassificationPayload = {
  beneficiary_category_id?: string
  beneficiary_classification_id?: string
}

export function getBeneficiaryClassificationLookups() {
  return apiGet<{ lookups: BeneficiaryClassificationLookups; meta?: Record<string, unknown> }>(
    '/BEN/beneficiary-classification-lookups',
  )
}

export function updateBeneficiaryClassificationDirect(id: string, payload: BeneficiaryClassificationPayload) {
  return apiPatch<Record<string, never>>(
    `/BEN/beneficiaries/${encodeURIComponent(id)}/classification`,
    payload,
  )
}
