import { Link } from 'react-router-dom'
import { GraduationCap, ExternalLink } from 'lucide-react'
import type { CollaboratedStudentView } from '../../services/profileExperience'
import { skillLevelLabel } from '../../utils/labels'
import { PublicRatingDisplay } from '../PublicRatingDisplay'

export function StudentMiniCard({ row }: { row: CollaboratedStudentView }) {
  const { user, profile, completedWithBusiness, activeWithBusiness, topSkills } = row
  const statusLabel =
    activeWithBusiness > 0
      ? 'Aktif görev'
      : completedWithBusiness > 0
        ? 'Son teslimler tamam'
        : 'İş birliği kaydı'

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">
            <Link to={`/profile/student/${user.id}`} className="hover:text-teal-800">
              {user.name}
            </Link>
          </h3>
          {profile && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden />
              {profile.department}
            </p>
          )}
          <div className="mt-1.5">
            <PublicRatingDisplay userId={user.id} variant="student" compact />
          </div>
        </div>
        <Link
          to={`/profile/student/${user.id}`}
          className="shrink-0 text-teal-700 hover:text-teal-900"
          aria-label="Profil"
        >
          <ExternalLink className="h-4 w-4" />
        </Link>
      </div>
      <p className="mt-2 text-xs font-medium text-slate-500">{statusLabel}</p>
      <p className="mt-1 text-xs text-slate-600">
        Tamamlanan (bu işletme): <strong>{completedWithBusiness}</strong> · Aktif / atanmış:{' '}
        <strong>{activeWithBusiness}</strong>
      </p>
      {topSkills.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {topSkills.map((name) => {
            const sk = profile?.skills.find((s) => s.name === name)
            return (
              <li
                key={name}
                className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-900"
              >
                {name}
                {sk ? ` · ${skillLevelLabel[sk.level]}` : ''}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}
