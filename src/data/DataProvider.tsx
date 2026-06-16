import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  ActivityLog,
  AttendanceRecord,
  CheckIn,
  Employee,
  Expense,
  GymSettings,
  Invoice,
  Member,
  Plan,
  StaffUser,
  Subscription,
} from '@/domain/types'
import { api } from '@/lib/api'

export interface DataState {
  members: Member[]
  plans: Plan[]
  subscriptions: Subscription[]
  checkIns: CheckIn[]
  staff: StaffUser[]
  expenses: Expense[]
  invoices: Invoice[]
  employees: Employee[]
  attendance: AttendanceRecord[]
  activity: ActivityLog[]
  settings: GymSettings | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const DataContext = createContext<DataState | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Member[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [checkIns, setCheckIns] = useState<CheckIn[]>([])
  const [staff, setStaff] = useState<StaffUser[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [activity, setActivity] = useState<ActivityLog[]>([])
  const [settings, setSettings] = useState<GymSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const firstLoad = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const [m, p, s, c, st, ex, inv, emp, att, act, set] = await Promise.all([
        api.listMembers(),
        api.listPlans(),
        api.listSubscriptions(),
        api.listCheckIns(),
        api.listStaff(),
        api.listExpenses(),
        api.listInvoices(),
        api.listEmployees(),
        api.listAttendance(),
        api.listActivity(),
        api.getSettings(),
      ])
      setMembers(m)
      setPlans(p)
      setSubscriptions(s)
      setCheckIns(c)
      setStaff(st)
      setExpenses(ex)
      setInvoices(inv)
      setEmployees(emp)
      setAttendance(att)
      setActivity(act)
      setSettings(set)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data')
    } finally {
      if (firstLoad.current) {
        setLoading(false)
        firstLoad.current = false
      }
    }
  }, [])

  useEffect(() => {
    refresh()
    const unsub = api.onChange(refresh)
    return unsub
  }, [refresh])

  return (
    <DataContext.Provider
      value={{
        members,
        plans,
        subscriptions,
        checkIns,
        staff,
        expenses,
        invoices,
        employees,
        attendance,
        activity,
        settings,
        loading,
        error,
        refresh,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
