import { Link } from 'react-router-dom'
import { Building2, CheckCircle2 } from 'lucide-react'
import type { StudentCompletedProjectView } from '../../services/profileExperience'

export function StudentCompletedProjectCard({ row }: { row: StudentCompletedProjectView }) {
  const { project, businessName, assignment } = row
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          Tamamlandı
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
        <Building2 className="h-4 w-4 text-slate-400" aria-hidden />
        <Link to={`/profile/business/${project.businessUserId}`} className="font-medium hover:text-teal-800">
          {businessName}
        </Link>
      </p>
      <p className="mt-2 text-xs font-medium text-slate-500">Rol: {assignment.roleLabel}</p>
      {assignment.completedAt && (
        <p className="mt-1 text-xs text-slate-500">
          Tamamlanma: {new Date(assignment.completedAt).toLocaleDateString('tr-TR')}
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        {project.projectOutcomeSummary || project.summary}
      </p>
    </article>
  )
}
