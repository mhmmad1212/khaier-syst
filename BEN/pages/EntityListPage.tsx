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
import { EntityRow, getEntities } from '../api/benApi'
import { AddButton, RefreshButton, ViewButton } from '../../../shared/ui/DitharButtons'
import { StatusBadge } from '../../../shared/ui/StatusBadge'

export function EntityListPage() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<EntityRow[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadRows() {
    setLoading(true)
    setMessage('')

    try {
      const response = await getEntities()

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل قائمة الجهات.')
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
          <h1>الجهات</h1>
          <p>المساجد والمقابر والجمعيات والمستشفيات المسجلة ضمن ملفات المستفيدين.</p>
        </div>

        <div className="d-flex gap-2">
          <RefreshButton onClick={loadRows}>تحديث</RefreshButton>

          <NavLink className="text-decoration-none" to="/BEN/entities/create">
            <AddButton>إضافة جهة</AddButton>
          </NavLink>
        </div>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}

      <CCard>
        <CCardBody>
          {loading ? (
            <div className="py-5 text-center">
              <CSpinner />
              <div className="mt-3 text-body-secondary">جاري تحميل الجهات...</div>
            </div>
          ) : (
            <CTable hover responsive>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>اسم الجهة</CTableHeaderCell>
                  <CTableHeaderCell>النوع</CTableHeaderCell>
                  <CTableHeaderCell>الرقم التعريفي / الترخيص</CTableHeaderCell>
                  <CTableHeaderCell>المسؤول</CTableHeaderCell>
                  <CTableHeaderCell>جوال المسؤول</CTableHeaderCell>
                  <CTableHeaderCell>الحالة</CTableHeaderCell>
                  <CTableHeaderCell>إجراء</CTableHeaderCell>
                </CTableRow>
              </CTableHead>

              <CTableBody>
                {rows.length === 0 ? (
                  <CTableRow>
                    <CTableDataCell colSpan={7} className="text-center text-body-secondary py-5">
                      لا توجد جهات حتى الآن.
                    </CTableDataCell>
                  </CTableRow>
                ) : rows.map((row) => (
                  <CTableRow key={row.id}>
                    <CTableDataCell className="fw-bold">{row.name_ar}</CTableDataCell>
                    <CTableDataCell>{row.entity_type_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.identity_no || '-'}</CTableDataCell>
                    <CTableDataCell>{row.responsible_name || '-'}</CTableDataCell>
                    <CTableDataCell>{row.responsible_mobile || row.mobile || '-'}</CTableDataCell>
                    <CTableDataCell>
                      <StatusBadge
                        label={row.file_status_name}
                        color={row.file_status_color}
                        className={row.file_status_badge_class}
                      />
                    </CTableDataCell>
                    <CTableDataCell>
                      <ViewButton onClick={() => navigate(`/BEN/entities/${row.id}`)}>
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
