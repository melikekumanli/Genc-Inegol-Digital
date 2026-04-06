import type { StudentAvailability, StudentProfile, Weekday, WorkSiteMode } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

type StoredStudent = Partial<StudentProfile> & {
  userId?: string
  availability?: StudentAvailability
}

export function getStudentProfiles(): StudentProfile[] {
  const raw = readJson<StoredStudent[]>(STORAGE.STUDENT_PROFILES, [])
  return raw
    .filter((row) => row.userId)
    .map((row) => ({
      userId: row.userId!,
      department: row.department ?? '',
      classYear: row.classYear ?? 1,
      skills: row.skills ?? [],
      interests: row.interests ?? [],
      availabilities:
        row.availabilities?.length
          ? row.availabilities
          : row.availability
            ? [row.availability]
            : ['proje-bazli'],
      workSitePreference: (row.workSitePreference as WorkSiteMode) ?? 'esnek',
      availableDays: (row.availableDays as Weekday[])?.length ? row.availableDays! : [],
      portfolioSummary: row.portfolioSummary ?? '',
      portfolioLink: row.portfolioLink ?? '',
      previousProjectTags: row.previousProjectTags ?? [],
      bio: row.bio ?? '',
    }))
}

export function saveStudentProfiles(list: StudentProfile[]): void {
  writeJson(STORAGE.STUDENT_PROFILES, list)
}

export function getStudentProfileByUserId(userId: string): StudentProfile | undefined {
  return getStudentProfiles().find((p) => p.userId === userId)
}

export function upsertStudentProfile(profile: StudentProfile): void {
  const list = getStudentProfiles().filter((p) => p.userId !== profile.userId)
  list.push(profile)
  saveStudentProfiles(list)
}
