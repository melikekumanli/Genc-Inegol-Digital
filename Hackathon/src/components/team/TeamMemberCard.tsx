import { Link } from 'react-router-dom'
import { ExternalLink, Sparkles } from 'lucide-react'
import type { ProjectTeamMember } from '../../types'
import type { StudentProfile } from '../../types'
import { skillLevelLabel } from '../../utils/labels'
export function TeamMemberCard({
  member,
  studentName,
  profile,
}: {
  member: ProjectTeamMember
  studentName: string
  profile?: StudentProfile
}) {
  const statusLabel =
    member.status === 'completed' ? 'Tamamladı' : member.status === 'active' ? 'Aktif' : 'Atandı'
  const tone =
    member.status === 'completed'
      ? 'border-emerald-200 bg-emerald-50/40'
      : member.status === 'active'
        ? 'border-teal-200 bg-white'
        : 'border-slate-200 bg-slate-50/60'

  return (
    <article className={`rounded-2xl border p-4 shadow-sm ring-1 ring-black/5 ${tone}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">{member.role}</p>
          <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
            <Link to={`/profile/student/${member.studentUserId}`} className="hover:text-teal-800">
              {studentName}
            </Link>
          </h3>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
            member.status === 'completed'
              ? 'bg-emerald-100 text-emerald-900'
              : member.status === 'active'
                ? 'bg-teal-100 text-teal-900'
                : 'bg-slate-100 text-slate-700'
          }`}
        >
          {statusLabel}
        </span>
      </div>
      {profile && profile.skills.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
            <Sparkles className="h-3 w-3" aria-hidden />
            Yetkinlikler
          </p>
          <ul className="mt-1 flex flex-wrap gap-1">
            {profile.skills.slice(0, 6).map((s) => (
              <li
                key={s.name}
                className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-800 ring-1 ring-slate-200"
              >
                {s.name} · {skillLevelLabel[s.level]}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link
        to={`/profile/student/${member.studentUserId}`}
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
      >
        Profili aç
        <ExternalLink className="h-3.5 w-3.5" />
      </Link>
    </article>
  )
}
