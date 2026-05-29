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
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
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
  createBeneficiaryHealthCondition,
  deactivateBeneficiaryHealthCondition,
  getBeneficiaryHealthConditions,
  getHealthConditionLookups,
  HealthcareEntity,
  HealthConditionDegree,
  HealthConditionPayload,
  HealthConditionType,
  PersonHealthCondition,
  updateBeneficiaryHealthCondition,
} from '../../api/healthConditionsApi'
import { SaveLoadingButton } from '../../../../shared/ui/DitharButtons'
import { Can } from '../../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

const emptyForm: HealthConditionPayload = {
  dependent_id: '',
  health_condition_type_id: '',
  health_condition_degree_id: '',
  diagnosis_date: '',
  needs_followup: false,
  healthcare_entity_id: '',
  notes: '',
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

function categoryLabel(category?: string | null) {
  if (category === 'disease') return 'مرض'
  if (category === 'disability') return 'إعاقة'
  return '-'
}

export function HealthTab({ beneficiaryId }: { beneficiaryId: string }) {
  const [rows, setRows] = useState<PersonHealthCondition[]>([])
  const [conditionTypes, setConditionTypes] = useState<HealthConditionType[]>([])
  const [conditionDegrees, setConditionDegrees] = useState<HealthConditionDegree[]>([])
  const [healthcareEntities, setHealthcareEntities] = useState<HealthcareEntity[]>([])
  const [form, setForm] = useState<HealthConditionPayload>(emptyForm)
  const [modalVisible, setModalVisible] = useState(false)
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
      const [conditionsResponse, lookupsResponse] = await Promise.all([
        getBeneficiaryHealthConditions(beneficiaryId, { selfOnly: true }),
        getHealthConditionLookups(),
      ])

      if (!conditionsResponse.ok) {
        setMessage(conditionsResponse.message || 'تعذر تحميل الحالات الصحية.')
        setLoading(false)
        return
      }

      if (!lookupsResponse.ok) {
        setMessage(lookupsResponse.message || 'تعذر تحميل قوائم الصحة.')
        setLoading(false)
        return
      }

      setRows(conditionsResponse.data || [])
      setConditionTypes(lookupsResponse.lookups.condition_types || [])
      setConditionDegrees(lookupsResponse.lookups.condition_degrees || [])
      setHealthcareEntities(lookupsResponse.lookups.healthcare_entities || lookupsResponse.lookups.hospitals || [])
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [beneficiaryId])

  function update(key: keyof HealthConditionPayload, value: string | boolean) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function openAddModal() {
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
    setMessage('')
    setSuccess('')
    setModalVisible(true)
  }

  function openEditModal(row: PersonHealthCondition) {
    setEditingId(row.id)
    setMessage('')
    setSuccess('')
    setErrors({})
    setForm({
      dependent_id: '',
      health_condition_type_id: row.health_condition_type_id ? String(row.health_condition_type_id) : '',
      health_condition_degree_id: row.health_condition_degree_id ? String(row.health_condition_degree_id) : '',
      diagnosis_date: row.diagnosis_date || '',
      needs_followup: Boolean(row.needs_followup),
      healthcare_entity_id: row.healthcare_entity_id ? String(row.healthcare_entity_id) : '',
      notes: row.notes || '',
    })
    setModalVisible(true)
  }

  function closeModal() {
    setModalVisible(false)
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
    setMessage('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const payload = {
        ...form,
        dependent_id: '',
      }

      const response = editingId
        ? await updateBeneficiaryHealthCondition(beneficiaryId, editingId, payload)
        : await createBeneficiaryHealthCondition(beneficiaryId, payload)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ المرض أو الإعاقة.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingId ? 'تم تعديل المرض أو الإعاقة بنجاح.' : 'تم إضافة المرض أو الإعاقة بنجاح.')
      closeModal()
      await loadData()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  async function deactivate(row: PersonHealthCondition) {
    if (!window.confirm(`هل تريد إيقاف سجل: ${row.condition_type_name || 'مرض / إعاقة'}؟`)) return

    setMessage('')
    setSuccess('')

    try {
      const response = await deactivateBeneficiaryHealthCondition(beneficiaryId, row.id)

      if (!response.ok) {
        setMessage(response.message || 'تعذر إيقاف المرض أو الإعاقة.')
        return
      }

      setSuccess('تم إيقاف المرض أو الإعاقة بنجاح.')
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }
  }

  return (
    <>
      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CCard className="dt-table-card">
        <CCardBody>
          <div className="dt-list-head">
            <div>
              <h5>أمراض وإعاقات المستفيد</h5>
              <p>إدارة الأمراض والإعاقات الخاصة بالمستفيد نفسه. أمراض التابعين تدار من تبويب الأفراد عبر زر “الأمراض”.</p>
            </div>

            <Can permission="ben.beneficiaries.health.manage">
<CButton color="primary" onClick={openAddModal}>
              <CIcon icon={cilPlus} className="ms-1" />
              إضافة مرض / إعاقة
            </CButton>
</Can>
          </div>

          {loading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل الحالات الصحية...</div>
            </div>
          ) : (
            <CTable hover responsive className="dt-professional-table">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>نوع المرض / الإعاقة</CTableHeaderCell>
                  <CTableHeaderCell>التصنيف</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>تاريخ الإصابة</CTableHeaderCell>
                  <CTableHeaderCell>يحتاج متابعة؟</CTableHeaderCell>
                  <CTableHeaderCell>الجهة الصحية</CTableHeaderCell>
                  <CTableHeaderCell>ملاحظات</CTableHeaderCell>
                  <CTableHeaderCell>الإجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>

              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={8} className="text-center text-body-secondary py-5">
                      لا توجد أمراض أو إعاقات مسجلة للمستفيد. اضغط “إضافة مرض / إعاقة” لبدء الإضافة.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.condition_type_name || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.condition_category === 'disability' ? 'warning' : 'info'}>
                        {categoryLabel(row.condition_category)}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>{row.condition_degree_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.diagnosis_date || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.needs_followup ? 'danger' : 'secondary'}>
                        {row.needs_followup ? 'نعم' : 'لا'}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>{row.healthcare_entity_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.notes || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <div className="dt-row-actions">
                        <Can permission="ben.beneficiaries.health.manage">
<CButton color="warning" size="sm" onClick={() => openEditModal(row)}>
                          <CIcon icon={cilPencil} className="ms-1" />
                          تعديل
                        </CButton>
</Can>

                        <Can permission="ben.beneficiaries.health.manage">
<CButton color="danger" size="sm" onClick={() => deactivate(row)}>
                          <CIcon icon={cilTrash} className="ms-1" />
                          حذف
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

      <CModal visible={modalVisible} onClose={closeModal} size="xl" alignment="center" className="dt-modal-rtl dt-health-modal">
        <CModalHeader>
          <CModalTitle>{editingId ? 'تعديل مرض / إعاقة للمستفيد' : 'إضافة مرض / إعاقة للمستفيد'}</CModalTitle>
        </CModalHeader>

        <CModalBody>
          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'health_condition_type_id')}>
                <label>نوع المرض أو الإعاقة</label>
                <CFormSelect value={form.health_condition_type_id} onChange={(event) => update('health_condition_type_id', event.target.value)}>
                  <option value="">اختر نوع المرض أو الإعاقة</option>
                  {conditionTypes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar} - {categoryLabel(item.condition_category)}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="health_condition_type_id" />
              </div>

              <div className={fieldClass(errors, 'health_condition_degree_id')}>
                <label>حالة المرض أو الإعاقة</label>
                <CFormSelect value={form.health_condition_degree_id} onChange={(event) => update('health_condition_degree_id', event.target.value)}>
                  <option value="">اختر الحالة</option>
                  {conditionDegrees.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="health_condition_degree_id" />
              </div>

              <div className="dt-field">
                <label>تاريخ الإصابة / التشخيص</label>
                <CFormInput type="date" value={form.diagnosis_date} onChange={(event) => update('diagnosis_date', event.target.value)} />
              </div>

              <div className="dt-field">
                <label>هل يحتاج متابعة؟</label>
                <CFormSelect value={form.needs_followup ? '1' : '0'} onChange={(event) => update('needs_followup', event.target.value === '1')}>
                  <option value="0">لا</option>
                  <option value="1">نعم</option>
                </CFormSelect>
              </div>

              <div className={fieldClass(errors, 'healthcare_entity_id')}>
                <label>الجهة الصحية / المستشفى</label>
                <CFormSelect value={form.healthcare_entity_id} onChange={(event) => update('healthcare_entity_id', event.target.value)}>
                  <option value="">غير محدد</option>
                  {healthcareEntities.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar}{item.healthcare_entity_type_name ? ` - ${item.healthcare_entity_type_name}` : ''}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="healthcare_entity_id" />
              </div>
            </div>

            <div className="dt-field mt-4">
              <label>ملاحظات</label>
              <CFormTextarea rows={3} value={form.notes} onChange={(event) => update('notes', event.target.value)} />
            </div>

            <div className="dt-form-note">
              هذا السجل يخص المستفيد نفسه فقط. لا يتم حذف السجلات فعليًا؛ عند الضغط على حذف يتم إيقاف السجل وإخفاؤه من القائمة.
            </div>

            <div className="dt-form-actions d-flex gap-2">
              <Can permission="ben.beneficiaries.health.manage">
<SaveLoadingButton loading={saving}>
                {editingId ? 'حفظ التعديل' : 'حفظ المرض / الإعاقة'}
              </SaveLoadingButton>
</Can>

              <CButton color="secondary" variant="outline" type="button" onClick={closeModal}>
                <CIcon icon={cilX} className="ms-1" />
                إلغاء
              </CButton>
            </div>
          </CForm>
        </CModalBody>

        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={closeModal}>
            إغلاق
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}
