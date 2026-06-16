import type {
  AttendanceStatus,
  EmployeeRole,
  ExpenseCategory,
  InvoiceKind,
  PaymentMethod,
} from './types'

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  rent: 'Rent',
  salaries: 'Salaries',
  utilities: 'Utilities',
  equipment: 'Equipment',
  maintenance: 'Maintenance',
  marketing: 'Marketing',
  supplies: 'Supplies',
  other: 'Other',
}

export const INVOICE_KIND_LABELS: Record<InvoiceKind, string> = {
  subscription: 'Subscription',
  pos: 'POS Sale',
  topup: 'Card Top-up',
  card_payment: 'Card Payment',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  wallet: 'Wallet',
}

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  manager: 'Manager',
  receptionist: 'Receptionist',
  trainer: 'Trainer',
  cleaner: 'Cleaner',
  sales: 'Sales',
  other: 'Other',
}

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'Leave',
  remote: 'Remote',
}
