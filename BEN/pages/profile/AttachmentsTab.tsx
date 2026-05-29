import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { AttachmentRow, AttachmentTypeRow, getBeneficiaryAttachments, uploadBeneficiaryAttachment } from '../../api/benApi'
import { SaveLoadingButton } from '../../../../shared/ui/DitharButtons'
import { Can } from '../../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}

function sizeLabel(size?: number | null) {
  if (!size) return '-'
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}

export function AttachmentsTab({ beneficiaryId }: { beneficiaryId: string }) {
  const [types, setTypes] = useState<AttachmentTypeRow[]>([])
  const [rows, setRows] = useState<AttachmentRow[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [attachmentTypeId, setAttachmentTypeId] = useState('')
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)

  async function loadRows() {
    const response = await getBeneficiaryAttachments(beneficiaryId)
    if (response.ok) {
      setTypes(response.types)
      setRows(response.attachments)
    }
  }

  useEffect(() => {
    loadRows()
  }, [beneficiaryId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setSuccess('')
    setErrors({})
    setSaving(true)

    const formData = new FormData()
    formData.append('attachment_type_id', attachmentTypeId)
    formData.append('notes', notes)
    if (file) formData.append('file', file)

    try {
      const response = await uploadBeneficiaryAttachment(beneficiaryId, formData)

      if (!response.ok) {
        setMessage(response.message || 'تعذر رفع المرفق.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess('تم رفع المرفق بنجاح.')
      setAttachmentTypeId('')
      setNotes('')
      setFile(null)

      const fileInput = document.getElementById('beneficiary-attachment-file') as HTMLInputElement | null
      if (fileInput) fileInput.value = ''

      await loadRows()
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  return (
    <>
      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      <CCard className="mb-4">
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">+</span>
            <strong>رفع مرفق</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'attachment_type_id')}>
                <label>نوع المرفق</label>
                <CFormSelect value={attachmentTypeId} onChange={(event) => setAttachmentTypeId(event.target.value)}>
                  <option value="">اختر نوع المرفق</option>
                  {types.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar} {item.is_required ? ' - مطلوب' : ''}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="attachment_type_id" />
              </div>

              <div className={fieldClass(errors, 'file')}>
                <label>الملف</label>
                <CFormInput id="beneficiary-attachment-file" type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} />
                <FieldError errors={errors} name="file" />
              </div>
            </div>

            <div className="dt-field mt-4">
              <label>ملاحظات</label>
              <CFormTextarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>

            <div className="dt-form-actions">
              <Can permission="ben.beneficiaries.attachments.manage">
<SaveLoadingButton loading={saving}>رفع المرفق</SaveLoadingButton>
</Can>
            </div>
          </CForm>
        </CCardBody>
      </CCard>

      <div className="dt-table-card">
        <CTable hover responsive>
          <CTableHead>
            <CTableRow>
              <CTableHeaderCell>نوع المرفق</CTableHeaderCell>
              <CTableHeaderCell>اسم الملف</CTableHeaderCell>
              <CTableHeaderCell>الحجم</CTableHeaderCell>
              <CTableHeaderCell>تاريخ الرفع</CTableHeaderCell>
            </CTableRow>
          </CTableHead>
          <CTableBody>
            {rows.length === 0 ? (
              <CTableRow>
                <CTableDataCell colSpan={4} className="text-center text-body-secondary py-5">لا توجد مرفقات مرفوعة.</CTableDataCell>
              </CTableRow>
            ) : rows.map((row) => (
              <CTableRow key={row.id}>
                <CTableDataCell className="fw-bold">{row.attachment_type_name || '-'}</CTableDataCell>
                <CTableDataCell>{row.original_name}</CTableDataCell>
                <CTableDataCell>{sizeLabel(row.size_bytes)}</CTableDataCell>
                <CTableDataCell>{row.created_at || '-'}</CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
      </div>
    </>
  )
}
