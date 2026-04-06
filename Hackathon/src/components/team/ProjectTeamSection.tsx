import type { Project, ProjectAssignment, ProjectTeamMember } from '../../types'
import { getAssignmentsByProject } from '../../services/projectAssignments'
import { getTeamMembersByProject } from '../../services/projectTeamMembers'
import { getUserById } from '../../services/users'
import { getStudentProfileByUserId } from '../../services/studentProfiles'
import { isTeamProject } from '../../utils/teamProject'
import { TeamOverviewCard } from './TeamOverviewCard'
import { TeamMemberCard } from './TeamMemberCard'

function fromAssignment(a: ProjectAssignment): ProjectTeamMember {
  return {
    id: `legacy-${a.id}`,
    projectId: a.projectId,
    studentUserId: a.studentUserId,
    role: a.roleLabel,
    status: a.status,
    joinedAt: a.assignedAt,
    completedAt: a.completedAt,
  }
}

export function ProjectTeamSection({ project }: { project: Project }) {
  let members = getTeamMembersByProject(project.id)
  if (members.length === 0) {
    const asg = getAssignmentsByProject(project.id).filter(
      (a) => a.status === 'active' || a.status === 'assigned' || a.status === 'completed',
    )
    members = asg.map(fromAssignment)
  }

  const showOverview = isTeamProject(project) || members.length > 0

  return (
    <div className="space-y-5">
      {showOverview && <TeamOverviewCard project={project} />}
      {members.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-6 text-center text-sm text-slate-600">
          Henüz bu projeye atanmış ekip üyesi yok. Başvurular onaylandıkça burada görünecek.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {members.map((m) => {
            const u = getUserById(m.studentUserId)
            const sp = getStudentProfileByUserId(m.studentUserId)
            return (
              <TeamMemberCard
                key={m.id}
                member={m}
                studentName={u?.name ?? 'Öğrenci'}
                profile={sp}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
