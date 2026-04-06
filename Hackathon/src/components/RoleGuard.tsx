import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { UserRole } from '../types'
import { useAuth } from '../hooks/AuthContext'

export function RoleGuard({
  allow,
  children,
}: {
  allow: UserRole | UserRole[]
  children: ReactNode
}) {
  const { user } = useAuth()
  const roles = Array.isArray(allow) ? allow : [allow]

  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) {
    const fallback =
      user.role === 'student'
        ? '/dashboard/student'
        : user.role === 'business'
          ? '/dashboard/business'
          : user.role === 'university'
            ? '/dashboard/university'
            : '/dashboard/admin'
    return <Navigate to={fallback} replace />
  }

  return <>{children}</>
}
