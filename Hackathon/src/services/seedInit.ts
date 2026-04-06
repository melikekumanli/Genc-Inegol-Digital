import {
  seedActivity,
  seedApplications,
  seedBusinessProfiles,
  seedProjectAssignments,
  seedProjects,
  seedRatings,
  seedStudentProfiles,
  seedUsers,
} from '../data/seed'
import { calculateStudentProjectMatchRuleBased } from '../utils/aiMatchEngine'
import type { Application } from '../types'
import { saveActivity } from './activity'
import {
  getBusinessProfileByUserId,
  getBusinessProfiles,
  saveBusinessProfiles,
} from './businessProfiles'
import { getProjectAssignments, saveProjectAssignments } from './projectAssignments'
import { getProjectById, getProjects, saveProjects } from './projects'
import { getRatings, saveRatings } from './ratings'
import { getStudentProfileByUserId, getStudentProfiles, saveStudentProfiles } from './studentProfiles'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'
import { getApplications, saveApplications } from './applications'
import { getUsers, saveUsers } from './users'

/** Seed’e yeni kullanıcı/proje eklendiğinde +1 yapın; mevcut tarayıcı verisine eksikler eklenir. */
export const SEED_DATA_VERSION = 6

/** Bu id’ler her delta çalışmasında seed içeriğiyle güncellenir (demo ilan metin revizyonları için). */
const DEMO_PROJECT_REPLACEMENT_IDS = ['proj-8', 'proj-9', 'proj-10'] as const

function enrichApplications(apps: Application[]): Application[] {
  return apps.map((a) => {
    const student = getStudentProfileByUserId(a.studentUserId)
    const project = getProjectById(a.projectId)
    if (!student || !project) return a
    const biz = getBusinessProfileByUserId(project.businessUserId)
    const m = calculateStudentProjectMatchRuleBased(student, project, biz)
    return {
      ...a,
      aiScore: m.score,
      aiLabel: m.label,
      aiReasons: m.reasons,
    }
  })
}

export function ensureSeed(): void {
  if (readJson<string | null>(STORAGE.INIT, null) === '1') return

  saveUsers(seedUsers)
  saveStudentProfiles(seedStudentProfiles)
  saveBusinessProfiles(seedBusinessProfiles)
  saveProjects(seedProjects)
  saveActivity(seedActivity)
  saveRatings(seedRatings)

  const apps = enrichApplications(seedApplications)
  saveApplications(apps)

  writeJson(STORAGE.INIT, '1')
  writeJson(STORAGE.SEED_DATA_VERSION, SEED_DATA_VERSION)
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map(existing.map((x) => [x.id, x]))
  for (const x of incoming) {
    if (!map.has(x.id)) map.set(x.id, x)
  }
  return [...map.values()]
}

function mergeByUserId<T extends { userId: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map(existing.map((x) => [x.userId, x]))
  for (const x of incoming) {
    if (!map.has(x.userId)) map.set(x.userId, x)
  }
  return [...map.values()]
}

/** Bütçe alanları, iletişim alanları ve isMatched geriye dönük doldurma */
function applyV6BudgetContactMigration(): void {
  const seedProjMap = new Map(seedProjects.map((p) => [p.id, p]))
  saveProjects(
    getProjects().map((p) => {
      const s = seedProjMap.get(p.id)
      if (!s) return p
      return {
        ...p,
        budgetType: s.budgetType ?? p.budgetType,
        budgetMin: s.budgetMin ?? p.budgetMin,
        budgetMax: s.budgetMax ?? p.budgetMax,
        budgetFixed: s.budgetFixed ?? p.budgetFixed,
        aiSuggestedMin: s.aiSuggestedMin ?? p.aiSuggestedMin,
        aiSuggestedMax: s.aiSuggestedMax ?? p.aiSuggestedMax,
      }
    }),
  )
  saveUsers(
    getUsers().map((u) => {
      const s = seedUsers.find((x) => x.id === u.id)
      if (!s) return u
      return {
        ...u,
        phone: s.phone ?? u.phone,
        linkedin: s.linkedin ?? u.linkedin,
      }
    }),
  )
  saveApplications(
    getApplications().map((a) => ({
      ...a,
      isMatched: a.isMatched ?? a.status === 'approved',
    })),
  )
}

function applyDemoProjectReplacementsFromSeed(): void {
  const idSet = new Set<string>(DEMO_PROJECT_REPLACEMENT_IDS)
  const replacements = seedProjects.filter((p) => idSet.has(p.id))
  if (replacements.length === 0) return
  const kept = getProjects().filter((p) => !idSet.has(p.id))
  saveProjects([...kept, ...replacements])
}

/**
 * Daha önce açılmış tarayıcılarda seed tam yüklenmiş olsa bile, yeni seed kayıtlarını ekler.
 */
export function ensureSeedDelta(): void {
  const v = readJson<number | null>(STORAGE.SEED_DATA_VERSION, null)
  if (v !== null && v >= SEED_DATA_VERSION) return

  saveUsers(mergeById(getUsers(), seedUsers))
  saveStudentProfiles(mergeByUserId(getStudentProfiles(), seedStudentProfiles))
  saveBusinessProfiles(mergeByUserId(getBusinessProfiles(), seedBusinessProfiles))
  saveProjects(mergeById(getProjects(), seedProjects))
  applyDemoProjectReplacementsFromSeed()
  saveRatings(mergeById(getRatings(), seedRatings))

  if (v !== null && v < 6) {
    applyV6BudgetContactMigration()
  }

  writeJson(STORAGE.SEED_DATA_VERSION, SEED_DATA_VERSION)
}

/** İlk kurulumdan sonra eklenen atama verisi; mevcut kullanıcılar için bir kez doldurulur */
export function ensureAssignmentBackfill(): void {
  if (readJson<boolean>(STORAGE.ASSIGNMENTS_BACKFILL, false)) return
  if (getProjectAssignments().length > 0) {
    writeJson(STORAGE.ASSIGNMENTS_BACKFILL, true)
    return
  }
  saveProjectAssignments(seedProjectAssignments)
  writeJson(STORAGE.ASSIGNMENTS_BACKFILL, true)
}
