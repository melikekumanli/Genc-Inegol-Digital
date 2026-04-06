import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User, UserRole } from '../types'
import { getCurrentUser, loginUser, logoutUser } from '../services/auth'
import { getUserByEmail, getUsers } from '../services/users'

type AuthContextValue = {
  user: User | null
  refresh: () => void
  loginWithEmail: (email: string, password: string) => { ok: true; user: User } | { ok: false; error: string }
  logout: () => void
  demoLogin: (role: UserRole) => User | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getCurrentUser())

  const refresh = useCallback(() => {
    setUser(getCurrentUser())
  }, [])

  const loginWithEmail = useCallback(
    (email: string, password: string): { ok: true; user: User } | { ok: false; error: string } => {
      const u = getUserByEmail(email)
      if (!u) return { ok: false, error: 'Bu e-posta ile kayıt bulunamadı.' }
      if (u.password !== password) return { ok: false, error: 'Şifre hatalı.' }
      loginUser(u)
      setUser(u)
      return { ok: true, user: u }
    },
    [],
  )

  const logout = useCallback(() => {
    logoutUser()
    setUser(null)
  }, [])

  const demoLogin = useCallback((role: UserRole): User | null => {
    const u = getUsers().find((x) => x.role === role)
    if (!u) return null
    loginUser(u)
    setUser(u)
    return u
  }, [])

  const value = useMemo(
    () => ({
      user,
      refresh,
      loginWithEmail,
      logout,
      demoLogin,
    }),
    [user, refresh, loginWithEmail, logout, demoLogin],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth AuthProvider dışında kullanılamaz')
  return ctx
}
