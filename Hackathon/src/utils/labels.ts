import type {
  ApplicationStatus,
  CollaborationMode,
  ProjectDifficulty,
  ProjectStatus,
  StudentAvailability,
  Weekday,
  WorkSiteMode,
} from '../types'

export const projectStatusLabel: Record<ProjectStatus, string> = {
  draft: 'Taslak',
  pending: 'Onay Bekliyor',
  active: 'Aktif',
  completed: 'Tamamlandı',
  rejected: 'Reddedildi',
}

export const applicationStatusLabel: Record<ApplicationStatus, string> = {
  awaiting_university: 'Üniversite onayında',
  university_rejected: 'Üniversite reddetti',
  awaiting_business: 'İşletmeye iletildi',
  reviewing: 'İşletme inceliyor',
  approved: 'İşletme onayladı',
  rejected: 'İşletme reddetti',
}

export const availabilityLabel: Record<StudentAvailability, string> = {
  staj: 'Staj',
  'part-time': 'Yarı zamanlı',
  'proje-bazli': 'Proje bazlı',
  'tam-zamanli-aday': 'Tam zamanlı aday',
}

export const skillLevelLabel = {
  baslangic: 'Başlangıç',
  orta: 'Orta',
  ileri: 'İleri',
  uzman: 'Uzman',
} as const

export const workSiteLabel: Record<WorkSiteMode, string> = {
  'yuz-yuze': 'Yüz yüze',
  uzaktan: 'Uzaktan',
  esnek: 'Esnek (hibrit)',
}

export const collaborationModeLabel: Record<CollaborationMode, string> = {
  uzaktan: 'Uzaktan',
  hibrit: 'Hibrit',
  yerinde: 'Yerinde',
}

export const projectDifficultyLabel: Record<ProjectDifficulty, string> = {
  kolay: 'Kolay',
  orta: 'Orta',
  ileri: 'İleri',
}

export const WEEKDAY_ORDER: Weekday[] = ['pzt', 'sal', 'car', 'per', 'cum', 'cts', 'paz']

export const weekdayLabel: Record<Weekday, string> = {
  pzt: 'Pazartesi',
  sal: 'Salı',
  car: 'Çarşamba',
  per: 'Perşembe',
  cum: 'Cuma',
  cts: 'Cumartesi',
  paz: 'Pazar',
}
