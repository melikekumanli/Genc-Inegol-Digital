import type { ActivityEntry } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

export function getActivity(): ActivityEntry[] {
  return readJson<ActivityEntry[]>(STORAGE.ACTIVITY, [])
}

export function saveActivity(list: ActivityEntry[]): void {
  writeJson(STORAGE.ACTIVITY, list)
}

export function pushActivity(message: string, kind: ActivityEntry['kind']): void {
  const list = getActivity()
  list.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    at: new Date().toISOString(),
    kind,
  })
  saveActivity(list.slice(0, 80))
}
