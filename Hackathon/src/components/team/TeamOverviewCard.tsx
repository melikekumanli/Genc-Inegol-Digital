import type { Project } from '../../types'
import { expandTeamSlots, totalRequiredTeamMembers } from '../../utils/teamProject'
import { getTeamMembersByProject } from '../../services/projectTeamMembers'
import { TeamStatusBadge } from './TeamStatusBadge'

export function TeamOverviewCard({ project }: { project: Project }) {
  const slots = expandTeamSlots(project)
  const total = totalRequiredTeamMembers(project)
  const members = getTeamMembersByProject(project.id)
  const filled = members.filter((m) => m.status === 'active' || m.status === 'assigned' || m.status === 'completed')
    .length
  const complete = total > 1 && filled >= total

  const filledByRole = (role: string) =>
    members.filter((m) => m.role === role && (m.status === 'active' || m.status === 'assigned' || m.status === 'completed'))
      .length

  const roleGroups = new Map<string, number>()
  for (const s of slots) {
    roleGroups.set(s.role, (roleGroups.get(s.role) ?? 0) + 1)
  }

  return (
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-teal-50/40 p-5 shadow-sm ring-1 ring-indigo-100/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-indigo-800">Ekip durumu</p>
          <p className="mt-1 font-display text-xl font-bold text-slate-900">Proje ekibi</p>
        </div>
        <TeamStatusBadge filled={Math.min(filled, total)} total={total} complete={complete} />
      </div>
      <div className="mt-4 space-y-3">
        {[...roleGroups.entries()].map(([role, need]) => {
          const got = filledByRole(role)
          const pct = need > 0 ? Math.min(100, Math.round((got / need) * 100)) : 0
          return (
            <div key={role}>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{role}</span>
                <span className={got >= need ? 'text-emerald-700' : 'text-amber-700'}>
                  {got}/{need} dolu
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-500 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
