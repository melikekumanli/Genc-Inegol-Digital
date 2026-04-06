import { Link } from 'react-router-dom'
import type { Project } from '../types'
import { TimelineStatusBadge } from './TimelineStatusBadge'
import {
  availabilityLabel,
  projectDifficultyLabel,
  skillLevelLabel,
  workSiteLabel,
} from '../utils/labels'
import { ArrowUpRight, Building2, Clock } from 'lucide-react'
import { getBusinessProfileByUserId } from '../services/businessProfiles'
import { getTeamMembersByProject } from '../services/projectTeamMembers'
import { totalRequiredTeamMembers } from '../utils/teamProject'
import { PublicRatingDisplay } from './PublicRatingDisplay'
import { formatBudget } from '../utils/projectBudget'

export function ProjectCard({
  project,
  matchPercent,
  matchLabel,
}: {
  project: Project
  matchPercent?: number
  matchLabel?: string
}) {
  const biz = getBusinessProfileByUserId(project.businessUserId)
  const need = totalRequiredTeamMembers(project)
  const have = getTeamMembersByProject(project.id).filter(
    (m) => m.status === 'active' || m.status === 'assigned' || m.status === 'completed',
  ).length

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <TimelineStatusBadge status={project.status} />
          <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 group-hover:text-teal-800">
            {project.title}
          </h3>
        </div>
        {matchPercent != null && (
          <span className="shrink-0 rounded-xl bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-100">
            %{matchPercent}
            {matchLabel ? ` · ${matchLabel}` : ''}
          </span>
        )}
      </div>

      <p className="mt-2 line-clamp-2 text-sm leading-snug text-slate-600">
        {project.summary || project.description}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {project.category}
        </span>
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {availabilityLabel[project.workModel]}
        </span>
        <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-900">
          {workSiteLabel[project.workSite]}
        </span>
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          Seviye: {skillLevelLabel[project.expectedLevel]}
        </span>
        <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
          Zorluk: {projectDifficultyLabel[project.difficulty]}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <Link
          to={`/profile/business/${project.businessUserId}`}
          className="font-medium text-slate-600 hover:text-teal-800 hover:underline"
        >
          {biz?.companyName ?? 'İşletme'}
        </Link>
        <PublicRatingDisplay userId={project.businessUserId} variant="business" compact />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <Clock className="h-3.5 w-3.5" aria-hidden />
        {project.duration}
        <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-semibold text-slate-800">
          {formatBudget(project)}
        </span>
      </div>
      {need > 1 && (
        <div className="mt-2 rounded-lg bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-violet-900 ring-1 ring-violet-100">
          Ekip: {have} / {need} kişi
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {project.tags.slice(0, 4).map((t) => (
          <span key={t} className="rounded-full bg-teal-50/80 px-2 py-0.5 text-[11px] font-medium text-teal-900">
            {t}
          </span>
        ))}
      </div>

      <Link
        to={`/projects/${project.id}`}
        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
      >
        Detayları gör
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </Link>
    </article>
  )
}
