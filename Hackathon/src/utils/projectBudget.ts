import type { Project, ProjectBudgetType, SkillLevel } from '../types'

export interface BudgetEstimate {
  min: number
  max: number
}

function roundBand(min: number, max: number): BudgetEstimate {
  const lo = Math.min(min, max)
  const hi = Math.max(min, max)
  return {
    min: Math.round(lo / 50) * 50,
    max: Math.round(hi / 50) * 50,
  }
}

/** Süre metnine göre çarpan: kısa süre düşük, uzun süre yüksek */
function durationMultiplier(duration: string): number {
  const d = duration.toLowerCase()
  if (/(1|2)\s*[-–]?\s*2\s*hafta|1-2 hafta/i.test(d)) return 0.88
  if (/hafta/.test(d) && !/ay/.test(d)) return 1
  if (/(2|3|4)\s*[-–]?\s*4\s*hafta|2-4 hafta/i.test(d)) return 1.08
  if (/(1|2)\s*[-–]?\s*2\s*ay|1-2 ay|bir iki ay/i.test(d)) return 1.28
  if (/ay/.test(d)) return 1.18
  return 1.05
}

function difficultyBase(difficulty: Project['difficulty']): BudgetEstimate {
  switch (difficulty) {
    case 'kolay':
      return { min: 500, max: 1500 }
    case 'orta':
      return { min: 1500, max: 5000 }
    case 'ileri':
      return { min: 5000, max: 15000 }
    default:
      return { min: 1500, max: 5000 }
  }
}

function skillLevelMultiplier(level: SkillLevel): number {
  switch (level) {
    case 'baslangic':
      return 0.92
    case 'orta':
      return 1
    case 'ileri':
      return 1.08
    case 'uzman':
      return 1.15
    default:
      return 1
  }
}

function teamHeadcount(project: Partial<Project>): number {
  if (typeof project.maxTeamSize === 'number' && project.maxTeamSize > 0) {
    return project.maxTeamSize
  }
  const ts = project.teamStructure
  if (ts?.length) {
    return ts.reduce((s, r) => s + Math.max(1, r.requiredCount || 1), 0)
  }
  return 1
}

/**
 * Zorluk, süre, beceri seviyesi ve ekip büyüklüğüne göre kural tabanlı TL bandı.
 */
export function estimateProjectBudget(project: Partial<Project>): BudgetEstimate {
  const base = difficultyBase((project.difficulty as Project['difficulty']) ?? 'orta')
  const dur = durationMultiplier(project.duration ?? '')
  const lvl = skillLevelMultiplier((project.expectedLevel as SkillLevel) ?? 'orta')
  let min = base.min * dur * lvl
  let max = base.max * dur * lvl
  const heads = teamHeadcount(project)
  const teamMul = heads > 1 ? 1.3 : 1
  min *= teamMul
  max *= teamMul
  return roundBand(min, max)
}

export function formatBudget(project: Project): string {
  const t: ProjectBudgetType = project.budgetType ?? 'not_specified'
  if (t === 'free') return 'Ücretsiz'
  if (t === 'fixed' && project.budgetFixed != null && project.budgetFixed >= 0) {
    return `${Math.round(project.budgetFixed).toLocaleString('tr-TR')} TL`
  }
  if (
    t === 'range' &&
    project.budgetMin != null &&
    project.budgetMax != null &&
    project.budgetMin >= 0 &&
    project.budgetMax >= 0
  ) {
    const a = Math.min(project.budgetMin, project.budgetMax)
    const b = Math.max(project.budgetMin, project.budgetMax)
    return `${Math.round(a).toLocaleString('tr-TR')} – ${Math.round(b).toLocaleString('tr-TR')} TL`
  }
  return 'Görüşmeye açık'
}

export function formatAiBudgetRange(min: number, max: number): string {
  return `${Math.round(min).toLocaleString('tr-TR')} – ${Math.round(max).toLocaleString('tr-TR')} TL`
}

export function resolvedAiBudget(project: Project): BudgetEstimate {
  if (
    project.aiSuggestedMin != null &&
    project.aiSuggestedMax != null &&
    project.aiSuggestedMin >= 0 &&
    project.aiSuggestedMax >= 0
  ) {
    return roundBand(project.aiSuggestedMin, project.aiSuggestedMax)
  }
  return estimateProjectBudget(project)
}

export type BudgetDisplayTone = 'free' | 'paid' | 'open'

export function budgetDisplayTone(project: Project): BudgetDisplayTone {
  const t = project.budgetType ?? 'not_specified'
  if (t === 'free') return 'free'
  if (t === 'fixed' || t === 'range') return 'paid'
  return 'open'
}
