export type UserRole = 'student' | 'business' | 'admin' | 'university'

export type SkillLevel = 'baslangic' | 'orta' | 'ileri' | 'uzman'

export type StudentAvailability =
  | 'staj'
  | 'part-time'
  | 'proje-bazli'
  | 'tam-zamanli-aday'

/** Çalışma yeri tercihi */
export type WorkSiteMode = 'yuz-yuze' | 'uzaktan' | 'esnek'

/** Haftanın günü (kod anahtarı) */
export type Weekday = 'pzt' | 'sal' | 'car' | 'per' | 'cum' | 'cts' | 'paz'

/** İş birliği / çalışma şekli (işletme ilanı) */
export type CollaborationMode = 'uzaktan' | 'hibrit' | 'yerinde'

/** Proje zorluk tahmini */
export type ProjectDifficulty = 'kolay' | 'orta' | 'ileri'

/** İlan ücret bilgisi (opsiyonel; AI önerisi ile desteklenir) */
export type ProjectBudgetType = 'not_specified' | 'free' | 'range' | 'fixed'

/** AI asistanının önerdiği proje tipi (öğrenci eşleştirmesi için workModel’e map edilir) */
export type EngagementProjectType = 'mikro-staj' | 'part-time' | 'proje-bazli' | 'yeni-mezun-aday'

export type ProjectStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'completed'
  | 'rejected'

export type ApplicationStatus =
  | 'awaiting_university'
  | 'university_rejected'
  | 'awaiting_business'
  | 'reviewing'
  | 'approved'
  | 'rejected'

/** Öğrenci–proje atamasının yaşam döngüsü */
export type AssignmentStatus = 'assigned' | 'active' | 'completed'

/** İlanda tanımlanan ekip pozisyonu */
export interface TeamRoleSlot {
  role: string
  requiredCount: number
}

/** Proje ekibindeki öğrenci kaydı */
export interface ProjectTeamMember {
  id: string
  projectId: string
  studentUserId: string
  role: string
  status: AssignmentStatus
  joinedAt: string
  completedAt?: string
}

export interface ProjectAssignment {
  id: string
  projectId: string
  studentUserId: string
  /** Örn. Frontend geliştirici, Stajyer */
  roleLabel: string
  status: AssignmentStatus
  assignedAt: string
  startedAt?: string
  completedAt?: string
}

export interface SkillEntry {
  name: string
  level: SkillLevel
}

export interface User {
  id: string
  role: UserRole
  name: string
  email: string
  password: string
  createdAt: string
  /** Eşleşme sonrası paylaşım; profilde gizli kalır */
  phone?: string
  linkedin?: string
}

export interface StudentProfile {
  userId: string
  department: string
  classYear: number
  skills: SkillEntry[]
  interests: string[]
  availabilities: StudentAvailability[]
  /** Yüz yüze / uzaktan / esnek */
  workSitePreference: WorkSiteMode
  /** Çalışabileceği günler */
  availableDays: Weekday[]
  portfolioSummary: string
  portfolioLink: string
  previousProjectTags: string[]
  bio: string
}

export interface BusinessProfile {
  userId: string
  companyName: string
  sector: string
  description: string
  location: string
  contactName: string
  /** İşletmenin proje/operasyon için tercih ettiği günler */
  operatingDays: Weekday[]
}

export interface Project {
  id: string
  businessUserId: string
  title: string
  /** İş odaklı kısa özet (1–2 cümle) */
  summary: string
  /** İşletmeye yönelik detaylı açıklama */
  description: string
  /** Teknik gereksinim özeti (aday ve üniversite için) */
  technicalDescription: string
  category: string
  /** Görünen proje tipi etiketi (ör. Proje bazlı, Mikro-staj) */
  projectType: string
  workModel: StudentAvailability
  requiredSkills: SkillEntry[]
  tags: string[]
  duration: string
  status: ProjectStatus
  expectedLevel: SkillLevel
  createdAt: string
  workSite: WorkSiteMode
  projectDays: Weekday[]
  /** Uzaktan / hibrit / yerinde */
  collaborationMode: CollaborationMode
  /** AI / işletme: önerilen roller */
  suggestedRoles: string[]
  /** Ekip pozisyonları (boş = tekil katılım, eski davranış) */
  teamStructure?: TeamRoleSlot[]
  /** Opsiyonel üst sınır (gösterim / doğrulama yardımcısı) */
  maxTeamSize?: number
  /** Tahmini zorluk */
  difficulty: ProjectDifficulty
  /** İlk öğrenci çalışmaya başladığında */
  startedAt?: string
  /** Proje tamamlandığında */
  completedAt?: string
  /** Tamamlanan işin kısa özeti (çıktı) */
  projectOutcomeSummary?: string
  budgetType?: ProjectBudgetType
  budgetMin?: number
  budgetMax?: number
  budgetFixed?: number
  /** Kural tabanlı AI ücret bandı (TL) */
  aiSuggestedMin?: number
  aiSuggestedMax?: number
}

export interface Application {
  id: string
  projectId: string
  studentUserId: string
  coverNote: string
  aiScore: number
  aiLabel: string
  aiReasons: string[]
  status: ApplicationStatus
  createdAt: string
  /** Başvurulan pozisyon (ekip ilanlarında zorunlu) */
  appliedRole?: string
  /** Çoklu aynı rol adı için hedef slot */
  appliedSlotKey?: string
  /** Onay sonrası görünen rol etiketi */
  roleLabel?: string
  /** İşletme onayı (approved) ile iletişim açılır */
  isMatched?: boolean
}

export interface ActivityEntry {
  id: string
  message: string
  at: string
  kind: 'project' | 'application' | 'admin'
}

export interface MatchInsights {
  strengths: string[]
  partial: string[]
  gaps: string[]
}

export interface MatchResult {
  score: number
  label: string
  reasons: string[]
  summary: string
  breakdown: {
    skills: number
    experience: number
    interests: number
    workModel: number
    workSite: number
    schedule: number
    projectType: number
    portfolio: number
  }
  insights: MatchInsights
}

export interface RankedCandidate {
  userId: string
  studentProfile: StudentProfile
  user: User
  match: MatchResult
}

/** Bir kullanıcının diğerini (aynı proje bağlamında) puanlaması */
export interface Rating {
  id: string
  fromUserId: string
  toUserId: string
  projectId: string
  score: number
  comment: string
  createdAt: string
}
