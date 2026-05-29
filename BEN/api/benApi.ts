import { apiGet, apiPost, apiPatch, apiFormPost } from '../../../app/apiClient'

const RENT_PERIOD_OPTIONS = [
  { value: 'monthly', label: 'شهري' },
  { value: 'quarterly', label: 'ربع سنوي' },
  { value: 'semi_annual', label: 'نصف سنوي' },
  { value: 'annual', label: 'سنوي' },
]


export type BenSummary = {
  beneficiaries_total: number
  permanent_total: number
  temporary_total: number
  entities_total: number
  mosques_total: number
  cemeteries_total: number
  charities_total: number
  active_total: number
  needs_update_total: number
}

export type LookupItem = {
  id: number
  code?: string
  iso2?: string
  name_ar: string
  name_en?: string | null
  nationality_ar?: string | null
  nationality_en?: string | null
  region_id?: number
  governorate_id?: number
  locality_type?: string
}

export type BenLookups = {
  countries: LookupItem[]
  nationalities: LookupItem[]
  genders: LookupItem[]
  beneficiary_categories: LookupItem[]
  beneficiary_classifications: LookupItem[]
  sa_regions: LookupItem[]
  entity_types: LookupItem[]
  file_statuses: LookupItem[]
}

export type BeneficiaryRow = {
  id: number
  name_ar: string
  identity_no?: string | null
  mobile?: string | null
  beneficiary_type: 'permanent' | 'temporary'
  file_status_name?: string | null
  file_status_color?: string | null
  file_status_icon?: string | null
  file_status_badge_class?: string | null
  nationality_ar?: string | null
  beneficiary_category_name?: string | null
  beneficiary_classification_name?: string | null
  region_name?: string | null
  governorate_name?: string | null
  locality_name?: string | null
  updated_at?: string | null
}

export type BeneficiaryProfile = BeneficiaryRow & {
  name_en?: string | null
  email?: string | null
  birth_date?: string | null
  gender_code?: string | null
  gender_name?: string | null
  file_status_id?: number | null
  file_status_code?: string | null
  file_status_color?: string | null
  file_status_icon?: string | null
  file_status_badge_class?: string | null
  beneficiary_category_id?: number | null
  beneficiary_classification_id?: number | null
  nationality_id?: number | null
  country_name?: string | null
  region_id?: number | null
  governorate_id?: number | null
  locality_id?: number | null
  district?: string | null
  address?: string | null
  notes?: string | null
  registration_at?: string | null
  created_at?: string | null
}

export type EntityRow = {
  id: number
  name_ar: string
  identity_no?: string | null
  mobile?: string | null
  entity_type_code?: string | null
  entity_type_name?: string | null
  responsible_name?: string | null
  responsible_mobile?: string | null
  file_status_name?: string | null
  file_status_color?: string | null
  file_status_icon?: string | null
  file_status_badge_class?: string | null
}

export type BeneficiaryPayload = {
  beneficiary_type: 'permanent' | 'temporary'
  name_ar: string
  identity_no: string
  nationality_id: string
  gender_code: string
  mobile?: string
  email?: string
  region_id?: string
  governorate_id?: string
  locality_id?: string
  district?: string
  address?: string
  notes?: string
}

export type EntityPayload = {
  entity_type: 'mosque' | 'cemetery' | 'charity' | 'hospital'
  name_ar: string
  identity_no: string
  mobile?: string
  email?: string
  responsible_name?: string
  responsible_mobile?: string
  responsible_email?: string
  city?: string
  district?: string
  address?: string
  notes?: string
  detail_notes?: string
}

export function getBenDashboard() {
  return apiGet<{ summary: BenSummary }>('/BEN/dashboard')
}

export function getBeneficiaries() {
  return apiGet<{ data: BeneficiaryRow[] }>('/BEN/beneficiaries')
}

export function getBeneficiary(id: string) {
  return apiGet<{ beneficiary: BeneficiaryProfile }>(`/BEN/beneficiaries/${encodeURIComponent(id)}`)
}

export function getEntities() {
  return apiGet<{ data: EntityRow[] }>('/BEN/entities')
}

export function getBenLookups() {
  return apiGet<{ lookups: BenLookups }>('/BEN/lookups')
}

export function getSaudiGovernorates(regionId: string) {
  return apiGet<{ data: LookupItem[] }>(`/BEN/sa-governorates?region_id=${encodeURIComponent(regionId)}`)
}

export function getSaudiLocalities(governorateId: string, regionId = '') {
  const params = new URLSearchParams()
  if (regionId) params.set('region_id', regionId)
  if (governorateId) params.set('governorate_id', governorateId)
  return apiGet<{ data: LookupItem[] }>(`/BEN/sa-localities?${params.toString()}`)
}

export function createBeneficiary(payload: BeneficiaryPayload) {
  return apiPost<{ id: number }>('/BEN/beneficiaries', payload)
}

export function createEntity(payload: EntityPayload) {
  return apiPost<{ id: number }>('/BEN/entities', payload)
}


export function updateBeneficiaryClassification(id: string, payload: {
  beneficiary_category_id?: string
  beneficiary_classification_id?: string
}) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/classification`, payload)
}



export type HealthRecordRow = {
  id: number
  health_status: string
  chronic_diseases?: string | null
  disability_type?: string | null
  needs_medical_support: boolean
  notes?: string | null
  created_at?: string | null
}

export type AttachmentTypeRow = {
  id: number
  module_code?: string | null
  classification?: string | null
  name_ar: string
  name_en?: string | null
  is_required: boolean
  applies_to_beneficiary_type?: string | null
  sort_order?: number
}

export type AttachmentRow = {
  id: number
  attachment_type_id?: number | null
  attachment_type_name?: string | null
  original_name: string
  mime_type?: string | null
  size_bytes?: number | null
  notes?: string | null
  created_at?: string | null
}



export function getBeneficiaryHealth(id: string) {
  return apiGet<{ data: HealthRecordRow[] }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/health`)
}

export function createBeneficiaryHealthRecord(id: string, payload: Record<string, string | boolean>) {
  return apiPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/health`, payload)
}

export function getBeneficiaryAttachments(id: string) {
  return apiGet<{ types: AttachmentTypeRow[]; attachments: AttachmentRow[] }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/attachments`)
}

export function uploadBeneficiaryAttachment(id: string, formData: FormData) {
  return apiFormPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/attachments`, formData)
}


export type FamilyMemberRow = {
  id: number
  name_ar: string
  identity_no: string
  relationship: string
  gender_code?: string | null
  gender_name?: string | null
  birth_date?: string | null
  mobile?: string | null
  is_orphan: boolean
  breadwinner_death_date?: string | null
  education_stage?: string | null
  education_institution?: string | null
  bank_name?: string | null
  bank_account_no?: string | null
  notes?: string | null
}

export type BeneficiaryBank = {
  id?: number
  bank_name?: string | null
  iban?: string | null
  account_no?: string | null
  account_holder_name?: string | null
  account_holder_identity_no?: string | null
  is_account_for_beneficiary?: boolean
  notes?: string | null
}

export function getBeneficiaryFamily(id: string) {
  return apiGet<{ data: FamilyMemberRow[] }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family`)
}

export function createBeneficiaryFamilyMember(id: string, payload: Record<string, string | boolean>) {
  return apiPost<{ id: number }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/family`, payload)
}

export function getBeneficiaryBank(id: string) {
  return apiGet<{ bank: BeneficiaryBank | null }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/bank`)
}

export function saveBeneficiaryBank(id: string, payload: Record<string, string | boolean>) {
  return apiPatch<Record<string, never>>(`/BEN/beneficiaries/${encodeURIComponent(id)}/bank`, payload)
}


export type HousingLookupRow = {
  id: number
  code?: string | null
  name_ar: string
  name_en?: string | null
}

export type HousingLookups = {
  housing_types: HousingLookupRow[]
  housing_classifications: HousingLookupRow[]
  housing_conditions: HousingLookupRow[]
  payment_methods: HousingLookupRow[]
}

export type HousingRecord = {
  id: number
  beneficiary_id: number
  housing_type_id?: number | null
  housing_type_code?: string | null
  housing_type_name?: string | null
  housing_classification_id?: number | null
  housing_classification_name?: string | null
  housing_condition_id?: number | null
  housing_condition_name?: string | null
  rent_amount?: string | null
  rent_period?: string | null
  ejar_contract_no?: string | null
  ejar_invoice_no?: string | null
  payment_method_id?: number | null
  payment_method_name?: string | null
  payment_amount?: string | null
  rent_starts_at?: string | null
  rent_ends_at?: string | null
  rent_contract_starts_at?: string | null
  rent_contract_ends_at?: string | null
  landlord_name?: string | null
  landlord_mobile?: string | null
  address?: string | null
  notes?: string | null
  updated_at?: string | null
}

export type SaveHousingPayload = {
  housing_type_id: number
  housing_classification_id?: number | null
  housing_condition_id?: number | null
  rent_amount?: string | null
  rent_period?: string | null
  ejar_contract_no?: string | null
  ejar_invoice_no?: string | null
  payment_method_id?: number | null
  payment_amount?: string | null
  rent_starts_at?: string | null
  rent_ends_at?: string | null
  rent_contract_starts_at?: string | null
  rent_contract_ends_at?: string | null
  landlord_name?: string | null
  landlord_mobile?: string | null
  address?: string | null
  notes?: string | null
}

export function getHousingLookups() {
  return apiGet<{ lookups: HousingLookups }>('/BEN/housing-lookups')
}

export function getBeneficiaryHousing(id: string) {
  return apiGet<{ housing: HousingRecord | null }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/housing`)
}

export function saveBeneficiaryHousing(id: string, payload: SaveHousingPayload) {
  return apiPatch<{ id: number; message?: string; errors?: Record<string, string[]> }>(`/BEN/beneficiaries/${encodeURIComponent(id)}/housing`, payload)
}

