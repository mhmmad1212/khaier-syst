import React, { FormEvent, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CForm,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import {
  createFinancialRecord,
  deleteFinancialRecord,
  FinancialPayload,
  FinancialRecord,
  getExpenseTypes,
  getFinancialRecords,
  getIncomeTypes,
  LookupOption,
  updateFinancialRecord,
} from '../api/financialApi'
import {
  AddButton,
  DeleteButton,
  EditButton,
  RefreshButton,
  SaveLoadingButton,
} from '../../../shared/ui/DitharButtons'

type FormState = {
  record_type: 'income' | 'expense'
  income_type_id: string
  expense_type_id: string
  amount: string
  notes: string
}

const emptyForm: FormState = {
  record_type: 'income',
  income_type_id: '',
  expense_type_id: '',
  amount: '',
  notes: '',
}

function money(value: number | string | null | undefined) {
  const n = Number(value || 0)

  return n.toLocaleString('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function recordTypeLabel(type: string) {
  return type === 'income' ? 'دخل' : 'مصروف'
}

function recordTypeColor(type: string) {
  return type === 'income' ? 'success' : 'danger'
}

export function BeneficiaryFinancialPage() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [incomeTypes, setIncomeTypes] = useState<LookupOption[]>([])
  const [expenseTypes, setExpenseTypes] = useState<LookupOption[]>([])
  const [records, setRecords] = useState<FinancialRecord[]>([])
  const [totals, setTotals] = useState({ income: 0, expense: 0, net: 0 })
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  async function loadData() {
    if (!id) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      setLoading(false)
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const [incomeResponse, expenseResponse, recordsResponse] = await Promise.all([
        getIncomeTypes(),
        getExpenseTypes(),
        getFinancialRecords(id),
      ])

      if (incomeResponse?.ok) {
        setIncomeTypes(incomeResponse.data || [])
      }

      if (expenseResponse?.ok) {
        setExpenseTypes(expenseResponse.data || [])
      }

      if (recordsResponse?.ok) {
        setRecords(recordsResponse.data?.records || [])
        setTotals(recordsResponse.data?.totals || { income: 0, expense: 0, net: 0 })
      } else {
        setMessage(recordsResponse?.message || 'تعذر تحميل بيانات الدخل والمصروفات.')
      }
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [id])

  const typeOptions = useMemo(() => {
    return form.record_type === 'income' ? incomeTypes : expenseTypes
  }, [form.record_type, incomeTypes, expenseTypes])

  function openAddModal() {
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
    setMessage('')
    setSuccess('')
    setModalVisible(true)
  }

  function closeModal() {
    setModalVisible(false)
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
  }

  function preparePayload(): FinancialPayload {
    return {
      record_type: form.record_type,
      income_type_id: form.record_type === 'income' ? form.income_type_id : null,
      expense_type_id: form.record_type === 'expense' ? form.expense_type_id : null,
      amount: form.amount,
      notes: form.notes,
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!id) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      return
    }

    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const payload = preparePayload()
      const response = editingId
        ? await updateFinancialRecord(id, editingId, payload)
        : await createFinancialRecord(id, payload)

      if (!response?.ok) {
        setMessage(response?.message || 'تعذر حفظ بيانات الدخل والمصروفات.')
        setErrors(response?.errors || {})
        setSaving(false)
        return
      }

      setSuccess(editingId ? 'تم تعديل السجل بنجاح.' : 'تمت إضافة السجل بنجاح.')
      closeModal()
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء حفظ بيانات الدخل والمصروفات.')
    }

    setSaving(false)
  }

  function handleEdit(record: FinancialRecord) {
    setEditingId(record.id)
    setForm({
      record_type: record.record_type,
      income_type_id: record.income_type_id ? String(record.income_type_id) : '',
      expense_type_id: record.expense_type_id ? String(record.expense_type_id) : '',
      amount: String(record.amount || ''),
      notes: record.notes || '',
    })
    setErrors({})
    setMessage('')
    setSuccess('')
    setModalVisible(true)
  }

  async function handleDelete(record: FinancialRecord) {
    if (!id) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      return
    }

    const confirmed = window.confirm('هل تريد حذف هذا السجل؟')
    if (!confirmed) return

    setMessage('')
    setSuccess('')

    try {
      const response = await deleteFinancialRecord(id, record.id)

      if (!response?.ok) {
        setMessage(response?.message || 'تعذر حذف السجل.')
        return
      }

      setSuccess('تم حذف السجل بنجاح.')
      await loadData()
    } catch {
      setMessage('حدث خطأ أثناء حذف السجل.')
    }
  }

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>الدخل والمصروفات</h1>
          <p>تسجيل مصادر دخل المستفيد ومصروفاته من أنواع الإعدادات المعتمدة.</p>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <CButton
            color="secondary"
            variant="outline"
            onClick={() => navigate(`/BEN/beneficiaries/${id}`)}
          >
            رجوع لملف المستفيد
          </CButton>

          <RefreshButton onClick={loadData}>تحديث</RefreshButton>

          <AddButton onClick={openAddModal}>إضافة دخل/مصروف</AddButton>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CRow className="g-3 mb-3">
        <CCol md={4}>
          <CCard>
            <CCardBody>
              <div className="text-body-secondary mb-2">إجمالي الدخل</div>
              <div className="fs-4 fw-bold text-success">{money(totals.income)}</div>
            </CCardBody>
          </CCard>
        </CCol>

        <CCol md={4}>
          <CCard>
            <CCardBody>
              <div className="text-body-secondary mb-2">إجمالي المصروفات</div>
              <div className="fs-4 fw-bold text-danger">{money(totals.expense)}</div>
            </CCardBody>
          </CCard>
        </CCol>

        <CCol md={4}>
          <CCard>
            <CCardBody>
              <div className="text-body-secondary mb-2">الصافي</div>
              <div className={`fs-4 fw-bold ${totals.net >= 0 ? 'text-primary' : 'text-danger'}`}>
                {money(totals.net)}
              </div>
            </CCardBody>
          </CCard>
        </CCol>
      </CRow>

      <CCard>
        <CCardBody>
          {loading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل الدخل والمصروفات...</div>
            </div>
          ) : (
            <CTable hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>النوع</CTableHeaderCell>
                  <CTableHeaderCell>التصنيف</CTableHeaderCell>
                  <CTableHeaderCell>المبلغ</CTableHeaderCell>
                  <CTableHeaderCell>ملاحظات</CTableHeaderCell>
                  <CTableHeaderCell>إجراءات</CTableHeaderCell>
                </CTableRow>
              </CTableHead>

              <CTableBody>
                {records.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={5} className="text-center text-body-secondary py-5">
                      لا توجد سجلات دخل أو مصروفات حتى الآن.
                    </CTableDataCell>
                  </CTableRow>
                ) : records.map((record) => (
                  <CTableRow key={record.id}>
                    <CTableDataCell>
                      <CBadge color={recordTypeColor(record.record_type)}>
                        {recordTypeLabel(record.record_type)}
                      </CBadge>
                    </CTableDataCell>

                    <CTableDataCell>
                      {record.record_type === 'income'
                        ? record.income_type_name || '-'
                        : record.expense_type_name || '-'}
                    </CTableDataCell>

                    <CTableDataCell className="fw-bold">{money(record.amount)}</CTableDataCell>
                    <CTableDataCell>{record.notes || '-'}</CTableDataCell>

                    <CTableDataCell>
                      <div className="d-flex gap-2 flex-wrap">
                        <EditButton onClick={() => handleEdit(record)}>تعديل</EditButton>
                        <DeleteButton onClick={() => handleDelete(record)}>حذف</DeleteButton>
                      </div>
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          )}
        </CCardBody>
      </CCard>

      <CModal visible={modalVisible} onClose={closeModal} alignment="center" size="lg">
        <CModalHeader>
          <CModalTitle>{editingId ? 'تعديل دخل/مصروف' : 'إضافة دخل/مصروف'}</CModalTitle>
        </CModalHeader>

        <CForm onSubmit={handleSubmit}>
          <CModalBody>
            <CRow className="g-3">
              <CCol md={4}>
                <CFormLabel>نوع السجل</CFormLabel>
                <CFormSelect
                  value={form.record_type}
                  onChange={(event) => {
                    const nextType = event.target.value as 'income' | 'expense'
                    setForm({
                      ...form,
                      record_type: nextType,
                      income_type_id: '',
                      expense_type_id: '',
                    })
                  }}
                >
                  <option value="income">دخل</option>
                  <option value="expense">مصروف</option>
                </CFormSelect>
              </CCol>

              <CCol md={5}>
                <CFormLabel>{form.record_type === 'income' ? 'نوع الدخل' : 'نوع المصروف'}</CFormLabel>
                <CFormSelect
                  value={form.record_type === 'income' ? form.income_type_id : form.expense_type_id}
                  invalid={Boolean(errors.income_type_id || errors.expense_type_id)}
                  onChange={(event) => {
                    if (form.record_type === 'income') {
                      setForm({ ...form, income_type_id: event.target.value })
                    } else {
                      setForm({ ...form, expense_type_id: event.target.value })
                    }
                  }}
                >
                  <option value="">اختر النوع</option>
                  {typeOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name_ar}
                    </option>
                  ))}
                </CFormSelect>

                {(errors.income_type_id || errors.expense_type_id) && (
                  <div className="invalid-feedback d-block">
                    {(errors.income_type_id || errors.expense_type_id || [])[0]}
                  </div>
                )}
              </CCol>

              <CCol md={3}>
                <CFormLabel>المبلغ</CFormLabel>
                <CFormInput
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  invalid={Boolean(errors.amount)}
                  feedbackInvalid={errors.amount?.[0]}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </CCol>

              <CCol md={12}>
                <CFormLabel>ملاحظات</CFormLabel>
                <CFormTextarea
                  rows={3}
                  value={form.notes}
                  invalid={Boolean(errors.notes)}
                  feedbackInvalid={errors.notes?.[0]}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                />
              </CCol>
            </CRow>
          </CModalBody>

          <CModalFooter>
            <CButton color="light" type="button" onClick={closeModal}>
              إلغاء
            </CButton>

            <SaveLoadingButton loading={saving}>
              {editingId ? 'حفظ التعديل' : 'حفظ'}
            </SaveLoadingButton>
          </CModalFooter>
        </CForm>
      </CModal>
    </>
  )
}
