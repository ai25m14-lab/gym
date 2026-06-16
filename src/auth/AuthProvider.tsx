import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Branch } from '@/domain/types'
import { api, type Session } from '@/lib/api'
import { can as roleCan, type Permission } from './rbac'

interface AuthContextValue {
  session: Session | null
  loading: boolean
  branches: Branch[]
  selectedBranchId: string | 'all'
  setSelectedBranchId: (id: string | 'all') => void
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  can: (permission: Permission) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [branches, setBranches] = useState<Branch[]>([])
  const [selectedBranchId, setSelectedBranchId] = useState<string | 'all'>('all')

  const loadBranches = async (s: Session | null) => {
    if (!s) {
      setBranches([])
      return
    }
    const list = await api.listBranches()
    setBranches(list)
    setSelectedBranchId(s.user.branchId ?? 'all')
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const s = await api.getSession()
        if (!active) return
        setSession(s)
        await loadBranches(s)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      branches,
      selectedBranchId,
      setSelectedBranchId,
      signIn: async (email, password) => {
        const s = await api.signIn(email, password)
        setSession(s)
        await loadBranches(s)
      },
      signOut: async () => {
        await api.signOut()
        setSession(null)
        setBranches([])
      },
      can: (permission) => (session ? roleCan(session.user.role, permission) : false),
    }),
    [session, loading, branches, selectedBranchId],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
