import { Link } from 'react-router-dom'
import { TimelineStatusBadge } from '../TimelineStatusBadge'
import type { Project } from '../../types'

export function BusinessTimelineList({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-600">
        Henüz listelenecek proje yok.
      </p>
    )
  }
  return (
    <ol className="relative space-y-0 border-l border-slate-200 pl-6">
      {projects.map((p) => (
        <li key={p.id} className="mb-6 ml-1 last:mb-0">
          <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-teal-500 ring-4 ring-white" />
          <div className="flex flex-wrap items-center gap-2">
            <TimelineStatusBadge status={p.status} />
            <time className="text-xs text-slate-500">
              {new Date(p.createdAt).toLocaleDateString('tr-TR')}
            </time>
          </div>
          <Link
            to={`/projects/${p.id}`}
            className="mt-1 block font-display text-sm font-semibold text-slate-900 hover:text-teal-800"
          >
            {p.title}
          </Link>
          <p className="text-xs text-slate-500">{p.category}</p>
        </li>
      ))}
    </ol>
  )
}
