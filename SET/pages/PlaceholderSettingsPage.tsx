import React from 'react'
import { CButton } from '@coreui/react-pro'
import { useNavigate } from 'react-router-dom'

export function PlaceholderSettingsPage({ title, desc }: { title: string; desc: string }) {
  const navigate = useNavigate()

  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>{title}</h1>
          <p>{desc}</p>
        </div>
        <CButton color="secondary" variant="outline" onClick={() => navigate('/SET')}>
          رجوع للإعدادات
        </CButton>
      </div>

      <div className="dt-card">
        <div className="dt-card-body">
          <div className="dt-section-title">
            <span className="num">ق</span>
            <strong>قيد التجهيز</strong>
          </div>
          <p className="text-body-secondary mb-0">
            هذه الصفحة محجوزة ضمن هيكل الإعدادات، وسيتم تفعيل تفاصيلها حسب أولوية التطوير.
          </p>
        </div>
      </div>
    </>
  )
}
