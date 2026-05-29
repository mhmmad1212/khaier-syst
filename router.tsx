import React from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard } from './AuthGuard'
import { DitharLayout } from '../theme/layouts/DitharLayout'

import { LoginPage } from '../modules/SYS/pages/LoginPage'
import { DashboardPage } from '../modules/SYS/pages/DashboardPage'

import { BenDashboardPage } from '../modules/BEN/pages/BenDashboardPage'
import { BeneficiaryListPage } from '../modules/BEN/pages/BeneficiaryListPage'
import { BeneficiaryCreatePage } from '../modules/BEN/pages/BeneficiaryCreatePage'
import { BeneficiaryProfilePage } from '../modules/BEN/pages/BeneficiaryProfilePage'
import { EntityListPage } from '../modules/BEN/pages/EntityListPage'
import { EntityCreatePage } from '../modules/BEN/pages/EntityCreatePage'

import { EmployeesPage } from '../modules/HR/pages/employees/EmployeesPage'

import { SettingsDashboardPage } from '../modules/SET/pages/SettingsDashboardPage'
import { LocationSettingsPage } from '../modules/SET/pages/LocationSettingsPage'
import { PlaceholderSettingsPage } from '../modules/SET/pages/PlaceholderSettingsPage'
import { BeneficiarySettingsDashboardPage } from '../modules/SET/pages/BeneficiarySettingsDashboardPage'
import { GenericBenLookupSettingsPage } from '../modules/SET/pages/GenericBenLookupSettingsPage'
import { AttachmentTypesSettingsPage } from '../modules/SET/pages/AttachmentTypesSettingsPage'
import { HealthcareEntitiesSettingsPage } from '../modules/SET/pages/HealthcareEntitiesSettingsPage'
import { EducationInstitutionsSettingsPage } from '../modules/SET/pages/EducationInstitutionsSettingsPage'
import { BeneficiarySettingsQuickLinks } from '../modules/SET/pages/BeneficiarySettingsQuickLinks'
import { HrSettingsPage } from '../modules/SET/pages/hr/HrSettingsPage'
import { HrLookupSettingsPage } from '../modules/SET/pages/hr/HrLookupSettingsPage'
import { DatabaseBrowserPage } from '../modules/SET/pages/database-browser/DatabaseBrowserPage'
import { UsersSettingsPage } from '../modules/USR/pages/users/UsersSettingsPage'
import { PermissionGroupsPage } from '../modules/USR/pages/users/PermissionGroupsPage'
import { AppUsersPage } from '../modules/USR/pages/users/AppUsersPage'
import { PermissionProvider, RequirePermission } from '../modules/USR/auth/PermissionContext'
function protectedElement(permission: string | string[], element: React.ReactNode) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LoginPage />,
  },
  {
    element: (
      <AuthGuard>
          <PermissionProvider>
            <DitharLayout />
          </PermissionProvider>
        </AuthGuard>
    ),
    children: [
      { path: '/dashboard', element: protectedElement('dashboard.view', <DashboardPage />) },

      { path: '/BEN/dashboard', element: protectedElement('dashboard.view', <BenDashboardPage />) },
      { path: '/BEN/beneficiaries', element: protectedElement('ben.beneficiaries.view', <BeneficiaryListPage />) },
      { path: '/BEN/beneficiaries/create', element: protectedElement('ben.beneficiaries.create', <BeneficiaryCreatePage />) },
{ path: '/BEN/beneficiaries/:id', element: protectedElement('ben.beneficiaries.view', <BeneficiaryProfilePage />) },
      { path: '/BEN/entities', element: protectedElement('ben.entities.view', <EntityListPage />) },
      { path: '/BEN/entities/create', element: protectedElement('ben.entities.create', <EntityCreatePage />) },

      { path: '/HR/employees', element: protectedElement('hr.employees.view', <EmployeesPage />) },

      { path: '/SET', element: protectedElement(['set.beneficiaries.manage', 'set.locations.manage', 'hr.settings.manage', 'usr.users.view', 'set.database_browser.view'], <SettingsDashboardPage />) },
      { path: '/SET/database-browser', element: protectedElement('set.database_browser.view', <DatabaseBrowserPage />) },
      { path: '/SET/locations', element: protectedElement('set.locations.manage', <LocationSettingsPage />) },

      { path: '/SET/beneficiaries', element: protectedElement('set.beneficiaries.manage', (
          <>
            <BeneficiarySettingsDashboardPage />
            <BeneficiarySettingsQuickLinks />
          </>
        ),) },
      { path: '/SET/beneficiaries/categories', element: protectedElement('set.beneficiaries.manage', (
          <GenericBenLookupSettingsPage
            section="beneficiary-categories"
            title="تصنيفات المستفيدين"
            desc="تصنيفات تتحكم بها الجمعية وتستخدم لتقسيم ملفات المستفيدين."
          />
        ),) },
      { path: '/SET/beneficiaries/classifications', element: protectedElement('set.beneficiaries.manage', (
          <GenericBenLookupSettingsPage
            section="beneficiary-classifications"
            title="فئات المستفيدين"
            desc="فئات مرنة للمستفيدين تتحكم بها الجمعية."
          />
        ),) },
      { path: '/SET/beneficiaries/housing-classifications', element: protectedElement('set.beneficiaries.manage', (
          <GenericBenLookupSettingsPage
            section="housing-classifications"
            title="تصنيفات السكن"
            desc="تصنيفات السكن التي تستخدمها الجمعية في بيانات البحث."
          />
        ),) },
      { path: '/SET/beneficiaries/income-types', element: protectedElement('set.beneficiaries.manage', (
          <GenericBenLookupSettingsPage
            section="income-types"
            title="أنواع الدخل"
            desc="مصادر الدخل المالي التي تظهر في ملف المستفيد."
          />
        ),) },
      { path: '/SET/beneficiaries/expense-types', element: protectedElement('set.beneficiaries.manage', (
          <GenericBenLookupSettingsPage
            section="expense-types"
            title="أنواع المصروفات"
            desc="أنواع المصروفات التي تظهر في السجل المالي للمستفيد."
          />
        ),) },
      
      { path: '/SET/beneficiaries/housing-conditions', element: protectedElement('set.beneficiaries.manage', (
        <GenericBenLookupSettingsPage
          section="housing-conditions"
          title="حالات السكن"
          desc="حالات السكن المستخدمة في بيانات البحث والتقييم."
        />
      )) },
      { path: '/SET/beneficiaries/payment-methods', element: protectedElement('set.beneficiaries.manage', (
        <GenericBenLookupSettingsPage
          section="payment-methods"
          title="طرق الدفع"
          desc="طرق الدفع المستخدمة في بيانات إيجار السكن."
        />
      )) },
{ path: '/SET/beneficiaries/attachments', element: protectedElement('set.beneficiaries.manage', <AttachmentTypesSettingsPage />) },
      { path: '/SET/beneficiaries/healthcare-entities', element: protectedElement('set.beneficiaries.manage', <HealthcareEntitiesSettingsPage />) },
      { path: '/SET/beneficiaries/education-institutions', element: protectedElement('set.beneficiaries.manage', <EducationInstitutionsSettingsPage />) },

      { path: '/settings/education-institutions', element: protectedElement('set.beneficiaries.manage', <EducationInstitutionsSettingsPage />) },
      { path: '/settings/beneficiary/education-institutions', element: protectedElement('set.beneficiaries.manage', <EducationInstitutionsSettingsPage />) },
      { path: '/settings/healthcare-entities', element: protectedElement('set.beneficiaries.manage', <HealthcareEntitiesSettingsPage />) },

      { path: '/SET/hr', element: protectedElement('hr.settings.manage', <HrSettingsPage />) },
      { path: '/SET/hr/job-titles', element: protectedElement('hr.settings.manage', (
          <HrLookupSettingsPage
            section="job-titles"
            title="المسميات الوظيفية"
            desc="إدارة المسميات الوظيفية التي تظهر في ملف الموظف."
          />
        ),) },
      { path: '/SET/hr/departments', element: protectedElement('hr.settings.manage', (
          <HrLookupSettingsPage
            section="departments"
            title="الأقسام"
            desc="إدارة الأقسام الإدارية التي يتبع لها الموظفون."
          />
        ),) },

      { path: '/SET/general', element: protectedElement('set.beneficiaries.manage', <PlaceholderSettingsPage title="الإعدادات العامة" desc="إعدادات بيانات الجمعية والشعار وبيانات التواصل." />) },
      { path: '/SET/templates', element: protectedElement('set.beneficiaries.manage', <PlaceholderSettingsPage title="إعدادات القوالب" desc="قوالب الخطابات والرسائل ونماذج الطباعة." />) },
      { path: '/SET/users', element: protectedElement('usr.users.view', <UsersSettingsPage />) },
      { path: '/SET/users/permission-groups', element: protectedElement('usr.permission_groups.manage', <PermissionGroupsPage />) },
      { path: '/SET/users/app-users', element: protectedElement('usr.users.view', <AppUsersPage />) },
      { path: '/SET/subscription', element: protectedElement('usr.users.view', <PlaceholderSettingsPage title="إعدادات الاشتراك" desc="الخطة والأقسام المفعلة وحالة الاشتراك." />) },
    ],
  },
])
