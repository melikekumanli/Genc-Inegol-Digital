import type {
  CollaborationMode,
  EngagementProjectType,
  ProjectDifficulty,
  SkillEntry,
  SkillLevel,
  StudentAvailability,
  TeamRoleSlot,
  WorkSiteMode,
} from '../types'

export const PROJECT_DRAFT_CATEGORIES = [
  'Web Sitesi',
  'Mobil Uygulama',
  'Yönetim Paneli',
  'E-Ticaret',
  'Otomasyon',
  'Veri Takip Sistemi',
  'Başvuru / İnsan Kaynakları',
  'Rezervasyon Sistemi',
  'İçerik Yönetimi',
  'Dijital Pazarlama Destek',
] as const

export type ProjectCategory = (typeof PROJECT_DRAFT_CATEGORIES)[number]

export interface BusinessInputAnalysis {
  raw: string
  normalized: string
  tokens: string[]
}

export interface AiProjectDraft {
  title: string
  summary: string
  description: string
  technicalDescription: string
  category: string
  projectType: string
  workModel: StudentAvailability
  collaborationMode: CollaborationMode
  workSite: WorkSiteMode
  requiredSkills: SkillEntry[]
  suggestedRoles: string[]
  /** AI önerisi: ekip pozisyonları (her biri 1 kişi veya çoklu) */
  teamStructure: TeamRoleSlot[]
  tags: string[]
  difficulty: ProjectDifficulty
  estimatedDuration: string
  expectedLevel: SkillLevel
  engagementKey: EngagementProjectType
}

function scoreText(text: string, keywords: string[], weight = 1): number {
  let s = 0
  for (const k of keywords) {
    if (text.includes(k)) s += weight
  }
  return s
}

export function analyzeBusinessInput(input: string): BusinessInputAnalysis {
  const raw = input.trim()
  const normalized = raw
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ')
    .replace(/[""'']/g, '')
  const tokens = normalized
    .split(/[\s,.;:!?()[\]{}]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1)
  return { raw, normalized, tokens }
}

/** "mobilya" içinde "mobil" geçer; mobilya sektörünü mobil uygulama sanma. */
function hasMobilKeyword(normalized: string): boolean {
  if (normalized.includes('mobilya')) return false
  return /\bmobil\b/.test(normalized) || normalized.includes('mobile')
}

/** Kullanıcı mobil uygulama istiyor mu; “mobil uyumlu web” gibi ifadeleri web tarafında bırak. */
function mobileAppIntentScore(normalized: string): number {
  const mobilUyumluWeb =
    normalized.includes('mobil uyumlu') ||
    normalized.includes('responsive') ||
    normalized.includes('mobil uyum') ||
    /\bweb\s*sitesi\b|website|internet\s+sitesi|kurumsal\s+site|tarayıcı|tarayici|browser\b/.test(
      normalized,
    )

  let s = scoreText(
    normalized,
    [
      'mobil uygulama',
      'telefon uygulaması',
      'telefon uygulamasi',
      'ios',
      'android',
      'flutter',
      'react native',
      'react-native',
      'swift',
      'kotlin',
      'app store',
      'play store',
      'uygulama mağazası',
      'uygulama magazasi',
      'native',
    ],
    2,
  )

  if (hasMobilKeyword(normalized) && !mobilUyumluWeb) {
    s += 5
  }
  return s
}

export function inferCategory(input: string): ProjectCategory {
  const { normalized } = analyzeBusinessInput(input)
  if (!normalized) return 'Web Sitesi'

  const scores: Record<ProjectCategory, number> = {
    'Mobil Uygulama': mobileAppIntentScore(normalized),
    'E-Ticaret': scoreText(normalized, [
      'ürün',
      'satış',
      'sipariş',
      'sepet',
      'kategori',
      'e-ticaret',
      'eticaret',
      'mağaza',
      'magaza',
      'vitrin',
      'ödeme',
      'odeme',
      'katalog',
    ]),
    'Yönetim Paneli': scoreText(normalized, [
      'panel',
      'yönetim',
      'yonetim',
      'dashboard',
      'admin',
      'operasyon',
      'iç sistem',
      'ic sistem',
    ]),
    'Veri Takip Sistemi': scoreText(normalized, [
      'stok',
      'envanter',
      'depo',
      'takip',
      'rapor',
      'analiz',
      'tablo',
      'grafik',
      'excel',
      'veri',
    ]),
    'Başvuru / İnsan Kaynakları': scoreText(normalized, [
      'başvuru',
      'basvuru',
      'cv',
      'aday',
      'stajyer',
      'işe alım',
      'ise alim',
      'ik',
      'insan kaynak',
      'mülakat',
      'mulakat',
      'iş ilanı',
      'is ilani',
    ]),
    'Rezervasyon Sistemi': scoreText(normalized, [
      'rezervasyon',
      'randevu',
      'masa',
      'kafe',
      'restoran',
      'menü',
      'menu',
      'sipariş ekran',
    ]),
    'Web Sitesi': scoreText(normalized, [
      'web',
      'site',
      'kurumsal',
      'tanıtım',
      'tanitim',
      'iletişim',
      'iletisim',
      'biz kimiz',
      'landing',
    ]),
    'İçerik Yönetimi': scoreText(normalized, [
      'içerik',
      'icerik',
      'blog',
      'duyuru',
      'haber',
      'paylaşım',
      'paylasim',
      'yayın',
      'yayin',
    ]),
    Otomasyon: scoreText(normalized, [
      'otomasyon',
      'otomatik',
      'entegrasyon',
      'iş akışı',
      'is akisi',
      'bildirim',
      'zamanlanmış',
    ]),
    'Dijital Pazarlama Destek': scoreText(normalized, [
      'pazarlama',
      'seo',
      'reklam',
      'sosyal medya',
      'google',
      'meta',
      'kampanya',
    ]),
  }

  if (scores['E-Ticaret'] > 0 && scores['Web Sitesi'] > 0) {
    scores['E-Ticaret'] += 2
  }
  if (scores['Veri Takip Sistemi'] > 0 && scores['Yönetim Paneli'] > 0) {
    scores['Yönetim Paneli'] += 1.5
  }

  let best: ProjectCategory = 'Web Sitesi'
  let max = -1
  for (const c of PROJECT_DRAFT_CATEGORIES) {
    if (scores[c] > max) {
      max = scores[c]
      best = c
    }
  }
  if (max <= 0) {
    if (normalized.includes('stok') || normalized.includes('envanter')) return 'Veri Takip Sistemi'
    if (normalized.includes('başvuru') || normalized.includes('basvuru')) {
      return 'Başvuru / İnsan Kaynakları'
    }
    const mobilUyumluWeb =
      normalized.includes('mobil uyumlu') ||
      normalized.includes('responsive') ||
      /\bweb\s*sitesi\b|website|internet\s+sitesi/.test(normalized)
    if (hasMobilKeyword(normalized) && !mobilUyumluWeb) return 'Mobil Uygulama'
    return 'Web Sitesi'
  }
  return best
}

export const ENGAGEMENT_LABEL: Record<EngagementProjectType, string> = {
  'mikro-staj': 'Mikro-staj',
  'part-time': 'Part-time (yarı zamanlı)',
  'proje-bazli': 'Proje bazlı',
  'yeni-mezun-aday': 'Yeni mezun adayı',
}

const ENGAGEMENT_WORK: Record<EngagementProjectType, StudentAvailability> = {
  'mikro-staj': 'staj',
  'part-time': 'part-time',
  'proje-bazli': 'proje-bazli',
  'yeni-mezun-aday': 'tam-zamanli-aday',
}

export function inferProjectType(input: string): EngagementProjectType {
  const { normalized } = analyzeBusinessInput(input)
  const sStaj = scoreText(normalized, [
    'staj',
    'stajyer',
    'mikro',
    'öğrenci',
    'ogrenci',
    'üniversite',
    'universite',
  ])
  const sPart = scoreText(normalized, ['part-time', 'yarı zaman', 'yari zaman', 'haftada', 'esnek saat'])
  const sGrad = scoreText(normalized, ['yeni mezun', 'mezun', 'tam zaman', 'kariyer', 'işe başlama'])
  const sProje = scoreText(normalized, ['proje', 'teslim', 'faz', 'mvp', 'sprint'])

  if (sStaj >= sPart && sStaj >= sGrad && sStaj >= 1) return 'mikro-staj'
  if (sGrad >= sPart && sGrad >= 2) return 'yeni-mezun-aday'
  if (sPart >= 1) return 'part-time'
  if (sProje >= 1 || sStaj === 0) return 'proje-bazli'
  return 'proje-bazli'
}

/** Proje tipi (mikro-staj, part-time, …) → öğrenci çalışma modeli */
export function inferEngagementWorkModel(input: string): StudentAvailability {
  return ENGAGEMENT_WORK[inferProjectType(input)]
}

export function collaborationToWorkSite(mode: CollaborationMode): WorkSiteMode {
  if (mode === 'uzaktan') return 'uzaktan'
  if (mode === 'yerinde') return 'yuz-yuze'
  return 'esnek'
}

/** Çalışma / iş birliği modeli: uzaktan, hibrit, yerinde */
export function inferWorkModel(input: string): CollaborationMode {
  const { normalized } = analyzeBusinessInput(input)
  const uz = scoreText(normalized, ['uzaktan', 'remote', 'evden', 'online', 'video'])
  const yz = scoreText(normalized, ['yerinde', 'ofiste', 'mağaza', 'magaza', 'işyeri', 'isyeri', 'yüz yüze', 'yuz yuze'])
  const hy = scoreText(normalized, ['hibrit', 'haftada bir', 'bazen ofis', 'karma'])

  if (hy >= uz && hy >= yz && hy >= 1) return 'hibrit'
  if (yz > uz) return 'yerinde'
  if (uz > yz) return 'uzaktan'
  const cat = inferCategory(input)
  if (cat === 'Rezervasyon Sistemi' || cat === 'E-Ticaret') return 'yerinde'
  if (cat === 'Başvuru / İnsan Kaynakları' || cat === 'Dijital Pazarlama Destek') return 'uzaktan'
  return 'hibrit'
}

interface SkillRule {
  name: string
  keywords: string[]
  level: SkillLevel
}

const SKILL_RULES: SkillRule[] = [
  { name: 'React', keywords: ['web', 'site', 'arayüz', 'arayuz', 'panel', 'react'], level: 'orta' },
  { name: 'TypeScript', keywords: ['typescript', 'tip', 'kod', 'geliştir', 'gelistir'], level: 'orta' },
  { name: 'UI/UX', keywords: ['modern', 'tasarım', 'tasarim', 'kullanıcı', 'kullanici', 'arayüz'], level: 'orta' },
  { name: 'Responsive Design', keywords: ['mobil', 'telefon', 'tablet', 'uyumlu'], level: 'orta' },
  { name: 'Form Yönetimi', keywords: ['form', 'başvuru', 'basvuru', 'kayıt', 'kayit', 'giriş'], level: 'orta' },
  { name: 'Dashboard Geliştirme', keywords: ['panel', 'dashboard', 'rapor', 'grafik'], level: 'ileri' },
  { name: 'SQL Mantığı', keywords: ['veri', 'stok', 'sql', 'tablo', 'sorgu', 'kayıt'], level: 'orta' },
  { name: 'Veri Görselleştirme', keywords: ['grafik', 'rapor', 'analiz', 'dashboard'], level: 'orta' },
  { name: 'İçerik Yönetimi', keywords: ['içerik', 'icerik', 'blog', 'duyuru'], level: 'orta' },
  { name: 'E-Ticaret Mantığı', keywords: ['sipariş', 'siparis', 'sepet', 'ürün', 'urun', 'katalog'], level: 'ileri' },
  { name: 'Otomasyon Mantığı', keywords: ['otomasyon', 'otomatik', 'bildirim', 'akış'], level: 'orta' },
  { name: 'Excel / Raporlama', keywords: ['excel', 'rapor', 'tablo', 'export'], level: 'baslangic' },
  { name: 'SEO Temelleri', keywords: ['seo', 'google', 'arama', 'kurumsal web'], level: 'baslangic' },
]

function difficultyToSkillLevel(d: ProjectDifficulty): SkillLevel {
  if (d === 'kolay') return 'orta'
  if (d === 'orta') return 'ileri'
  return 'uzman'
}

export function inferSkills(input: string): SkillEntry[] {
  const { normalized } = analyzeBusinessInput(input)
  const cat = inferCategory(input)
  const diff = inferDifficulty(input)
  const bump = difficultyToSkillLevel(diff)
  const out: SkillEntry[] = []
  const seen = new Set<string>()

  const push = (name: string, level: SkillLevel) => {
    const k = name.toLowerCase()
    if (seen.has(k)) return
    seen.add(k)
    out.push({ name, level })
  }

  for (const rule of SKILL_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      const lv =
        bump === 'uzman' || rule.level === 'ileri'
          ? bump === 'uzman'
            ? 'ileri'
            : rule.level
          : rule.level
      push(rule.name, lv)
    }
  }

  if (cat === 'E-Ticaret') {
    push('E-Ticaret Mantığı', 'ileri')
    push('React', 'ileri')
    push('UI/UX', 'orta')
  }
  if (cat === 'Yönetim Paneli' || cat === 'Veri Takip Sistemi') {
    push('Dashboard Geliştirme', 'ileri')
    push('SQL Mantığı', 'orta')
  }
  if (cat === 'Başvuru / İnsan Kaynakları') {
    push('Form Yönetimi', 'orta')
    push('React', 'orta')
  }
  if (cat === 'Rezervasyon Sistemi') {
    push('UI/UX', 'ileri')
    push('React', 'orta')
  }
  if (cat === 'İçerik Yönetimi' || cat === 'Dijital Pazarlama Destek') {
    push('İçerik Yönetimi', 'ileri')
    push('SEO Temelleri', 'orta')
  }
  if (cat === 'Web Sitesi') {
    push('React', 'orta')
    push('Responsive Design', 'orta')
  }
  if (cat === 'Mobil Uygulama') {
    push('React Native / Flutter (mobil)', 'ileri')
    push('UI/UX', 'ileri')
    push('TypeScript', 'orta')
  }
  if (cat === 'Otomasyon') {
    push('Otomasyon Mantığı', 'ileri')
    push('TypeScript', 'orta')
  }

  if (out.length < 3) {
    push('React', 'orta')
    push('UI/UX', 'baslangic')
    push('Form Yönetimi', 'baslangic')
  }

  return out.slice(0, 8)
}

const ROLE_POOL: { role: string; keywords: string[] }[] = [
  {
    role: 'Mobil Geliştirici (iOS/Android)',
    keywords: ['mobil uygulama', 'ios', 'android', 'flutter', 'react native', 'play store', 'app store'],
  },
  { role: 'Frontend Geliştirici', keywords: ['web', 'arayüz', 'react', 'site', 'panel'] },
  { role: 'UI/UX Tasarımcı', keywords: ['tasarım', 'kullanıcı', 'modern', 'menü', 'vitrin'] },
  { role: 'Backend Mantığına Hakim Geliştirici', keywords: ['veri', 'api', 'kayıt', 'stok', 'sipariş'] },
  { role: 'Veri Giriş / Operasyon Destek', keywords: ['stok', 'envanter', 'excel', 'operasyon'] },
  { role: 'Dijital Pazarlama Destek', keywords: ['pazarlama', 'seo', 'sosyal', 'kampanya'] },
  { role: 'Proje Koordinasyon Destek', keywords: ['süreç', 'ekip', 'koordinasyon', 'teslim'] },
]

export function inferSuggestedRoles(input: string): string[] {
  const { normalized } = analyzeBusinessInput(input)
  const cat = inferCategory(input)
  const roles: string[] = []
  for (const { role, keywords } of ROLE_POOL) {
    if (keywords.some((k) => normalized.includes(k))) roles.push(role)
  }
  if (cat === 'Mobil Uygulama') {
    if (!roles.includes('Mobil Geliştirici (iOS/Android)')) roles.push('Mobil Geliştirici (iOS/Android)')
    if (!roles.includes('UI/UX Tasarımcı')) roles.push('UI/UX Tasarımcı')
    if (!roles.includes('Backend Mantığına Hakim Geliştirici')) roles.push('Backend Mantığına Hakim Geliştirici')
  }
  if (cat === 'E-Ticaret' || cat === 'Web Sitesi') {
    if (!roles.includes('Frontend Geliştirici')) roles.push('Frontend Geliştirici')
    if (!roles.includes('UI/UX Tasarımcı')) roles.push('UI/UX Tasarımcı')
  }
  if (cat === 'Yönetim Paneli' || cat === 'Veri Takip Sistemi') {
    if (!roles.includes('Backend Mantığına Hakim Geliştirici')) roles.push('Backend Mantığına Hakim Geliştirici')
    if (!roles.includes('Veri Giriş / Operasyon Destek')) roles.push('Veri Giriş / Operasyon Destek')
  }
  if (cat === 'Başvuru / İnsan Kaynakları') {
    roles.push('Frontend Geliştirici', 'Proje Koordinasyon Destek')
  }
  if (cat === 'Dijital Pazarlama Destek') {
    roles.push('Dijital Pazarlama Destek', 'İçerik editörü desteği')
  }
  const uniq = [...new Set(roles)]
  return uniq.slice(0, 6)
}

function slugifyToken(t: string): string {
  const ascii = t
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
  return ascii
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32)
}

export function inferTags(input: string): string[] {
  const { tokens, normalized } = analyzeBusinessInput(input)
  const cat = inferCategory(input)
  const tags = new Set<string>()

  const catSlug: Record<ProjectCategory, string> = {
    'Web Sitesi': 'web',
    'Mobil Uygulama': 'mobil-uygulama',
    'Yönetim Paneli': 'dashboard',
    'E-Ticaret': 'e-ticaret',
    Otomasyon: 'otomasyon',
    'Veri Takip Sistemi': 'veri-takip',
    'Başvuru / İnsan Kaynakları': 'basvuru',
    'Rezervasyon Sistemi': 'rezervasyon',
    'İçerik Yönetimi': 'icerik-yonetimi',
    'Dijital Pazarlama Destek': 'dijital-pazarlama',
  }
  tags.add(catSlug[cat])

  const important = [
    'mobilya',
    'kafe',
    'restoran',
    'stok',
    'sipariş',
    'siparis',
    'stajyer',
    'panel',
    'menü',
    'menu',
    'kurumsal',
  ]
  for (const w of important) {
    if (normalized.includes(w)) tags.add(w.replace('ş', 's').replace('ı', 'i').replace('ö', 'o'))
  }

  for (const tok of tokens) {
    if (tok.length < 4) continue
    if (['için', 'gibi', 'olan', 'bile', 'çok', 'veya', 'istiyoruz', 'istiyorum'].includes(tok)) continue
    const s = slugifyToken(tok)
    if (s.length >= 3) tags.add(s)
    if (tags.size >= 8) break
  }

  return [...tags].filter(Boolean).slice(0, 8)
}

export function inferDifficulty(input: string): ProjectDifficulty {
  const { normalized } = analyzeBusinessInput(input)
  const hard = scoreText(normalized, [
    'ödeme',
    'odeme',
    'entegrasyon',
    'çok kullanıcı',
    'guvenlik',
    'e-ticaret',
    'gerçek zaman',
    'raporlama',
    'otomasyon',
  ])
  const easy = scoreText(normalized, ['basit', 'tek sayfa', 'minimal', 'hızlı', 'hizli', 'küçük', 'kucuk', 'sadece'])

  if (hard >= 3) return 'ileri'
  if (hard >= 1 && easy === 0) return 'orta'
  if (easy >= 2 && hard === 0) return 'kolay'
  const cat = inferCategory(input)
  if (cat === 'E-Ticaret' || cat === 'Otomasyon') return 'orta'
  if (cat === 'Web Sitesi' && easy) return 'kolay'
  return 'orta'
}

export function inferEstimatedDuration(input: string): string {
  const d = inferDifficulty(input)
  const cat = inferCategory(input)
  if (d === 'kolay') return '2-4 hafta'
  if (d === 'ileri') return cat === 'E-Ticaret' || cat === 'Otomasyon' ? '2-3 ay' : '1-2 ay'
  return '1-2 ay'
}

function titleForCategory(cat: ProjectCategory, hint: string): string {
  const h = hint.slice(0, 80)
  const templates: Record<ProjectCategory, string> = {
    'E-Ticaret': 'E-Ticaret ve Ürün Vitrin Çözümü',
    'Yönetim Paneli': 'Operasyon Yönetim Paneli',
    'Mobil Uygulama': 'Mobil Uygulama (iOS / Android)',
    'Web Sitesi': 'Kurumsal Web Sitesi ve Tanıtım',
    'Veri Takip Sistemi': 'Stok ve Veri Takip Sistemi',
    'Başvuru / İnsan Kaynakları': 'Başvuru ve Aday Takip Sistemi',
    'Rezervasyon Sistemi': 'Rezervasyon ve Hizmet Arayüzü',
    'İçerik Yönetimi': 'İçerik Yönetim ve Yayın Altyapısı',
    Otomasyon: 'Süreç Otomasyonu ve Entegrasyon',
    'Dijital Pazarlama Destek': 'Dijital Pazarlama ve Görünürlük Desteği',
  }
  if (h.includes('mobilya')) return 'Mobilya E-Ticaret Web Sitesi'
  if (h.includes('kafe') || h.includes('restoran')) return 'Kafe Rezervasyon ve Menü Yönetim Arayüzü'
  if (h.includes('stajyer') || h.includes('başvuru') || h.includes('basvuru')) {
    return 'Stajyer Başvuru Takip Sistemi'
  }
  if (h.includes('stok') || h.includes('envanter')) return 'Stok Takip ve Yönetim Paneli'
  return templates[cat]
}

export function generateProjectTitle(input: string): string {
  const { raw, normalized } = analyzeBusinessInput(input)
  if (!raw) return 'Yeni Dijital Proje'
  const cat = inferCategory(input)
  return titleForCategory(cat, normalized)
}

export function generateSummary(input: string): string {
  const { raw } = analyzeBusinessInput(input)
  const cat = inferCategory(input)
  if (!raw) {
    return 'İşletmenizin dijital ihtiyacı için yapılandırılmış bir proje taslağı oluşturulabilir.'
  }
  const short = raw.length > 220 ? `${raw.slice(0, 217)}…` : raw
  return `İhtiyaç özeti: ${short} Bu kapsamda “${cat}” odaklı, ölçülebilir teslimat hedefiyle ilerlenebilir.`
}

export function generateBusinessDescription(input: string): string {
  const { raw } = analyzeBusinessInput(input)
  const cat = inferCategory(input)
  if (!raw) {
    return 'İşletmenizin hedeflerini netleştirmek için aşağıdaki teknik çerçeve önerilir. Metninizi güncelleyerek kapsamı daraltabilir veya genişletebilirsiniz.'
  }
  return `${raw.trim()}

İşletme açısından bakıldığında bu talep, müşteri veya iç ekiplerinizin dijital kanallar üzerinden daha düzenli bilgi alması ve süreçlerin tek noktadan yürütülmesi ihtiyacını karşılamayı hedefler. Çözüm “${cat}” kategorisinde konumlandırılmıştır; teslimat aşamaları ve öncelikler ilan yayınlandıktan sonra aday ile birlikte netleştirilebilir.`
}

export function generateTechnicalDescription(input: string): string {
  const cat = inferCategory(input)
  const { normalized } = analyzeBusinessInput(input)

  const solutionLine: Record<ProjectCategory, string> = {
    'Web Sitesi':
      'Bu proje, kurumsal kimliğinizi yansıtan sayfalar, iletişim ve temel içerik alanlarını içeren web tabanlı bir çözüm olarak planlanabilir.',
    'Mobil Uygulama':
      'Bu proje, iOS ve/veya Android hedefli; mağaza yayını, cihaz izinleri ve çevrimdışı/performans ihtiyaçları gözetilen mobil uygulama mimarisinde planlanabilir (native veya çapraz platform).',
    'E-Ticaret':
      'Bu proje, ürün listeleme, kategori yönetimi, temel sipariş toplama akışı ve yönetim paneli içeren web tabanlı bir çözüm olarak planlanabilir.',
    'Yönetim Paneli':
      'Bu proje, operasyon verilerinin girişi, listelenmesi ve güncellenmesi için web tabanlı bir yönetim paneli mimarisinde kurgulanabilir.',
    'Veri Takip Sistemi':
      'Bu proje, stok, hareket veya operasyon kayıtlarının izlendiği; filtreleme ve raporlama işlevlerini destekleyen bir veri takip arayüzü olarak planlanabilir.',
    'Başvuru / İnsan Kaynakları':
      'Bu proje, başvuru formları, aday kayıtları ve durum takibini tek çatı altında toplayan web tabanlı bir başvuru yönetim çözümü olarak planlanabilir.',
    'Rezervasyon Sistemi':
      'Bu proje, rezervasyon veya sipariş öncesi bilgilendirme, menü veya hizmet sunumu ile personel tarafında sade bir kontrol görünümünü kapsayan bir arayüz olarak planlanabilir.',
    'İçerik Yönetimi':
      'Bu proje, içerik girişi, yayınlama ve arşivleme ihtiyaçlarını karşılayan web tabanlı bir içerik yönetim yapısında planlanabilir.',
    Otomasyon:
      'Bu proje, tekrarlayan iş adımlarını azaltmaya yönelik bildirim, tetikleyici ve basit entegrasyon mantığını içeren bir otomasyon çerçevesinde planlanabilir.',
    'Dijital Pazarlama Destek':
      'Bu proje, içerik planı, yayın takibi ve temel performans özetlerinin görüntülendiği destekleyici bir panel veya araç seti olarak planlanabilir.',
  }

  const flow =
    normalized.includes('sipariş') || normalized.includes('siparis')
      ? 'Kullanıcı tarafında ürün keşfi, sepet ve sipariş özetine kadar sade bir akış; yönetici tarafında sipariş ve içerik güncellemeleri hedeflenmelidir.'
      : normalized.includes('başvuru') || normalized.includes('basvuru')
        ? 'Adayların form ile başvurması, listeler üzerinden durum güncellemesi ve not alanları ile sürecin izlenmesi temel akış olarak önerilir.'
        : normalized.includes('rezervasyon') || normalized.includes('randevu')
          ? 'Müsaitlik veya talep girişi, onay ve müşteri bilgilendirmesi adımları sade bir kullanıcı deneyimiyle kurgulanmalıdır.'
          : 'Kullanıcı tarafında bilgi görüntüleme ve gerekirse form tabanlı etkileşim; yönetici tarafında kayıt düzenleme ve durum takibi ön planda tutulmalıdır.'

  const admin =
    'Yönetim tarafında içerik güncelleme, liste görünümleri ve temel yetkilendirme mantığına uygun ekranlar bulunmalıdır.'

  const mobile =
    'Kullanıcı deneyimi açısından mobil uyumlu, hızlı yüklenen ve erişilebilirlik ilkelerine uygun bir arayüz hedeflenmelidir.'

  const focus =
    'Geliştirme odağı; net veri modelleri, tutarlı bileşen yapısı, form doğrulama ve hata yönetimi ile sürdürülebilir bir kod tabanıdır.'

  return `${solutionLine[cat]}

Temel kullanıcı akışı şu şekilde düşünülebilir: ${flow}

${admin}

${mobile}

Temel fonksiyonlar; listeleme, filtreleme, arama benzeri yardımcı işlevler ve gerektiğinde dışa aktarım veya yazdırma dostu görünümlerle desteklenebilir.

${focus}`
}

function inferTeamStructureFromPrompt(input: string): TeamRoleSlot[] {
  const cat = inferCategory(input)
  if (cat === 'Mobil Uygulama') {
    return [
      { role: 'Mobil Geliştirici (iOS/Android)', requiredCount: 1 },
      { role: 'UI/UX Tasarımcı', requiredCount: 1 },
    ]
  }
  const roles = inferSuggestedRoles(input)
  if (roles.length >= 2) {
    return roles.slice(0, 4).map((role) => ({ role, requiredCount: 1 }))
  }
  const { normalized } = analyzeBusinessInput(input)
  if (normalized.includes('e-ticaret') || normalized.includes('eticaret') || normalized.includes('mağaza')) {
    return [
      { role: 'Frontend Developer', requiredCount: 1 },
      { role: 'UI/UX Designer', requiredCount: 1 },
      { role: 'Backend / API mantığı', requiredCount: 1 },
    ]
  }
  if (normalized.includes('rezervasyon') || normalized.includes('sipariş') || normalized.includes('siparis')) {
    return [
      { role: 'Frontend Developer', requiredCount: 1 },
      { role: 'UI/UX Designer', requiredCount: 1 },
    ]
  }
  return [{ role: roles[0] || 'Proje katılımcısı', requiredCount: 1 }]
}

/** Kural tabanlı taslak (Gemini yok / hata durumunda fallback). */
export function buildProjectDraftFromPromptRuleBased(input: string): AiProjectDraft {
  const engagementKey = inferProjectType(input)
  const collaborationMode = inferWorkModel(input)
  const workSite = collaborationToWorkSite(collaborationMode)
  const workModel = inferEngagementWorkModel(input)
  const difficulty = inferDifficulty(input)
  const expectedLevel: SkillLevel =
    difficulty === 'kolay' ? 'orta' : difficulty === 'orta' ? 'ileri' : 'uzman'
  const suggestedRoles = inferSuggestedRoles(input)
  const teamStructure = inferTeamStructureFromPrompt(input)

  return {
    title: generateProjectTitle(input),
    summary: generateSummary(input),
    description: generateBusinessDescription(input),
    technicalDescription: generateTechnicalDescription(input),
    category: inferCategory(input),
    projectType: ENGAGEMENT_LABEL[engagementKey],
    workModel,
    collaborationMode,
    workSite,
    requiredSkills: inferSkills(input),
    suggestedRoles,
    teamStructure,
    tags: inferTags(input),
    difficulty,
    estimatedDuration: inferEstimatedDuration(input),
    expectedLevel,
    engagementKey,
  }
}

/** Önce Gemini (JSON), hata veya anahtar yoksa kural tabanlı taslak. */
export async function buildProjectDraftFromPrompt(input: string): Promise<AiProjectDraft> {
  const fallback = buildProjectDraftFromPromptRuleBased(input)
  const { fetchGeminiProjectDraft } = await import('./geminiProjectDraft')
  return fetchGeminiProjectDraft(input.trim(), fallback)
}

export type { BudgetEstimate } from './projectBudget'
export { estimateProjectBudget } from './projectBudget'
