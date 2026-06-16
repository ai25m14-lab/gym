import { useMemo } from 'react'
import { useAuth } from '@/auth/AuthProvider'
import { useData } from './DataProvider'

/**
 * Returns the shared dataset filtered to the currently-selected branch.
 * Records without a branch column (subscriptions, attendance, activity) are
 * scoped through their related member/employee.
 */
export function useScopedData() {
  const { selectedBranchId } = useAuth()
  const data = useData()

  return useMemo(() => {
    if (selectedBranchId === 'all') return data

    const branch = selectedBranchId
    const scopedMembers = data.members.filter((m) => m.branchId === branch)
    const memberIds = new Set(scopedMembers.map((m) => m.id))
    const scopedEmployees = data.employees.filter(
      (e) => e.branchId === branch || e.branchId === null,
    )
    const employeeIds = new Set(scopedEmployees.map((e) => e.id))

    return {
      ...data,
      members: scopedMembers,
      subscriptions: data.subscriptions.filter((s) => memberIds.has(s.memberId)),
      checkIns: data.checkIns.filter((c) => c.branchId === branch),
      staff: data.staff.filter((s) => s.branchId === branch || s.branchId === null),
      expenses: data.expenses.filter((e) => e.branchId === branch || e.branchId === null),
      invoices: data.invoices.filter((i) => i.branchId === branch),
      employees: scopedEmployees,
      attendance: data.attendance.filter((a) => employeeIds.has(a.employeeId)),
      activity: data.activity.filter((a) => !a.memberId || memberIds.has(a.memberId)),
    }
  }, [selectedBranchId, data])
}
