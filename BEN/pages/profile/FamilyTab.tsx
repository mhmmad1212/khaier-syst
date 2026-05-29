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
  createBeneficiaryFamilyMember,
  deactivateBeneficiaryFamilyMember,
  FamilyMemberPayload,
  FamilyMemberRow,
  getBeneficiaryFamily,
  getDependentLookups,
  LookupItem,
  updateBeneficiaryFamilyMember,
} from '../../api/dependentsApi'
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

const emptyFamilyForm = {
  name_ar: '',
  identity_no: '',
  relationship_id: '',
  gender_code: '',
  birth_date: '',
  mobile: '',
  is_orphan: '0',
  is_student: '0',
  breadwinner_death_date: '',
  education_stage_id: '',
  education_institution_id: '',
  bank_id: '',
  bank_account_no: '',
  notes: '',
}

const emptyHealthForm: HealthConditionPayload = {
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

function onlyDigits(value: string, max = 10) {
  return value.replace(/\D/g, '').slice(0, max)
}

function formatSaudiIban(value: string) {
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24)

  if (!cleaned) return ''
  if (cleaned === 'S') return 'S'
  if (cleaned.startsWith('SA')) return cleaned

  return `SA${cleaned.replace(/^S?A?/g, '')}`.slice(0, 24)
}

function categoryLabel(category?: string | null) {
  if (category === 'disease') return 'مرض'
  if (category === 'disability') return 'إعاقة'
  return '-'
}

export function FamilyTab({ beneficiaryId }: { beneficiaryId: string }) {
  const [rows, setRows] = useState<FamilyMemberRow[]>([])
  const [relationships, setRelationships] = useState<LookupItem[]>([])
  const [genders, setGenders] = useState<LookupItem[]>([])
  const [educationStages, setEducationStages] = useState<LookupItem[]>([])
  const [educationInstitutions, setEducationInstitutions] = useState<LookupItem[]>([])
  const [banks, setBanks] = useState<LookupItem[]>([])

  const [form, setForm] = useState(emptyFamilyForm)
  const [familyModalVisible, setFamilyModalVisible] = useState(false)
  const [editingDependentId, setEditingDependentId] = useState<number | null>(null)
  const [familyLoading, setFamilyLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  const [conditionTypes, setConditionTypes] = useState<HealthConditionType[]>([])
  const [conditionDegrees, setConditionDegrees] = useState<HealthConditionDegree[]>([])
  const [healthcareEntities, setHealthcareEntities] = useState<HealthcareEntity[]>([])
  const [healthModalVisible, setHealthModalVisible] = useState(false)
  const [selectedDependent, setSelectedDependent] = useState<FamilyMemberRow | null>(null)
  const [dependentHealthRows, setDependentHealthRows] = useState<PersonHealthCondition[]>([])
  const [healthLoading, setHealthLoading] = useState(false)
  const [healthSaving, setHealthSaving] = useState(false)
  const [healthEditingId, setHealthEditingId] = useState<number | null>(null)
  const [healthMessage, setHealthMessage] = useState('')
  const [healthSuccess, setHealthSuccess] = useState('')
  const [healthErrors, setHealthErrors] = useState<FieldErrors>({})
  const [healthForm, setHealthForm] = useState<HealthConditionPayload>(emptyHealthForm)

  async function loadRows() {
    setFamilyLoading(true)
    const response = await getBeneficiaryFamily(beneficiaryId)
    if (response.ok) setRows(response.data || [])
    setFamilyLoading(false)
  }

  async function loadDependentHealth(dependentId: number) {
    setHealthLoading(true)
    setHealthMessage('')

    try {
      const response = await getBeneficiaryHealthConditions(beneficiaryId, { dependentId })
      if (response.ok) {
        setDependentHealthRows(response.data || [])
      } else {
        setHealthMessage(response.message || 'تعذر تحميل أمراض التابع.')
      }
      setHealthLoading(false)
    } catch {
      setHealthMessage('حدث خطأ أثناء تحميل أمراض التابع.')
      setHealthLoading(false)
    }
  }

  useEffect(() => {
    loadRows()

    getDependentLookups().then((response) => {
      if (response.ok) {
        setRelationships(response.lookups.relationships || [])
        setGenders(response.lookups.genders || [])
        setEducationStages(response.lookups.education_stages || [])
        setEducationInstitutions(response.lookups.education_institutions || [])
        setBanks(response.lookups.banks || [])
      }
    })

    getHealthConditionLookups().then((response) => {
      if (response.ok) {
        setConditionTypes(response.lookups.condition_types || [])
        setConditionDegrees(response.lookups.condition_degrees || [])
        setHealthcareEntities(response.lookups.healthcare_entities || response.lookups.hospitals || [])
      }
    })
  }, [beneficiaryId])

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function updateStudent(value: string) {
    setForm((current) => ({
      ...current,
      is_student: value,
      education_stage_id: value === '1' ? current.education_stage_id : '',
      education_institution_id: value === '1' ? current.education_institution_id : '',
    }))

    setErrors((current) => {
      const next = { ...current }
      delete next.is_student
      delete next.education_stage_id
      delete next.education_institution_id
      return next
    })
  }

  function openAddFamilyModal() {
    setEditingDependentId(null)
    setForm(emptyFamilyForm)
    setErrors({})
    setMessage('')
    setSuccess('')
    setFamilyModalVisible(true)
  }

  function openEditFamilyModal(row: FamilyMemberRow) {
    setEditingDependentId(row.id)
    setForm({
      name_ar: row.name_ar || '',
      identity_no: row.identity_no || '',
      relationship_id: row.relationship_id ? String(row.relationship_id) : '',
      gender_code: row.gender_code || '',
      birth_date: row.birth_date || '',
      mobile: row.mobile || '',
      is_orphan: row.is_orphan ? '1' : '0',
      is_student: row.is_student ? '1' : '0',
      breadwinner_death_date: row.breadwinner_death_date || '',
      education_stage_id: row.education_stage_id ? String(row.education_stage_id) : '',
      education_institution_id: row.education_institution_id ? String(row.education_institution_id) : '',
      bank_id: row.bank_id ? String(row.bank_id) : '',
      bank_account_no: row.bank_account_no || '',
      notes: row.notes || '',
    })
    setErrors({})
    setMessage('')
    setSuccess('')
    setFamilyModalVisible(true)
  }

  function closeFamilyModal() {
    setFamilyModalVisible(false)
    setEditingDependentId(null)
    setForm(emptyFamilyForm)
    setErrors({})
    setMessage('')
  }

  function familyPayload(): FamilyMemberPayload {
    return {
      ...form,
      is_orphan: form.is_orphan === '1',
      is_student: form.is_student === '1',
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})
    setSaving(true)

    try {
      const response = editingDependentId
        ? await updateBeneficiaryFamilyMember(beneficiaryId, editingDependentId, familyPayload())
        : await createBeneficiaryFamilyMember(beneficiaryId, familyPayload())

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ التابع.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingDependentId ? 'تم تعديل التابع بنجاح.' : 'تم إضافة التابع بنجاح.')
      closeFamilyModal()
      await loadRows()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  async function deactivateDependent(row: FamilyMemberRow) {
    if (!window.confirm(`هل تريد حذف/إيقاف التابع: ${row.name_ar}؟`)) return

    setMessage('')
    setSuccess('')

    try {
      const response = await deactivateBeneficiaryFamilyMember(beneficiaryId, row.id)

      if (!response.ok) {
        setMessage(response.message || 'تعذر حذف/إيقاف التابع.')
        return
      }

      setSuccess('تم حذف/إيقاف التابع بنجاح.')
      await loadRows()
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }
  }

  function updateHealth(key: keyof HealthConditionPayload, value: string | boolean) {
    setHealthForm((current) => ({ ...current, [key]: value }))
    setHealthErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function openHealthModal(row: FamilyMemberRow) {
    setSelectedDependent(row)
    setHealthModalVisible(true)
    setHealthMessage('')
    setHealthSuccess('')
    setHealthErrors({})
    setHealthEditingId(null)
    setHealthForm({ ...emptyHealthForm, dependent_id: String(row.id) })
    await loadDependentHealth(row.id)
  }

  function closeHealthModal() {
    setHealthModalVisible(false)
    setSelectedDependent(null)
    setDependentHealthRows([])
    setHealthForm(emptyHealthForm)
    setHealthEditingId(null)
    setHealthErrors({})
    setHealthMessage('')
    setHealthSuccess('')
  }

  function editHealth(row: PersonHealthCondition) {
    setHealthEditingId(row.id)
    setHealthMessage('')
    setHealthSuccess('')
    setHealthErrors({})
    setHealthForm({
      dependent_id: selectedDependent ? String(selectedDependent.id) : '',
      health_condition_type_id: row.health_condition_type_id ? String(row.health_condition_type_id) : '',
      health_condition_degree_id: row.health_condition_degree_id ? String(row.health_condition_degree_id) : '',
      diagnosis_date: row.diagnosis_date || '',
      needs_followup: Boolean(row.needs_followup),
      healthcare_entity_id: row.healthcare_entity_id ? String(row.healthcare_entity_id) : '',
      notes: row.notes || '',
    })
  }

  function cancelHealthEdit() {
    setHealthEditingId(null)
    setHealthErrors({})
    setHealthMessage('')
    setHealthSuccess('')
    setHealthForm({ ...emptyHealthForm, dependent_id: selectedDependent ? String(selectedDependent.id) : '' })
  }

  async function submitHealth(event: FormEvent) {
    event.preventDefault()

    if (!selectedDependent) return

    setHealthSaving(true)
    setHealthMessage('')
    setHealthSuccess('')
    setHealthErrors({})

    const payload = {
      ...healthForm,
      dependent_id: String(selectedDependent.id),
    }

    try {
      const response = healthEditingId
        ? await updateBeneficiaryHealthCondition(beneficiaryId, healthEditingId, payload)
        : await createBeneficiaryHealthCondition(beneficiaryId, payload)

      if (!response.ok) {
        setHealthMessage(response.message || 'تعذر حفظ مرض أو إعاقة التابع.')
        setHealthErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setHealthSaving(false)
        return
      }

      setHealthSuccess(healthEditingId ? 'تم تعديل مرض أو إعاقة التابع بنجاح.' : 'تم إضافة مرض أو إعاقة للتابع بنجاح.')
      setHealthEditingId(null)
      setHealthForm({ ...emptyHealthForm, dependent_id: String(selectedDependent.id) })
      await loadDependentHealth(selectedDependent.id)
      setHealthSaving(false)
    } catch {
      setHealthMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setHealthSaving(false)
    }
  }

  async function deactivateHealth(row: PersonHealthCondition) {
    if (!selectedDependent) return

    setHealthMessage('')
    setHealthSuccess('')

    try {
      const response = await deactivateBeneficiaryHealthCondition(beneficiaryId, row.id)

      if (!response.ok) {
        setHealthMessage(response.message || 'تعذر إيقاف المرض أو الإعاقة.')
        return
      }

      setHealthSuccess('تم إيقاف المرض أو الإعاقة بنجاح.')
      await loadDependentHealth(selectedDependent.id)
    } catch {
      setHealthMessage('حدث خطأ أثناء الاتصال بالخادم.')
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
              <h5>الأفراد والتابعون</h5>
              <p>إدارة أفراد الأسرة والتابعين للمستفيد. الإضافة والتعديل تتم من خلال نافذة مستقلة.</p>
            </div>
            <Can permission="ben.beneficiaries.dependents.manage">
<CButton color="primary" onClick={openAddFamilyModal}>
              <CIcon icon={cilPlus} className="ms-1" />
              إضافة فرد
            </CButton>
</Can>
          </div>

          {familyLoading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل التابعين...</div>
            </div>
          ) : (
            <CTable hover responsive className="dt-professional-table">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>اسم التابع</CTableHeaderCell>
                  <CTableHeaderCell>رقم الهوية</CTableHeaderCell>
                  <CTableHeaderCell>صلة القرابة</CTableHeaderCell>
                  <CTableHeaderCell>الجنس</CTableHeaderCell>
                  <CTableHeaderCell>طالب؟</CTableHeaderCell>
                  <CTableHeaderCell>يتيم؟</CTableHeaderCell>
                  <CTableHeaderCell>المرحلة</CTableHeaderCell>
                  <CTableHeaderCell>المؤسسة التعليمية</CTableHeaderCell>
                  <CTableHeaderCell>البنك</CTableHeaderCell>
                  <CTableHeaderCell>الإجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={10} className="text-center text-body-secondary py-5">
                      لا يوجد تابعون مضافون. اضغط “إضافة فرد” لبدء الإضافة.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.identity_no}</CTableDataCell>
                    <CTableDataCell>{row.relationship_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.gender_name || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.is_student ? 'info' : 'secondary'}>{row.is_student ? 'نعم' : 'لا'}</CBadge>
                    </CTableDataCell>
                    <CTableDataCell>{row.is_orphan ? 'نعم' : 'لا'}</CTableDataCell>
                    <CTableDataCell>{row.education_stage_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.education_institution_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.bank_name || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <div className="dt-row-actions">
                        <Can permission="ben.beneficiaries.dependents.manage">
<CButton color="warning" size="sm" onClick={() => openEditFamilyModal(row)}>
                          <CIcon icon={cilPencil} className="ms-1" />
                          تعديل
                        </CButton>
</Can>
                        <Can permission="ben.beneficiaries.health.manage">
<CButton color="info" size="sm" className="text-white" onClick={() => openHealthModal(row)}>
                          <CIcon icon={cilPlus} className="ms-1" />
                          الأمراض
                        </CButton>
</Can>
                        <Can permission="ben.beneficiaries.dependents.manage">
<CButton color="danger" size="sm" onClick={() => deactivateDependent(row)}>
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

      <CModal visible={familyModalVisible} onClose={closeFamilyModal} size="xl" alignment="center" className="dt-modal-rtl">
        <CModalHeader>
          <CModalTitle>{editingDependentId ? 'تعديل تابع / فرد أسرة' : 'إضافة تابع / فرد أسرة'}</CModalTitle>
        </CModalHeader>

        <CModalBody>
          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'name_ar')}>
                <label>اسم التابع</label>
                <CFormInput value={form.name_ar} onChange={(event) => update('name_ar', event.target.value)} />
                <FieldError errors={errors} name="name_ar" />
              </div>

              <div className={fieldClass(errors, 'identity_no')}>
                <label>رقم هوية التابع</label>
                <CFormInput value={form.identity_no} inputMode="numeric" maxLength={10} onChange={(event) => update('identity_no', onlyDigits(event.target.value))} />
                <FieldError errors={errors} name="identity_no" />
              </div>

              <div className="dt-field">
                <label>تاريخ الميلاد</label>
                <CFormInput type="date" value={form.birth_date} onChange={(event) => update('birth_date', event.target.value)} />
              </div>

              <div className={fieldClass(errors, 'relationship_id')}>
                <label>صلة القرابة</label>
                <CFormSelect value={form.relationship_id} onChange={(event) => update('relationship_id', event.target.value)}>
                  <option value="">اختر صلة القرابة</option>
                  {relationships.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="relationship_id" />
              </div>

              <div className={fieldClass(errors, 'gender_code')}>
                <label>الجنس</label>
                <CFormSelect value={form.gender_code} onChange={(event) => update('gender_code', event.target.value)}>
                  <option value="">اختر الجنس</option>
                  {genders.map((item) => (
                    <option key={item.code || item.id} value={item.code || ''}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="gender_code" />
              </div>

              <div className={fieldClass(errors, 'mobile')}>
                <label>الجوال، إن وجد</label>
                <CFormInput value={form.mobile} inputMode="numeric" maxLength={10} onChange={(event) => update('mobile', onlyDigits(event.target.value))} />
                <FieldError errors={errors} name="mobile" />
              </div>

              <div className="dt-field">
                <label>هل هو يتيم؟</label>
                <CFormSelect value={form.is_orphan} onChange={(event) => update('is_orphan', event.target.value)}>
                  <option value="0">لا</option>
                  <option value="1">نعم</option>
                </CFormSelect>
              </div>

              {form.is_orphan === '1' && (
                <div className={fieldClass(errors, 'breadwinner_death_date')}>
                  <label>تاريخ وفاة العائل</label>
                  <CFormInput type="date" value={form.breadwinner_death_date} onChange={(event) => update('breadwinner_death_date', event.target.value)} />
                  <FieldError errors={errors} name="breadwinner_death_date" />
                </div>
              )}

              <div className="dt-field">
                <label>هل هو طالب؟</label>
                <CFormSelect value={form.is_student} onChange={(event) => updateStudent(event.target.value)}>
                  <option value="0">لا</option>
                  <option value="1">نعم</option>
                </CFormSelect>
              </div>

              {form.is_student === '1' && (
                <>
                  <div className="dt-field">
                    <label>المرحلة التعليمية</label>
                    <CFormSelect value={form.education_stage_id} onChange={(event) => update('education_stage_id', event.target.value)}>
                      <option value="">اختر المرحلة التعليمية</option>
                      {educationStages.map((item) => (
                        <option key={item.id} value={item.id}>{item.name_ar}</option>
                      ))}
                    </CFormSelect>
                    <FieldError errors={errors} name="education_stage_id" />
                  </div>

                  <div className="dt-field">
                    <label>المؤسسة التعليمية</label>
                    <CFormSelect value={form.education_institution_id} onChange={(event) => update('education_institution_id', event.target.value)}>
                      <option value="">اختر المؤسسة التعليمية</option>
                      {educationInstitutions.map((item) => (
                        <option key={item.id} value={item.id}>{item.name_ar}</option>
                      ))}
                    </CFormSelect>
                    <FieldError errors={errors} name="education_institution_id" />
                  </div>
                </>
              )}

              <div className={fieldClass(errors, 'bank_id')}>
                <label>اسم البنك</label>
                <CFormSelect value={form.bank_id} onChange={(event) => update('bank_id', event.target.value)}>
                  <option value="">اختر البنك</option>
                  {banks.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_ar}</option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="bank_id" />
              </div>

              <div className={fieldClass(errors, 'bank_account_no')}>
                <label>آيبان التابع</label>
                <CFormInput value={form.bank_account_no} maxLength={24} dir="ltr" placeholder="SA0000000000000000000000" onChange={(event) => update('bank_account_no', formatSaudiIban(event.target.value))} />
                <FieldError errors={errors} name="bank_account_no" />
                <div className="dt-field-hint">اختياري. إذا أدخلته يجب أن يكون 24 خانة ويبدأ بـ SA.</div>
              </div>
            </div>

            <div className="dt-field mt-4">
              <label>ملاحظات</label>
              <CFormTextarea rows={3} value={form.notes} onChange={(event) => update('notes', event.target.value)} />
            </div>

            <div className="dt-form-actions d-flex gap-2">
              <Can permission="ben.beneficiaries.dependents.manage">
<SaveLoadingButton loading={saving}>
                {editingDependentId ? 'حفظ التعديل' : 'حفظ التابع'}
              </SaveLoadingButton>
</Can>

              <CButton color="secondary" variant="outline" type="button" onClick={closeFamilyModal}>
                <CIcon icon={cilX} className="ms-1" />
                إلغاء
              </CButton>
            </div>
          </CForm>
        </CModalBody>
      </CModal>

      <CModal visible={healthModalVisible} onClose={closeHealthModal} size="xl" alignment="center" className="dt-modal-rtl dt-health-modal">
        <CModalHeader>
          <CModalTitle>
            أمراض وإعاقات التابع: {selectedDependent?.name_ar || ''}
          </CModalTitle>
        </CModalHeader>

        <CModalBody>
          {healthMessage && <CAlert color="danger">{healthMessage}</CAlert>}
          {healthSuccess && <CAlert color="success">{healthSuccess}</CAlert>}

          <CCard className="mb-4">
            <CCardBody>
              <div className="dt-section-title">
                <span className="num">{healthEditingId ? 'ت' : '+'}</span>
                <strong>{healthEditingId ? 'تعديل مرض / إعاقة' : 'إضافة مرض / إعاقة'}</strong>
              </div>

              <CForm onSubmit={submitHealth}>
                <div className="dt-form-grid">
                  <div className={fieldClass(healthErrors, 'health_condition_type_id')}>
                    <label>نوع المرض أو الإعاقة</label>
                    <CFormSelect value={healthForm.health_condition_type_id} onChange={(event) => updateHealth('health_condition_type_id', event.target.value)}>
                      <option value="">اختر نوع المرض أو الإعاقة</option>
                      {conditionTypes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name_ar} - {categoryLabel(item.condition_category)}
                        </option>
                      ))}
                    </CFormSelect>
                    <FieldError errors={healthErrors} name="health_condition_type_id" />
                  </div>

                  <div className={fieldClass(healthErrors, 'health_condition_degree_id')}>
                    <label>حالة المرض أو الإعاقة</label>
                    <CFormSelect value={healthForm.health_condition_degree_id} onChange={(event) => updateHealth('health_condition_degree_id', event.target.value)}>
                      <option value="">اختر الحالة</option>
                      {conditionDegrees.map((item) => (
                        <option key={item.id} value={item.id}>{item.name_ar}</option>
                      ))}
                    </CFormSelect>
                    <FieldError errors={healthErrors} name="health_condition_degree_id" />
                  </div>

                  <div className="dt-field">
                    <label>تاريخ الإصابة / التشخيص</label>
                    <CFormInput type="date" value={healthForm.diagnosis_date} onChange={(event) => updateHealth('diagnosis_date', event.target.value)} />
                  </div>

                  <div className="dt-field">
                    <label>هل يحتاج متابعة؟</label>
                    <CFormSelect value={healthForm.needs_followup ? '1' : '0'} onChange={(event) => updateHealth('needs_followup', event.target.value === '1')}>
                      <option value="0">لا</option>
                      <option value="1">نعم</option>
                    </CFormSelect>
                  </div>

                  <div className={fieldClass(healthErrors, 'healthcare_entity_id')}>
                    <label>الجهة الصحية / المستشفى</label>
                    <CFormSelect value={healthForm.healthcare_entity_id} onChange={(event) => updateHealth('healthcare_entity_id', event.target.value)}>
                      <option value="">غير محدد</option>
                      {healthcareEntities.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name_ar}{item.healthcare_entity_type_name ? ` - ${item.healthcare_entity_type_name}` : ''}
                        </option>
                      ))}
                    </CFormSelect>
                    <FieldError errors={healthErrors} name="healthcare_entity_id" />
                  </div>
                </div>

                <div className="dt-field mt-4">
                  <label>ملاحظات</label>
                  <CFormTextarea rows={3} value={healthForm.notes} onChange={(event) => updateHealth('notes', event.target.value)} />
                </div>

                <div className="dt-form-actions d-flex gap-2">
                  <Can permission="ben.beneficiaries.health.manage">
<SaveLoadingButton loading={healthSaving}>
                    {healthEditingId ? 'حفظ التعديل' : 'إضافة مرض / إعاقة'}
                  </SaveLoadingButton>
</Can>

                  {healthEditingId && (
                    <CButton color="secondary" variant="outline" type="button" onClick={cancelHealthEdit}>
                      <CIcon icon={cilX} className="ms-1" />
                      إلغاء
                    </CButton>
                  )}
                </div>
              </CForm>
            </CCardBody>
          </CCard>

          <div className="dt-section-title">
            <span className="num">ص</span>
            <strong>الأمراض والإعاقات المسجلة للتابع</strong>
          </div>

          {healthLoading ? (
            <div className="py-4 text-center">
              <CSpinner />
              <div className="mt-2 text-body-secondary">جاري التحميل...</div>
            </div>
          ) : (
            <CTable hover responsive className="dt-professional-table">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>النوع</CTableHeaderCell>
                  <CTableHeaderCell>التصنيف</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>تاريخ الإصابة</CTableHeaderCell>
                  <CTableHeaderCell>متابعة؟</CTableHeaderCell>
                  <CTableHeaderCell>الجهة الصحية</CTableHeaderCell>
                  <CTableHeaderCell>إجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {dependentHealthRows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={7} className="text-center text-body-secondary py-4">
                      لا توجد أمراض أو إعاقات مسجلة لهذا التابع.
                    </CTableDataCell>
                  </CTableRow>
                ) : dependentHealthRows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell>{row.condition_type_name || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <CBadge color={row.condition_category === 'disability' ? 'warning' : 'info'}>
                        {categoryLabel(row.condition_category)}
                      </CBadge>
                    </CTableDataCell>
                    <CTableDataCell>{row.condition_degree_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.diagnosis_date || '-'}</CTableDataCell>
                    <CTableDataCell>{row.needs_followup ? 'نعم' : 'لا'}</CTableDataCell>
                    <CTableDataCell>{row.healthcare_entity_name || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <div className="dt-row-actions">
                        <Can permission="ben.beneficiaries.health.manage">
<CButton color="warning" size="sm" onClick={() => editHealth(row)}>
                          <CIcon icon={cilPencil} className="ms-1" />
                          تعديل
                        </CButton>
</Can>
                        <Can permission="ben.beneficiaries.health.manage">
<CButton color="danger" size="sm" onClick={() => deactivateHealth(row)}>
                          <CIcon icon={cilTrash} className="ms-1" />
                          إيقاف
                        </CButton>
</Can>
                      </div>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CModalBody>

        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={closeHealthModal}>
            إغلاق
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}
