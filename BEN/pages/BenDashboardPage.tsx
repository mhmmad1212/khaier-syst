import React, { useEffect, useState } from 'react'
import { CAlert, CCard, CCardBody, CCol, CRow, CSpinner } from '@coreui/react-pro'
import { BenSummary, getBenDashboard } from '../api/benApi'

export function BenDashboardPage() {
  const [summary, setSummary] = useState<BenSummary | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getBenDashboard()
      .then((response) => {
        if (response.ok) {
          setSummary(response.summary)
          return
        }

        setError(response.message || 'تعذر تحميل إحصائيات المستفيدين.')
      })
      .catch(() => {
        setError('حدث خطأ أثناء الاتصال بالخادم.')
      })
  }, [])

  if (error) {
    return <CAlert color="danger">{error}</CAlert>
  }

  if (!summary) {
    return (
      <div className="py-5 text-center">
        <CSpinner />
        <div className="mt-3 text-body-secondary">جاري تحميل إحصائيات المستفيدين...</div>
      </div>
    )
  }

  const cards = [
    ['إجمالي المستفيدين', summary.beneficiaries_total],
    ['إجمالي الجهات', summary.entities_total],
    ['ملفات نشطة', summary.active_total],
    ['تحتاج تحديث', summary.needs_update_total],
    ['مستفيد دائم', summary.permanent_total],
    ['مستفيد مؤقت', summary.temporary_total],
    ['مساجد', summary.mosques_total],
    ['مقابر', summary.cemeteries_total],
    ['جمعيات', summary.charities_total],
  ]

  return (
    <>
      <h1 className="mb-1">لوحة المستفيدين</h1>
      <p className="text-body-secondary mb-4">إحصائيات قسم المستفيدين والجهات.</p>

      <CRow>
        {cards.map(([label, value]) => (
          <CCol md={4} xl={3} key={label}>
            <CCard className="mb-4">
              <CCardBody>
                <div className="text-body-secondary">{label}</div>
                <div className="fs-2 fw-bold">{value}</div>
              </CCardBody>
            </CCard>
          </CCol>
        ))}
      </CRow>
    </>
  )
}
