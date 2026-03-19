import { HeadContent, Scripts, createRootRoute, Outlet } from '@tanstack/react-router'
import { Link, useRouterState } from '@tanstack/react-router'
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Package,
  ShoppingCart,
  History,
  QrCode,
  ScanLine,
  Menu,
  X,
  Building2,
} from 'lucide-react'
import { useState } from 'react'
import '../styles.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'BJMP Jail Cashless System' },
    ],
  }),
  shellComponent: RootDocument,
})

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pdl', label: 'PDL Management', icon: Users },
  { to: '/officers', label: 'Jail Officers', icon: ShieldCheck },
  { to: '/products', label: 'Product Inventory', icon: Package },
  { to: '/pos', label: 'Point of Sale', icon: ShoppingCart },
  { to: '/transactions', label: 'Transactions', icon: History },
  { to: '/scanner', label: 'QR Scanner', icon: ScanLine },
]

function Sidebar({ onClose }: { onClose?: () => void }) {
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  return (
    <div className="bjmp-sidebar h-full flex flex-col">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: 'var(--bjmp-gold)' }}
          >
            <Building2 className="w-5 h-5" style={{ color: 'var(--bjmp-navy-dark)' }} />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight">BJMP</div>
            <div className="bjmp-gold-text text-xs font-medium leading-tight">Cashless System</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div className="text-xs text-gray-500 text-center">
          Bureau of Jail Management<br />and Penology
        </div>
      </div>
    </div>
  )
}

function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-56 flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-56 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <Sidebar onClose={() => setMobileOpen(false)} />
          </div>
          <div className="flex-1 bg-black/50" />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bjmp-header flex items-center justify-between px-4 py-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden text-white p-1"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="text-white font-bold text-base leading-tight">
                Bureau of Jail Management and Penology
              </div>
              <div className="bjmp-gold-text text-xs font-medium">
                Jail Cashless Payment System
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <div className="text-white text-xs font-medium">Administrator</div>
              <div className="text-gray-400 text-xs">System Admin</div>
            </div>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
              style={{ backgroundColor: 'var(--bjmp-gold)', color: 'var(--bjmp-navy-dark)' }}
            >
              A
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Layout>{children}</Layout>
        <Scripts />
      </body>
    </html>
  )
}
