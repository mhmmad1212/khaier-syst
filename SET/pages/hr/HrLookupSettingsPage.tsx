import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import {
  createHrLookupRow,
  getHrLookupRows,
  HrLookupPayload,
  HrLookupRow,
  HrLookupSection,
  toggleHrLookupRow,
  updateHrLookupRow,
} from '../../api/hrSettingsApi'
import { Can } from '../../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

const emptyForm: HrLookupPayload = {
  code: '',
  name_ar: '',
  name_en: '',
  sort_order: '0',
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function HrLookupSettingsPage({
  section,
  title,
  desc,
}: {
  section: HrLookupSection
  title: string
  desc: string
}) {
  const [rows, setRows] = useState<HrLookupRow[]>([])
  const [form, setForm] = useState<HrLookupPayload>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  function update(key: keyof HrLookupPayload, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setErrors({})
  }

  async function loadData() {
    setLoading(true)
    setMessage('')
    setSuccess('')

    try {
      const response = await getHrLookupRows(section)

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل البيانات.')
        setLoading(false)
        return
      }

      setRows(response.data || [])
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  useEffect(() => {
    resetForm()
    loadData()
  }, [section])

  function editRow(row: HrLookupRow) {
    setEditingId(row.id)
    setForm({
      code: row.code || '',
      name_ar: row.name_ar || '',
      name_en: row.name_en || '',
      sort_order: String(row.sort_order ?? 0),
    })
    setErrors({})
    setMessage('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const response = editingId
        ? await updateHrLookupRow(section, editingId, form)
        : await createHrLookupRow(section, form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ البيانات.')
        setErrors(response.errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingId ? 'تم التعديل بنجاح.' : 'تمت الإضافة بنجاح.')
      resetForm()
      await loadData()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  async function toggle(row: HrLookupRow) {
    setMessage('')
    setSuccess('')

    try {
      const response = await toggleHrLookupRow(section, row.id)

      if (!response.ok) {
        setMessage(response.message || 'تعذر تغيير حالة السجل.')
        return
      }

      setSuccess(response.message || 'تم تغيير حالة السجل.')
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }
  }

  return (
    <div className="dt-page">
      <div className="dt-page-header">
        <div>
          <h1>{title}</h1>
          <p>{desc}</p>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CCard className="mb-4">
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">{editingId ? 'ت' : '+'}</span>
            <strong>{editingId ? 'تعديل السجل' : 'إضافة سجل جديد'}</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'name_ar')}>
                <label>الاسم بالعربي</label>
                <CFormInput value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className={fieldClass(errors, 'name_en')}>
                <label>الاسم بالإنجليزي</label>
                <CFormInput value={form.name_en} onChange={(event) => update('name_en', event.target.value)} />
                <FieldError errors={errors} name="name_en" />
              </div>

              <div className={fieldClass(errors, 'code')}>
                <label>الكود</label>
                <CFormInput dir="ltr" value={form.code} onChange={(event) => update('code', event.target.value)} />
                <FieldError errors={errors} name="code" />
              </div>

              <div className={fieldClass(errors, 'sort_order')}>
                <label>الترتيب</label>
                <CFormInput
                  type="number"
                  value={form.sort_order}
                  onChange={(event) => update('sort_order', event.target.value)}
                />
                <FieldError errors={errors} name="sort_order" />
              </div>
            </div>

            <div className="dt-form-actions">
              <Can permission="hr.settings.manage">
<CButton color="primary" type="submit" disabled={saving}>
                {saving && <CSpinner size="sm" className="ms-2" />}
                {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديل' : 'إضافة'}
              </CButton>
</Can>

              {editingId && (
                <Can permission="hr.settings.manage">
<CButton color="secondary" variant="outline" type="button" onClick={resetForm}>
                  إلغاء التعديل
                </CButton>
</Can>
              )}
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard>
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">ق</span>
            <strong>القائمة</strong>
          </div>

          {loading ? (
            <div className="text-body-secondary">
              <CSpinner size="sm" className="ms-2" />
              جاري التحميل...
            </div>
          ) : (
            <CTable hover responsive className="dt-table">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>الاسم بالعربي</CTableHeaderCell>
                  <CTableHeaderCell>الاسم بالإنجليزي</CTableHeaderCell>
                  <CTableHeaderCell>الكود</CTableHeaderCell>
                  <CTableHeaderCell>الترتيب</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>الإجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {rows.length === 0 && (
                  <CTableRow>
                    <CTableDataCell colSpan={6} className="text-center text-body-secondary">
                      لا توجد بيانات.
                    </CTableDataCell>
                  </CTableRow>
                )}

                {rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell>{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.name_en || '-'}</CTableDataCell>
                    <CTableDataCell dir="ltr">{row.code || '-'}</CTableDataCell>
                    <CTableDataCell>{row.sort_order}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.is_active ? 'success' : 'secondary'}>
                        {row.is_active ? 'مفعل' : 'موقوف'}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      <div className="d-flex gap-2 flex-wrap">
                        <Can permission="hr.settings.manage">
<CButton color="warning" size="sm" onClick={() => editRow(row)}>
                          تعديل
                        </CButton>
</Can>
                        <Can permission="hr.settings.manage">
<CButton
                          color={row.is_active ? 'danger' : 'success'}
                          size="sm"
                          variant="outline"
                          onClick={() => toggle(row)}
                        >
                          {row.is_active ? 'إيقاف' : 'تفعيل'}
                        </CButton>
</Can>
                      </div>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}
