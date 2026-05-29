import React, { useEffect, useState } from 'react'
import {
  CAlert,
  CCard,
  CCardBody,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { NavLink, useNavigate } from 'react-router-dom'
import { BeneficiaryRow, getBeneficiaries } from '../api/benApi'
import { AddButton, RefreshButton, ViewButton } from '../../../shared/ui/DitharButtons'
import { StatusBadge } from '../../../shared/ui/StatusBadge'

function typeLabel(type: string) {
  if (type === 'permanent') return 'مستفيد دائم'
  if (type === 'temporary') return 'مستفيد مؤقت'
  return type
}

export function BeneficiaryListPage() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<BeneficiaryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadRows() {
    setLoading(true)
    setMessage('')

    try {
      const response = await getBeneficiaries()

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل قائمة المستفيدين.')
        setLoading(false)
        return
      }

      setRows(response.data)
      setLoading(false)
    } catch {
      setMessage('حدث خطأ أثناء الاتصال بالخادم.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRows()
  }, [])

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>المستفيدين</h1>
          <p>قائمة المستفيدين الدائمين والمؤقتين. افتح ملف المستفيد لإكمال التصنيف والسكن والدخل والمرفقات.</p>
        </div>

        <div className="d-flex gap-2">
          <RefreshButton onClick={loadRows}>تحديث</RefreshButton>

          <NavLink className="text-decoration-none" to="/BEN/beneficiaries/create">
            <AddButton>إضافة مستفيد</AddButton>
          </NavLink>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}

      <CCard>
        <CCardBody>
          {loading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل المستفيدين...</div>
            </div>
          ) : (
            <CTable hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>الاسم</CTableHeaderCell>
                  <CTableHeaderCell>رقم الهوية</CTableHeaderCell>
                  <CTableHeaderCell>نوع المستفيد</CTableHeaderCell>
                  <CTableHeaderCell>الجوال</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>إجراء</CTableHeaderCell>
                </CTableRow>
              </CTableHead>

              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={6} className="text-center text-body-secondary py-5">
                      لا يوجد مستفيدون حتى الآن.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.identity_no || '-'}</CTableDataCell>
                    <CTableDataCell>{typeLabel(row.beneficiary_type)}</CTableDataCell>
                    <CTableDataCell>{row.mobile || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <StatusBadge
                        label={row.file_status_name}
                        color={(row as any).file_status_color}
                        className={(row as any).file_status_badge_class}
                      />
                    </CTableDataCell>
                    <CTableDataCell>
                      <ViewButton onClick={() => navigate(`/BEN/beneficiaries/${row.id}`)}>
                        عرض
                      </ViewButton>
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
