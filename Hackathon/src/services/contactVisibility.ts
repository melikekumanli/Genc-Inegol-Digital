import type { Application, User } from '../types'
import { getApplications } from './applications'
import { getProjectById } from './projects'

export function applicationUnlocksContact(app: Application | null | undefined): boolean {
  if (!app) return false
  if (app.status === 'approved') return true
  return app.isMatched === true
}

/**
 * Görüntüleyen, başvuru bağlamında (öğrenci veya ilan sahibi işletme) iletişimi görebilir mi?
 * Admin ve üniversite koordinasyonu her zaman görebilir.
 */
export function canViewContact(viewer: User | null, application: Application | null): boolean {
  if (!viewer || !application) return false
  if (!applicationUnlocksContact(application)) return false
  const proj = getProjectById(application.projectId)
  if (!proj) return false
  if (viewer.role === 'admin' || viewer.role === 'university') return true
  if (viewer.id === application.studentUserId) return true
  if (viewer.id === proj.businessUserId) return true
  return false
}

/** Onaylı herhangi bir projede öğrenci ↔ işletme köprüsü var mı? */
export function hasMutualApprovedBridge(viewerUserId: string, targetUserId: string): boolean {
  for (const a of getApplications()) {
    if (a.status !== 'approved') continue
    const p = getProjectById(a.projectId)
    if (!p) continue
    const bizId = p.businessUserId
    const stuId = a.studentUserId
    if (viewerUserId === stuId && targetUserId === bizId) return true
    if (viewerUserId === bizId && targetUserId === stuId) return true
  }
  return false
}

/** Genel profil sayfasında hedef kullanıcının iletişim alanları gösterilsin mi? */
export function canRevealUserContactFields(viewer: User | null, profileOwnerId: string): boolean {
  if (!viewer) return false
  if (viewer.id === profileOwnerId) return true
  if (viewer.role === 'admin' || viewer.role === 'university') return true
  return hasMutualApprovedBridge(viewer.id, profileOwnerId)
}
