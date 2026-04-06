import type { Project, TeamRoleSlot } from '../types'

export type ExpandedTeamSlot = { slotKey: string; role: string }

export function totalRequiredTeamMembers(project: Project): number {
  const t = project.teamStructure
  if (!t?.length) return 1
  return t.reduce((sum, row) => sum + Math.max(1, row.requiredCount), 0)
}

/** Birden fazla pozisyon = ekip projesi (ekip oluşturma akışı) */
export function isTeamProject(project: Project): boolean {
  return totalRequiredTeamMembers(project) > 1
}

/** İşletme formu ve başvuru seçimleri için slot listesi */
export function expandTeamSlots(project: Project): ExpandedTeamSlot[] {
  const t = project.teamStructure
  if (!t?.length) {
    const role = project.suggestedRoles[0]?.trim() || 'Proje katılımcısı'
    return [{ slotKey: 'legacy', role }]
  }
  const out: ExpandedTeamSlot[] = []
  t.forEach((row: TeamRoleSlot, ri: number) => {
    const role = (row.role || 'Pozisyon').trim()
    const count = Math.max(1, row.requiredCount)
    for (let i = 0; i < count; i++) {
      out.push({ slotKey: `${ri}-${i}`, role })
    }
  })
  return out
}

export function slotLabel(slot: ExpandedTeamSlot, project: Project): string {
  const slots = expandTeamSlots(project)
  const sameRole = slots.filter((s) => s.role === slot.role)
  if (sameRole.length <= 1) return slot.role
  const idx = sameRole.findIndex((s) => s.slotKey === slot.slotKey) + 1
  return `${slot.role} (${idx}/${sameRole.length})`
}
