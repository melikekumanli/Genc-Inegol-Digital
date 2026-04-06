import type { ProjectAssignment, AssignmentStatus } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

type Stored = Partial<ProjectAssignment> & { id?: string }

export function getProjectAssignments(): ProjectAssignment[] {
  const raw = readJson<Stored[]>(STORAGE.PROJECT_ASSIGNMENTS, [])
  return raw
    .filter((r) => r.id)
    .map((r) => ({
      id: r.id!,
      projectId: r.projectId ?? '',
      studentUserId: r.studentUserId ?? '',
      roleLabel: r.roleLabel ?? 'Proje katılımcısı',
      status: (r.status as AssignmentStatus) ?? 'assigned',
      assignedAt: r.assignedAt ?? new Date().toISOString(),
      startedAt: r.startedAt,
      completedAt: r.completedAt,
    }))
}

export function saveProjectAssignments(list: ProjectAssignment[]): void {
  writeJson(STORAGE.PROJECT_ASSIGNMENTS, list)
}

export function getAssignmentById(id: string): ProjectAssignment | undefined {
  return getProjectAssignments().find((a) => a.id === id)
}

export function getAssignmentsByProject(projectId: string): ProjectAssignment[] {
  return getProjectAssignments().filter((a) => a.projectId === projectId)
}

export function getAssignmentsByStudent(studentUserId: string): ProjectAssignment[] {
  return getProjectAssignments().filter((a) => a.studentUserId === studentUserId)
}

export function getAssignmentForProjectStudent(
  projectId: string,
  studentUserId: string,
): ProjectAssignment | undefined {
  return getProjectAssignments().find(
    (a) => a.projectId === projectId && a.studentUserId === studentUserId,
  )
}

export function addProjectAssignment(row: ProjectAssignment): void {
  const list = getProjectAssignments()
  list.push(row)
  saveProjectAssignments(list)
}

export function updateProjectAssignment(id: string, patch: Partial<ProjectAssignment>): void {
  const list = getProjectAssignments().map((a) => (a.id === id ? { ...a, ...patch } : a))
  saveProjectAssignments(list)
}

export function removeAssignmentsForProject(projectId: string): void {
  saveProjectAssignments(getProjectAssignments().filter((a) => a.projectId !== projectId))
}
