import React, { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CForm,
  CFormSelect,
  CNav,
  CNavItem,
  CNavLink,
  CRow,
  CSpinner,
} from '@coreui/react-pro'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { BankTab } from './profile/BankTab'
import { FamilyTab } from './profile/FamilyTab'
import { HealthTab } from './profile/HealthTab'
import { AttachmentsTab } from './profile/AttachmentsTab'
import { HousingTab } from './profile/HousingTab'
import {
  BeneficiaryProfile,
  getBeneficiary,
  updateBeneficiaryClassification,
} from '../api/benApi'
import { StatusBadge } from '../../../shared/ui/StatusBadge'
import { BeneficiaryClassificationLookup, getBeneficiaryClassificationLookups } from '../api/beneficiaryClassificationApi'
import FinancialTab from './profile/FinancialTab'

const tabs = [
  { key: 'basic', label: 'البيانات الأساسية' },
  { key: 'classification', label: 'التصنيف' },
  { key: 'housing', label: 'السكن' },
  { key: 'financial', label: 'الدخل والمصروفات' },
  { key: 'bank', label: 'البنك' },
  { key: 'family', label: 'الأفراد' },
  { key: 'health', label: 'الصحة' },
  { key: 'attachments', label: 'المرفقات' },
  { key: 'notes', label: 'الملاحظات' },
]

type FieldErrors = Record<string, string>

function beneficiaryTypeLabel(type?: string) {
  if (type === 'permanent') return 'مستفيد دائم'
  if (type === 'temporary') return 'مستفيد مؤقت'
  return '-'
}

function InfoItem({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="dt-info-item">
      <div className="dt-info-label">{label}</div>
      <div className="dt-info-value">{value || '-'}</div>
    </div>
  )
}

function EmptySection({ title, desc, action }: { title: string; desc: string; action: string }) {
  return (
    <div className="dt-empty-section">
      <div className="dt-empty-icon">＋</div>
      <div>
        <h3>{title}</h3>
        <p>{desc}</p>
        <CButton color="primary" variant="outline" disabled>
          {action}
        </CButton>
      </div>
    </div>
  )
}

function fieldClass(errors: FieldErrors, key: string) {
  return errors[key] ? 'dt-field has-error' : 'dt-field'
}

function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  if (!errors[name]) return null
  return <div className="dt-field-error">{errors[name]}</div>
}


