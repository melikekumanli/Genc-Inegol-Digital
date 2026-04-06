import type {
  CollaborationMode,
  Project,
  ProjectBudgetType,
  ProjectDifficulty,
  ProjectStatus,
  TeamRoleSlot,
  Weekday,
  WorkSiteMode,
} from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

type StoredProject = Partial<Project> & { id?: string }

function normalizeTeamStructure(raw: unknown): TeamRoleSlot[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const out: TeamRoleSlot[] = []
  for (const row of raw) {
    if (row && typeof row === 'object' && 'role' in row) {
      const r = row as { role?: string; requiredCount?: number }
      const role = (r.role ?? '').trim()
      if (!role) continue
      out.push({ role, requiredCount: Math.max(1, Number(r.requiredCount) || 1) })
    }
  }
  return out.length ? out : undefined
}

const BUDGET_TYPES: ProjectBudgetType[] = ['not_specified', 'free', 'range', 'fixed']

function normalizeBudgetType(raw: unknown): ProjectBudgetType | undefined {
  if (typeof raw === 'string' && BUDGET_TYPES.includes(raw as ProjectBudgetType)) {
    return raw as ProjectBudgetType
  }
  return undefined
}

function normalizeBudgetNumber(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw
  return undefined
}

export function getProjects(): Project[] {
  const raw = readJson<StoredProject[]>(STORAGE.PROJECTS, [])
  return raw
    .filter((row) => row.id)
    .map((row) => ({
      id: row.id!,
      businessUserId: row.businessUserId ?? '',
      title: row.title ?? '',
      summary: row.summary ?? '',
      description: row.description ?? '',
      technicalDescription: row.technicalDescription ?? '',
      category: row.category ?? '',
      projectType: row.projectType ?? '',
      workModel: row.workModel ?? 'proje-bazli',
      requiredSkills: row.requiredSkills ?? [],
      tags: row.tags ?? [],
      duration: row.duration ?? '',
      status: (row.status as ProjectStatus) ?? 'pending',
      expectedLevel: row.expectedLevel ?? 'orta',
      createdAt: row.createdAt ?? new Date().toISOString(),
      workSite: (row.workSite as WorkSiteMode) ?? 'esnek',
      projectDays: Array.isArray(row.projectDays) ? (row.projectDays as Weekday[]) : [],
      collaborationMode: (row.collaborationMode as CollaborationMode) ?? 'hibrit',
      suggestedRoles: Array.isArray(row.suggestedRoles) ? row.suggestedRoles : [],
      teamStructure: normalizeTeamStructure(row.teamStructure),
      maxTeamSize:
        typeof row.maxTeamSize === 'number' && row.maxTeamSize > 0 ? row.maxTeamSize : undefined,
      difficulty: (row.difficulty as ProjectDifficulty) ?? 'orta',
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      projectOutcomeSummary: row.projectOutcomeSummary,
      budgetType: normalizeBudgetType(row.budgetType),
      budgetMin: normalizeBudgetNumber(row.budgetMin),
      budgetMax: normalizeBudgetNumber(row.budgetMax),
      budgetFixed: normalizeBudgetNumber(row.budgetFixed),
      aiSuggestedMin: normalizeBudgetNumber(row.aiSuggestedMin),
      aiSuggestedMax: normalizeBudgetNumber(row.aiSuggestedMax),
    }))
}

export function saveProjects(list: Project[]): void {
  writeJson(STORAGE.PROJECTS, list)
}

export function getProjectById(id: string): Project | undefined {
  return getProjects().find((p) => p.id === id)
}

export function addProject(project: Project): void {
  const list = getProjects()
  list.push(project)
  saveProjects(list)
}

export function updateProject(id: string, patch: Partial<Project>): void {
  const list = getProjects().map((p) => (p.id === id ? { ...p, ...patch } : p))
  saveProjects(list)
}

export function updateProjectStatus(id: string, status: ProjectStatus): void {
  updateProject(id, { status })
}

export function removeProject(id: string): void {
  saveProjects(getProjects().filter((p) => p.id !== id))
}
