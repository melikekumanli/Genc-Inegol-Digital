import type { ApplicationStatus, AssignmentStatus } from '../types'

/** Başvuru + atama birleşik görünüm etiketi */
export type ParticipationUiKind =
  | 'applied'
  | 'reviewing'
  | 'rejected'
  | 'assigned'
  | 'active'
  | 'completed'

export function participationUiFromApplicationAndAssignment(
  appStatus: ApplicationStatus,
  assignment: { status: AssignmentStatus } | undefined,
): { kind: ParticipationUiKind; label: string; tone: 'slate' | 'amber' | 'teal' | 'emerald' | 'red' | 'indigo' } {
  if (assignment?.status === 'completed') {
    return { kind: 'completed', label: 'Tamamlandı', tone: 'emerald' }
  }
  if (assignment?.status === 'active') {
    return { kind: 'active', label: 'Aktif çalışıyor', tone: 'teal' }
  }
  if (assignment?.status === 'assigned') {
    return { kind: 'assigned', label: 'Atandı', tone: 'indigo' }
  }
  if (appStatus === 'university_rejected') {
    return { kind: 'rejected', label: 'Üniversite reddetti', tone: 'red' }
  }
  if (appStatus === 'rejected') {
    return { kind: 'rejected', label: 'İşletme reddetti', tone: 'red' }
  }
  if (appStatus === 'awaiting_university') {
    return { kind: 'applied', label: 'Üniversite onayında', tone: 'amber' }
  }
  if (appStatus === 'awaiting_business') {
    return { kind: 'applied', label: 'İşletmeye iletildi', tone: 'slate' }
  }
  if (appStatus === 'reviewing') {
    return { kind: 'reviewing', label: 'Değerlendiriliyor', tone: 'amber' }
  }
  if (appStatus === 'approved') {
    return { kind: 'assigned', label: 'Onaylandı', tone: 'indigo' }
  }
  return { kind: 'applied', label: 'Başvurdu', tone: 'slate' }
}
