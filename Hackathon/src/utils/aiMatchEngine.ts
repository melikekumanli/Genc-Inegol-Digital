import type {
  BusinessProfile,
  MatchInsights,
  MatchResult,
  Project,
  RankedCandidate,
  SkillEntry,
  StudentProfile,
  User,
} from '../types'
import { workSiteLabel } from './labels'
import { fetchGeminiStudentProjectMatch, hasGeminiApiKey } from './geminiStudentMatch'

const LEVEL: Record<string, number> = {
  baslangic: 1,
  orta: 2,
  ileri: 3,
  uzman: 4,
}

/** Toplam 100 */
const W = {
  skills: 40,
  experience: 18,
  interests: 8,
  workModel: 7,
  workSite: 5,
  schedule: 5,
  projectType: 8,
  portfolio: 9,
} as const

function norm(s: string): string {
  return s.trim().toLowerCase()
}

function findStudentSkill(student: StudentProfile, name: string): SkillEntry | undefined {
  const n = norm(name)
  return student.skills.find((s) => norm(s.name) === n)
}

function skillScore(student: StudentProfile, project: Project): number {
  if (!project.requiredSkills.length) return W.skills
  let sum = 0
  for (const req of project.requiredSkills) {
    const st = findStudentSkill(student, req.name)
    const need = LEVEL[req.level] ?? 2
    if (!st) {
      sum += 0
      continue
    }
    const have = LEVEL[st.level] ?? 2
    const ratio = Math.min(1, have / need)
    sum += ratio
  }
  const avg = sum / project.requiredSkills.length
  return Math.round(avg * W.skills * 10) / 10
}

function classYearToLevel(year: number): number {
  if (year <= 1) return 1.5
  if (year === 2) return 2.2
  if (year === 3) return 3
  return 3.5
}

function experienceScore(student: StudentProfile, project: Project): number {
  const expected = LEVEL[project.expectedLevel] ?? 2
  const approx = classYearToLevel(student.classYear)
  const skillAvg =
    student.skills.reduce((a, s) => a + (LEVEL[s.level] ?? 2), 0) /
    Math.max(1, student.skills.length)
  const blend = approx * 0.45 + skillAvg * 0.55
  const ratio = Math.min(1, blend / expected)
  const penalty = blend < expected * 0.65 ? 0.85 : 1
  return Math.round(ratio * W.experience * penalty * 10) / 10
}

function interestsScore(student: StudentProfile, project: Project): number {
  if (!student.interests.length || !project.tags.length) return W.interests * 0.35
  const tagSet = new Set(project.tags.map((t) => norm(t)))
  const cat = norm(project.category)
  let hits = 0
  for (const i of student.interests) {
    const ni = norm(i)
    if (tagSet.has(ni) || cat.includes(ni) || ni.includes(cat)) hits++
    for (const t of project.tags) {
      if (ni.includes(norm(t)) || norm(t).includes(ni)) hits += 0.5
    }
  }
  const maxHits = student.interests.length
  const ratio = Math.min(1, hits / maxHits)
  return Math.round(Math.max(0.25, ratio) * W.interests * 10) / 10
}

function workModelScore(student: StudentProfile, project: Project): number {
  const prefs = student.availabilities
  if (prefs.includes(project.workModel)) return W.workModel
  const pair: Record<string, string[]> = {
    staj: ['proje-bazli', 'part-time'],
    'part-time': ['proje-bazli', 'staj'],
    'proje-bazli': ['part-time', 'staj'],
    'tam-zamanli-aday': ['part-time', 'proje-bazli'],
  }
  for (const av of prefs) {
    const alt = pair[av]
    if (alt?.includes(project.workModel)) return W.workModel * 0.75
  }
  return W.workModel * 0.45
}

function workSiteScore(student: StudentProfile, project: Project): number {
  const s = student.workSitePreference
  const p = project.workSite
  if (s === 'esnek' || p === 'esnek') return W.workSite * 0.9
  if (s === p) return W.workSite
  if ((s === 'uzaktan' && p === 'yuz-yuze') || (s === 'yuz-yuze' && p === 'uzaktan'))
    return W.workSite * 0.35
  return W.workSite * 0.55
}

function projectScheduleDays(project: Project, business: BusinessProfile | null | undefined) {
  if (project.projectDays?.length) return project.projectDays
  return business?.operatingDays?.length ? business.operatingDays : []
}

function scheduleScore(
  student: StudentProfile,
  project: Project,
  business: BusinessProfile | null | undefined,
): number {
  const need = projectScheduleDays(project, business)
  const have = student.availableDays
  if (!need.length || !have.length) return W.schedule * 0.68
  const setH = new Set(have)
  let overlap = 0
  for (const d of need) {
    if (setH.has(d)) overlap++
  }
  const ratio = overlap / Math.max(need.length, 1)
  return Math.round(Math.max(0.2, ratio) * W.schedule * 10) / 10
}

function tokenOverlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0
  const setB = new Set(b.map(norm))
  let c = 0
  for (const x of a) {
    const nx = norm(x)
    if (setB.has(nx)) c++
    else {
      for (const y of b) {
        if (nx.includes(norm(y)) || norm(y).includes(nx)) {
          c += 0.5
          break
        }
      }
    }
  }
  return c / a.length
}

function projectTypeScore(student: StudentProfile, project: Project): number {
  const fromTags = tokenOverlap(student.previousProjectTags, project.tags)
  const typeSim =
    norm(student.previousProjectTags.join(' ')).includes(norm(project.projectType).slice(0, 6)) ? 0.2 : 0
  const ratio = Math.min(1, fromTags + typeSim)
  return Math.round(Math.max(0.2, ratio) * W.projectType * 10) / 10
}

function portfolioScore(student: StudentProfile, project: Project): number {
  const text = `${student.portfolioSummary} ${student.bio}`.toLowerCase()
  let hits = 0
  for (const t of project.tags) {
    if (text.includes(norm(t))) hits++
  }
  for (const s of project.requiredSkills) {
    if (text.includes(norm(s.name))) hits += 0.4
  }
  const ratio = Math.min(1, hits / Math.max(3, project.tags.length + project.requiredSkills.length * 0.5))
  return Math.round(Math.max(0.15, ratio) * W.portfolio * 10) / 10
}

export function getMatchLabel(score: number): string {
  if (score >= 80) return 'Çok Uygun'
  if (score >= 65) return 'Uygun'
  if (score >= 45) return 'Geliştirilebilir Uyum'
  return 'Düşük Uyum'
}

function buildMatchInsights(
  student: StudentProfile,
  project: Project,
  breakdown: MatchResult['breakdown'],
  business: BusinessProfile | null | undefined,
): MatchInsights {
  const strengths: string[] = []
  const partial: string[] = []
  const gaps: string[] = []

  for (const req of project.requiredSkills) {
    const st = findStudentSkill(student, req.name)
    if (!st) {
      gaps.push(`Beceri: “${req.name}” profilde tanımlı değil (ilan ${skillLevelLabelSafe(req.level)} istiyor).`)
    } else if ((LEVEL[st.level] ?? 0) >= (LEVEL[req.level] ?? 0)) {
      strengths.push(
        `Beceri: “${req.name}” — öğrenci seviyesi (${st.level}) ilan beklentisini (${req.level}) karşılıyor veya aşıyor.`,
      )
    } else {
      partial.push(
        `Beceri: “${req.name}” — öğrenci (${st.level}) ilanın istediği (${req.level}) seviyenin altında.`,
      )
    }
  }

  if (breakdown.experience >= W.experience * 0.72) {
    strengths.push('Deneyim: Sınıf ve genel beceri seviyesi, ilanın beklediği seviye ile uyumlu görünüyor.')
  } else if (breakdown.experience < W.experience * 0.5) {
    gaps.push('Deneyim: Genel deneyim puanı düşük; ilanın zorluğu için ek mentorluk gerekebilir.')
  } else {
    partial.push('Deneyim: Orta düzey uyum; detay görüşmede netleştirilmeli.')
  }

  if (breakdown.interests >= W.interests * 0.75) {
    strengths.push('İlgi alanları: Proje etiketleri ve konusu ile öğrenci ilgileri örtüşüyor.')
  } else if (breakdown.interests < W.interests * 0.45) {
    gaps.push('İlgi alanları: Proje odağı ile öğrenci ilgileri sınırlı örtüşüyor.')
  } else {
    partial.push('İlgi alanları: Kısmen örtüşüyor.')
  }

  if (student.availabilities.includes(project.workModel)) {
    strengths.push(
      `Çalışma modeli: Öğrencinin seçtiği modellerden biri ilanın modeli (“${project.workModel}”) ile aynı.`,
    )
  } else {
    partial.push('Çalışma modeli: Tam eşleşme yok; yakın modeller veya esneklik görüşülmeli.')
  }

  const sp = student.workSitePreference
  const pw = project.workSite
  if (sp === pw || sp === 'esnek' || pw === 'esnek') {
    strengths.push(
      `Çalışma yeri: Öğrenci (${workSiteLabel[sp]}) ile ilan (${workSiteLabel[pw]}) uyumlu veya esnek.`,
    )
  } else {
    gaps.push(
      `Çalışma yeri: Öğrenci “${workSiteLabel[sp]}”, ilan “${workSiteLabel[pw]}” — yüz yüze/uzaktan farkı var.`,
    )
  }

  const need = projectScheduleDays(project, business)
  if (need.length && student.availableDays.length) {
    const setH = new Set(student.availableDays)
    const overlap = need.filter((d) => setH.has(d))
    if (overlap.length === need.length) {
      strengths.push('Takvim: Öğrencinin müsait günleri, ilanın istediği tüm günleri kapsıyor.')
    } else if (overlap.length > 0) {
      partial.push(
        `Takvim: ${overlap.length}/${need.length} gün örtüşüyor; bazı günler için alternatif plan gerekebilir.`,
      )
    } else {
      gaps.push('Takvim: İstenen çalışma günleri ile öğrencinin müsait günleri örtüşmüyor.')
    }
  } else {
    partial.push('Takvim: Proje veya öğrenci tarafında gün seçimi boş; yüzde notr sayıldı.')
  }

  if (breakdown.projectType >= W.projectType * 0.65) {
    strengths.push('Proje tipi / geçmiş etiketleri: Önceki proje etiketleri ile ilan etiketleri uyumlu.')
  } else if (breakdown.projectType < W.projectType * 0.4) {
    gaps.push('Proje tipi: Öğrencinin geçmiş etiketleri bu ilanla zayıf örtüşüyor.')
  }

  if (breakdown.portfolio >= W.portfolio * 0.65) {
    strengths.push('Portfolyo metni: Özet veya biyografide ilan anahtar kelimeleri geçiyor.')
  } else if (breakdown.portfolio < W.portfolio * 0.35) {
    gaps.push('Portfolyo: Metinde ilan beceri/etiket vurgusu zayıf.')
  }

  return {
    strengths: strengths.slice(0, 8),
    partial: partial.slice(0, 6),
    gaps: gaps.slice(0, 8),
  }
}

function skillLevelLabelSafe(l: string): string {
  const map: Record<string, string> = {
    baslangic: 'başlangıç',
    orta: 'orta',
    ileri: 'ileri',
    uzman: 'uzman',
  }
  return map[l] ?? l
}

export function generateMatchReasons(
  student: StudentProfile,
  project: Project,
  breakdown: MatchResult['breakdown'],
): string[] {
  const reasons: string[] = []
  const met = project.requiredSkills.filter((r) => findStudentSkill(student, r.name))
  reasons.push(`Gerekli becerilerden ${met.length}/${project.requiredSkills.length}’i karşılanıyor.`)

  for (const req of project.requiredSkills) {
    const st = findStudentSkill(student, req.name)
    if (st && (LEVEL[st.level] ?? 0) >= (LEVEL[req.level] ?? 0)) {
      reasons.push(`${req.name} seviyesi proje ihtiyacı ile uyumlu.`)
      break
    }
  }

  const tagOverlap = student.previousProjectTags.some((pt) =>
    project.tags.some((t) => norm(t).includes(norm(pt)) || norm(pt).includes(norm(t))),
  )
  if (tagOverlap) {
    reasons.push('Önceki proje etiketleri ile ilan etiketleri örtüşüyor.')
  }

  if (student.availabilities.includes(project.workModel)) {
    reasons.push('Çalışma modeli tercihleri uyumlu.')
  } else {
    reasons.push('Çalışma modeli kısmen uyumlu; görüşme ile netleştirilebilir.')
  }

  if (breakdown.workSite >= W.workSite * 0.75) {
    reasons.push('Yüz yüze / uzaktan çalışma tercihi ile ilan örtüşüyor.')
  }

  if (breakdown.interests >= W.interests * 0.75) {
    reasons.push('İlgi alanları proje konusu ile hizalı.')
  }

  if (breakdown.portfolio >= W.portfolio * 0.65) {
    reasons.push('Portfolyo özeti ve ilan gereksinimleri örtüşüyor.')
  }

  return reasons.slice(0, 6)
}

function buildSummary(score: number, reasons: string[]): string {
  const lead =
    score >= 75
      ? 'Bu öğrenci, gerekli becerilere güçlü yaklaştığı ve profil ile ilanın örtüştüğü için proje ile yüksek uyum göstermektedir.'
      : score >= 60
        ? 'Bu öğrenci, çoğu gereksinimi karşıladığı için proje ile uyumlu görünmektedir.'
        : score >= 45
          ? 'Bu öğrenci seçilebilir; belirli becerilerde destek veya kısa bir uyum süreci faydalı olabilir.'
          : 'Bu öğrenci ile proje uyumu sınırlı; farklı ilanlar veya profil geliştirme önerilir.'

  const extra = reasons[0] ? ` ${reasons[0]}` : ''
  return `${lead}${extra}`.trim()
}

/** Kural tabanlı eşleştirme (API/çevrimdışı yedek ve tohum verisi için) */
export function calculateStudentProjectMatchRuleBased(
  student: StudentProfile,
  project: Project,
  business?: BusinessProfile | null,
): MatchResult {
  const skills = skillScore(student, project)
  const experience = experienceScore(student, project)
  const interests = interestsScore(student, project)
  const workModel = workModelScore(student, project)
  const workSite = workSiteScore(student, project)
  const schedule = scheduleScore(student, project, business ?? null)
  const projectType = projectTypeScore(student, project)
  const portfolio = portfolioScore(student, project)

  const raw = skills + experience + interests + workModel + workSite + schedule + projectType + portfolio
  const score = Math.max(0, Math.min(100, Math.round(raw)))

  const breakdown = {
    skills: Math.round(skills * 10) / 10,
    experience: Math.round(experience * 10) / 10,
    interests: Math.round(interests * 10) / 10,
    workModel: Math.round(workModel * 10) / 10,
    workSite: Math.round(workSite * 10) / 10,
    schedule: Math.round(schedule * 10) / 10,
    projectType: Math.round(projectType * 10) / 10,
    portfolio: Math.round(portfolio * 10) / 10,
  }

  const label = getMatchLabel(score)
  const reasons = generateMatchReasons(student, project, breakdown)
  const summary = buildSummary(score, reasons)
  const insights = buildMatchInsights(student, project, breakdown, business ?? null)

  return { score, label, reasons, summary, breakdown, insights }
}

/**
 * Önce Gemini (JSON), hata veya anahtar yoksa kural tabanlı sonuç döner.
 */
export async function calculateStudentProjectMatch(
  student: StudentProfile,
  project: Project,
  business?: BusinessProfile | null,
): Promise<MatchResult> {
  const fallback = calculateStudentProjectMatchRuleBased(student, project, business ?? null)
  if (!hasGeminiApiKey()) return fallback
  try {
    return await fetchGeminiStudentProjectMatch(student, project, business ?? null, fallback)
  } catch {
    return fallback
  }
}

export async function rankCandidatesForProject(
  project: Project,
  students: { userId: string; studentProfile: StudentProfile; user: User }[],
  business?: BusinessProfile | null,
): Promise<RankedCandidate[]> {
  const ranked = await Promise.all(
    students.map(async (s) => ({
      ...s,
      match: await calculateStudentProjectMatch(s.studentProfile, project, business ?? null),
    })),
  )
  ranked.sort((a, b) => b.match.score - a.match.score)
  return ranked
}
