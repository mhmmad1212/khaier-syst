import React, { FormEvent, useEffect, useState } from 'react'
import {
  CAlert,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CFormSelect,
  CFormTextarea,
  CSpinner,
} from '@coreui/react-pro'
import {
  BankLookup,
  BeneficiaryBank,
  getBeneficiaryBank,
  getBeneficiaryBankLookups,
  saveBeneficiaryBank,
} from '../../api/beneficiaryBankApi'
import { SaveLoadingButton } from '../../../../shared/ui/DitharButtons'
import { Can } from '../../../USR/auth/PermissionContext'

type FieldErrors = Record<string, string>

const emptyForm = {
  bank_id: '',
  iban: '',
  account_no: '',
  is_account_for_beneficiary: '1',
  account_holder_name: '',
  account_holder_identity_no: '',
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

export function BankTab({ beneficiaryId }: { beneficiaryId: string }) {
  const [banks, setBanks] = useState<BankLookup[]>([])
  const [bank, setBank] = useState<BeneficiaryBank | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  async function loadData() {
    setLoading(true)
    setMessage('')

    try {
      const [lookupsResponse, bankResponse] = await Promise.all([
        getBeneficiaryBankLookups(),
        getBeneficiaryBank(beneficiaryId),
      ])

      if (!lookupsResponse.ok) {
        setMessage(lookupsResponse.message || 'تعذر تحميل قائمة البنوك.')
        setLoading(false)
        return
      }

      if (!bankResponse.ok) {
        setMessage(bankResponse.message || 'تعذر تحميل بيانات البنك.')
        setLoading(false)
        return
      }

      const bankRows = lookupsResponse.lookups.banks || []
      const savedBank = bankResponse.bank || null

      setBanks(bankRows)
      setBank(savedBank)

      if (savedBank) {
        const matchedBank = savedBank.bank_id
          ? savedBank.bank_id
          : bankRows.find((item) => item.name_ar === savedBank.bank_name)?.id

        setForm({
          bank_id: matchedBank ? String(matchedBank) : '',
          iban: savedBank.iban || '',
          account_no: savedBank.account_no || '',
          is_account_for_beneficiary: savedBank.is_account_for_beneficiary === false ? '0' : '1',
          account_holder_name: savedBank.account_holder_name || '',
          account_holder_identity_no: savedBank.account_holder_identity_no || '',
          notes: savedBank.notes || '',
        })
      } else {
        setForm(emptyForm)
      }

      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [beneficiaryId])

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setSuccess('')
    setErrors({})

    try {
      const response = await saveBeneficiaryBank(beneficiaryId, {
        bank_id: form.bank_id,
        iban: form.iban.toUpperCase(),
        account_no: form.account_no,
        is_account_for_beneficiary: form.is_account_for_beneficiary === '1',
        account_holder_name: form.account_holder_name,
        account_holder_identity_no: form.account_holder_identity_no,
        notes: form.notes,
      })

      if (!response.ok) {
        setMessage(response.message || 'تعذر حفظ بيانات البنك.')
        setErrors((response as unknown as { errors?: FieldErrors }).errors || {})
        setSaving(false)
        return
      }

      setSuccess('تم حفظ بيانات البنك بنجاح.')
      await loadData()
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
        <div className="mt-3 text-body-secondary">جاري تحميل بيانات البنك...</div>
      </div>
    )
  }

  const accountForBeneficiary = form.is_account_for_beneficiary === '1'

  return (
    <>
      {message && <CAlert color="danger">{message}</CAlert>}
      {success && <CAlert color="success">{success}</CAlert>}

      {banks.length === 0 && (
        <CAlert color="warning">
          لا توجد بنوك مفعلة في الإعدادات. أضف البنوك أو فعّلها من جدول البنوك قبل حفظ بيانات البنك.
        </CAlert>
      )}

      <CCard>
        <CCardBody>
          <div className="dt-section-title">
            <span className="num">ب</span>
            <strong>بيانات البنك للمستفيد</strong>
          </div>

          <CForm onSubmit={submit}>
            <div className="dt-form-grid">
              <div className={fieldClass(errors, 'bank_id')}>
                <label>اسم البنك</label>
                <CFormSelect value={form.bank_id} onChange={(event) => update('bank_id', event.target.value)}>
                  <option value="">اختر البنك</option>
                  {banks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_ar}
                    </option>
                  ))}
                </CFormSelect>
                <FieldError errors={errors} name="bank_id" />
              </div>

              <div className={fieldClass(errors, 'iban')}>
                <label>الآيبان</label>
                <CFormInput
                  value={form.iban}
                  maxLength={24}
                  dir="ltr"
                  placeholder="SA0000000000000000000000"
                  onChange={(event) => update('iban', formatSaudiIban(event.target.value))}
                />
                <FieldError errors={errors} name="iban" />
                <div className="dt-field-hint">إذا أدخلته يجب أن يكون 24 خانة ويبدأ بـ SA.</div>
              </div>

              <div className={fieldClass(errors, 'account_no')}>
                <label>رقم الحساب</label>
                <CFormInput value={form.account_no} dir="ltr" onChange={(event) => update('account_no', event.target.value)} />
                <FieldError errors={errors} name="account_no" />
              </div>

              <div className="dt-field">
                <label>هل الحساب باسم المستفيد؟</label>
                <CFormSelect value={form.is_account_for_beneficiary} onChange={(event) => update('is_account_for_beneficiary', event.target.value)}>
                  <option value="1">نعم</option>
                  <option value="0">لا</option>
                </CFormSelect>
              </div>

              {!accountForBeneficiary && (
                <>
                  <div className={fieldClass(errors, 'account_holder_name')}>
                    <label>اسم صاحب الحساب</label>
                    <CFormInput value={form.account_holder_name} onChange={(event) => update('account_holder_name', event.target.value)} />
                    <FieldError errors={errors} name="account_holder_name" />
                  </div>

                  <div className={fieldClass(errors, 'account_holder_identity_no')}>
                    <label>رقم هوية صاحب الحساب</label>
                    <CFormInput
                      value={form.account_holder_identity_no}
                      inputMode="numeric"
                      maxLength={10}
                      onChange={(event) => update('account_holder_identity_no', onlyDigits(event.target.value))}
                    />
                    <FieldError errors={errors} name="account_holder_identity_no" />
                  </div>
                </>
              )}
            </div>

            <div className="dt-field mt-4">
              <label>ملاحظات</label>
              <CFormTextarea rows={3} value={form.notes} onChange={(event) => update('notes', event.target.value)} />
            </div>

            <div className="dt-form-note">
              اسم البنك يقرأ من جدول البنوك في الإعدادات ولا يحفظ كنص حر. يتم حفظ معرف البنك لضمان دقة التقارير والفلاتر.
            </div>

            <div className="dt-form-actions">
              <Can permission="ben.beneficiaries.bank.manage">
<SaveLoadingButton loading={saving}>حفظ بيانات البنك</SaveLoadingButton>
</Can>
            </div>
          </CForm>

          {bank && (
            <div className="dt-form-note">
              توجد بيانات بنكية محفوظة لهذا المستفيد.
            </div>
          )}
        </CCardBody>
      </CCard>
    </>
  )
}
