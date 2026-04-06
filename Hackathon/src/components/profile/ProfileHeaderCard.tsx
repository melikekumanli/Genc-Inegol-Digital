import type { ReactNode } from 'react'

export function ProfileHeaderCard({
  title,
  subtitle,
  belowSubtitle,
  badge,
  children,
}: {
  title: string
  subtitle?: string
  /** Örn. herkese açık puan özeti */
  belowSubtitle?: ReactNode
  badge?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-teal-50/30 p-6 shadow-sm ring-1 ring-slate-100 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{subtitle}</p>}
          {belowSubtitle && <div className="mt-4">{belowSubtitle}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}
