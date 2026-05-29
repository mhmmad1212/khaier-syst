import React, { FormEvent, useEffect, useMemo, useState } from 'react'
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
  createSetLocation,
  getSetLocationLookups,
  getSetLocations,
  SetLocationPayload,
  SetLocationRow,
  SetLookupItem,
} from '../api/setApi'
import { Can } from '../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

function typeLabel(type: string) {
  if (type === 'city') return 'مدينة'
  if (type === 'village') return 'قرية'
  if (type === 'hijrah') return 'هجرة'
  if (type === 'center') return 'مركز'
  return type
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

export function LocationSettingsPage() {
  const navigate = useNavigate()
  const [regions, setRegions] = useState<SetLookupItem[]>([])
  const [allGovernorates, setAllGovernorates] = useState<SetLookupItem[]>([])
  const [rows, setRows] = useState<SetLocationRow[]>([])
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState<SetLocationPayload>({
    region_id: '',
    governorate_id: '',
    name_ar: '',
    name_en: '',
    locality_type: 'city',
  })

  const governorates = useMemo(
    () => allGovernorates.filter((item) => String(item.region_id) === String(form.region_id)),
    [allGovernorates, form.region_id],
  )

  useEffect(() => {
    getSetLocationLookups().then((response) => {
      if (response.ok) {
        setRegions(response.lookups.regions)
        setAllGovernorates(response.lookups.governorates)
      }
    })

    loadRows('', '')
  }, [])

  function update<K extends keyof SetLocationPayload>(key: K, value: SetLocationPayload[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[String(key)]
      return next
    })
  }

  async function loadRows(regionId = form.region_id, governorateId = form.governorate_id) {
    const response = await getSetLocations(regionId, governorateId)
    if (response.ok) {
      setRows(response.data)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})

    const nextErrors: FieldErrors = {}

    if (!form.region_id) nextErrors.region_id = 'المنطقة مطلوبة.'
    if (!form.governorate_id) nextErrors.governorate_id = 'المحافظة مطلوبة.'
    if (!form.name_ar) nextErrors.name_ar = 'اسم الموقع مطلوب.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setMessage('تحقق من الحقول المحددة بالأحمر.')
      return
    }

    setLoading(true)

    try {
      const response = await createSetLocation(form)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ الموقع.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setLoading(false)
        return
      }

      setSuccess('تم إضافة الموقع بنجاح.')
      setForm((current) => ({
        ...current,
        name_ar: '',
        name_en: '',
        locality_type: 'city',
      }))

      await loadRows()
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>إعدادات المدن والقرى والهجر</h1>
          <p>أضف المواقع التي تحتاجها الجمعية. ستظهر مباشرة في نموذج إضافة المستفيد بعد اختيار المنطقة والمحافظة.</p>
        </div>

        <CButton color="secondary" variant="outline" onClick={() => navigate('/SET')}>
          رجوع للإعدادات
        </CButton>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <div className="dt-card mb-4">
        <div className="dt-card-body">
          <div className="dt-section-title">
            <span className="num">+</span>
            <strong>إضافة موقع</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'region_id')}>
                <label>المنطقة</label>
                <CFormSelect
                  value={form.region_id}
                  onChange={(event) => {
                    update('region_id', event.target.value)
                    update('governorate_id', '')
                  }}
                >
                  <option value="">اختر المنطقة</option>
                  {regions.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="region_id" />
              </div>

              <div className={fieldClass(errors, 'governorate_id')}>
                <label>المحافظة</label>
                <CFormSelect
                  value={form.governorate_id}
                  onChange={(event) => update('governorate_id', event.target.value)}
                  disabled={!form.region_id}
                >
                  <option value="">اختر المحافظة</option>
                  {governorates.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="governorate_id" />
              </div>

              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم المدينة / القرية / الهجرة</label>
                <CFormInput
                  value={form.name_ar}
                  onChange={(event) => update('name_ar', event.target.value)}
                  placeholder="مثال: الرياض"
                />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className="dt-field">
                <label>الاسم بالإنجليزي، اختياري</label>
                <CFormInput
                  value={form.name_en || ''}
                  onChange={(event) => update('name_en', event.target.value)}
                  placeholder="Riyadh"
                />
              </div>

              <div className="dt-field">
                <label>النوع</label>
                <CFormSelect
                  value={form.locality_type}
                  onChange={(event) => update('locality_type', event.target.value as SetLocationPayload['locality_type'])}
                  options={[
                    { label: 'مدينة', value: 'city' },
                    { label: 'قرية', value: 'village' },
                    { label: 'هجرة', value: 'hijrah' },
                    { label: 'مركز', value: 'center' },
                  ]}
                />
              </div>
            </div>

            <div className="dt-form-actions">
              <Can permission="set.locations.manage">
<CButton color="primary" type="submit" disabled={loading}>
                {loading ? 'جاري الحفظ...' : 'حفظ الموقع'}
              </CButton>
</Can>

              <CButton color="secondary" variant="outline" type="button" onClick={() => loadRows()}>
                تحديث القائمة
              </CButton>
            </div>
          </CForm>
        </div>
      </div>

      <div className="dt-table-card">
        <CTable hover responsive>
          <CTableHead>
            <CTableRow>
              <CTableHeaderCell>المنطقة</CTableHeaderCell>
              <CTableHeaderCell>المحافظة</CTableHeaderCell>
              <CTableHeaderCell>الموقع</CTableHeaderCell>
              <CTableHeaderCell>النوع</CTableHeaderCell>
              <CTableHeaderCell>الحالة</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {rows.length === 0 ? (
              <CTableRow>
                <CTableDataCell colSpan={5} className="text-center text-body-secondary py-5">
                  لا توجد مواقع مضافة حتى الآن.
                </CTableDataCell>
              </CTableRow>
            ) : rows.map((row) => (
              <CTableRow key={row.id}>
                <CTableDataCell>{row.region_name || '-'}</CTableDataCell>
                <CTableDataCell>{row.governorate_name || '-'}</CTableDataCell>
                <CTableDataCell>{row.name_ar}</CTableDataCell>
                <CTableDataCell>{typeLabel(row.locality_type)}</CTableDataCell>
                <CTableDataCell>{row.is_active ? 'مفعل' : 'غير مفعل'}</CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      </div>
    </>
  )
}
