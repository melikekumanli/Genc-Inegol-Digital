import { Link } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import type { StudentAppliedProjectView } from '../../services/profileExperience'
import { ParticipationStatusBadge } from './ParticipationStatusBadge'

export function StudentApplicationPipelineCard({ row }: { row: StudentAppliedProjectView }) {
  const { project, businessName, application, assignment } = row
  return (
    <article className="rounded-2xl border border-slate-200 bg-slate-50/40 p-5 ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <ParticipationStatusBadge applicationStatus={application.status} assignment={assignment} />
        <span className="text-xs text-slate-500">
          AI uyumu: <strong className="text-slate-800">%{application.aiScore}</strong>
        </span>
      </div>
      <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
        <Link to={`/projects/${project.id}`} className="hover:text-teal-800">
          {project.title}
        </Link>
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
        <Building2 className="h-4 w-4 text-slate-400" aria-hidden />
        <Link to={`/profile/business/${project.businessUserId}`} className="hover:text-teal-800">
          {businessName}
        </Link>
      </p>
      <p className="mt-2 text-xs text-slate-500">
        Başvuru: {new Date(application.createdAt).toLocaleDateString('tr-TR')}
      </p>
    </article>
  )
}
