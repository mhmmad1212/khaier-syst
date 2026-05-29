import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilTrash, cilX } from '@coreui/icons'
import {
  createHealthcareEntity,
  deactivateHealthcareEntity,
  getHealthcareEntitiesSettings,
  HealthcareEntity,
  HealthcareEntityPayload,
  HealthcareEntityType,
  updateHealthcareEntity,
} from '../api/healthcareEntitiesApi'
import { SaveLoadingButton } from '../../../shared/ui/DitharButtons'
import { Can } from '../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

const emptyForm: HealthcareEntityPayload = {
  healthcare_entity_type_id: '',
  code: '',
  name_ar: '',
  name_en: '',
  license_no: '',
  phone: '',
  address: '',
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

export function HealthcareEntitiesSettingsPage() {
  const [types, setTypes] = useState<HealthcareEntityType[]>([])
  const [rows, setRows] = useState<HealthcareEntity[]>([])
  const [form, setForm] = useState<HealthcareEntityPayload>(emptyForm)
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
      const response = await getHealthcareEntitiesSettings()

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل الجهات الصحية.')
        setLoading(false)
        return
      }

      setTypes(response.types || [])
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

  function update(key: keyof HealthcareEntityPayload, value: string | boolean) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function edit(row: HealthcareEntity) {
    setEditingId(row.id)
    setSuccess('')
    setMessage('')
    setErrors({})
    setForm({
      healthcare_entity_type_id: row.healthcare_entity_type_id ? String(row.healthcare_entity_type_id) : '',
      code: row.code || '',
      name_ar: row.name_ar || '',
      name_en: row.name_en || '',
      license_no: row.license_no || '',
      phone: row.phone || '',
      address: row.address || '',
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
        ? await updateHealthcareEntity(editingId, form)
        : await createHealthcareEntity(form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ الجهة الصحية.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingId ? 'تم تعديل الجهة الصحية بنجاح.' : 'تم إضافة الجهة الصحية بنجاح.')
      setEditingId(null)
      setForm(emptyForm)
      await loadData()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  async function deactivate(row: HealthcareEntity) {
    setMessage('')
    setSuccess('')

    try {
      const response = await deactivateHealthcareEntity(row.id)

      if (!response.ok) {
        setMessage(response.message || 'تعذر إيقاف الجهة الصحية.')
        return
      }

      setSuccess('تم إيقاف الجهة الصحية بنجاح.')
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>الجهات الصحية والمستشفيات</h1>
          <p>إعداد الجهات الصحية المستخدمة في صحة المستفيدين والتابعين والموظفين مستقبلًا.</p>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CCard className="mb-4">
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">{editingId ? 'ت' : '+'}</span>
            <strong>{editingId ? 'تعديل جهة صحية' : 'إضافة جهة صحية'}</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'healthcare_entity_type_id')}>
                <label>نوع الجهة الصحية</label>
                <CFormSelect value={form.healthcare_entity_type_id} onChange={(event) => update('healthcare_entity_type_id', event.target.value)}>
                  <option value="">اختر نوع الجهة</option>
                  {types.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="healthcare_entity_type_id" />
              </div>

              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم الجهة الصحية بالعربية</label>
                <CFormInput value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className="dt-field">
                <label>اسم الجهة الصحية بالإنجليزية</label>
                <CFormInput value={form.name_en} onChange={(event) => update('name_en', event.target.value)} />
              </div>

              <div className={fieldClass(errors, 'code')}>
                <label>كود الجهة، اختياري</label>
                <CFormInput value={form.code} onChange={(event) => update('code', event.target.value)} placeholder="مثال: KFSH" />
                <FieldError errors={errors} name="code" />
              </div>

              <div className="dt-field">
                <label>رقم الترخيص</label>
                <CFormInput value={form.license_no} onChange={(event) => update('license_no', event.target.value)} />
              </div>

              <div className={fieldClass(errors, 'phone')}>
                <label>الهاتف</label>
                <CFormInput value={form.phone} onChange={(event) => update('phone', event.target.value)} />
                <FieldError errors={errors} name="phone" />
              </div>

              <div className="dt-field">
                <label>ترتيب الظهور</label>
                <CFormInput type="number" value={form.sort_order} onChange={(event) => update('sort_order', event.target.value)} />
              </div>

              {editingId && (
                <div className="dt-field">
                  <label>الحالة</label>
                  <CFormSelect value={form.is_active ? '1' : '0'} onChange={(event) => update('is_active', event.target.value === '1')}>
                    <option value="1">مفعل</option>
                    <option value="0">موقوف</option>
                  </CFormSelect>
                </div>
              )}
            </div>

            <div className="dt-field mt-4">
              <label>العنوان</label>
              <CFormTextarea rows={3} value={form.address} onChange={(event) => update('address', event.target.value)} />
            </div>

            <div className="dt-form-actions d-flex gap-2">
              <Can permission="set.beneficiaries.manage">
<SaveLoadingButton loading={saving}>
                {editingId ? 'حفظ التعديل' : 'حفظ الجهة الصحية'}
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
              <div className="mt-3 text-body-secondary">جاري تحميل الجهات الصحية...</div>
            </div>
          ) : (
            <CTable hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>الجهة الصحية</CTableHeaderCell>
                  <CTableHeaderCell>النوع</CTableHeaderCell>
                  <CTableHeaderCell>الكود</CTableHeaderCell>
                  <CTableHeaderCell>الهاتف</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>إجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={6} className="text-center text-body-secondary py-5">
                      لا توجد جهات صحية مضافة.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.healthcare_entity_type_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.code || '-'}</CTableDataCell>
                    <CTableDataCell>{row.phone || '-'}</CTableDataCell>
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
