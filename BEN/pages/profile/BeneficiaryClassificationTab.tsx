import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CCard,
  CCardBody,
  CForm,
  CFormSelect,
  CSpinner,
} from '@coreui/react-pro'
import {
  BeneficiaryClassificationLookup,
  getBeneficiaryClassification,
  getBeneficiaryClassificationLookups,
  updateBeneficiaryClassification,
} from '../../api/beneficiaryClassificationApi'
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

export function BeneficiaryClassificationTab({ beneficiaryId }: { beneficiaryId: string }) {
  const [classifications, setClassifications] = useState<BeneficiaryClassificationLookup[]>([])
  const [categories, setCategories] = useState<BeneficiaryClassificationLookup[]>([])
  const [classificationId, setClassificationId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  async function loadData() {
    setLoading(true)
    setMessage('')

    try {
      const [lookupsResponse, currentResponse] = await Promise.all([
        getBeneficiaryClassificationLookups(),
        getBeneficiaryClassification(beneficiaryId),
      ])

      if (!lookupsResponse.ok) {
        setMessage(lookupsResponse.message || 'تعذر تحميل تصنيفات وفئات المستفيد.')
        setLoading(false)
        return
      }

      if (!currentResponse.ok) {
        setMessage(currentResponse.message || 'تعذر تحميل التصنيف الحالي للمستفيد.')
        setLoading(false)
        return
      }

      setClassifications(lookupsResponse.lookups.classifications || [])
      setCategories(lookupsResponse.lookups.categories || [])

      setClassificationId(
        currentResponse.data.beneficiary_classification_id
          ? String(currentResponse.data.beneficiary_classification_id)
          : '',
      )

      setCategoryId(
        currentResponse.data.beneficiary_category_id
          ? String(currentResponse.data.beneficiary_category_id)
          : '',
      )

      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [beneficiaryId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const response = await updateBeneficiaryClassification(beneficiaryId, {
        beneficiary_classification_id: classificationId,
        beneficiary_category_id: categoryId,
      })

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ تصنيف وفئة المستفيد.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess('تم حفظ تصنيف وفئة المستفيد بنجاح.')
      setSaving(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-5 text-center">
        <CSpinner />
        <div className="mt-3 text-body-secondary">جاري تحميل تصنيف وفئة المستفيد...</div>
      </div>
    )
  }

  return (
    <>
      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      {(classifications.length === 0 || categories.length === 0) && (
        <CAlert color="warning">
          لم يتم العثور على قيم كافية في إعدادات تصنيفات أو فئات المستفيدين. أضف القيم من إعدادات المستفيدين ثم عد لهذه الصفحة.
        </CAlert>
      )}

      <CCard>
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">ت</span>
            <strong>تصنيف وفئة المستفيد</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'beneficiary_classification_id')}>
                <label>تصنيف المستفيد</label>
                <CFormSelect
                  value={classificationId}
                  onChange={(event) => {
                    setClassificationId(event.target.value)
                    setErrors((current) => {
                      const next = { ...current }
                      delete next.beneficiary_classification_id
                      return next
                    })
                  }}
                >
                  <option value="">اختر تصنيف المستفيد</option>
                  {classifications.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="beneficiary_classification_id" />
              </div>

              <div className={fieldClass(errors, 'beneficiary_category_id')}>
                <label>فئة المستفيد</label>
                <CFormSelect
                  value={categoryId}
                  onChange={(event) => {
                    setCategoryId(event.target.value)
                    setErrors((current) => {
                      const next = { ...current }
                      delete next.beneficiary_category_id
                      return next
                    })
                  }}
                >
                  <option value="">اختر فئة المستفيد</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="beneficiary_category_id" />
              </div>
            </div>

            <div className="dt-form-note">
              تصنيف المستفيد وفئته من إعدادات المستفيدين، ولا يتم حفظها كنص حر حتى تبقى التقارير والفلاتر دقيقة.
            </div>

            <div className="dt-form-actions">
              <Can permission="ben.beneficiaries.classification.manage">
<SaveLoadingButton loading={saving}>حفظ التصنيف والفئة</SaveLoadingButton>
</Can>
            </div>
          </CForm>
        </CCardBody>
      </CCard>
    </>
  )
}
