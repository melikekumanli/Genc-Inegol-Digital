import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { LayoutGrid, FolderKanban, ShieldCheck, School } from 'lucide-react'

export type SidebarItem = {
  to: string
  label: string
  icon: LucideIcon
}

const base =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-800'
const active = 'bg-teal-50 text-teal-800 shadow-sm ring-1 ring-teal-100'

export function Sidebar({ items }: { items: SidebarItem[] }) {
  return (
    <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white md:block">
      <div className="sticky top-[57px] space-y-1 p-4">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `${base} ${isActive ? active : ''}`}
            end={
              to === '/dashboard/student' ||
              to === '/dashboard/business' ||
              to === '/dashboard/university' ||
              to === '/dashboard/admin'
            }
          >
            <Icon className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
            {label}
          </NavLink>
        ))}
      </div>
    </aside>
  )
}

export const studentSidebarItems: SidebarItem[] = [
  { to: '/dashboard/student', label: 'Özet', icon: LayoutGrid },
  { to: '/projects', label: 'Projeler', icon: FolderKanban },
]

export const businessSidebarItems: SidebarItem[] = [
  { to: '/dashboard/business', label: 'İşletme paneli', icon: LayoutGrid },
  { to: '/projects', label: 'Tüm ilanlar', icon: FolderKanban },
]

export const universitySidebarItems: SidebarItem[] = [
  { to: '/dashboard/university', label: 'Üniversite paneli', icon: School },
  { to: '/projects', label: 'Projeler', icon: FolderKanban },
]

export const adminSidebarItems: SidebarItem[] = [
  { to: '/dashboard/admin', label: 'Admin', icon: ShieldCheck },
  { to: '/projects', label: 'Projeler', icon: FolderKanban },
]
