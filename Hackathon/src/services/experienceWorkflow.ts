import type { Application } from '../types'
import { updateApplication } from './applications'
import { getProjectById, updateProject } from './projects'
import { isTeamProject } from '../utils/teamProject'
import {
  addProjectTeamMember,
  getTeamMembersByProject,
  updateProjectTeamMember,
} from './projectTeamMembers'
import {
  addProjectAssignment,
  getAssignmentById,
  getAssignmentForProjectStudent,
  getProjectAssignments,
  updateProjectAssignment,
} from './projectAssignments'

/** İşletme başvuruyu onayladığında: atama kaydı + proje başlangıcı (tekil pozisyon projeleri) */
export function onApplicationApproved(app: Application): void {
  const proj = getProjectById(app.projectId)
  if (proj && isTeamProject(proj)) {
    return
  }

  const roleLabel =
    app.appliedRole?.trim() ||
    app.roleLabel?.trim() ||
    proj?.suggestedRoles[0]?.trim() ||
    'Proje katılımcısı'

  updateApplication(app.id, { status: 'approved', roleLabel, isMatched: true })

  const existing = getAssignmentForProjectStudent(app.projectId, app.studentUserId)
  if (existing) {
    if (existing.status === 'assigned') {
      const now = new Date().toISOString()
      updateProjectAssignment(existing.id, { status: 'active', startedAt: now })
    }
    return
  }
  const now = new Date().toISOString()
  addProjectAssignment({
    id: `asg-${Date.now()}`,
    projectId: app.projectId,
    studentUserId: app.studentUserId,
    roleLabel,
    status: 'active',
    assignedAt: now,
    startedAt: now,
  })
  if (!getTeamMembersByProject(app.projectId).some((m) => m.studentUserId === app.studentUserId)) {
    addProjectTeamMember({
      id: `ptm-${app.projectId}-${app.studentUserId}-${Date.now()}`,
      projectId: app.projectId,
      studentUserId: app.studentUserId,
      role: roleLabel,
      status: 'active',
      joinedAt: now,
    })
  }
  if (proj && !proj.startedAt) {
    updateProject(proj.id, { startedAt: now })
  }
}

/** Atamayı tamamlandı işaretle; ekip tamamı bitince projeyi tamamlandı yap */
export function completeAssignmentForBusiness(assignmentId: string, outcomeSummary?: string): void {
  const asg = getAssignmentById(assignmentId)
  if (!asg) return
  const now = new Date().toISOString()
  updateProjectAssignment(assignmentId, { status: 'completed', completedAt: now })

  const member = getTeamMembersByProject(asg.projectId).find(
    (m) => m.studentUserId === asg.studentUserId,
  )
  if (member) {
    updateProjectTeamMember(member.id, { status: 'completed', completedAt: now })
  }

  const assignments = getProjectAssignments().filter((a) => a.projectId === asg.projectId)
  const allDone = assignments.length > 0 && assignments.every((a) => a.status === 'completed')
  if (!allDone) return

  const summary =
    outcomeSummary?.trim() ||
    'Proje teslimi işletme tarafından onaylandı; çıktılar ve dokümantasyon devredildi.'
  updateProject(asg.projectId, {
    status: 'completed',
    completedAt: now,
    projectOutcomeSummary: summary,
  })
}
