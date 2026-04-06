import { Star } from 'lucide-react'
import { getPublicRatingSummary } from '../services/ratings'

export type PublicRatingVariant = 'student' | 'business'

const CAPTION: Record<PublicRatingVariant, string> = {
  student: 'İşletme değerlendirmeleri',
  business: 'Öğrenci değerlendirmeleri',
}

function StarRow({ value }: { value: number }) {
  const v = Math.max(0, Math.min(5, value))
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {([1, 2, 3, 4, 5] as const).map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 shrink-0 ${v >= n ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
        />
      ))}
    </span>
  )
}

export function PublicRatingDisplay({
  userId,
  variant,
  compact = false,
  className = '',
}: {
  userId: string
  variant: PublicRatingVariant
  compact?: boolean
  className?: string
}) {
  const { average, count } = getPublicRatingSummary(userId)
  const caption = CAPTION[variant]

  if (count === 0) {
    if (compact) {
      return (
        <span className={`text-xs text-slate-400 ${className}`} title={caption}>
          Puan yok
        </span>
      )
    }
    return (
      <div
        className={`inline-flex flex-col gap-1 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-500 ${className}`}
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{caption}</span>
        <span>Henüz değerlendirme yok</span>
      </div>
    )
  }

  const avg = average ?? 0

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium text-amber-900 ${className}`}
        title={`${caption}: ${avg}/5 (${count} değerlendirme)`}
      >
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
        {avg}
        <span className="font-normal text-slate-500">({count})</span>
      </span>
    )
  }

  return (
    <div
      className={`inline-flex flex-col gap-1.5 rounded-xl border border-amber-100/90 bg-gradient-to-br from-amber-50/90 to-white px-4 py-3 shadow-sm shadow-amber-900/5 ring-1 ring-amber-100/60 ${className}`}
    >
      <span className="text-xs font-semibold uppercase tracking-wide text-amber-900/80">{caption}</span>
      <div className="flex flex-wrap items-center gap-2">
        <StarRow value={avg} />
        <span className="font-display text-lg font-bold tabular-nums text-slate-900">{avg}</span>
        <span className="text-sm text-slate-500">/ 5</span>
        <span className="text-sm text-slate-600">· {count} değerlendirme</span>
      </div>
    </div>
  )
}
