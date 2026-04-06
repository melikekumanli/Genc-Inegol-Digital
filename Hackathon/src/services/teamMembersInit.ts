import type { ProjectTeamMember } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'
import { getProjectAssignments } from './projectAssignments'
import { getProjectTeamMembers, saveProjectTeamMembers } from './projectTeamMembers'

/** Mevcut atamalardan ekip üyesi kayıtlarını bir kez türetir (eski kurulumlar için) */
export function ensureTeamMembersBackfill(): void {
  if (readJson<boolean>(STORAGE.TEAM_MEMBERS_BACKFILL, false)) return
  const existing = getProjectTeamMembers()
  if (existing.length > 0) {
    writeJson(STORAGE.TEAM_MEMBERS_BACKFILL, true)
    return
  }
  const list: ProjectTeamMember[] = []
  for (const a of getProjectAssignments()) {
    list.push({
      id: `ptm-backfill-${a.id}`,
      projectId: a.projectId,
      studentUserId: a.studentUserId,
      role: a.roleLabel,
      status: a.status,
      joinedAt: a.assignedAt,
      completedAt: a.completedAt,
    })
  }
  saveProjectTeamMembers(list)
  writeJson(STORAGE.TEAM_MEMBERS_BACKFILL, true)
}
