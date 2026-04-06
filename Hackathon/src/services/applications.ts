import type { Application, ApplicationStatus } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

const ALL_APP_STATUSES: ApplicationStatus[] = [
  'awaiting_university',
  'university_rejected',
  'awaiting_business',
  'reviewing',
  'approved',
  'rejected',
]

/** İşletmenin görebileceği başvuru durumları (üniversite onayı sonrası) */
export const BUSINESS_VISIBLE_APPLICATION_STATUSES: ApplicationStatus[] = [
  'awaiting_business',
  'reviewing',
  'approved',
  'rejected',
]

export function isApplicationVisibleToBusiness(status: ApplicationStatus): boolean {
  return BUSINESS_VISIBLE_APPLICATION_STATUSES.includes(status)
}

function normalizeApplicationStatus(raw: unknown): ApplicationStatus {
  if (raw === 'pending') return 'awaiting_business'
  if (ALL_APP_STATUSES.includes(raw as ApplicationStatus)) return raw as ApplicationStatus
  return 'awaiting_business'
}

type StoredApp = Partial<Application> & { id?: string }

export function getApplications(): Application[] {
  return readJson<StoredApp[]>(STORAGE.APPLICATIONS, [])
    .filter((a) => a.id)
    .map((a) => ({
      id: a.id!,
      projectId: a.projectId ?? '',
      studentUserId: a.studentUserId ?? '',
      coverNote: a.coverNote ?? '',
      aiScore: a.aiScore ?? 0,
      aiLabel: a.aiLabel ?? '',
      aiReasons: Array.isArray(a.aiReasons) ? a.aiReasons : [],
      status: normalizeApplicationStatus(a.status),
      createdAt: a.createdAt ?? new Date().toISOString(),
      appliedRole: typeof a.appliedRole === 'string' ? a.appliedRole : undefined,
      appliedSlotKey: typeof a.appliedSlotKey === 'string' ? a.appliedSlotKey : undefined,
      roleLabel: a.roleLabel,
      isMatched:
        typeof a.isMatched === 'boolean'
          ? a.isMatched
          : normalizeApplicationStatus(a.status) === 'approved',
    }))
}

export function saveApplications(list: Application[]): void {
  writeJson(STORAGE.APPLICATIONS, list)
}

export function getApplicationsByProject(projectId: string): Application[] {
  return getApplications().filter((a) => a.projectId === projectId)
}

export function getApplicationsByStudent(studentUserId: string): Application[] {
  return getApplications().filter((a) => a.studentUserId === studentUserId)
}

export function addApplication(app: Application): void {
  const list = getApplications()
  list.push(app)
  saveApplications(list)
}

export function updateApplication(id: string, patch: Partial<Application>): void {
  const list = getApplications().map((a) => (a.id === id ? { ...a, ...patch } : a))
  saveApplications(list)
}

export function updateApplicationStatus(id: string, status: ApplicationStatus): void {
  updateApplication(id, { status, isMatched: status === 'approved' })
}

export function hasApplication(studentUserId: string, projectId: string): boolean {
  return getApplications().some(
    (a) => a.studentUserId === studentUserId && a.projectId === projectId,
  )
}

export function removeApplicationsForProject(projectId: string): void {
  saveApplications(getApplications().filter((a) => a.projectId !== projectId))
}
