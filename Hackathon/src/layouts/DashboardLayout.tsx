import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import type { SidebarItem } from '../components/Sidebar'
import { Sidebar } from '../components/Sidebar'

export function DashboardLayout({ sidebarItems }: { sidebarItems: SidebarItem[] }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50/80">
      <Navbar />
      <div className="mx-auto flex max-w-6xl">
        <Sidebar items={sidebarItems} />
        <main className="min-w-0 flex-1 px-4 py-8 md:px-8 md:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
