import type { ApplicationStatus, ProjectStatus } from '../types'
import { applicationStatusLabel, projectStatusLabel } from '../utils/labels'
import { CheckCircle2, Clock, FileEdit, XCircle, CircleDot } from 'lucide-react'

const styles: Record<
  ProjectStatus,
  { className: string; icon: typeof Clock }
> = {
  draft: {
    className: 'bg-slate-100 text-slate-700 ring-slate-200',
    icon: FileEdit,
  },
  pending: {
    className: 'bg-amber-50 text-amber-900 ring-amber-100',
    icon: Clock,
  },
  active: {
    className: 'bg-teal-50 text-teal-900 ring-teal-100',
    icon: CircleDot,
  },
  completed: {
    className: 'bg-emerald-50 text-emerald-900 ring-emerald-100',
    icon: CheckCircle2,
  },
  rejected: {
    className: 'bg-red-50 text-red-800 ring-red-100',
    icon: XCircle,
  },
}

export function TimelineStatusBadge({ status }: { status: ProjectStatus }) {
  const cfg = styles[status]
  const Icon = cfg.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {projectStatusLabel[status]}
    </span>
  )
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const map: Record<ApplicationStatus, string> = {
    awaiting_university: 'bg-amber-50 text-amber-900 ring-amber-100',
    university_rejected: 'bg-red-50 text-red-800 ring-red-100',
    awaiting_business: 'bg-indigo-50 text-indigo-900 ring-indigo-100',
    reviewing: 'bg-sky-50 text-sky-900 ring-sky-100',
    approved: 'bg-emerald-50 text-emerald-900 ring-emerald-100',
    rejected: 'bg-red-50 text-red-800 ring-red-100',
  }
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${map[status]}`}
    >
      {applicationStatusLabel[status]}
    </span>
  )
}
