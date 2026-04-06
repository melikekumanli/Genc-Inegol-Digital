import { Link } from 'react-router-dom'
import type { Application } from '../types'
import { ApplicationStatusBadge } from './TimelineStatusBadge'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { getProjectById } from '../services/projects'
import { getUserById } from '../services/users'
import { FileText } from 'lucide-react'
import { PublicRatingDisplay } from './PublicRatingDisplay'

export function ApplicationCard({ app }: { app: Application }) {
  const project = getProjectById(app.projectId)
  const student = getUserById(app.studentUserId)
  const biz = project ? getBusinessProfileByUserId(project.businessUserId) : undefined

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">Başvuru</p>
          <p className="font-display text-lg font-semibold text-slate-900">
            {project?.title ?? 'Proje'}
          </p>
          <p className="text-sm text-slate-600">{student?.name ?? 'Öğrenci'}</p>
          {project && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <Link
                to={`/profile/business/${project.businessUserId}`}
                className="font-semibold text-teal-700 hover:underline"
              >
                İşletme: {biz?.companyName ?? 'Profil'}
              </Link>
              <PublicRatingDisplay userId={project.businessUserId} variant="business" compact />
            </p>
          )}
        </div>
        <ApplicationStatusBadge status={app.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-xl bg-slate-900 px-3 py-1 text-sm font-bold text-white">
          AI %{app.aiScore}
        </span>
        <span className="text-sm font-medium text-teal-800">{app.aiLabel}</span>
      </div>

      <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        <p className="line-clamp-3">{app.coverNote}</p>
      </div>

      {app.aiReasons.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-slate-600">
          {app.aiReasons.slice(0, 3).map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
