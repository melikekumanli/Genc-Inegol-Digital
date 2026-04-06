import { Search } from 'lucide-react'
import type { ProjectStatus } from '../types'
import { projectStatusLabel } from '../utils/labels'
import type { StudentAvailability } from '../types'
import { availabilityLabel } from '../utils/labels'

const SKILL_OPTIONS = [
  'Tümü',
  'React',
  'TypeScript',
  'UI/UX',
  'Node.js',
  'SQL',
  'Excel',
  'E-ticaret',
  'SEO',
  'Dijital Pazarlama',
]

const TYPE_OPTIONS = ['Tümü', 'Web sitesi / vitrin', 'İç panel', 'Web sitesi', 'Müşteri arayüzü', 'İçerik aracı']

export type ProjectFilters = {
  query: string
  projectType: string
  workModel: StudentAvailability | 'all'
  skill: string
  status: ProjectStatus | 'all'
}

export function FilterBar({
  value,
  onChange,
}: {
  value: ProjectFilters
  onChange: (v: ProjectFilters) => void
}) {
  const set = (patch: Partial<ProjectFilters>) => onChange({ ...value, ...patch })

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Başlık, etiket veya işletme ara..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none ring-teal-500/20 focus:ring-2"
            value={value.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </div>
        <select
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
          value={value.projectType}
          onChange={(e) => set({ projectType: e.target.value })}
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t === 'Tümü' ? 'all' : t}>
              {t === 'Tümü' ? 'Proje tipi' : t}
            </option>
          ))}
        </select>
        <select
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
          value={value.workModel}
          onChange={(e) => set({ workModel: e.target.value as ProjectFilters['workModel'] })}
        >
          <option value="all">Çalışma modeli</option>
          {(Object.keys(availabilityLabel) as StudentAvailability[]).map((k) => (
            <option key={k} value={k}>
              {availabilityLabel[k]}
            </option>
          ))}
        </select>
        <select
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
          value={value.skill}
          onChange={(e) => set({ skill: e.target.value })}
        >
          {SKILL_OPTIONS.map((s) => (
            <option key={s} value={s === 'Tümü' ? 'all' : s}>
              {s === 'Tümü' ? 'Beceri alanı' : s}
            </option>
          ))}
        </select>
        <select
          className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-500/30"
          value={value.status}
          onChange={(e) => set({ status: e.target.value as ProjectFilters['status'] })}
        >
          <option value="all">Durum</option>
          {(Object.keys(projectStatusLabel) as ProjectStatus[]).map((k) => (
            <option key={k} value={k}>
              {projectStatusLabel[k]}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export const defaultProjectFilters: ProjectFilters = {
  query: '',
  projectType: 'all',
  workModel: 'all',
  skill: 'all',
  status: 'all',
}
