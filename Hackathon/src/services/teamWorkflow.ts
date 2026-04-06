import type { Application } from '../types'
import { getApplicationsByProject, updateApplication } from './applications'
import { getProjectById, updateProject } from './projects'
import { addProjectAssignment, getAssignmentForProjectStudent } from './projectAssignments'
import {
  addProjectTeamMember,
  getTeamMembersByProject,
} from './projectTeamMembers'
import { expandTeamSlots, isTeamProject } from '../utils/teamProject'

export type TeamPick = { slotKey: string; applicationId: string }

function getApplicationsMap(projectId: string): Map<string, Application> {
  return new Map(getApplicationsByProject(projectId).map((a) => [a.id, a]))
}

/**
 * Çoklu ekip projelerinde tüm pozisyonlar doldurulunca çağrılır.
 * Kayıtları onaylar, ProjectTeamMember + ProjectAssignment oluşturur, projeyi aktif eder.
 */
export function finalizeProjectTeam(
  projectId: string,
  picks: TeamPick[],
): { ok: true } | { ok: false; error: string } {
  const project = getProjectById(projectId)
  if (!project) return { ok: false, error: 'Proje bulunamadı.' }
  if (!isTeamProject(project)) {
    return { ok: false, error: 'Bu ilan ekip oluşturma akışı için uygun değil (tek pozisyon).' }
  }
  if (getTeamMembersByProject(projectId).length > 0) {
    return { ok: false, error: 'Bu proje için ekip zaten oluşturulmuş.' }
  }

  const slots = expandTeamSlots(project)
  if (picks.length !== slots.length) {
    return { ok: false, error: `Tüm pozisyonlar seçilmeli (${picks.length}/${slots.length}).` }
  }

  const slotByKey = new Map(slots.map((s) => [s.slotKey, s]))
  const apps = getApplicationsMap(projectId)
  const usedStudents = new Set<string>()

  for (const pick of picks) {
    const slot = slotByKey.get(pick.slotKey)
    if (!slot) return { ok: false, error: 'Geçersiz pozisyon anahtarı.' }
    const app = apps.get(pick.applicationId)
    if (!app) return { ok: false, error: 'Başvuru bulunamadı.' }
    if (app.projectId !== projectId) return { ok: false, error: 'Başvuru bu projeye ait değil.' }
    if (usedStudents.has(app.studentUserId)) return { ok: false, error: 'Aynı öğrenci iki pozisyon için seçilemez.' }
    usedStudents.add(app.studentUserId)

    const roleOk =
      app.appliedRole === slot.role ||
      !app.appliedRole ||
      app.appliedSlotKey === slot.slotKey
    if (!roleOk && app.appliedRole && app.appliedRole !== slot.role) {
      return {
        ok: false,
        error: `“${app.appliedRole}” rolüne başvuran aday “${slot.role}” pozisyonuna atanamaz.`,
      }
    }
  }

  const now = new Date().toISOString()
  let i = 0
  for (const pick of picks) {
    const slot = slotByKey.get(pick.slotKey)!
    const app = apps.get(pick.applicationId)!
    updateApplication(app.id, {
      status: 'approved',
      roleLabel: slot.role,
      appliedRole: slot.role,
      appliedSlotKey: slot.slotKey,
      isMatched: true,
    })
    addProjectTeamMember({
      id: `ptm-${projectId}-${Date.now()}-${i}`,
      projectId,
      studentUserId: app.studentUserId,
      role: slot.role,
      status: 'active',
      joinedAt: now,
    })
    if (!getAssignmentForProjectStudent(projectId, app.studentUserId)) {
      addProjectAssignment({
        id: `asg-${projectId}-${Date.now()}-${i}`,
        projectId,
        studentUserId: app.studentUserId,
        roleLabel: slot.role,
        status: 'active',
        assignedAt: now,
        startedAt: now,
      })
    }
    i += 1
  }

  updateProject(projectId, {
    status: 'active',
    startedAt: project.startedAt ?? now,
  })

  for (const app of getApplicationsByProject(projectId)) {
    if (app.status !== 'approved' && app.status !== 'rejected' && app.status !== 'university_rejected') {
      updateApplication(app.id, { status: 'rejected', isMatched: false })
    }
  }

  return { ok: true }
}
