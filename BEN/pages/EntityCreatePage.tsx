import React, { FormEvent, useMemo, useState } from 'react'
import {
  CAlert,
  CButton,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
} from '@coreui/react-pro'
import { useNavigate } from 'react-router-dom'
import { createEntity, EntityPayload } from '../api/benApi'

function onlyDigits(value: string, max = 10) {
  return value.replace(/\D/g, '').slice(0, max)
}

function validMobile(value?: string) {
  if (!value) return true
  return /^0\d{9}$/.test(value)
}

const labels = {
  mosque: {
    title: 'مسجد',
    name: 'اسم المسجد',
    identity: 'رقم التصريح',
    responsible: 'اسم الإمام',
    mobile: 'جوال الإمام',
  },
  cemetery: {
    title: 'مقبرة',
    name: 'اسم المقبرة',
    identity: 'رقم التصريح',
    responsible: 'اسم المشرف',
    mobile: 'جوال المشرف',
  },
  charity: {
    title: 'جمعية',
    name: 'اسم الجمعية',
    identity: 'رقم الترخيص',
    responsible: 'اسم المسؤول',
    mobile: 'جوال المسؤول',
  },
  hospital: {
    title: 'مستشفى',
    name: 'اسم المستشفى',
    identity: 'رقم الترخيص',
    responsible: 'اسم المسؤول',
    mobile: 'جوال المسؤول',
  },
}

export function EntityCreatePage() {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState<EntityPayload>({
    entity_type: 'mosque',
    name_ar: '',
    identity_no: '',
    mobile: '',
    email: '',
    responsible_name: '',
    responsible_mobile: '',
    responsible_email: '',
    city: '',
    district: '',
    address: '',
    notes: '',
    detail_notes: '',
  })

  const currentLabels = useMemo(() => labels[form.entity_type], [form.entity_type])

  function update<K extends keyof EntityPayload>(key: K, value: EntityPayload[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')

    if (!form.name_ar || !form.identity_no) {
      setMessage(`${currentLabels.name} و${currentLabels.identity} مطلوبان.`)
      return
    }

    if (!validMobile(form.mobile)) {
      setMessage('رقم الجوال العام يجب أن يتكون من 10 أرقام ويبدأ بصفر.')
      return
    }

    if (!validMobile(form.responsible_mobile)) {
      setMessage(`${currentLabels.mobile} يجب أن يتكون من 10 أرقام ويبدأ بصفر.`)
      return
    }

    setSaving(true)

    try {
      const response = await createEntity(form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ الجهة.')
        setSaving(false)
        return
      }

      setSuccess('تم إضافة الجهة بنجاح.')
      setTimeout(() => navigate('/BEN/entities'), 700)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>إضافة جهة</h1>
          <p>أنشئ ملف جهة مستفيدة، ثم يحفظ النظام تفاصيلها حسب النوع: مسجد، مقبرة، أو جمعية.</p>
        </div>

        <CButton color="secondary" variant="outline" onClick={() => navigate('/BEN/entities')}>
          رجوع
        </CButton>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <div className="dt-card">
        <div className="dt-card-body">
          <div className="dt-section-title">
            <span className="num">1</span>
            <strong>نوع الجهة وبياناتها</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className="dt-field">
                <label>نوع الجهة</label>
                <CFormSelect
                  value={form.entity_type}
                  onChange={(event) => update('entity_type', event.target.value as EntityPayload['entity_type'])}
                  options={[
                    { label: 'مسجد', value: 'mosque' },
                    { label: 'مقبرة', value: 'cemetery' },
                    { label: 'جمعية', value: 'charity' },
                  { label: 'مستشفى', value: 'hospital' },
                  ]}
                />
              </div>

              <div className="dt-field">
                <label>{currentLabels.name}</label>
                <CFormInput
                  value={form.name_ar}
                  onChange={(event) => update('name_ar', event.target.value)}
                />
              </div>

              <div className="dt-field">
                <label>{currentLabels.identity}</label>
                <CFormInput
                  value={form.identity_no}
                  onChange={(event) => update('identity_no', event.target.value)}
                />
              </div>

              <div className="dt-field">
                <label>جوال عام، اختياري</label>
                <CFormInput
                  value={form.mobile || ''}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) => update('mobile', onlyDigits(event.target.value))}
                  placeholder="مثال: 0500000000"
                />
              </div>

              <div className="dt-field">
                <label>بريد عام، اختياري</label>
                <CFormInput
                  value={form.email || ''}
                  onChange={(event) => update('email', event.target.value)}
                />
              </div>
            </div>

            <div className="dt-section-title mt-5">
              <span className="num">2</span>
              <strong>بيانات المسؤول والموقع</strong>
            </div>

            <div className="dt-form-grid">
              <div className="dt-field">
                <label>{currentLabels.responsible}</label>
                <CFormInput
                  value={form.responsible_name || ''}
                  onChange={(event) => update('responsible_name', event.target.value)}
                />
              </div>

              <div className="dt-field">
                <label>{currentLabels.mobile}</label>
                <CFormInput
                  value={form.responsible_mobile || ''}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(event) => update('responsible_mobile', onlyDigits(event.target.value))}
                  placeholder="مثال: 0500000000"
                />
              </div>

              {form.entity_type === 'charity' && (
                <div className="dt-field">
                  <label>بريد المسؤول</label>
                  <CFormInput
                    value={form.responsible_email || ''}
                    onChange={(event) => update('responsible_email', event.target.value)}
                  />
                </div>
              )}

              <div className="dt-field">
                <label>المدينة</label>
                <CFormInput
                  value={form.city || ''}
                  onChange={(event) => update('city', event.target.value)}
                />
              </div>

              <div className="dt-field">
                <label>الحي</label>
                <CFormInput
                  value={form.district || ''}
                  onChange={(event) => update('district', event.target.value)}
                />
              </div>

              <div className="dt-field">
                <label>العنوان</label>
                <CFormInput
                  value={form.address || ''}
                  onChange={(event) => update('address', event.target.value)}
                />
              </div>
            </div>

            <div className="dt-field mt-4">
              <label>ملاحظات</label>
              <CFormTextarea
                rows={4}
                value={form.notes || ''}
                onChange={(event) => update('notes', event.target.value)}
              />
            </div>

            <div className="dt-form-actions">
              <CButton color="primary" type="submit" disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'حفظ الجهة'}
              </CButton>
              <CButton color="secondary" variant="outline" type="button" onClick={() => navigate('/BEN/entities')}>
                إلغاء
              </CButton>
            </div>
          </CForm>
        </div>
      </div>

      <div className="dt-form-note">
        سيتم حفظ الجهة في السجل الرئيسي BN_beneficiary، ثم يحفظ النظام تفاصيلها في جدول المسجد أو المقبرة أو الجمعية حسب النوع.
      </div>
    </>
  )
}
