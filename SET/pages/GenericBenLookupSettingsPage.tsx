import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CForm,
  CFormInput,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { useNavigate } from 'react-router-dom'
import { createSettingRow, getSettingRows, SettingRow, toggleSettingRow } from '../api/beneficiarySettingsApi'
import { Can } from '../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function GenericBenLookupSettingsPage({
  section,
  title,
  desc,
}: {
  section: string
  title: string
  desc: string
}) {
  const navigate = useNavigate()
  const [rows, setRows] = useState<SettingRow[]>([])
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  async function loadRows() {
    const response = await getSettingRows(section)
    if (response.ok) setRows(response.data)
  }

  useEffect(() => {
    loadRows()
  }, [section])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})

    if (!nameAr) {
      setErrors({ name_ar: 'الاسم بالعربي مطلوب.' })
      setMessage('تحقق من الحقول المحددة بالأحمر.')
      return
    }

    setLoading(true)

    try {
      const response = await createSettingRow(section, {
        name_ar: nameAr,
        name_en: nameEn,
      })

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ السجل.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setLoading(false)
        return
      }

      setSuccess('تمت الإضافة بنجاح.')
      setNameAr('')
      setNameEn('')
      await loadRows()
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  async function toggle(id: number) {
    await toggleSettingRow(section, id)
    await loadRows()
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>{title}</h1>
          <p>{desc}</p>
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
            <strong>إضافة سجل</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'name_ar')}>
                <label>الاسم بالعربي</label>
                <CFormInput value={nameAr} onChange={(event) => setNameAr(event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className="dt-field">
                <label>الاسم بالإنجليزي، اختياري</label>
                <CFormInput value={nameEn} onChange={(event) => setNameEn(event.target.value)} />
              </div>
            </div>

            <div className="dt-form-actions">
              <Can permission="set.beneficiaries.manage">
<CButton color="primary" type="submit" disabled={loading}>
                {loading ? 'جاري الحفظ...' : 'حفظ'}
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
              <CTableHeaderCell>الاسم بالعربي</CTableHeaderCell>
              <CTableHeaderCell>الاسم بالإنجليزي</CTableHeaderCell>
              <CTableHeaderCell>الحالة</CTableHeaderCell>
              <CTableHeaderCell>إجراء</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {rows.length === 0 ? (
              <CTableRow>
                <CTableDataCell colSpan={4} className="text-center text-body-secondary py-5">
                  لا توجد بيانات حتى الآن.
                </CTableDataCell>
              </CTableRow>
            ) : rows.map((row) => (
              <CTableRow key={row.id}>
                <CTableDataCell>{row.name_ar}</CTableDataCell>
                <CTableDataCell>{row.name_en || '-'}</CTableDataCell>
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
