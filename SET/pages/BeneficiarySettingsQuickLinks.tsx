import React from 'react'
import { CCard, CCardBody } from '@coreui/react-pro'
import CIcon from '@coreui/icons-react'
import { cilEducation, cilHospital, cilArrowLeft } from '@coreui/icons'

const links = [
  {
    title: 'المؤسسات التعليمية',
    description: 'إضافة وتعديل المؤسسات التعليمية التي تظهر في بيانات التابعين عند اختيار “هل هو طالب؟ نعم”.',
    href: '/SET/beneficiaries/education-institutions',
    icon: cilEducation,
    badge: 'تعليم',
  },
  {
    title: 'الجهات الصحية والمستشفيات',
    description: 'إدارة المستشفيات والمراكز الصحية والعيادات المستخدمة في صحة المستفيدين والتابعين والموظفين مستقبلًا.',
    href: '/SET/beneficiaries/healthcare-entities',
    icon: cilHospital,
    badge: 'صحة',
  },
]

export function BeneficiarySettingsQuickLinks() {
  return (
    <CCard className="mt-4 dt-subsettings-card">
      <CCardBody>
        <div className="dt-list-head">
          <div>
            <h5>إعدادات مرتبطة بالمستفيدين</h5>
            <p>هذه الإعدادات تستخدم داخل ملف المستفيد والتابعين، وتؤثر على جودة التقارير والفلاتر مستقبلًا.</p>
          </div>
        </div>

        <div className="dt-subsettings-grid">
          {links.map((item) => (
            <a key={item.href} className="dt-subsettings-link" href={item.href}>
              <div className="dt-subsettings-icon">
                <CIcon icon={item.icon} />
              </div>

              <div className="dt-subsettings-content">
                <div className="dt-subsettings-title-row">
                  <strong>{item.title}</strong>
                  <span>{item.badge}</span>
                </div>
                <p>{item.description}</p>
              </div>

              <div className="dt-subsettings-arrow">
                <CIcon icon={cilArrowLeft} />
              </div>
            </a>
          ))}
        </div>
      </CCardBody>
    </CCard>
  )
}
