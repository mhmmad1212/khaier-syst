import React, { FormEvent, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'

type LookupOption = {
  id: number
  name_ar: string
}

type FinancialRecordType = 'income' | 'expense'

type FinancialRecord = {
  id: number
  record_type: FinancialRecordType
  income_type_id?: number | null
  expense_type_id?: number | null
  income_type_name?: string | null
  expense_type_name?: string | null
  amount: number | string
  notes?: string | null
}

type FormState = {
  record_type: FinancialRecordType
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

function tokenValue() {
  return (
    localStorage.getItem('dithar_token') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('dithar_token') ||
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    ''
  )
}

async function apiRequest(path: string, options: RequestInit = {}) {
  const token = tokenValue()

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  })

  return response.json().catch(() => ({
    ok: false,
    message: 'تعذر قراءة رد الخادم.',
  }))
}


function normalizeFinancialLookup(response: any, kind?: 'income' | 'expense') {
  if (!response) return []

  const arrays: any[] = []
  const kindKey = kind === 'income' ? 'income_types' : kind === 'expense' ? 'expense_types' : ''

  const pushArray = (value: any) => {
    if (Array.isArray(value)) arrays.push(value)
  }

  pushArray(response)
  pushArray(response.data)
  pushArray(response.items)
  pushArray(response.records)
  pushArray(response.lookups)

  if (response.data) {
    pushArray(response.data.data)
    pushArray(response.data.items)
    pushArray(response.data.records)
    pushArray(response.data.lookups)

    if (kindKey) {
      pushArray(response.data[kindKey])
    }

    pushArray(response.data.types)
    pushArray(response.data.expense_types)
    pushArray(response.data.income_types)
  }

  if (response.lookups) {
    if (kindKey) {
      pushArray(response.lookups[kindKey])
    }

    pushArray(response.lookups.types)
    pushArray(response.lookups.expense_types)
    pushArray(response.lookups.income_types)
  }

  const first = arrays.find((items) => items.length > 0) || []

  return first
    .map((item: any) => ({
      id: item.id,
      name_ar: item.name_ar || item.name || item.title || item.label || '',
      is_active: item.is_active,
    }))
    .filter((item: any) => item.id && item.name_ar && item.is_active !== false)
}

function money(value: number | string | null | undefined) {
  const n = Number(value || 0)

  return n.toLocaleString('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function FinancialTab({
  beneficiaryId,
  id,
  title,
}: {
  beneficiaryId?: number | string
  id?: number | string
  title?: string
}) {
  const params = useParams()
  const effectiveBeneficiaryId = beneficiaryId || id || params.id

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

  const typeOptions = useMemo(() => {
    return form.record_type === 'income' ? incomeTypes : expenseTypes
  }, [form.record_type, incomeTypes, expenseTypes])

  async function loadData() {
    if (!effectiveBeneficiaryId) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      setLoading(false)
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const [incomeResponse, expenseResponse, recordsResponse] = await Promise.all([
        apiRequest('/SET/beneficiary-settings/income-types'),
        apiRequest('/SET/beneficiary-settings/expense-types'),
        apiRequest(`/BEN/beneficiaries/${effectiveBeneficiaryId}/financial-records`),
      ])

      if (incomeResponse?.ok) {
        setIncomeTypes(normalizeFinancialLookup(incomeResponse, 'income'))
      }

      if (expenseResponse?.ok) {
        setExpenseTypes(normalizeFinancialLookup(expenseResponse, 'expense'))
      }

      if (recordsResponse?.ok) {
        setRecords(recordsResponse.data?.records || [])
        setTotals(recordsResponse.data?.totals || { income: 0, expense: 0, net: 0 })
      } else {
        setMessage(recordsResponse?.message || 'تعذر تحميل سجلات الدخل والمصروفات.')
      }
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [effectiveBeneficiaryId])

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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!effectiveBeneficiaryId) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      return
    }

    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    const payload = {
      record_type: form.record_type,
      income_type_id: form.record_type === 'income' ? form.income_type_id : null,
      expense_type_id: form.record_type === 'expense' ? form.expense_type_id : null,
      amount: form.amount,
      notes: form.notes,
    }

    try {
      const response = editingId
        ? await apiRequest(`/BEN/beneficiaries/${effectiveBeneficiaryId}/financial-records/${editingId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiRequest(`/BEN/beneficiaries/${effectiveBeneficiaryId}/financial-records`, {
            method: 'POST',
            body: JSON.stringify(payload),
          })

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
    if (!effectiveBeneficiaryId) {
      setMessage('لم يتم تحديد رقم المستفيد.')
      return
    }

    if (!window.confirm('هل تريد حذف هذا السجل؟')) return

    setMessage('')
    setSuccess('')

    try {
      const response = await apiRequest(
        `/BEN/beneficiaries/${effectiveBeneficiaryId}/financial-records/${record.id}`,
        { method: 'DELETE' },
      )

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
    <div
      className="beneficiary-financial-tab"
      data-dithar-financial-react-modal-v2="true"
      style={{ position: 'relative' }}
    >
      <div
        style={{
          border: '1px dashed #cbd5e1',
          background: '#fff',
          borderRadius: 24,
          padding: 22,
          marginBottom: 18,
          position: 'relative',
          zIndex: 2,
        }}
      >
        <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
          <div>
            <h4 className="mb-2">{title || 'الدخل والمصروفات'}</h4>
            <p className="text-body-secondary mb-0" style={{ lineHeight: 1.9 }}>
              هنا سيتم تسجيل مصادر الدخل وأنواع المصروفات من الإعدادات، مع المبالغ والتكرار والملاحظات.
            </p>
          </div>

          <button
            type="button"
            data-dithar-financial-real-button="plus"
            onClick={openAddModal}
            onTouchEnd={(event) => {
              event.preventDefault()
              openAddModal()
            }}
            style={{
              width: 92,
              height: 92,
              borderRadius: 28,
              border: '0',
              background: '#e8eefc',
              color: '#2563eb',
              fontWeight: 900,
              fontSize: 46,
              lineHeight: 1,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'manipulation',
              pointerEvents: 'auto',
              position: 'relative',
              zIndex: 10,
            }}
            aria-label="إضافة دخل أو مصروف"
          >
            +
          </button>
        </div>

        <div className="mt-4">
          <button
            type="button"
            data-dithar-financial-real-button="text"
            onClick={openAddModal}
            onTouchEnd={(event) => {
              event.preventDefault()
              openAddModal()
            }}
            className="btn btn-outline-primary fw-bold"
            style={{
              borderRadius: 18,
              minHeight: 44,
              paddingInline: 22,
              touchAction: 'manipulation',
              pointerEvents: 'auto',
              position: 'relative',
              zIndex: 10,
            }}
          >
            إضافة دخل أو مصروف
          </button>
        </div>
      </div>

      {message && <div className="alert alert-danger">{message}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row g-3 mb-3">
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <div className="text-body-secondary mb-2">إجمالي الدخل</div>
              <div className="fs-4 fw-bold text-success">{money(totals.income)}</div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <div className="text-body-secondary mb-2">إجمالي المصروفات</div>
              <div className="fs-4 fw-bold text-danger">{money(totals.expense)}</div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <div className="text-body-secondary mb-2">الصافي</div>
              <div className={`fs-4 fw-bold ${totals.net >= 0 ? 'text-primary' : 'text-danger'}`}>
                {money(totals.net)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="py-5 text-center text-body-secondary">
              جاري تحميل الدخل والمصروفات...
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>النوع</th>
                    <th>التصنيف</th>
                    <th>المبلغ</th>
                    <th>ملاحظات</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>

                <tbody>
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-body-secondary py-5">
                        لا توجد سجلات دخل أو مصروفات حتى الآن.
                      </td>
                    </tr>
                  ) : records.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <span className={`badge ${record.record_type === 'income' ? 'bg-success' : 'bg-danger'}`}>
                          {record.record_type === 'income' ? 'دخل' : 'مصروف'}
                        </span>
                      </td>
                      <td>
                        {record.record_type === 'income'
                          ? record.income_type_name || '-'
                          : record.expense_type_name || '-'}
                      </td>
                      <td className="fw-bold">{money(record.amount)}</td>
                      <td>{record.notes || '-'}</td>
                      <td>
                        <div className="d-flex gap-2 flex-wrap">
                          <button type="button" className="btn btn-warning btn-sm fw-bold" onClick={() => handleEdit(record)}>
                            تعديل
                          </button>
                          <button type="button" className="btn btn-danger btn-sm fw-bold" onClick={() => handleDelete(record)}>
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modalVisible && (
        <div
          data-dithar-financial-modal-open="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            zIndex: 2147483000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="card shadow-lg" style={{ width: 'min(760px, 100%)' }}>
            <form onSubmit={handleSubmit}>
              <div className="card-header d-flex justify-content-between align-items-center">
                <strong>{editingId ? 'تعديل دخل أو مصروف' : 'إضافة دخل أو مصروف'}</strong>
                <button type="button" className="btn-close" onClick={closeModal} />
              </div>

              <div className="card-body">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">نوع السجل</label>
                    <select
                      className="form-select"
                      value={form.record_type}
                      onChange={(event) => {
                        const nextType = event.target.value as FinancialRecordType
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
                    </select>
                  </div>

                  <div className="col-md-5">
                    <label className="form-label">
                      {form.record_type === 'income' ? 'نوع الدخل' : 'نوع المصروف'}
                    </label>
                    <select
                      className={`form-select ${(errors.income_type_id || errors.expense_type_id) ? 'is-invalid' : ''}`}
                      value={form.record_type === 'income' ? form.income_type_id : form.expense_type_id}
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
                    </select>

                    {(errors.income_type_id || errors.expense_type_id) && (
                      <div className="invalid-feedback d-block">
                        {(errors.income_type_id || errors.expense_type_id || [])[0]}
                      </div>
                    )}
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">المبلغ</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={`form-control ${errors.amount ? 'is-invalid' : ''}`}
                      value={form.amount}
                      onChange={(event) => setForm({ ...form, amount: event.target.value })}
                    />
                    {errors.amount && <div className="invalid-feedback">{errors.amount[0]}</div>}
                  </div>

                  <div className="col-md-12">
                    <label className="form-label">ملاحظات</label>
                    <textarea
                      rows={3}
                      className={`form-control ${errors.notes ? 'is-invalid' : ''}`}
                      value={form.notes}
                      onChange={(event) => setForm({ ...form, notes: event.target.value })}
                    />
                    {errors.notes && <div className="invalid-feedback">{errors.notes[0]}</div>}
                  </div>
                </div>
              </div>

              <div className="card-footer d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-light fw-bold" onClick={closeModal}>
                  إلغاء
                </button>

                <button type="submit" className="btn btn-primary fw-bold" disabled={saving}>
                  {saving ? 'جاري الحفظ...' : editingId ? 'حفظ التعديل' : 'حفظ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default FinancialTab
