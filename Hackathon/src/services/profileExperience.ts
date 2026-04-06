import type { Application, Project, ProjectAssignment, StudentProfile, User } from '../types'
import { getApplicationsByStudent } from './applications'
import { getBusinessProfileByUserId } from './businessProfiles'
import { getProjectById, getProjects } from './projects'
import {
  getAssignmentForProjectStudent,
  getAssignmentsByStudent,
  getProjectAssignments,
} from './projectAssignments'
import { getStudentProfileByUserId } from './studentProfiles'
import { getUserById } from './users'

export interface StudentActiveProjectView {
  project: Project
  businessName: string
  assignment: ProjectAssignment
  application: Application | undefined
}

export interface StudentCompletedProjectView {
  project: Project
  businessName: string
  assignment: ProjectAssignment
}

export interface StudentAppliedProjectView {
  project: Project
  businessName: string
  application: Application
  assignment: ProjectAssignment | undefined
}

export interface StudentExperienceStats {
  completedCount: number
  activeCount: number
  totalApplications: number
  distinctBusinessCount: number
}

export interface BusinessActiveProjectView {
  project: Project
  assignments: ProjectAssignment[]
  students: { user: User; profile: StudentProfile | undefined }[]
}

export interface BusinessCompletedProjectView {
  project: Project
  completedAssignments: ProjectAssignment[]
  students: { user: User; profile: StudentProfile | undefined; assignment: ProjectAssignment }[]
}

export interface CollaboratedStudentView {
  user: User
  profile: StudentProfile | undefined
  completedWithBusiness: number
  activeWithBusiness: number
  topSkills: string[]
}

export interface BusinessProjectStats {
  totalOpened: number
  activeCount: number
  completedCount: number
  distinctStudents: number
}

function businessNameForProject(p: Project): string {
  return getBusinessProfileByUserId(p.businessUserId)?.companyName ?? 'İşletme'
}

export function getStudentActiveProjects(studentUserId: string): StudentActiveProjectView[] {
  const assignments = getAssignmentsByStudent(studentUserId).filter((a) => a.status === 'active')
  const out: StudentActiveProjectView[] = []
  for (const asg of assignments) {
    const project = getProjectById(asg.projectId)
    if (!project) continue
    const application = getApplicationsByStudent(studentUserId).find((ap) => ap.projectId === project.id)
    out.push({
      project,
      businessName: businessNameForProject(project),
      assignment: asg,
      application,
    })
  }
  return out.sort((a, b) => (b.assignment.startedAt ?? '').localeCompare(a.assignment.startedAt ?? ''))
}

export function getStudentCompletedProjects(studentUserId: string): StudentCompletedProjectView[] {
  const assignments = getAssignmentsByStudent(studentUserId).filter((a) => a.status === 'completed')
  const out: StudentCompletedProjectView[] = []
  for (const asg of assignments) {
    const project = getProjectById(asg.projectId)
    if (!project) continue
    out.push({
      project,
      businessName: businessNameForProject(project),
      assignment: asg,
    })
  }
  return out.sort((a, b) => (b.assignment.completedAt ?? '').localeCompare(a.assignment.completedAt ?? ''))
}

export function getStudentAppliedProjects(studentUserId: string): StudentAppliedProjectView[] {
  const apps = getApplicationsByStudent(studentUserId)
  const out: StudentAppliedProjectView[] = []
  for (const application of apps) {
    const asg = getAssignmentForProjectStudent(application.projectId, studentUserId)
    if (asg?.status === 'active' || asg?.status === 'completed') continue
    const project = getProjectById(application.projectId)
    if (!project) continue
    out.push({
      project,
      businessName: businessNameForProject(project),
      application,
      assignment: asg,
    })
  }
  return out.sort((a, b) => b.application.createdAt.localeCompare(a.application.createdAt))
}

export function getStudentExperienceStats(studentUserId: string): StudentExperienceStats {
  const active = getStudentActiveProjects(studentUserId).length
  const completed = getStudentCompletedProjects(studentUserId).length
  const apps = getApplicationsByStudent(studentUserId)
  const bizIds = new Set<string>()
  for (const a of getAssignmentsByStudent(studentUserId)) {
    const p = getProjectById(a.projectId)
    if (p) bizIds.add(p.businessUserId)
  }
  return {
    completedCount: completed,
    activeCount: active,
    totalApplications: apps.length,
    distinctBusinessCount: bizIds.size,
  }
}

export function getBusinessProjectsAll(businessUserId: string): Project[] {
  return getProjects()
    .filter((p) => p.businessUserId === businessUserId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getBusinessActiveProjects(businessUserId: string): BusinessActiveProjectView[] {
  const projects = getBusinessProjectsAll(businessUserId).filter((p) => p.status === 'active')
  const out: BusinessActiveProjectView[] = []
  for (const project of projects) {
    const assignments = getProjectAssignments().filter(
      (a) => a.projectId === project.id && (a.status === 'active' || a.status === 'assigned'),
    )
    const students = assignments.map((a) => ({
      user: getUserById(a.studentUserId)!,
      profile: getStudentProfileByUserId(a.studentUserId),
    })).filter((s) => s.user)
    out.push({ project, assignments, students })
  }
  return out
}

export function getBusinessCompletedProjects(businessUserId: string): BusinessCompletedProjectView[] {
  const projects = getBusinessProjectsAll(businessUserId).filter((p) => p.status === 'completed')
  const out: BusinessCompletedProjectView[] = []
  for (const project of projects) {
    const completedAssignments = getProjectAssignments().filter(
      (a) => a.projectId === project.id && a.status === 'completed',
    )
    const students = completedAssignments
      .map((assignment) => {
        const user = getUserById(assignment.studentUserId)
        if (!user) return null
        return {
          user,
          profile: getStudentProfileByUserId(assignment.studentUserId),
          assignment,
        }
      })
      .filter(Boolean) as BusinessCompletedProjectView['students']
    out.push({ project, completedAssignments, students })
  }
  return out.sort((a, b) => (b.project.completedAt ?? '').localeCompare(a.project.completedAt ?? ''))
}

export function getBusinessCollaboratedStudents(businessUserId: string): CollaboratedStudentView[] {
  const projectIds = new Set(getBusinessProjectsAll(businessUserId).map((p) => p.id))
  const byStudent = new Map<
    string,
    { completed: number; active: number; user: User; profile: StudentProfile | undefined }
  >()
  for (const a of getProjectAssignments()) {
    if (!projectIds.has(a.projectId)) continue
    const user = getUserById(a.studentUserId)
    if (!user) continue
    const cur = byStudent.get(a.studentUserId) ?? {
      completed: 0,
      active: 0,
      user,
      profile: getStudentProfileByUserId(a.studentUserId),
    }
    if (a.status === 'completed') cur.completed += 1
    if (a.status === 'active' || a.status === 'assigned') cur.active += 1
    byStudent.set(a.studentUserId, cur)
  }
  return [...byStudent.values()].map((v) => ({
    user: v.user,
    profile: v.profile,
    completedWithBusiness: v.completed,
    activeWithBusiness: v.active,
    topSkills: (v.profile?.skills ?? []).slice(0, 4).map((s) => s.name),
  }))
}

export function getBusinessProjectStats(businessUserId: string): BusinessProjectStats {
  const all = getBusinessProjectsAll(businessUserId)
  const collab = getBusinessCollaboratedStudents(businessUserId)
  return {
    totalOpened: all.length,
    activeCount: all.filter((p) => p.status === 'active').length,
    completedCount: all.filter((p) => p.status === 'completed').length,
    distinctStudents: collab.length,
  }
}
