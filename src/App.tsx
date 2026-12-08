import { useState } from 'react'
import { Menu } from 'lucide-react'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Characters from './pages/Characters'
import type { Page } from './types'
import Crafts from './pages/Crafts'
import History from './pages/History'
import Settings from './pages/Settings'
import NotificationManager from './components/NotificationManager'
import InstallApp from './components/InstallApp'

const pageTitles: Record<Page, string> = {
  dashboard: 'Dashboard', characters: 'Characters', crafts: 'Tracked Crafts', history: 'Craft History', settings: 'Settings',
}

function App() {
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('wow-sidebar-collapsed') === 'true')
  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    localStorage.setItem('wow-sidebar-collapsed', String(next))
  }
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return (
    <div className="min-h-screen bg-wow-bg">
      <Sidebar collapsed={collapsed} activePage={activePage} onNavigate={setActivePage} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className={`min-h-screen transition-all duration-200 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-wow-border bg-wow-bg/95 px-5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-4">
            <button type="button" onClick={toggleSidebar} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden rounded-lg p-2 text-wow-muted hover:bg-white/5 lg:block"><Menu size={23} /></button>
            <button onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-wow-muted hover:bg-white/5 lg:hidden"><Menu size={23} /></button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-wow-muted sm:inline">Workspace</span>
              <span className="hidden text-wow-border sm:inline">/</span>
              <span className="font-medium text-wow-gold">{pageTitles[activePage]}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <InstallApp />
            <div className="flex items-center gap-2 text-xs text-wow-muted"><span className="h-2 w-2 rounded-full bg-wow-ready" /><span>Local Mode</span></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] p-5 lg:p-8">
          {activePage === 'dashboard' ? <Dashboard onNavigate={setActivePage} /> : activePage === 'characters' ? <Characters /> : activePage === 'crafts' ? <Crafts /> : activePage === 'history' ? <History /> : <Settings />}
        </main>
        <NotificationManager />
      </div>
    </div>
  )
}
export default App
