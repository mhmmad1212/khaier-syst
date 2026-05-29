import React from 'react'
import { NavLink } from 'react-router-dom'

const items = [
  {
    to: '/SET/beneficiaries/categories',
    icon: '🏷️',
    title: 'تصنيفات المستفيدين',
    desc: 'تصنيفات تتحكم بها الجمعية لتقسيم ملفات المستفيدين حسب احتياجها.',
  },
  {
    to: '/SET/beneficiaries/classifications',
    icon: '⭐',
    title: 'فئات المستفيدين',
    desc: 'فئات داخلية للجمعية مثل شديد الاحتياج أو محدود الدخل أو غيرها.',
  },
  {
    to: '/SET/beneficiaries/housing-classifications',
    icon: '🏠',
    title: 'تصنيفات السكن',
    desc: 'تصنيفات مرنة للسكن تتحكم بها الجمعية وتستخدم في بيانات البحث.',
  },
  {
    to: '/SET/beneficiaries/income-types',
    icon: '💰',
    title: 'أنواع الدخل',
    desc: 'مصادر الدخل المالي للمستفيد مثل راتب، ضمان، دعم، تبرع، وغيرها.',
  },
  {
    to: '/SET/beneficiaries/expense-types',
    icon: '🧾',
    title: 'أنواع المصروفات',
    desc: 'أنواع المصاريف التي تسجل في الملف المالي للمستفيد.',
  },
  {
    to: '/SET/beneficiaries/attachments',
    icon: '📎',
    title: 'أنواع المرفقات المطلوبة',
    desc: 'تحديد المرفقات المطلوبة أو الاختيارية حسب نوع الملف أو الجهة.',
  },

  {
    to: '/SET/beneficiaries/housing-conditions',
    title: 'حالات السكن',
    desc: 'إعداد حالات السكن المستخدمة في تقييم حالة منزل المستفيد.',
  },
  {
    to: '/SET/beneficiaries/payment-methods',
    title: 'طرق الدفع',
    desc: 'إعداد طرق الدفع المستخدمة في بيانات إيجار السكن.',
  },
]

export function BeneficiarySettingsDashboardPage() {
  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>إعدادات المستفيدين والجهات</h1>
          <p>إدارة الإعدادات التي تتحكم بها الجمعية داخل قسم المستفيدين والجهات.</p>
        </div>
      </div>

      <div className="dt-settings-grid">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} className="dt-settings-card">
            <div>
              <div className="dt-settings-icon">{item.icon}</div>
              <div className="dt-settings-title">{item.title}</div>
              <div className="dt-settings-desc">{item.desc}</div>
            </div>
            <div className="dt-settings-arrow">فتح الإعدادات ←</div>
          </NavLink>
        ))}
      </div>
    </>
  )
}
