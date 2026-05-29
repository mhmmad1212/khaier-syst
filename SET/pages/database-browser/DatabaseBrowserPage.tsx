import React, { useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CFormInput,
  CNav,
  CNavItem,
  CNavLink,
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
  DbRowsResponse,
  DbStructureResponse,
  DbTableRow,
  getDatabaseTableRows,
  getDatabaseTables,
  getDatabaseTableStructure,
} from '../../api/databaseBrowserApi'

type ActiveView = 'columns' | 'relations' | 'indexes' | 'rows'

function groupLabel(group?: string) {
  if (group === 'lookup') return 'جداول مرجعية'
  if (group === 'beneficiary') return 'جداول المستفيدين'
  if (group === 'users') return 'المستخدمون'
  if (group === 'system') return 'النظام'
  return 'أخرى'
}

function groupColor(group?: string) {
  if (group === 'lookup') return 'info'
  if (group === 'beneficiary') return 'success'
  if (group === 'users') return 'warning'
  if (group === 'system') return 'secondary'
  return 'dark'
}

function safeValue(value: unknown) {
  if (value === null || value === undefined) return '-'
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function DatabaseBrowserPage() {
  const [tables, setTables] = useState<DbTableRow[]>([])
  const [selectedTable, setSelectedTable] = useState('')
  const [structure, setStructure] = useState<DbStructureResponse | null>(null)
  const [rows, setRows] = useState<DbRowsResponse | null>(null)
  const [activeView, setActiveView] = useState<ActiveView>('columns')
  const [search, setSearch] = useState('')
  const [loadingTables, setLoadingTables] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [message, setMessage] = useState('')

  async function loadTables() {
    setLoadingTables(true)
    setMessage('')

    try {
      const response = await getDatabaseTables()

      if (!response.ok) {
        setMessage(response.message || 'تعذر تحميل الجداول.')
        setLoadingTables(false)
        return
      }

      setTables(response.data || [])
      setLoadingTables(false)
    } catch {
      setMessage('حدث خطأ أثناء تحميل الجداول.')
      setLoadingTables(false)
    }
  }

  async function openTable(tableName: string) {
    setSelectedTable(tableName)
    setLoadingDetails(true)
    setMessage('')

    try {
      const [structureResponse, rowsResponse] = await Promise.all([
        getDatabaseTableStructure(tableName),
        getDatabaseTableRows(tableName, 50, 0),
      ])

      if (!structureResponse.ok) {
        setMessage(structureResponse.message || 'تعذر تحميل هيكل الجدول.')
        setLoadingDetails(false)
        return
      }

      if (!rowsResponse.ok) {
        setMessage(rowsResponse.message || 'تعذر تحميل عينة البيانات.')
        setLoadingDetails(false)
        return
      }

      setStructure(structureResponse)
      setRows(rowsResponse)
      setLoadingDetails(false)
    } catch {
      setMessage('حدث خطأ أثناء تحميل بيانات الجدول.')
      setLoadingDetails(false)
    }
  }

  useEffect(() => {
    loadTables()
  }, [])

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return tables

    return tables.filter((table) => {
      return (
        table.table_name.toLowerCase().includes(q) ||
        (table.table_comment || '').toLowerCase().includes(q) ||
        groupLabel(table.table_group).toLowerCase().includes(q)
      )
    })
  }, [tables, search])

  const selectedTableMeta = tables.find((table) => table.table_name === selectedTable)

  return (
    <>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-4">
        <div>
          <h3 className="mb-1">مستعرض قاعدة البيانات</h3>
          <p className="text-body-secondary mb-0">
            أداة قراءة فقط لفهم الجداول والحقول والعلاقات. لا تسمح بالتعديل أو الحذف أو تنفيذ SQL حر.
          </p>
        </div>

        <CButton color="primary" variant="outline" onClick={loadTables}>
          تحديث الجداول
        </CButton>
      </div>

      {message && <CAlert color="danger">{message}</CAlert>}

      <CRow>
        <CCol lg={4} xl={3}>
          <CCard className="dt-db-sidebar">
            <CCardBody>
              <div className="mb-3">
                <strong>الجداول</strong>
                <div className="text-body-secondary small mt-1">{tables.length} جدول</div>
              </div>

              <CFormInput
                className="mb-3"
                placeholder="بحث باسم الجدول أو الوصف..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              {loadingTables ? (
                <div className="py-5 text-center">
                  <CSpinner />
                </div>
              ) : (
                <div className="dt-db-table-list">
                  {filteredTables.map((table) => (
                    <button
                      key={table.table_name}
                      type="button"
                      className={selectedTable === table.table_name ? 'active' : ''}
                      onClick={() => openTable(table.table_name)}
                    >
                      <span className="name">{table.table_name}</span>
                      <span className="meta">
                        <CBadge color={groupColor(table.table_group)}>{groupLabel(table.table_group)}</CBadge>
                        <small>{Number(table.estimated_rows || 0).toLocaleString('ar-SA')} صف تقديري</small>
                      </span>
                    </button>
                  ))}

                  {filteredTables.length === 0 && (
                    <div className="text-center text-body-secondary py-4">لا توجد نتائج.</div>
                  )}
                </div>
              )}
            </CCardBody>
          </CCard>
        </CCol>

        <CCol lg={8} xl={9}>
          {!selectedTable ? (
            <CCard>
              <CCardBody className="py-5 text-center text-body-secondary">
                اختر جدولًا من القائمة لعرض الحقول والعلاقات والبيانات.
              </CCardBody>
            </CCard>
          ) : (
            <>
              <CCard className="mb-4">
                <CCardBody>
                  <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                    <div>
                      <div className="text-body-secondary">الجدول المحدد</div>
                      <h4 dir="ltr">{selectedTable}</h4>
                      <p className="mb-0 text-body-secondary">
                        {structure?.table.comment || selectedTableMeta?.table_comment || 'لا يوجد وصف عربي للجدول.'}
                      </p>
                    </div>

                    <CBadge color={groupColor(selectedTableMeta?.table_group)} className="fs-6">
                      {groupLabel(selectedTableMeta?.table_group)}
                    </CBadge>
                  </div>
                </CCardBody>
              </CCard>

              {loadingDetails ? (
                <div className="py-5 text-center">
                  <CSpinner />
                  <div className="mt-3 text-body-secondary">جاري تحميل تفاصيل الجدول...</div>
                </div>
              ) : (
                <>
                  <CNav variant="tabs" className="mb-4">
                    <CNavItem>
                      <CNavLink active={activeView === 'columns'} onClick={() => setActiveView('columns')}>
                        الحقول
                      </CNavLink>
                    </CNavItem>
                    <CNavItem>
                      <CNavLink active={activeView === 'relations'} onClick={() => setActiveView('relations')}>
                        العلاقات
                      </CNavLink>
                    </CNavItem>
                    <CNavItem>
                      <CNavLink active={activeView === 'indexes'} onClick={() => setActiveView('indexes')}>
                        الفهارس
                      </CNavLink>
                    </CNavItem>
                    <CNavItem>
                      <CNavLink active={activeView === 'rows'} onClick={() => setActiveView('rows')}>
                        عينة البيانات
                      </CNavLink>
                    </CNavItem>
                  </CNav>

                  {activeView === 'columns' && (
                    <CCard>
                      <CCardBody>
                        <CTable hover responsive className="dt-professional-table">
                          <CTableHead>
                            <CTableRow>
                              <CTableHeaderCell>#</CTableHeaderCell>
                              <CTableHeaderCell>الحقل</CTableHeaderCell>
                              <CTableHeaderCell>النوع</CTableHeaderCell>
                              <CTableHeaderCell>Null</CTableHeaderCell>
                              <CTableHeaderCell>Default</CTableHeaderCell>
                              <CTableHeaderCell>وصف الحقل</CTableHeaderCell>
                            </CTableRow>
                          </CTableHead>

                          <CTableBody>
                            {(structure?.columns || []).map((column) => (
                              <CTableRow key={column.column_name}>
                                <CTableDataCell>{column.ordinal_position}</CTableDataCell>
                                <CTableDataCell className="fw-bold" dir="ltr">{column.column_name}</CTableDataCell>
                                <CTableDataCell dir="ltr">
                                  {column.data_type}
                                  {column.character_maximum_length ? `(${column.character_maximum_length})` : ''}
                                </CTableDataCell>
                                <CTableDataCell>
                                  <CBadge color={column.is_nullable === 'YES' ? 'warning' : 'success'}>
                                    {column.is_nullable === 'YES' ? 'نعم' : 'لا'}
                                  </CBadge>
                                </CTableDataCell>
                                <CTableDataCell dir="ltr">{column.column_default || '-'}</CTableDataCell>
                                <CTableDataCell>{column.column_comment || '-'}</CTableDataCell>
                              </CTableRow>
                            ))}
                          </CTableBody>
                        </CTable>
                      </CCardBody>
                    </CCard>
                  )}

                  {activeView === 'relations' && (
                    <CCard>
                      <CCardBody>
                        <h5 className="mb-3">المفاتيح الأساسية</h5>
                        <CTable hover responsive className="dt-professional-table mb-4">
                          <CTableHead>
                            <CTableRow>
                              <CTableHeaderCell>Constraint</CTableHeaderCell>
                              <CTableHeaderCell>الحقل</CTableHeaderCell>
                            </CTableRow>
                          </CTableHead>
                          <CTableBody>
                            {(structure?.primary_keys || []).length === 0 ? (
                              <CTableRow>
                                <CTableDataCell colSpan={2} className="text-center text-body-secondary">
                                  لا يوجد Primary Key ظاهر.
                                </CTableDataCell>
                              </CTableRow>
                            ) : structure?.primary_keys.map((row) => (
                              <CTableRow key={`${row.constraint_name}-${row.column_name}`}>
                                <CTableDataCell dir="ltr">{row.constraint_name}</CTableDataCell>
                                <CTableDataCell dir="ltr">{row.column_name}</CTableDataCell>
                              </CTableRow>
                            ))}
                          </CTableBody>
                        </CTable>

                        <h5 className="mb-3">العلاقات الخارجية</h5>
                        <CTable hover responsive className="dt-professional-table">
                          <CTableHead>
                            <CTableRow>
                              <CTableHeaderCell>الحقل</CTableHeaderCell>
                              <CTableHeaderCell>يرتبط بجدول</CTableHeaderCell>
                              <CTableHeaderCell>الحقل المرتبط</CTableHeaderCell>
                              <CTableHeaderCell>Constraint</CTableHeaderCell>
                            </CTableRow>
                          </CTableHead>
                          <CTableBody>
                            {(structure?.foreign_keys || []).length === 0 ? (
                              <CTableRow>
                                <CTableDataCell colSpan={4} className="text-center text-body-secondary">
                                  لا توجد علاقات FK ظاهرة لهذا الجدول.
                                </CTableDataCell>
                              </CTableRow>
                            ) : structure?.foreign_keys.map((row) => (
                              <CTableRow key={row.constraint_name}>
                                <CTableDataCell dir="ltr">{row.column_name}</CTableDataCell>
                                <CTableDataCell dir="ltr">{row.foreign_table_name}</CTableDataCell>
                                <CTableDataCell dir="ltr">{row.foreign_column_name}</CTableDataCell>
                                <CTableDataCell dir="ltr">{row.constraint_name}</CTableDataCell>
                              </CTableRow>
                            ))}
                          </CTableBody>
                        </CTable>
                      </CCardBody>
                    </CCard>
                  )}

                  {activeView === 'indexes' && (
                    <CCard>
                      <CCardBody>
                        <CTable hover responsive className="dt-professional-table">
                          <CTableHead>
                            <CTableRow>
                              <CTableHeaderCell>الفهرس</CTableHeaderCell>
                              <CTableHeaderCell>التعريف</CTableHeaderCell>
                            </CTableRow>
                          </CTableHead>
                          <CTableBody>
                            {(structure?.indexes || []).length === 0 ? (
                              <CTableRow>
                                <CTableDataCell colSpan={2} className="text-center text-body-secondary">
                                  لا توجد فهارس ظاهرة.
                                </CTableDataCell>
                              </CTableRow>
                            ) : structure?.indexes.map((row) => (
                              <CTableRow key={row.indexname}>
                                <CTableDataCell dir="ltr" className="fw-bold">{row.indexname}</CTableDataCell>
                                <CTableDataCell dir="ltr" className="small">{row.indexdef}</CTableDataCell>
                              </CTableRow>
                            ))}
                          </CTableBody>
                        </CTable>
                      </CCardBody>
                    </CCard>
                  )}

                  {activeView === 'rows' && (
                    <CCard>
                      <CCardBody>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <h5 className="mb-0">عينة البيانات</h5>
                          <div className="text-body-secondary small">
                            أول {rows?.limit || 50} سجل من أصل {rows?.total?.toLocaleString('ar-SA') || 0}
                          </div>
                        </div>

                        <CTable hover responsive className="dt-professional-table dt-db-rows-table">
                          <CTableHead>
                            <CTableRow>
                              {(rows?.columns || []).map((column) => (
                                <CTableHeaderCell key={column} dir="ltr">{column}</CTableHeaderCell>
                              ))}
                            </CTableRow>
                          </CTableHead>

                          <CTableBody>
                            {(rows?.data || []).length === 0 ? (
                              <CTableRow>
                                <CTableDataCell colSpan={(rows?.columns || []).length || 1} className="text-center text-body-secondary">
                                  لا توجد بيانات للعرض.
                                </CTableDataCell>
                              </CTableRow>
                            ) : rows?.data.map((row, index) => (
                              <CTableRow key={index}>
                                {(rows.columns || []).map((column) => (
                                  <CTableDataCell key={column} dir="ltr">
                                    {safeValue(row[column])}
                                  </CTableDataCell>
                                ))}
                              </CTableRow>
                            ))}
                          </CTableBody>
                        </CTable>
                      </CCardBody>
                    </CCard>
                  )}
                </>
              )}
            </>
          )}
        </CCol>
      </CRow>
    </>
  )
}
