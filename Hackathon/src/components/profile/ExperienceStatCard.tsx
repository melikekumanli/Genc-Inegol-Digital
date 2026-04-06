import type { LucideIcon } from 'lucide-react'

export function ExperienceStatCard({
  icon: Icon,
  value,
  label,
  sub,
}: {
  icon: LucideIcon
  value: string | number
  label: string
  sub?: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          {sub && <p className="mt-1 text-xs text-slate-600">{sub}</p>}
        </div>
      </div>
    </div>
  )
}
