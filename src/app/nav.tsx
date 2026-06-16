import {
  LayoutDashboard,
  Users,
  Layers,
  ScanLine,
  Receipt,
  Wallet,
  CreditCard,
  FileBarChart,
  Banknote,
  UserCog,
  BarChart3,
  Settings,
  ListChecks,
  UserCheck,
  PauseCircle,
  CircleSlash,
  Archive,
  type LucideIcon,
} from 'lucide-react'
import type { Permission } from '@/auth/rbac'

export interface NavLeaf {
  to: string
  label: string
  labelAr?: string
  icon?: LucideIcon
  permission: Permission
  end?: boolean
}

export interface NavSection {
  /** Group label (a header with collapsible children) … */
  label: string
  labelAr?: string
  icon: LucideIcon
  permission: Permission
  /** … or a single direct link when `children` is omitted. */
  to?: string
  end?: boolean
  children?: NavLeaf[]
}

export const NAV: NavSection[] = [
  {
    label: 'Dashboard',
    labelAr: 'الرئيسية',
    icon: LayoutDashboard,
    permission: 'dashboard',
    to: '/',
    end: true,
  },
  {
    label: 'Members',
    labelAr: 'الأعضاء',
    icon: Users,
    permission: 'members',
    children: [
      { to: '/members', label: 'All Members', labelAr: 'جميع الاشتراكات', icon: ListChecks, permission: 'members', end: true },
      { to: '/members/active', label: 'Active', labelAr: 'النشطة', icon: UserCheck, permission: 'members' },
      { to: '/members/paused', label: 'Paused', labelAr: 'المتوقفة', icon: PauseCircle, permission: 'members' },
      { to: '/members/expired', label: 'Expired', labelAr: 'المنتهية', icon: CircleSlash, permission: 'members' },
      { to: '/members/archive', label: 'Archive', labelAr: 'الأرشيف', icon: Archive, permission: 'members' },
    ],
  },
  {
    label: 'Tickets & Billing',
    labelAr: 'التذاكر والفواتير',
    icon: Receipt,
    permission: 'billing',
    children: [
      { to: '/billing/invoices', label: 'Invoices', labelAr: 'الفواتير', icon: Receipt, permission: 'billing' },
      { to: '/billing/card-payments', label: 'Card Payments', labelAr: 'دفع بطاقة', icon: CreditCard, permission: 'billing' },
      { to: '/billing/topup', label: 'Card Top-up', labelAr: 'شحن بطاقة', icon: Wallet, permission: 'billing' },
      { to: '/billing/reports', label: 'Ticket Reports', labelAr: 'تقارير التذاكر', icon: FileBarChart, permission: 'billing' },
    ],
  },
  { label: 'Plans & Pricing', labelAr: 'الخطط والأسعار', icon: Layers, permission: 'plans', to: '/plans' },
  { label: 'Check-in & Access', labelAr: 'الدخول والتحكم', icon: ScanLine, permission: 'checkin', to: '/checkin' },
  { label: 'Expenses', labelAr: 'المصاريف', icon: Banknote, permission: 'expenses', to: '/expenses' },
  { label: 'Employees', labelAr: 'الموظفين', icon: UserCog, permission: 'employees', to: '/employees' },
  { label: 'Reports', labelAr: 'التقارير', icon: BarChart3, permission: 'reports', to: '/reports' },
  { label: 'Settings', labelAr: 'الإعدادات', icon: Settings, permission: 'settings', to: '/settings' },
]

/** Flat list of every routable leaf — used by the topbar to resolve a page title. */
export const NAV_LEAVES: NavLeaf[] = NAV.flatMap((s) =>
  s.children
    ? s.children
    : s.to
      ? [{ to: s.to, label: s.label, labelAr: s.labelAr, icon: s.icon, permission: s.permission, end: s.end }]
      : [],
)
