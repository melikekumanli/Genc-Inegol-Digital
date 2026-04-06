import type { BusinessProfile, Project, StudentProfile, User } from '../types'
import { calculateStudentProjectMatch } from './aiMatchEngine'

const ROLE_KEYWORDS: [RegExp, string[]][] = [
  [/frontend|react|vue|angular|arayüz|arayuz|ui geliştirici/i, ['React', 'TypeScript', 'UI/UX', 'JavaScript']],
  [/backend|api|sunucu|node|\.net|java spring/i, ['Node.js', 'SQL', 'API', 'Backend']],
  [/ui\/ux|ux|tasarım|tasarim|figma|designer/i, ['UI/UX', 'Figma', 'İçerik Yönetimi']],
  [/data|analist|analiz|excel|sql|rapor|bi /i, ['Excel', 'SQL', 'Veri Analizi']],
  [/devops|docker|ci\/cd|bulut|cloud/i, ['Node.js', 'SQL']],
  [/içerik|icerik|pazarlama|sosyal medya/i, ['İçerik Yönetimi', 'Dijital Pazarlama', 'SEO']],
  [/full[\s-]?stack|fullstack/i, ['React', 'Node.js', 'TypeScript', 'SQL']],
]

function norm(s: string): string {
  return s.trim().toLowerCase()
}

/** Rol metnine göre öğrenci–rol uyumu (0–100, kural tabanlı) */
export function evaluateRoleFit(student: StudentProfile, roleName: string): number {
  const base = roleName.toLowerCase()
  let bonus = 0
  for (const [re, skills] of ROLE_KEYWORDS) {
    if (re.test(roleName)) {
      const hit = skills.filter((k) =>
        student.skills.some((s) => norm(s.name).includes(norm(k)) || norm(k).includes(norm(s.name))),
      ).length
      bonus = Math.max(bonus, (hit / Math.max(1, skills.length)) * 35)
    }
  }
  const interestHit = student.interests.some((i) => base.includes(norm(i)) || norm(i).includes(base.slice(0, 8)))
  if (interestHit) bonus += 8

  if (student.portfolioSummary && student.portfolioSummary.length > 20) bonus += 5

  return Math.max(0, Math.min(100, Math.round(42 + bonus)))
}

/** Ekipte beceri çeşitliliği ve seviye dengesi (0–100) */
export function generateTeamBalanceScore(members: StudentProfile[]): number {
  if (members.length <= 1) return 72
  const names = new Set<string>()
  let levelSum = 0
  for (const m of members) {
    for (const s of m.skills) {
      names.add(norm(s.name))
    }
    levelSum +=
      m.skills.reduce((a, x) => a + ({ baslangic: 1, orta: 2, ileri: 3, uzman: 4 }[x.level] ?? 2), 0) /
      Math.max(1, m.skills.length)
  }
  const diversity = Math.min(100, names.size * 12)
  const levelSpread = members.length > 1 ? Math.min(100, 50 + Math.abs(members[0].classYear - members[1].classYear) * 8) : 70
  return Math.round(diversity * 0.55 + levelSpread * 0.25 + levelSum * 5)
}

export interface TeamFitResult {
  overallScore: number
  roleScores: { studentUserId: string; role: string; score: number; note: string }[]
  balanceScore: number
  narrative: string
}

/**
 * Seçilen öğrenci listesi + hedef roller için ekip uyumu özeti.
 * `roleByStudentId` her öğrencinin atanacağı rol etiketi.
 */
export async function calculateTeamFit(
  project: Project,
  business: BusinessProfile | null | undefined,
  members: { user: User; profile: StudentProfile; role: string }[],
): Promise<TeamFitResult> {
  const roleScores: { studentUserId: string; role: string; score: number; note: string }[] = []
  for (const { user, profile, role } of members) {
    const m = await calculateStudentProjectMatch(profile, project, business ?? null)
    const roleFit = evaluateRoleFit(profile, role)
    const blended = Math.round(m.score * 0.62 + roleFit * 0.38)
    const note =
      roleFit >= 75
        ? 'Rol ile beceri profili güçlü örtüşüyor.'
        : roleFit >= 55
          ? 'Rol için yeterli temel var; kısa uyum süreci önerilir.'
          : 'Rol için bazı beceriler görüşmede netleştirilmeli.'
    roleScores.push({ studentUserId: user.id, role, score: blended, note })
  }

  const profiles = members.map((m) => m.profile)
  const balanceScore = generateTeamBalanceScore(profiles)
  const avgRole = roleScores.reduce((a, x) => a + x.score, 0) / Math.max(1, roleScores.length)
  const overallScore = Math.round(avgRole * 0.72 + balanceScore * 0.28)

  let narrative: string
  if (overallScore >= 78) {
    narrative =
      'Bu ekip, gerekli rollerin tamamını karşılamakta ve beceri dağılımı dengeli olduğu için yüksek uyum göstermektedir.'
  } else if (overallScore >= 62) {
    narrative =
      'Ekip genel olarak ilanla uyumludur; birkaç pozisyonda mentorluk veya görev paylaşımı ile risk yönetilebilir.'
  } else {
    narrative =
      'Ekip oluşturulabilir ancak bazı rollerde beceri boşlukları var; öncelikli görevler ve eşleştirme gözden geçirilmeli.'
  }

  return { overallScore, roleScores, balanceScore, narrative }
}
