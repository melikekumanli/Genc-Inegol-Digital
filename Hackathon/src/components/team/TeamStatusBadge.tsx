import { Users } from 'lucide-react'

export function TeamStatusBadge({
  filled,
  total,
  complete,
}: {
  filled: number
  total: number
  complete?: boolean
}) {
  if (complete) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
        <Users className="h-3.5 w-3.5" aria-hidden />
        Ekip tamamlandı
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-900 ring-1 ring-indigo-100">
      <Users className="h-3.5 w-3.5" aria-hidden />
      {filled} / {total} pozisyon dolu
    </span>
  )
}
