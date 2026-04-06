import type { ApplicationStatus, ProjectAssignment } from '../../types'
import { participationUiFromApplicationAndAssignment } from '../../utils/experienceLabels'

const toneClass: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-800 ring-slate-200',
  amber: 'bg-amber-50 text-amber-900 ring-amber-200',
  teal: 'bg-teal-50 text-teal-900 ring-teal-200',
  emerald: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
  red: 'bg-red-50 text-red-900 ring-red-200',
  indigo: 'bg-indigo-50 text-indigo-900 ring-indigo-200',
}

export function ParticipationStatusBadge({
  applicationStatus,
  assignment,
}: {
  applicationStatus: ApplicationStatus
  assignment: ProjectAssignment | undefined
}) {
  const { label, tone } = participationUiFromApplicationAndAssignment(applicationStatus, assignment)
  return (
    <span
      className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-semibold ring-1 ${toneClass[tone]}`}
    >
      {label}
    </span>
  )
}
