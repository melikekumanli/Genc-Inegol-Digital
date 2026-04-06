import type { User } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'
import { getUserById } from './users'

export function getCurrentUserId(): string | null {
  return readJson<string | null>(STORAGE.CURRENT_USER_ID, null)
}

export function setCurrentUserId(id: string | null): void {
  writeJson(STORAGE.CURRENT_USER_ID, id)
}

export function getCurrentUser(): User | null {
  const id = getCurrentUserId()
  if (!id) return null
  return getUserById(id) ?? null
}

export function loginUser(user: User): void {
  setCurrentUserId(user.id)
}

export function logoutUser(): void {
  setCurrentUserId(null)
}
