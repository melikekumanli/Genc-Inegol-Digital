import type { LucideIcon } from 'lucide-react'

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'default',
}: {
  icon: LucideIcon
  label: string
  value: string | number
  hint?: string
  tone?: 'default' | 'accent' | 'warn'
}) {
  const ring =
    tone === 'accent'
      ? 'ring-teal-100 bg-teal-50/50'
      : tone === 'warn'
        ? 'ring-amber-100 bg-amber-50/40'
        : 'ring-slate-100 bg-white'

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 p-5 shadow-sm ring-1 ${ring} transition-shadow hover:shadow-md`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">{value}</p>
          {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
        </div>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
    </div>
  )
}
