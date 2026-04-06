import type { ReactNode } from 'react'
import { Mail, User } from 'lucide-react'

export function ProfileSummaryCard({
  title,
  subtitle,
  email,
  badge,
  children,
}: {
  title: string
  subtitle?: string
  email?: string
  badge?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-md">
            <User className="h-7 w-7" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
            {email && (
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                <Mail className="h-4 w-4" aria-hidden />
                {email}
              </p>
            )}
          </div>
        </div>
        {badge}
      </div>
      {children && <div className="mt-6 border-t border-slate-100 pt-6">{children}</div>}
    </div>
  )
}
