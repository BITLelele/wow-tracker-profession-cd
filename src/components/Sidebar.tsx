import {
  LayoutDashboard,
  Users,
  Hammer,
  History,
  Settings,
  Shield,
  X,
} from 'lucide-react'

import type { Page } from '../types'

interface SidebarProps {
  activePage: Page
  onNavigate: (page: Page) => void
  collapsed: boolean
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'crafts', label: 'Tracked Crafts', icon: Hammer },
  { id: 'history', label: 'Craft History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

export default function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          flex w-64 flex-col
          ${collapsed ? 'lg:w-20' : 'lg:w-64'}
          border-r border-wow-border
          bg-wow-sidebar
          transition-all duration-200
          lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className={`flex items-center gap-3 border-b border-wow-border px-5 py-7 ${collapsed ? 'lg:px-3' : ''}`}>
          <div className="rounded-xl border border-wow-gold/30 bg-wow-gold/10 p-3">
            <Shield className="h-7 w-7 text-wow-gold" />
          </div>

          <div className={`flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
            <h1 className="text-lg font-bold tracking-wide text-wow-gold">
              WoW Forever
            </h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-wow-muted">
              Cooldown Tracker
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="text-wow-muted lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className={`px-5 pb-3 pt-7 text-[10px] font-semibold uppercase tracking-widest text-wow-muted ${collapsed ? 'lg:invisible' : ''}`}>
          Workspace
        </div>

        <nav className="flex flex-col gap-1 px-3">
          {navigation.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id

            return (
              <button
                key={item.id}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onNavigate(item.id)
                  onClose()
                }}
                className={`
                  flex items-center gap-3 rounded-lg
                  border px-4 py-3 text-left text-sm font-medium
                  ${collapsed ? 'lg:justify-center lg:px-0' : ''}
                  ${
                    isActive
                      ? 'border-wow-gold/20 bg-wow-gold/10 text-wow-gold'
                      : 'border-transparent text-wow-muted hover:bg-white/5 hover:text-white'
                  }
                `}
              >
                <Icon size={19} />
                <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className={`mt-auto border-t border-wow-border p-5 ${collapsed ? 'lg:hidden' : ''}`}>
          <div className="mb-2 flex items-center gap-2 text-xs text-wow-muted">
            <span className="h-2 w-2 rounded-full bg-wow-ready" />
            Local workspace
          </div>

          <p className="text-xs text-wow-muted">
            WoW Forever Tracker v1.0.0
          </p>
        </div>
      </aside>
    </>
  )
}
