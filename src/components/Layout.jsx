/* ==========================================================================
   Layout.jsx — COQUILLE GLOBALE UNIFIÉE DE TEKNOSPACE
   --------------------------------------------------------------------------
   • En-tête unique partagé (SiteHeader) identique à l'accueil
   • Transition douce entre les pages
   • Pied de page global unifié (SiteFooter) hors mode carte plein écran
   • Barre mobile compacte sur les pages intérieures
   • Notifications toast et widget chat flottant
   ========================================================================== */
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Compass,
  Home,
  LayoutDashboard,
  LibraryBig,
  Map as MapIcon,
  MessageCircle,
} from 'lucide-react'
import { fr } from '../i18n/fr'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import ChatWidget from './ChatWidget'
import ScrollControls from './ScrollControls'

const MOBILE_NAV = [
  { to: '/', key: 'home', label: 'Accueil', icon: Home, end: true },
  { to: '/explorer', key: 'filieres', label: 'Explorer', icon: Compass },
  { to: '/edumaps', key: 'edumaps', label: 'EduMaps', icon: MapIcon },
  { to: '/ressources', key: 'resources', label: 'Ressources', icon: LibraryBig },
  { to: '/chat', key: 'assistant', label: 'Assistant', icon: MessageCircle },
  { to: '/tableau-de-bord', key: 'dashboard', label: 'Espace', icon: LayoutDashboard },
]

export default function Layout() {
  const location = useLocation()
  const isMapRoute = location.pathname.startsWith('/edumaps') || location.pathname.startsWith('/carte')
  const isChatRoute = location.pathname === '/chat' || location.pathname.startsWith('/chat/')
  const isWorkspaceRoute = isMapRoute || isChatRoute

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-[100] rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary focus:not-sr-only"
      >
        {fr.nav.skip}
      </a>

      {!isChatRoute && <SiteHeader fullWidth={isMapRoute} />}

      <main
        id="main-content"
        className={
          isChatRoute
            ? 'h-dvh overflow-hidden !pb-0'
            : isMapRoute
              ? 'h-[calc(100dvh-var(--topbar-height))] overflow-hidden !pb-0'
              : 'flex-1 pb-8 lg:pb-12'
        }
      >
        {isWorkspaceRoute ? (
          <Outlet />
        ) : (
          <div className="animate-page-enter">
            <Outlet />
          </div>
        )}
      </main>

      {!isWorkspaceRoute && (
        <div className="pb-[calc(var(--mobile-nav-height)+env(safe-area-inset-bottom))] lg:pb-0">
          <SiteFooter />
        </div>
      )}

      {!isWorkspaceRoute && (
        <nav
          className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
          aria-label={fr.nav.mobileNav}
        >
          <div className="flex h-[var(--mobile-nav-height)] items-stretch justify-around px-[4px]">
            {MOBILE_NAV.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-[2px] rounded-xl px-[2px] text-[10.5px] font-semibold leading-none tracking-[-0.02em] transition-colors min-[380px]:text-[11.5px] ${
                      isActive ? 'text-primary' : 'text-muted hover:text-text'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`flex h-7 w-9 items-center justify-center rounded-xl transition-colors ${
                          isActive ? 'bg-primary-soft text-primary' : ''
                        }`}
                      >
                        <Icon size={18} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                      </span>
                      <span className="max-w-full truncate">{item.label}</span>
                      {isActive && <span className="absolute bottom-1 h-0.5 w-4 rounded-full bg-primary" aria-hidden="true" />}
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        </nav>
      )}

      {!isWorkspaceRoute && <ChatWidget />}
      {!isWorkspaceRoute && <ScrollControls />}
    </div>
  )
}
