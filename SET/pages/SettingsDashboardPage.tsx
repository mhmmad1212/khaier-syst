import React from 'react'
import { NavLink } from 'react-router-dom'

const items = [
  {
    to: '/SET/general',
    icon: '⚙️',
    title: 'الإعدادات العامة',
    desc: 'بيانات الجمعية، الشعار، بيانات التواصل، والسياسات العامة.',
  },
  {
    to: '/SET/beneficiaries',
    icon: '👥',
    title: 'إعدادات المستفيدين والجهات',
    desc: 'تصنيفات المستفيدين، حالات الملفات، أنواع الجهات، ومتطلبات التسجيل.',
  },
  {
    to: '/SET/locations',
    icon: '📍',
    title: 'إعدادات المدن والقرى والهجر',
    desc: 'إضافة المواقع التي تستخدمها الجمعية داخل نماذج المستفيدين.',
  },
  {
    to: '/SET/templates',
    icon: '📄',
    title: 'إعدادات القوالب',
    desc: 'قوالب الخطابات، الرسائل، الإشعارات، ونماذج الطباعة.',
  },
  {
    to: '/SET/hr',
    title: 'إعدادات الموارد البشرية',
    desc: 'المسميات الوظيفية، الأقسام، وبيانات الموظفين.',
  },
  {
    to: '/SET/users',
    icon: '🛡️',
    title: 'إعدادات المستخدمين والصلاحيات',
    desc: 'الأدوار، الصلاحيات، المستخدمين، وسجلات الدخول.',
  },
  {
    to: '/SET/subscription',
    icon: '💳',
    title: 'إعدادات الاشتراك',
    desc: 'الخطة، الأقسام المفعلة، حالة الاشتراك، والفواتير.',
  },
]

export function SettingsDashboardPage() {
  return (
    <>
      <div className="dt-page-head">
        <div>
          <h1>الإعدادات</h1>
          <p>مركز إعدادات نظام الجمعية. اختر القسم الذي تريد إدارته.</p>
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
