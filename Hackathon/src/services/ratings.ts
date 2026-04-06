import type { Rating } from '../types'
import { readJson, writeJson } from './storage'
import { STORAGE } from './storageKeys'

export function getRatings(): Rating[] {
  return readJson<Rating[]>(STORAGE.RATINGS, [])
}

export function saveRatings(list: Rating[]): void {
  writeJson(STORAGE.RATINGS, list)
}

/** toUserId alınan tüm puanlar (herkes profilde görebilir). */
export function getPublicRatingSummary(userId: string): {
  average: number | null
  count: number
} {
  const list = getRatings().filter((r) => r.toUserId === userId)
  if (!list.length) return { average: null, count: 0 }
  const sum = list.reduce((a, r) => a + r.score, 0)
  return {
    average: Math.round((sum / list.length) * 10) / 10,
    count: list.length,
  }
}

export function getAverageRatingForUser(userId: string): number | null {
  return getPublicRatingSummary(userId).average
}

export function getRating(
  fromUserId: string,
  toUserId: string,
  projectId: string,
): Rating | undefined {
  return getRatings().find(
    (r) => r.fromUserId === fromUserId && r.toUserId === toUserId && r.projectId === projectId,
  )
}

export function upsertRating(entry: Rating): void {
  const list = getRatings().filter(
    (r) =>
      !(
        r.fromUserId === entry.fromUserId &&
        r.toUserId === entry.toUserId &&
        r.projectId === entry.projectId
      ),
  )
  list.push(entry)
  saveRatings(list)
}

export function removeRatingsForProject(projectId: string): void {
  saveRatings(getRatings().filter((r) => r.projectId !== projectId))
}
