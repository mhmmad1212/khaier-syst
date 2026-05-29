import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CForm,
  CFormInput,
  CFormSelect,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { useNavigate } from 'react-router-dom'
import {
  AttachmentTypeRow,
  createAttachmentType,
  FixedLookupRow,
  getAttachmentTypes,
  getFixedBenSettings,
  toggleAttachmentType,
} from '../api/beneficiarySettingsApi'
import { Can } from '../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

function classificationLabel(value: string) {
  const map: Record<string, string> = {
    beneficiary_file: 'ملف المستفيد',
    entity_file: 'ملف الجهة',
    housing: 'السكن',
    health: 'الصحة',
    financial: 'المالية',
  }

  return map[value] || value
}

function beneficiaryTypeLabel(value?: string | null) {
  if (!value) return 'الكل'
  if (value === 'permanent') return 'مستفيد دائم'
  if (value === 'temporary') return 'مستفيد مؤقت'
  return value
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function AttachmentTypesSettingsPage() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<AttachmentTypeRow[]>([])
  const [entityTypes, setEntityTypes] = useState<FixedLookupRow[]>([])
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    module_code: 'BEN',
    classification: 'beneficiary_file',
    name_ar: '',
    name_en: '',
    is_required: '0',
    applies_to_beneficiary_type: '',
    applies_to_entity_type_id: '',
  })

  async function loadRows() {
    const response = await getAttachmentTypes()
    if (response.ok) setRows(response.data)
  }

  useEffect(() => {
    loadRows()

    getFixedBenSettings().then((response) => {
      if (response.ok) setEntityTypes(response.lookups.entity_types)
    })
  }, [])

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})

    if (!form.name_ar) {
      setErrors({ name_ar: 'اسم المرفق مطلوب.' })
      setMessage('تحقق من الحقول المحددة بالأحمر.')
      return
    }

    setLoading(true)

    try {
      const response = await createAttachmentType({
        module_code: form.module_code,
        classification: form.classification,
        name_ar: form.name_ar,
        name_en: form.name_en,
        is_required: form.is_required === '1',
        applies_to_beneficiary_type: form.applies_to_beneficiary_type,
        applies_to_entity_type_id: form.applies_to_entity_type_id,
      })

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ نوع المرفق.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setLoading(false)
        return
      }

      setSuccess('تمت إضافة نوع المرفق بنجاح.')
      setForm((current) => ({ ...current, name_ar: '', name_en: '' }))
      await loadRows()
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  async function toggle(id: number) {
    await toggleAttachmentType(id)
    await loadRows()
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>أنواع المرفقات المطلوبة</h1>
          <p>إدارة المرفقات المطلوبة أو الاختيارية حسب نوع الملف أو الجهة.</p>
        </div>

        <CButton color="secondary" variant="outline" onClick={() => navigate('/SET/beneficiaries')}>
          رجوع
        </CButton>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <div className="dt-card mb-4">
        <div className="dt-card-body">
          <div className="dt-section-title">
            <span className="num">+</span>
            <strong>إضافة نوع مرفق</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم المرفق</label>
                <CFormInput value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className="dt-field">
                <label>الاسم بالإنجليزي، اختياري</label>
                <CFormInput value={form.name_en} onChange={(event) => update('name_en', event.target.value)} />
              </div>

              <div className="dt-field">
                <label>التصنيف</label>
                <CFormSelect value={form.classification} onChange={(event) => update('classification', event.target.value)}>
                  <option value="beneficiary_file">ملف المستفيد</option>
                  <option value="entity_file">ملف الجهة</option>
                  <option value="housing">السكن</option>
                  <option value="health">الصحة</option>
                  <option value="financial">المالية</option>
                </CFormSelect>
              </div>

              <div className="dt-field">
                <label>هل هو مطلوب؟</label>
                <CFormSelect value={form.is_required} onChange={(event) => update('is_required', event.target.value)}>
                  <option value="0">اختياري</option>
                  <option value="1">مطلوب</option>
                </CFormSelect>
              </div>

              <div className="dt-field">
                <label>ينطبق على نوع مستفيد</label>
                <CFormSelect
                  value={form.applies_to_beneficiary_type}
                  onChange={(event) => update('applies_to_beneficiary_type', event.target.value)}
                >
                  <option value="">الكل</option>
                  <option value="permanent">مستفيد دائم</option>
                  <option value="temporary">مستفيد مؤقت</option>
                </CFormSelect>
              </div>

              <div className="dt-field">
                <label>ينطبق على نوع جهة</label>
                <CFormSelect
                  value={form.applies_to_entity_type_id}
                  onChange={(event) => update('applies_to_entity_type_id', event.target.value)}
                >
                  <option value="">الكل</option>
                  {entityTypes.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
              </div>
            </div>

            <div className="dt-form-actions">
              <Can permission="set.beneficiaries.manage">
<CButton color="primary" type="submit" disabled={loading}>
                {loading ? 'جاري الحفظ...' : 'حفظ نوع المرفق'}
              </CButton>
</Can>
            </div>
          </CForm>
        </div>
      </div>

      <div className="dt-table-card">
        <CTable hover responsive>
          <CTableHead>
            <CTableRow>
              <CTableHeaderCell>المرفق</CTableHeaderCell>
              <CTableHeaderCell>التصنيف</CTableHeaderCell>
              <CTableHeaderCell>مطلوب؟</CTableHeaderCell>
              <CTableHeaderCell>نوع المستفيد</CTableHeaderCell>
              <CTableHeaderCell>نوع الجهة</CTableHeaderCell>
              <CTableHeaderCell>الحالة</CTableHeaderCell>
              <CTableHeaderCell>إجراء</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {rows.length === 0 ? (
              <CTableRow>
                <CTableDataCell colSpan={7} className="text-center text-body-secondary py-5">
                  لا توجد أنواع مرفقات حتى الآن.
                </CTableDataCell>
              </CTableRow>
            ) : rows.map((row) => (
              <CTableRow key={row.id}>
                <CTableDataCell>{row.name_ar}</CTableDataCell>
                <CTableDataCell>{classificationLabel(row.classification)}</CTableDataCell>
                <CTableDataCell>{row.is_required ? 'مطلوب' : 'اختياري'}</CTableDataCell>
                <CTableDataCell>{beneficiaryTypeLabel(row.applies_to_beneficiary_type)}</CTableDataCell>
                <CTableDataCell>{row.entity_type_name || 'الكل'}</CTableDataCell>
                <CTableDataCell>{row.is_active ? 'مفعل' : 'غير مفعل'}</CTableDataCell>
                <CTableDataCell>
                  <Can permission="set.beneficiaries.manage">
<CButton
                    size="sm"
                    color={row.is_active ? 'danger' : 'success'}
                    variant="outline"
                    onClick={() => toggle(row.id)}
                  >
                    {row.is_active ? 'تعطيل' : 'تفعيل'}
                  </CButton>
</Can>
                </CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      </div>
    </>
  )
}
