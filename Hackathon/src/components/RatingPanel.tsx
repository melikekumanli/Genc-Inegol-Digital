import { useState } from 'react'
import type { Rating } from '../types'
import { getRating, upsertRating } from '../services/ratings'
import { Star } from 'lucide-react'

export function RatingPanel({
  fromUserId,
  toUserId,
  projectId,
  title,
  onSaved,
}: {
  fromUserId: string
  toUserId: string
  projectId: string
  title: string
  onSaved?: () => void
}) {
  const existing = getRating(fromUserId, toUserId, projectId)
  const [score, setScore] = useState(existing?.score ?? 5)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [saved, setSaved] = useState(false)

  function save(e: React.FormEvent) {
    e.preventDefault()
    const entry: Rating = {
      id: existing?.id ?? `rating-${Date.now()}`,
      fromUserId,
      toUserId,
      projectId,
      score,
      comment: comment.trim(),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    upsertRating(entry)
    setSaved(true)
    onSaved?.()
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <form
      onSubmit={save}
      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm"
    >
      <p className="font-semibold text-slate-800">{title}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setScore(n)}
            className={`rounded-lg p-1 ${score >= n ? 'text-amber-500' : 'text-slate-300'}`}
            aria-label={`${n} yıldız`}
          >
            <Star className={`h-6 w-6 ${score >= n ? 'fill-current' : ''}`} />
          </button>
        ))}
        <span className="ml-2 text-slate-600">{score}/5</span>
      </div>
      <textarea
        rows={2}
        placeholder="Kısa yorum (isteğe bağlı)"
        className="mt-2 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button
        type="submit"
        className="mt-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
      >
        {existing ? 'Puanı güncelle' : 'Puanı kaydet'}
      </button>
      {saved && <p className="mt-1 text-xs font-medium text-teal-700">Kaydedildi.</p>}
    </form>
  )
}
