import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
} from '@coreui/react-pro'
import { useNavigate } from 'react-router-dom'
import { createBeneficiary, BeneficiaryPayload, BenLookups, getBenLookups, getSaudiGovernorates, getSaudiLocalities, LookupItem } from '../api/benApi'

type FieldErrors = Record<string, string>

function onlyDigits(value: string, max = 10) {
  return value.replace(/\D/g, '').slice(0, max)
}

function validIdentity(value: string) {
  return /^\d{10}$/.test(value)
}

function validMobile(value?: string) {
  if (!value) return true
  return /^0\d{9}$/.test(value)
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function BeneficiaryCreatePage() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)
  const [lookups, setLookups] = useState<BenLookups | null>(null)
  const [governorates, setGovernorates] = useState<LookupItem[]>([])
  const [localities, setLocalities] = useState<LookupItem[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})

  const [form, setForm] = useState<BeneficiaryPayload>({
    beneficiary_type: 'permanent',
    name_ar: '',
    identity_no: '',
    nationality_id: '',
    gender_code: '',
    mobile: '',
    email: '',
    region_id: '',
    governorate_id: '',
    locality_id: '',
    district: '',
    address: '',
    notes: '',
  })

  useEffect(() => {
    getBenLookups().then((response) => {
      if (response.ok) {
        setLookups(response.lookups)
      }
    })
  }, [])

  function update<K extends keyof BeneficiaryPayload>(key: K, value: BeneficiaryPayload[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[String(key)]
      return next
    })
  }

  async function changeRegion(regionId: string) {
    update('region_id', regionId)
    update('governorate_id', '')
    update('locality_id', '')
    setLocalities([])

    if (!regionId) {
      setGovernorates([])
      return
    }

    const response = await getSaudiGovernorates(regionId)
    if (response.ok) setGovernorates(response.data)

    const localitiesResponse = await getSaudiLocalities('', regionId)
    if (localitiesResponse.ok) setLocalities(localitiesResponse.data)
  }

  async function changeGovernorate(governorateId: string) {
    update('governorate_id', governorateId)
    update('locality_id', '')

    if (!governorateId) {
      setLocalities([])
      return
    }

    const response = await getSaudiLocalities(governorateId, form.region_id || '')
    if (response.ok) setLocalities(response.data)
  }

  function validateClient() {
    const nextErrors: FieldErrors = {}

    if (!form.name_ar) nextErrors.name_ar = 'اسم المستفيد مطلوب.'
    if (!validIdentity(form.identity_no)) nextErrors.identity_no = 'رقم الهوية يجب أن يتكون من 10 أرقام فقط.'
    if (!form.nationality_id) nextErrors.nationality_id = 'الجنسية مطلوبة.'
    if (!form.gender_code) nextErrors.gender_code = 'الجنس مطلوب.'
    if (!validMobile(form.mobile)) nextErrors.mobile = 'رقم الجوال يجب أن يتكون من 10 أرقام ويبدأ بصفر.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})

    if (!validateClient()) {
      setMessage('تحقق من الحقول المحددة بالأحمر.')
      return
    }

    setSaving(true)

    try {
      const response = await createBeneficiary(form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ المستفيد.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess('تم إضافة المستفيد بنجاح.')
      setTimeout(() => navigate(`/BEN/beneficiaries/${response.id}`), 700)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>إضافة مستفيد</h1>
          <p>أنشئ ملف مستفيد دائم أو مؤقت بالبيانات الأساسية فقط. بعد الحفظ سيتم فتح صفحة ملف المستفيد لإكمال السكن والدخل والمرفقات والتصنيف.</p>
        </div>

        <CButton color="secondary" variant="outline" onClick={() => navigate(`/BEN/beneficiaries/${response.id}`)}>
          رجوع
        </CButton>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}
      {errors._server && <CAlert color="warning">تفاصيل الخادم: {errors._server}</CAlert>}

      <div className="dt-card">
        <div className="dt-card-body">
          <div className="dt-section-title">
            <span className="num">1</span>
            <strong>البيانات الأساسية</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'beneficiary_type')}>
                <label>نوع المستفيد</label>
                <CFormSelect
                  value={form.beneficiary_type}
                  onChange={(event) => update('beneficiary_type', event.target.value as BeneficiaryPayload['beneficiary_type'])}
                  options={[
                    { label: 'مستفيد دائم', value: 'permanent' },
                    { label: 'مستفيد مؤقت', value: 'temporary' },
                  ]}
                />
                <FieldError errors={errors} name="beneficiary_type" />
              </div>

              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم المستفيد</label>
                <CFormInput
                  value={form.name_ar}
                  onChange={(event) => update('name_ar', event.target.value)}
                  placeholder="مثال: محمد أحمد"
                />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className={fieldClass(errors, 'identity_no')}>
                <label>رقم الهوية</label>
                <CFormInput
                  value={form.identity_no}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) => update('identity_no', onlyDigits(event.target.value))}
                  placeholder="10 أرقام فقط"
                />
                <FieldError errors={errors} name="identity_no" />
              </div>

              <div className={fieldClass(errors, 'nationality_id')}>
                <label>الجنسية</label>
                <CFormSelect
                  value={form.nationality_id}
                  onChange={(event) => update('nationality_id', event.target.value)}
                >
                  <option value="">اختر الجنسية</option>
                  {lookups?.nationalities?.map((item) => (
                    <option key={item.id} value={item.id}>{item.nationality_ar || item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="nationality_id" />
              </div>

              <div className={fieldClass(errors, 'gender_code')}>
                <label>الجنس</label>
                <CFormSelect
                  value={form.gender_code}
                  onChange={(event) => update('gender_code', event.target.value)}
                >
                  <option value="">اختر الجنس</option>
                  {lookups?.genders?.map((item) => (
                    <option key={item.code || item.id} value={item.code}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="gender_code" />
              </div>
<div className={fieldClass(errors, 'mobile')}>
                <label>رقم الجوال</label>
                <CFormInput
                  value={form.mobile || ''}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) => update('mobile', onlyDigits(event.target.value))}
                  placeholder="مثال: 0500000000"
                />
                <FieldError errors={errors} name="mobile" />
              </div>

              <div className={fieldClass(errors, 'email')}>
                <label>البريد الإلكتروني، اختياري</label>
                <CFormInput
                  value={form.email || ''}
                  onChange={(event) => update('email', event.target.value)}
                  placeholder="example@email.com"
                />
                <FieldError errors={errors} name="email" />
              </div>

              <div className={fieldClass(errors, 'region_id')}>
                <label>المنطقة</label>
                <CFormSelect
                  value={form.region_id || ''}
                  onChange={(event) => changeRegion(event.target.value)}
                >
                  <option value="">اختر المنطقة</option>
                  {lookups?.sa_regions?.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="region_id" />
              </div>

              <div className={fieldClass(errors, 'governorate_id')}>
                <label>المحافظة</label>
                <CFormSelect
                  value={form.governorate_id || ''}
                  onChange={(event) => changeGovernorate(event.target.value)}
                  disabled={!form.region_id}
                >
                  <option value="">اختر المحافظة</option>
                  {governorates.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="governorate_id" />
              </div>

              <div className={fieldClass(errors, 'locality_id')}>
                <label>المدينة / القرية / الهجرة</label>
                <CFormSelect
                  value={form.locality_id || ''}
                  onChange={(event) => update('locality_id', event.target.value)}
                  disabled={!form.region_id}
                >
                  <option value="">اختر المدينة / القرية / الهجرة</option>
                  {localities.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="locality_id" />
              </div>

              <div className={fieldClass(errors, 'district')}>
                <label>الحي</label>
                <CFormInput
                  value={form.district || ''}
                  onChange={(event) => update('district', event.target.value)}
                  placeholder="اسم الحي"
                />
                <FieldError errors={errors} name="district" />
              </div>

              <div className={fieldClass(errors, 'address')}>
                <label>العنوان التفصيلي</label>
                <CFormInput
                  value={form.address || ''}
                  onChange={(event) => update('address', event.target.value)}
                  placeholder="الشارع / رقم المنزل / علامة مميزة"
                />
                <FieldError errors={errors} name="address" />
              </div>
            </div>

            <div className={fieldClass(errors, 'notes') + ' mt-4'}>
              <label>ملاحظات</label>
              <CFormTextarea
                rows={4}
                value={form.notes || ''}
                onChange={(event) => update('notes', event.target.value)}
                placeholder="أي ملاحظات مهمة عن المستفيد"
              />
              <FieldError errors={errors} name="notes" />
            </div>

            <div className="dt-form-actions">
              <CButton color="primary" type="submit" disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'حفظ المستفيد'}
              </CButton>
              <CButton color="secondary" variant="outline" type="button" onClick={() => navigate(`/BEN/beneficiaries/${response.id}`)}>
                إلغاء
              </CButton>
            </div>
          </CForm>
        </div>
      </div>
    </>
  )
}
