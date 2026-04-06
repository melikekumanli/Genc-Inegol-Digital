import type { MatchResult } from '../types'
import { BrainCircuit, CheckCircle2, ListChecks, MinusCircle, XCircle } from 'lucide-react'

function scoreTone(score: number): { badge: string; ring: string; accent: string } {
  if (score >= 80)
    return { badge: 'text-emerald-800', ring: 'ring-emerald-100', accent: 'rgb(16 185 129)' }
  if (score >= 65)
    return { badge: 'text-teal-900', ring: 'ring-teal-100', accent: 'rgb(13 148 136)' }
  if (score >= 45)
    return { badge: 'text-amber-900', ring: 'ring-amber-100', accent: 'rgb(251 191 36)' }
  return { badge: 'text-slate-800', ring: 'ring-slate-200', accent: 'rgb(148 163 184)' }
}

export function MatchScoreCard({
  match,
  compact,
  title = 'AI uyum skoru',
}: {
  match: MatchResult
  compact?: boolean
  title?: string
}) {
  const tone = scoreTone(match.score)
  const ins = match.insights

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm ring-1 ${tone.ring}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-md">
            <BrainCircuit className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
            <p className={`font-display text-2xl font-bold tabular-nums ${tone.badge}`}>{match.score}%</p>
            <p className="text-sm font-semibold text-slate-800">{match.label}</p>
          </div>
        </div>
        {!compact && (
          <div
            className="relative h-20 w-20 shrink-0 rounded-full p-1 shadow-inner ring-1 ring-slate-100"
            style={{
              background: `conic-gradient(${tone.accent} ${match.score * 3.6}deg, rgb(241 245 249) 0deg)`,
            }}
          >
            <div className="flex h-full w-full items-center justify-center rounded-full bg-white">
              <span className="font-display text-sm font-bold text-slate-800">{match.score}%</span>
            </div>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-600">{match.summary}</p>

      {(ins.strengths.length > 0 || ins.partial.length > 0 || ins.gaps.length > 0) && (
        <div
          className={`space-y-3 border-slate-100 pt-4 ${compact ? 'mt-3 border-t' : 'mt-4 border-t'}`}
        >
          {ins.strengths.length > 0 && (
            <div>
              <p
                className={`flex items-center gap-1.5 font-bold uppercase tracking-wide text-emerald-800 ${compact ? 'text-[10px]' : 'text-xs'}`}
              >
                <CheckCircle2 className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                Uyumlu
              </p>
              <ul
                className={`mt-1.5 space-y-1 text-slate-700 ${compact ? 'text-xs' : 'text-sm'}`}
              >
                {(compact ? ins.strengths.slice(0, 2) : ins.strengths).map((t, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ins.partial.length > 0 && (
            <div>
              <p
                className={`flex items-center gap-1.5 font-bold uppercase tracking-wide text-amber-800 ${compact ? 'text-[10px]' : 'text-xs'}`}
              >
                <MinusCircle className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                Kısmi
              </p>
              <ul
                className={`mt-1.5 space-y-1 text-slate-700 ${compact ? 'text-xs' : 'text-sm'}`}
              >
                {(compact ? ins.partial.slice(0, 2) : ins.partial).map((t, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ins.gaps.length > 0 && (
            <div>
              <p
                className={`flex items-center gap-1.5 font-bold uppercase tracking-wide text-red-800 ${compact ? 'text-[10px]' : 'text-xs'}`}
              >
                <XCircle className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                Eşleşmeyen
              </p>
              <ul
                className={`mt-1.5 space-y-1 text-slate-700 ${compact ? 'text-xs' : 'text-sm'}`}
              >
                {(compact ? ins.gaps.slice(0, 2) : ins.gaps).map((t, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!compact && (
        <div className="mt-4 space-y-2">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <ListChecks className="h-4 w-4" aria-hidden />
            Özet maddeler
          </p>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {match.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!compact && (
        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <div>Beceri: {match.breakdown.skills}</div>
          <div>Deneyim: {match.breakdown.experience}</div>
          <div>İlgi: {match.breakdown.interests}</div>
          <div>Çalışma modeli: {match.breakdown.workModel}</div>
          <div>Çalışma yeri: {match.breakdown.workSite}</div>
          <div>Takvim: {match.breakdown.schedule}</div>
          <div>Proje tipi: {match.breakdown.projectType}</div>
          <div>Portfolyo: {match.breakdown.portfolio}</div>
        </div>
      )}
    </div>
  )
}
