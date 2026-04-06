import { Link } from 'react-router-dom'
import { Calendar, Users } from 'lucide-react'
import { TimelineStatusBadge } from '../TimelineStatusBadge'
import type { BusinessActiveProjectView, BusinessCompletedProjectView } from '../../services/profileExperience'
import { availabilityLabel, workSiteLabel } from '../../utils/labels'

export function BusinessActiveShowcaseCard({ row }: { row: BusinessActiveProjectView }) {
  const { project, students } = row
  return (
    <article className="rounded-2xl border border-teal-200/70 bg-white p-5 shadow-sm ring-1 ring-teal-100/50">
      <div className="flex flex-wrap items-center gap-2">
        <TimelineStatusBadge status={project.status} />
        <span className="text-xs font-medium text-slate-600">{project.category}</span>
      </div>
      <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
        <Link to={`/projects/${project.id}`} className="hover:text-teal-800">
          {project.title}
        </Link>
      </h3>
      <p className="mt-2 text-sm text-slate-600 line-clamp-2">{project.summary}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
        <span className="rounded-md bg-slate-50 px-2 py-1 ring-1 ring-slate-100">
          {availabilityLabel[project.workModel]} · {workSiteLabel[project.workSite]}
        </span>
        {project.startedAt && (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 ring-1 ring-slate-100">
            <Calendar className="h-3.5 w-3.5" aria-hidden />
            {new Date(project.startedAt).toLocaleDateString('tr-TR')}
          </span>
        )}
      </div>
      {students.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase text-slate-500">
            <Users className="h-3.5 w-3.5" aria-hidden />
            Çalışan öğrenciler
          </p>
          <ul className="mt-2 space-y-1">
            {students.map(({ user }) => (
              <li key={user.id}>
                <Link to={`/profile/student/${user.id}`} className="text-sm font-medium text-teal-800 hover:underline">
                  {user.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}

export function BusinessCompletedShowcaseCard({ row }: { row: BusinessCompletedProjectView }) {
  const { project, students } = row
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
          Tamamlandı
        </span>
        <span className="text-xs text-slate-600">{project.category}</span>
      </div>
      <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
        <Link to={`/projects/${project.id}`} className="hover:text-teal-800">
          {project.title}
        </Link>
      </h3>
      {project.completedAt && (
        <p className="mt-1 text-xs text-slate-500">
          Kapanış: {new Date(project.completedAt).toLocaleDateString('tr-TR')}
        </p>
      )}
      <p className="mt-3 text-sm text-slate-600">{project.projectOutcomeSummary || project.summary}</p>
      <div className="mt-4 border-t border-slate-100 pt-3">
        <p className="text-xs font-semibold uppercase text-slate-500">
          {students.length > 1 ? 'Tamamlayan ekip' : 'Tamamlayan öğrenci'}
        </p>
        {students.length > 1 && (
          <p className="mt-1 text-xs text-slate-600">
            Bu proje şu ekip tarafından tamamlandı:
          </p>
        )}
        <ul className="mt-2 space-y-2">
          {students.map(({ user, assignment }) => (
            <li key={user.id} className="flex flex-wrap items-baseline justify-between gap-2">
              <Link to={`/profile/student/${user.id}`} className="text-sm font-semibold text-teal-800 hover:underline">
                {user.name}
              </Link>
              <span className="text-xs text-slate-500">{assignment.roleLabel}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
