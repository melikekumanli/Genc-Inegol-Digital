import type { BusinessProfile, Weekday } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

type StoredBiz = Partial<BusinessProfile> & { userId?: string }

export function getBusinessProfiles(): BusinessProfile[] {
  const raw = readJson<StoredBiz[]>(STORAGE.BUSINESS_PROFILES, [])
  return raw
    .filter((row) => row.userId)
    .map((row) => ({
      userId: row.userId!,
      companyName: row.companyName ?? '',
      sector: row.sector ?? '',
      description: row.description ?? '',
      location: row.location ?? '',
      contactName: row.contactName ?? '',
      operatingDays: (row.operatingDays as Weekday[])?.length ? row.operatingDays! : [],
    }))
}

export function saveBusinessProfiles(list: BusinessProfile[]): void {
  writeJson(STORAGE.BUSINESS_PROFILES, list)
}

export function getBusinessProfileByUserId(userId: string): BusinessProfile | undefined {
  return getBusinessProfiles().find((p) => p.userId === userId)
}

export function upsertBusinessProfile(profile: BusinessProfile): void {
  const list = getBusinessProfiles().filter((p) => p.userId !== profile.userId)
  list.push(profile)
  saveBusinessProfiles(list)
}
