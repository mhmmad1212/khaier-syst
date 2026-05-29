import React from 'react'
import { CCard, CCardBody, CCol, CRow } from '@coreui/react-pro'
import { NavLink } from 'react-router-dom'

const links = [
  {
    to: '/SET/hr/job-titles',
    title: 'المسميات الوظيفية',
    desc: 'إدارة المسميات الوظيفية المستخدمة في ملف الموظف.',
  },
  {
    to: '/SET/hr/departments',
    title: 'الأقسام',
    desc: 'إدارة الأقسام الإدارية التي يتبع لها الموظفون.',
  },
  {
    to: '/HR/employees',
    title: 'الموظفون',
    desc: 'إضافة وتعديل ملفات الموظفين وربطهم لاحقًا بحسابات المستخدمين.',
  },
]

export function HrSettingsPage() {
  return (
    <div className="dt-page">
      <div className="dt-page-header">
        <div>
          <h1>إعدادات الموارد البشرية</h1>
          <p>إعدادات الموظفين التي تتحكم بها الجمعية مثل المسميات الوظيفية والأقسام.</p>
        </div>
      </div>

      <CRow>
        {links.map((item) => (
          <CCol md={6} xl={4} key={item.to}>
            <NavLink to={item.to} className="text-decoration-none">
              <CCard className="mb-4 h-100 dt-card-hover">
                <CCardBody>
                  <div className="dt-section-title">
                    <span className="num">HR</span>
                    <strong>{item.title}</strong>
                  </div>
                  <p className="text-body-secondary mb-0">{item.desc}</p>
                </CCardBody>
              </CCard>
            </NavLink>
          </CCol>
        ))}
      </CRow>
    </div>
  )
}
