import type { BusinessProfile, StudentProfile, User, UserRole } from '../types'
import { addUser, getUserByEmail } from './users'
import { upsertStudentProfile } from './studentProfiles'
import { upsertBusinessProfile } from './businessProfiles'
import { loginUser } from './auth'
import { pushActivity } from './activity'

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function registerAccount(payload: {
  role: UserRole
  name: string
  email: string
  password: string
  /** Eşleşme sonrası paylaşılacak; kayıtta opsiyonel */
  phone?: string
  linkedin?: string
  student?: Omit<StudentProfile, 'userId'>
  business?: Omit<BusinessProfile, 'userId'>
}): User {
  if (payload.role === 'admin') {
    throw new Error('Yönetim rolü self-servis kayıt ile oluşturulamaz.')
  }

  const em = payload.email.trim().toLowerCase()
  if (getUserByEmail(em)) {
    throw new Error('Bu e-posta adresi zaten kayıtlı.')
  }

  const user: User = {
    id: newId('u'),
    role: payload.role,
    name: payload.name.trim(),
    email: em,
    password: payload.password,
    createdAt: new Date().toISOString(),
    phone: payload.phone?.trim() || undefined,
    linkedin: payload.linkedin?.trim() || undefined,
  }

  addUser(user)

  if (payload.role === 'student' && payload.student) {
    const s = payload.student
    upsertStudentProfile({
      ...s,
      userId: user.id,
      workSitePreference: s.workSitePreference ?? 'esnek',
      availableDays: s.availableDays ?? [],
    })
  }
  if (payload.role === 'business' && payload.business) {
    const b = payload.business
    upsertBusinessProfile({
      ...b,
      userId: user.id,
      operatingDays: b.operatingDays ?? [],
    })
  }

  loginUser(user)
  const roleLabel =
    payload.role === 'student'
      ? 'öğrenci'
      : payload.role === 'business'
        ? 'işletme'
        : payload.role === 'university'
          ? 'üniversite'
          : 'kullanıcı'
  pushActivity(`${user.name} platforma ${roleLabel} olarak katıldı.`, 'application')

  return user
}
