import type { ReactNode } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/auth/ProtectedRoute'
import type { Permission } from '@/auth/rbac'
import { AppLayout } from '@/app/AppLayout'
import Login from '@/pages/Login'
import Dashboard from '@/pages/Dashboard'
import Members from '@/pages/Members'
import MemberProfile from '@/pages/MemberProfile'
import Plans from '@/pages/Plans'
import CheckIn from '@/pages/CheckIn'
import Invoices from '@/pages/billing/Invoices'
import CardPayments from '@/pages/billing/CardPayments'
import CardTopUp from '@/pages/billing/CardTopUp'
import TicketReports from '@/pages/billing/TicketReports'
import Expenses from '@/pages/Expenses'
import Employees from '@/pages/Employees'
import Reports from '@/pages/Reports'
import Settings from '@/pages/Settings'

function Guarded({ permission, children }: { permission: Permission; children: ReactNode }) {
  return <ProtectedRoute permission={permission}>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />

        {/* Members + status views */}
        <Route path="members" element={<Members />} />
        <Route path="members/active" element={<Members initialFilter="active" />} />
        <Route path="members/paused" element={<Members initialFilter="paused" />} />
        <Route path="members/expired" element={<Members initialFilter="expired" />} />
        <Route path="members/archive" element={<Members initialFilter="archive" />} />
        <Route path="members/:id" element={<MemberProfile />} />

        <Route path="plans" element={<Guarded permission="plans"><Plans /></Guarded>} />
        <Route path="checkin" element={<CheckIn />} />

        {/* Tickets & billing */}
        <Route path="billing/invoices" element={<Guarded permission="billing"><Invoices /></Guarded>} />
        <Route path="billing/card-payments" element={<Guarded permission="billing"><CardPayments /></Guarded>} />
        <Route path="billing/topup" element={<Guarded permission="billing"><CardTopUp /></Guarded>} />
        <Route path="billing/reports" element={<Guarded permission="billing"><TicketReports /></Guarded>} />

        <Route path="expenses" element={<Guarded permission="expenses"><Expenses /></Guarded>} />
        <Route path="employees" element={<Guarded permission="employees"><Employees /></Guarded>} />
        <Route path="reports" element={<Guarded permission="reports"><Reports /></Guarded>} />
        <Route path="settings" element={<Guarded permission="settings"><Settings /></Guarded>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
