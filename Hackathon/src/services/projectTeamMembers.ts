import type { AssignmentStatus, ProjectTeamMember } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

type Stored = Partial<ProjectTeamMember> & { id?: string }

function normalize(row: Stored): ProjectTeamMember {
  return {
    id: row.id!,
    projectId: row.projectId ?? '',
    studentUserId: row.studentUserId ?? '',
    role: row.role ?? 'Katılımcı',
    status: (row.status as AssignmentStatus) ?? 'assigned',
    joinedAt: row.joinedAt ?? new Date().toISOString(),
    completedAt: row.completedAt,
  }
}

export function getProjectTeamMembers(): ProjectTeamMember[] {
  return readJson<Stored[]>(STORAGE.PROJECT_TEAM_MEMBERS, [])
    .filter((r) => r.id)
    .map(normalize)
}

export function saveProjectTeamMembers(list: ProjectTeamMember[]): void {
  writeJson(STORAGE.PROJECT_TEAM_MEMBERS, list)
}

export function getTeamMembersByProject(projectId: string): ProjectTeamMember[] {
  return getProjectTeamMembers().filter((m) => m.projectId === projectId)
}

export function getTeamMemberForProjectStudent(
  projectId: string,
  studentUserId: string,
): ProjectTeamMember | undefined {
  return getProjectTeamMembers().find(
    (m) => m.projectId === projectId && m.studentUserId === studentUserId,
  )
}

export function addProjectTeamMember(row: ProjectTeamMember): void {
  const list = getProjectTeamMembers()
  list.push(row)
  saveProjectTeamMembers(list)
}

export function updateProjectTeamMember(id: string, patch: Partial<ProjectTeamMember>): void {
  const list = getProjectTeamMembers().map((m) => (m.id === id ? { ...m, ...patch } : m))
  saveProjectTeamMembers(list)
}

export function removeTeamMembersForProject(projectId: string): void {
  saveProjectTeamMembers(getProjectTeamMembers().filter((m) => m.projectId !== projectId))
}

export function countActiveTeamMembers(projectId: string): number {
  return getTeamMembersByProject(projectId).filter((m) => m.status === 'active' || m.status === 'assigned')
    .length
}
