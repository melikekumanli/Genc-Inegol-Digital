import type { User } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

export function getUsers(): User[] {
  return readJson<User[]>(STORAGE.USERS, [])
}

export function saveUsers(users: User[]): void {
  writeJson(STORAGE.USERS, users)
}

export function getUserById(id: string): User | undefined {
  return getUsers().find((u) => u.id === id)
}

export function getUserByEmail(email: string): User | undefined {
  const e = email.trim().toLowerCase()
  return getUsers().find((u) => u.email.toLowerCase() === e)
}

export function addUser(user: User): void {
  const users = getUsers()
  users.push(user)
  saveUsers(users)
}

export function updateUser(id: string, patch: Partial<User>): void {
  const users = getUsers().map((u) => (u.id === id ? { ...u, ...patch } : u))
  saveUsers(users)
}
