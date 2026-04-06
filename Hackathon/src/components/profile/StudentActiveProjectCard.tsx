import { Link } from 'react-router-dom'
import { Building2, Calendar, ExternalLink } from 'lucide-react'
import type { StudentActiveProjectView } from '../../services/profileExperience'
import { availabilityLabel, workSiteLabel } from '../../utils/labels'

export function StudentActiveProjectCard({ row }: { row: StudentActiveProjectView }) {
  const { project, businessName, assignment } = row
  return (
    <article className="flex flex-col rounded-2xl border border-teal-200/80 bg-white p-5 shadow-sm ring-1 ring-teal-100/60 transition hover:shadow-md md:flex-row md:items-start md:justify-between md:gap-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-teal-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            Aktif
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {project.category}
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
          <Link to={`/projects/${project.id}`} className="hover:text-teal-800">
            {project.title}
          </Link>
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <Building2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          <Link to={`/profile/business/${project.businessUserId}`} className="font-medium hover:text-teal-800">
            {businessName}
          </Link>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2">{project.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="rounded-md bg-slate-50 px-2 py-1 font-medium ring-1 ring-slate-100">
            <strong>{assignment.roleLabel}</strong> olarak görev alıyor
          </span>
          <span className="rounded-md bg-slate-50 px-2 py-1 ring-1 ring-slate-100">
            {availabilityLabel[project.workModel]} · {workSiteLabel[project.workSite]}
          </span>
          {assignment.startedAt && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 ring-1 ring-slate-100">
              <Calendar className="h-3.5 w-3.5" aria-hidden />
              Başlangıç: {new Date(assignment.startedAt).toLocaleDateString('tr-TR')}
            </span>
          )}
        </div>
      </div>
      <Link
        to={`/projects/${project.id}`}
        className="mt-4 inline-flex shrink-0 items-center gap-1 self-start text-sm font-semibold text-teal-700 hover:text-teal-900 md:mt-0"
      >
        Projeyi aç
        <ExternalLink className="h-4 w-4" aria-hidden />
      </Link>
    </article>
  )
}
