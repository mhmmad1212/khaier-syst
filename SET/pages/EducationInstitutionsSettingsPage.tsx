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
import CIcon from '@coreui/icons-react'
import { cilPencil, cilTrash, cilX } from '@coreui/icons'
import {
  createEducationInstitution,
  deactivateEducationInstitution,
  EducationInstitution,
  EducationInstitutionPayload,
  getEducationInstitutionsSettings,
  updateEducationInstitution,
} from '../api/educationInstitutionsApi'
import { SaveLoadingButton } from '../../../shared/ui/DitharButtons'
import { Can } from '../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

const emptyForm: EducationInstitutionPayload = {
  code: '',
  name_ar: '',
  name_en: '',
  sort_order: '0',
  is_active: true,
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function EducationInstitutionsSettingsPage() {
  const [rows, setRows] = useState<EducationInstitution[]>([])
  const [form, setForm] = useState<EducationInstitutionPayload>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  async function loadData() {
    setLoading(true)
    setMessage('')

    try {
      const response = await getEducationInstitutionsSettings()

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل المؤسسات التعليمية.')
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
    loadData()
  }, [])

  function update(key: keyof EducationInstitutionPayload, value: string | boolean) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function edit(row: EducationInstitution) {
    setEditingId(row.id)
    setSuccess('')
    setMessage('')
    setErrors({})
    setForm({
      code: row.code || '',
      name_ar: row.name_ar || '',
      name_en: row.name_en || '',
      sort_order: String(row.sort_order || 0),
      is_active: row.is_active,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
    setMessage('')
    setSuccess('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const response = editingId
        ? await updateEducationInstitution(editingId, form)
        : await createEducationInstitution(form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ المؤسسة التعليمية.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingId ? 'تم تعديل المؤسسة التعليمية بنجاح.' : 'تم إضافة المؤسسة التعليمية بنجاح.')
      setEditingId(null)
      setForm(emptyForm)
      await loadData()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  async function deactivate(row: EducationInstitution) {
    setMessage('')
    setSuccess('')

    try {
      const response = await deactivateEducationInstitution(row.id)

      if (!response.ok) {
        setMessage(response.message || 'تعذر إيقاف المؤسسة التعليمية.')
        return
      }

      setSuccess('تم إيقاف المؤسسة التعليمية بنجاح.')
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>المؤسسات التعليمية</h1>
          <p>إعداد المؤسسات التعليمية التي تظهر في تبويب الأفراد والتابعين عند اختيار “هل هو طالب؟ نعم”.</p>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CCard className="mb-4">
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">{editingId ? 'ت' : '+'}</span>
            <strong>{editingId ? 'تعديل مؤسسة تعليمية' : 'إضافة مؤسسة تعليمية'}</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم المؤسسة التعليمية بالعربية</label>
                <CFormInput value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className="dt-field">
                <label>اسم المؤسسة التعليمية بالإنجليزية</label>
                <CFormInput value={form.name_en} onChange={(event) => update('name_en', event.target.value)} />
              </div>

              <div className={fieldClass(errors, 'code')}>
                <label>كود المؤسسة، اختياري</label>
                <CFormInput value={form.code} onChange={(event) => update('code', event.target.value)} />
                <FieldError errors={errors} name="code" />
              </div>

              <div className="dt-field">
                <label>ترتيب الظهور</label>
                <CFormInput type="number" value={form.sort_order} onChange={(event) => update('sort_order', event.target.value)} />
              </div>
            </div>

            <div className="dt-form-actions d-flex gap-2">
              <Can permission="set.beneficiaries.manage">
<SaveLoadingButton loading={saving}>
                {editingId ? 'حفظ التعديل' : 'حفظ المؤسسة التعليمية'}
              </SaveLoadingButton>
</Can>

              {editingId && (
                <CButton color="secondary" variant="outline" type="button" onClick={cancelEdit}>
                  <CIcon icon={cilX} className="ms-1" />
                  إلغاء
                </CButton>
              )}
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      <CCard>
        <CCardBody>
          {loading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل المؤسسات التعليمية...</div>
            </div>
          ) : (
            <CTable hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>المؤسسة التعليمية</CTableHeaderCell>
                  <CTableHeaderCell>الكود</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>إجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={4} className="text-center text-body-secondary py-5">
                      لا توجد مؤسسات تعليمية مضافة.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.code || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.is_active ? 'success' : 'secondary'}>
                        {row.is_active ? 'مفعل' : 'موقوف'}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>
                      <div className="d-flex gap-2">
                        <Can permission="set.beneficiaries.manage">
<CButton color="warning" size="sm" onClick={() => edit(row)}>
                          <CIcon icon={cilPencil} className="ms-1" />
                          تعديل
                        </CButton>
</Can>

                        {row.is_active && (
                          <Can permission="set.beneficiaries.manage">
<CButton color="danger" size="sm" onClick={() => deactivate(row)}>
                            <CIcon icon={cilTrash} className="ms-1" />
                            إيقاف
                          </CButton>
</Can>
                        )}
                      </div>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>
    </>
  )
}
