import React, { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CForm,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CRow,
} from '@coreui/react-pro'
import { Can } from '../../../USR/auth/PermissionContext'
import {

  getBeneficiaryHousing,
  getHousingLookups,
  saveBeneficiaryHousing,
  HousingLookupRow,
  HousingRecord,
} from '../../api/benApi'





const RENT_PERIOD_OPTIONS = [
  { value: 'monthly', label: 'شهري' },
  { value: 'quarterly', label: 'ربع سنوي' },
  { value: 'semi_annual', label: 'نصف سنوي' },
  { value: 'annual', label: 'سنوي' },
]
type Props = {
  beneficiaryId: string
}

type FormState = {
  housing_type_id: string
  housing_classification_id: string
  housing_condition_id: string
  rent_amount: string
  rent_period: string
  ejar_contract_no: string
  ejar_invoice_no: string
  payment_method_id: string
  payment_amount: string
  rent_starts_at: string
  rent_ends_at: string
  rent_contract_starts_at: string
  rent_contract_ends_at: string
  landlord_name: string
  landlord_mobile: string
  address: string
  notes: string
}

const rentPeriodOptions = [
  { value: 'monthly', label: 'شهري' },
  { value: 'quarterly', label: 'ربع سنوي' },
  { value: 'semi_annual', label: 'نصف سنوي' },
  { value: 'annual', label: 'سنوي' },
]

const initialForm: FormState = {
  housing_type_id: '',
  housing_classification_id: '',
  housing_condition_id: '',
  rent_amount: '',
  rent_period: '',
  ejar_contract_no: '',
  ejar_invoice_no: '',
  payment_method_id: '',
  payment_amount: '',
  rent_starts_at: '',
  rent_ends_at: '',
  rent_contract_starts_at: '',
  rent_contract_ends_at: '',
  landlord_name: '',
  landlord_mobile: '',
  address: '',
  notes: '',
}

function optionLabel(row: HousingLookupRow) {
  return row.name_ar || row.name_en || String(row.id)
}

function fieldClass(errors: Record<string, string[]>, name: string) {
  return errors[name] ? 'is-invalid' : ''
}

function FieldError({ errors, name }: { errors: Record<string, string[]>; name: string }) {
  if (!errors[name]) return null
  return <div className="invalid-feedback d-block">{errors[name][0]}</div>
}

function normalizeDate(value?: string | null) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

export function HousingTab({ beneficiaryId }: Props) {
  const [form, setForm] = useState<FormState>(initialForm)
  const [housing, setHousing] = useState<HousingRecord | null>(null)
  const [housingTypes, setHousingTypes] = useState<HousingLookupRow[]>([])
  const [housingClassifications, setHousingClassifications] = useState<HousingLookupRow[]>([])
  const [housingConditions, setHousingConditions] = useState<HousingLookupRow[]>([])
  const [paymentMethods, setPaymentMethods] = useState<HousingLookupRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  async function loadData() {
    setLoading(true)
    setMessage('')
    setSuccess('')
    try {
      const [lookupsResponse, housingResponse] = await Promise.all([
        getHousingLookups(),
        getBeneficiaryHousing(beneficiaryId),
      ])

      const lookups = lookupsResponse.lookups
      setHousingTypes(lookups.housing_types || [])
      setHousingClassifications(lookups.housing_classifications || [])
      setHousingConditions(lookups.housing_conditions || [])
      setPaymentMethods(lookups.payment_methods || [])

      const current = housingResponse.housing || null
      setHousing(current)

      if (current) {
        setForm({
          housing_type_id: current.housing_type_id ? String(current.housing_type_id) : '',
          housing_classification_id: current.housing_classification_id ? String(current.housing_classification_id) : '',
          housing_condition_id: current.housing_condition_id ? String(current.housing_condition_id) : '',
          rent_amount: current.rent_amount ?? '',
          rent_period: current.rent_period ?? '',
          ejar_contract_no: current.ejar_contract_no ?? '',
          ejar_invoice_no: current.ejar_invoice_no ?? '',
          payment_method_id: current.payment_method_id ? String(current.payment_method_id) : '',
          payment_amount: current.payment_amount ?? '',
          rent_starts_at: normalizeDate(current.rent_starts_at),
          rent_ends_at: normalizeDate(current.rent_ends_at),
          rent_contract_starts_at: normalizeDate(current.rent_contract_starts_at),
          rent_contract_ends_at: normalizeDate(current.rent_contract_ends_at),
          landlord_name: current.landlord_name ?? '',
          landlord_mobile: current.landlord_mobile ?? '',
          address: current.address ?? '',
          notes: current.notes ?? '',
        })
      }
    } catch {
      setMessage('تعذر تحميل بيانات السكن.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [beneficiaryId])

  const selectedHousingType = useMemo(
    () => housingTypes.find((item) => String(item.id) === form.housing_type_id),
    [housingTypes, form.housing_type_id],
  )

  const isRent = selectedHousingType?.code === 'rent'

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value }

      if (key === 'housing_type_id') {
        const nextType = housingTypes.find((item) => String(item.id) === value)
        if (nextType?.code !== 'rent') {
          next.rent_amount = ''
          next.rent_period = ''
          next.ejar_contract_no = ''
          next.ejar_invoice_no = ''
          next.payment_method_id = ''
          next.payment_amount = ''
          next.rent_starts_at = ''
          next.rent_ends_at = ''
          next.rent_contract_starts_at = ''
          next.rent_contract_ends_at = ''
          next.landlord_name = ''
          next.landlord_mobile = ''
        }
      }

      return next
    })

    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function validateClient() {
    const next: Record<string, string[]> = {}

    if (!form.housing_type_id) {
      next.housing_type_id = ['نوع السكن مطلوب.']
    }

    if (isRent && !form.rent_amount) {
      next.rent_amount = ['مبلغ الإيجار مطلوب عند اختيار إيجار.']
    }

    if (form.landlord_mobile && !/^0[0-9]{9}$/.test(form.landlord_mobile)) {
      next.landlord_mobile = ['جوال المؤجر يجب أن يتكون من 10 أرقام ويبدأ بصفر.']
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')

    if (!validateClient()) return

    setSaving(true)
    try {
      const payload = {
        housing_type_id: Number(form.housing_type_id),
        housing_classification_id: form.housing_classification_id ? Number(form.housing_classification_id) : null,
        housing_condition_id: form.housing_condition_id ? Number(form.housing_condition_id) : null,
        rent_amount: isRent && form.rent_amount ? form.rent_amount : null,
        rent_period: isRent ? form.rent_period || null : null,
        ejar_contract_no: isRent ? form.ejar_contract_no || null : null,
        ejar_invoice_no: isRent ? form.ejar_invoice_no || null : null,
        payment_method_id: isRent && form.payment_method_id ? Number(form.payment_method_id) : null,
        payment_amount: isRent && form.payment_amount ? form.payment_amount : null,
        rent_starts_at: isRent ? form.rent_starts_at || null : null,
        rent_ends_at: isRent ? form.rent_ends_at || null : null,
        rent_contract_starts_at: isRent ? form.rent_contract_starts_at || null : null,
        rent_contract_ends_at: isRent ? form.rent_contract_ends_at || null : null,
        landlord_name: isRent ? form.landlord_name || null : null,
        landlord_mobile: isRent ? form.landlord_mobile || null : null,
        address: form.address || null,
        notes: form.notes || null,
      }

      const response = await saveBeneficiaryHousing(beneficiaryId, payload)

      if (response.ok === false) {
        setMessage(response.message || 'تعذر حفظ بيانات السكن.')
        setErrors(response.errors || {})
        return
      }

      setSuccess(response.message || 'تم حفظ بيانات السكن بنجاح.')
      await loadData()
    } catch {
      setMessage('تعذر حفظ بيانات السكن.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <CAlert color="info">جاري تحميل بيانات السكن...</CAlert>
  }

  return (
    <CCard className="mb-4">
      <CCardHeader className="d-flex justify-content-between align-items-center">
        <div>
          <strong>بيانات السكن</strong>
          <div className="text-body-secondary small">
            نوع السكن وتصنيفه وحالته تحفظ كمعرفات Lookup لضمان دقة التقارير.
          </div>
        </div>
        {housing?.updated_at && <span className="text-body-secondary small">آخر تحديث: {housing.updated_at}</span>}
      </CCardHeader>
      <CCardBody>
        {message && <CAlert color="danger">{message}</CAlert>}
        {success && <CAlert color="success">{success}</CAlert>}

        {housingTypes.length === 0 && (
          <CAlert color="warning">
            لا توجد أنواع سكن مفعلة. يجب وجود نوعي السكن الأساسيين: ملك وإيجار.
          </CAlert>
        )}

        <CForm onSubmit={submit}>
          <CRow className="g-3">
            <CCol md={4}>
              <CFormLabel>نوع السكن <span className="text-danger">*</span></CFormLabel>
              <CFormSelect
                className={fieldClass(errors, 'housing_type_id')}
                value={form.housing_type_id}
                onChange={(event) => update('housing_type_id', event.target.value)}
              >
                <option value="">اختر نوع السكن</option>
                {housingTypes.map((row) => (
                  <option key={row.id} value={row.id}>
                    {optionLabel(row)}
                  </option>
                ))}
              </CFormSelect>
              <FieldError errors={errors} name="housing_type_id" />
            </CCol>

            <CCol md={4}>
              <CFormLabel>تصنيف السكن</CFormLabel>
              <CFormSelect
                className={fieldClass(errors, 'housing_classification_id')}
                value={form.housing_classification_id}
                onChange={(event) => update('housing_classification_id', event.target.value)}
              >
                <option value="">اختر تصنيف السكن</option>
                {housingClassifications.map((row) => (
                  <option key={row.id} value={row.id}>
                    {optionLabel(row)}
                  </option>
                ))}
              </CFormSelect>
              <FieldError errors={errors} name="housing_classification_id" />
            </CCol>

            <CCol md={4}>
              <CFormLabel>حالة السكن</CFormLabel>
              <CFormSelect
                className={fieldClass(errors, 'housing_condition_id')}
                value={form.housing_condition_id}
                onChange={(event) => update('housing_condition_id', event.target.value)}
              >
                <option value="">اختر حالة السكن</option>
                {housingConditions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {optionLabel(row)}
                  </option>
                ))}
              </CFormSelect>
              <FieldError errors={errors} name="housing_condition_id" />
            </CCol>

            {isRent && (
              <>
                <CCol md={3}>
                  <CFormLabel>مبلغ الإيجار <span className="text-danger">*</span></CFormLabel>
                  <CFormInput
                    type="number"
                    min={0}
                    step="0.01"
                    className={fieldClass(errors, 'rent_amount')}
                    value={form.rent_amount}
                    onChange={(event) => update('rent_amount', event.target.value)}
                  />
                  <FieldError errors={errors} name="rent_amount" />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>فترة الإيجار</CFormLabel>
                  <CFormSelect
                    value={form.rent_period}
                    onChange={(event) => update('rent_period', event.target.value)}
                  >
                    <option value="">اختر فترة الإيجار</option>
                    {rentPeriodOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={3}>
                  <CFormLabel>رقم عقد إيجار</CFormLabel>
                  <CFormInput
                    value={form.ejar_contract_no}
                    onChange={(event) => update('ejar_contract_no', event.target.value)}
                  />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>رقم فاتورة إيجار</CFormLabel>
                  <CFormInput
                    value={form.ejar_invoice_no}
                    onChange={(event) => update('ejar_invoice_no', event.target.value)}
                  />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>بداية الإيجار</CFormLabel>
                  <CFormInput
                    type="date"
                    value={form.rent_starts_at}
                    onChange={(event) => update('rent_starts_at', event.target.value)}
                  />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>نهاية الإيجار</CFormLabel>
                  <CFormInput
                    type="date"
                    className={fieldClass(errors, 'rent_ends_at')}
                    value={form.rent_ends_at}
                    onChange={(event) => update('rent_ends_at', event.target.value)}
                  />
                  <FieldError errors={errors} name="rent_ends_at" />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>بداية العقد</CFormLabel>
                  <CFormInput
                    type="date"
                    value={form.rent_contract_starts_at}
                    onChange={(event) => update('rent_contract_starts_at', event.target.value)}
                  />
                </CCol>

                <CCol md={3}>
                  <CFormLabel>نهاية العقد</CFormLabel>
                  <CFormInput
                    type="date"
                    className={fieldClass(errors, 'rent_contract_ends_at')}
                    value={form.rent_contract_ends_at}
                    onChange={(event) => update('rent_contract_ends_at', event.target.value)}
                  />
                  <FieldError errors={errors} name="rent_contract_ends_at" />
                </CCol>

                <CCol md={4}>
                  <CFormLabel>طريقة الدفع</CFormLabel>
                  <CFormSelect
                    value={form.payment_method_id}
                    onChange={(event) => update('payment_method_id', event.target.value)}
                  >
                    <option value="">اختر طريقة الدفع</option>
                    {paymentMethods.map((row) => (
                      <option key={row.id} value={row.id}>
                        {optionLabel(row)}
                      </option>
                    ))}
                  </CFormSelect>
                </CCol>

                <CCol md={4}>
                  <CFormLabel>مبلغ الدفع</CFormLabel>
                  <CFormInput
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.payment_amount}
                    onChange={(event) => update('payment_amount', event.target.value)}
                  />
                </CCol>

                <CCol md={4}>
                  <CFormLabel>اسم المؤجر</CFormLabel>
                  <CFormInput
                    value={form.landlord_name}
                    onChange={(event) => update('landlord_name', event.target.value)}
                  />
                </CCol>

                <CCol md={4}>
                  <CFormLabel>جوال المؤجر</CFormLabel>
                  <CFormInput
                    className={fieldClass(errors, 'landlord_mobile')}
                    value={form.landlord_mobile}
                    onChange={(event) => update('landlord_mobile', event.target.value)}
                    placeholder="05xxxxxxxx"
                  />
                  <FieldError errors={errors} name="landlord_mobile" />
                </CCol>
              </>
            )}

            <CCol md={12}>
              <CFormLabel>عنوان السكن</CFormLabel>
              <CFormTextarea
                rows={2}
                value={form.address}
                onChange={(event) => update('address', event.target.value)}
              />
            </CCol>

            <CCol md={12}>
              <CFormLabel>ملاحظات</CFormLabel>
              <CFormTextarea
                rows={2}
                value={form.notes}
                onChange={(event) => update('notes', event.target.value)}
              />
            </CCol>
          </CRow>

          <div className="d-flex gap-2 justify-content-end mt-4">
            <Can permission="ben.beneficiaries.housing.manage">
              <CButton color="primary" type="submit" disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'حفظ بيانات السكن'}
              </CButton>
            </Can>
          </div>
        </CForm>
      </CCardBody>
    </CCard>
  )
}
