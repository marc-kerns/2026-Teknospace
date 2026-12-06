/* ==========================================================================
   SiteHeader.jsx — EN-TÊTE GLOBAL UNIQUE DE TEKNOSPACE
   --------------------------------------------------------------------------
   Partagé par toutes les pages (Accueil, Tableau de bord, Filières,
   EduMaps, Ressources, Assistant, Parcours, Bienvenue, Admin).
   ========================================================================== */
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Compass,
  LayoutDashboard,
  LibraryBig,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageCircle,
  Moon,
  Route as RouteIcon,
  ShieldCheck,
  Sun,
  TrendingUp,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'

const HEADER_NAV = [
  { to: '/explorer', labelKey: 'filieres', icon: Compass },
  { to: '/edumaps', labelKey: 'edumaps', icon: MapIcon },
  { to: '/ressources', labelKey: 'resources', icon: LibraryBig },
  { to: '/chat', labelKey: 'assistant', icon: MessageCircle },
  { to: '/tableau-de-bord', labelKey: 'dashboard', icon: LayoutDashboard },
]

function initials(name = '') {
  const clean = String(name).trim()
  if (!clean) return 'E'
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function OfflineBanner() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)
  const [justBack, setJustBack] = useState(false)

  useEffect(() => {
    const handleOffline = () => {
      setOffline(true)
      setJustBack(false)
    }
    const handleOnline = () => {
      setOffline(false)
      setJustBack(true)
      window.setTimeout(() => setJustBack(false), 4000)
    }
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!offline && !justBack) return null
  return (
    <div
      className={`flex items-center justify-center gap-2 border-t border-line px-4 py-1.5 text-center text-xs font-semibold ${
        offline ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'
      }`}
      role="status"
    >
      {offline ? <WifiOff size={14} aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
      {offline ? fr.common.offline : fr.common.online}
    </div>
  )
}

function ThemeButton() {
  const { themeMode, setTheme } = useApp()
  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches)

  return (
    <button
      type="button"
      className="btn btn-ghost !h-11 !w-11 sm:!h-9 sm:!w-9 !min-h-0 !rounded-xl !p-0"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? fr.profile.themeLight : fr.profile.themeDark}
      title={isDark ? fr.profile.themeLight : fr.profile.themeDark}
    >
      {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  )
}

export default function SiteHeader({ fullWidth = false, subtitle = '' }) {
  const location = useLocation()
  const { user, isAuthenticated, logout, profile } = useApp()
  const [accountOpen, setAccountOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const accountRef = useRef(null)

  const hasSavedProfile = Boolean(isAuthenticated || (profile?.firstName && profile.firstName !== 'Élève'))
  const displayName = profile?.firstName || fr.profile.guestShort
  const accountLabel = isAuthenticated ? user?.email || fr.nav.connectedAccount : fr.profile.localAccount

  useEffect(() => {
    setAccountOpen(false)
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!accountOpen) return undefined
    const close = (event) => {
      if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
    }
    const escape = (event) => {
      if (event.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [accountOpen])

  return (
    <header className="app-topbar sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <div
        className={`mx-auto flex h-[var(--topbar-height)] items-center justify-between gap-[6px] px-[12px] sm:gap-[12px] sm:px-[16px] md:px-[24px] ${
          fullWidth ? 'max-w-none' : 'max-w-[var(--content-max)]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-[10px]">
          <Logo showBadge={false} label="Edupath AI" />
          {subtitle && (
            <span className="hidden border-l border-line pl-[12px] text-xs font-bold uppercase tracking-wider text-muted sm:inline">
              {subtitle}
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-6 lg:flex" aria-label={fr.nav.mainNav}>
          {HEADER_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative whitespace-nowrap shrink-0 py-1.5 text-sm font-medium transition-colors duration-150 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-primary after:transition-transform after:duration-200 ${
                  isActive
                    ? 'font-semibold text-primary after:scale-x-100'
                    : 'text-text-soft hover:text-text after:scale-x-0 hover:after:scale-x-100'
                }`
              }
            >
              {fr.nav[item.labelKey]}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-[6px] shrink-0 sm:gap-[8px]">
          <span className="hidden sm:inline-flex">
            <ThemeButton />
          </span>
          <LanguageSwitcher compact className="shrink-0" />

          {!isAuthenticated && !hasSavedProfile ? (
            <>
              <Link
                to="/connexion"
                className="btn btn-secondary hidden !min-h-0 !h-10 !px-3.5 text-sm whitespace-nowrap sm:flex"
              >
                <LogIn size={15} aria-hidden="true" />
                <span>{fr.nav.login}</span>
              </Link>
              <Link
                to="/bienvenue"
                className="btn btn-primary hidden !min-h-0 !h-10 !px-3.5 text-sm whitespace-nowrap sm:flex"
                aria-label={fr.common.start}
              >
                <span className="hidden md:inline">{fr.common.start}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <div className="relative hidden sm:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface-2 px-2 pr-2.5 text-left transition-colors hover:border-primary-muted hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label={fr.nav.menu}
              >
                {profile?.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={displayName}
                    width={24}
                    height={24}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary font-title text-xs font-bold text-on-primary">
                    {initials(displayName)}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate text-sm font-semibold text-text sm:inline">
                  {displayName}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-muted transition-transform duration-150 motion-reduce:transition-none ${accountOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="dropdown-panel animate-fade-in absolute right-0 top-11 z-50 w-64 overflow-hidden p-1.5"
                >
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate font-title text-sm font-semibold text-text">{displayName}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{accountLabel}</p>
                  </div>

                  <div className="border-b border-line px-2 py-2">
                    <LanguageSwitcher menu className="w-full" />
                  </div>

                  <div className="py-1">
                    <Link role="menuitem" to="/tableau-de-bord" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <LayoutDashboard size={15} aria-hidden="true" /> {fr.nav.dashboard}
                    </Link>
                    <Link role="menuitem" to="/mon-parcours" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <RouteIcon size={15} aria-hidden="true" /> {fr.nav.journey}
                    </Link>
                    <Link role="menuitem" to="/mes-pistes" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <Compass size={15} aria-hidden="true" /> {fr.nav.pistes}
                    </Link>
                    <Link role="menuitem" to="/progression" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <TrendingUp size={15} aria-hidden="true" /> {fr.nav.progress}
                    </Link>
                    <Link role="menuitem" to="/mes-documents" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <BookOpen size={15} aria-hidden="true" /> {fr.nav.documents}
                    </Link>
                    <Link role="menuitem" to="/profil" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <UserRound size={15} aria-hidden="true" /> {fr.nav.profile}
                    </Link>
                    <Link role="menuitem" to="/aide" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <CircleHelp size={15} aria-hidden="true" /> {fr.nav.help}
                    </Link>
                    <Link role="menuitem" to="/confidentialite" onClick={() => setAccountOpen(false)} className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-soft hover:bg-primary-soft hover:text-primary focus-visible:bg-primary-soft focus-visible:text-primary focus-visible:outline-none">
                      <ShieldCheck size={15} aria-hidden="true" /> {fr.nav.privacy}
                    </Link>
                  </div>

                  <div className="border-t border-line pt-1">
                    {isAuthenticated ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setAccountOpen(false)
                          await logout()
                        }}
                        className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <LogOut size={15} aria-hidden="true" /> {fr.nav.logout}
                      </button>
                    ) : (
                      <Link
                        role="menuitem"
                        to="/connexion"
                        onClick={() => setAccountOpen(false)}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <LogIn size={15} aria-hidden="true" /> {fr.nav.loginWithProviders}
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line text-text-soft transition-colors hover:bg-surface-2 hover:text-text lg:hidden"
            aria-label={mobileOpen ? fr.nav.closeMenu : fr.nav.menu}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in max-h-[calc(100dvh-var(--topbar-height))] overflow-y-auto border-t border-line bg-surface px-[16px] py-[16px] lg:hidden">
          <nav className="grid gap-[4px] sm:grid-cols-2" aria-label={fr.nav.mobileNav}>
            {HEADER_NAV.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-text-soft hover:bg-surface-2 hover:text-text'
                    }`
                  }
                >
                  <Icon size={16} aria-hidden="true" />
                  {fr.nav[item.labelKey]}
                </NavLink>
              )
            })}
            <NavLink
              to="/mon-parcours"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-text-soft hover:bg-surface-2 hover:text-text'
                }`
              }
            >
              <RouteIcon size={16} aria-hidden="true" />
              {fr.nav.journey}
            </NavLink>
            <NavLink
              to="/mes-pistes"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-text-soft hover:bg-surface-2 hover:text-text'
                }`
              }
            >
              <Compass size={16} aria-hidden="true" />
              {fr.nav.pistes}
            </NavLink>
            <NavLink
              to="/profil"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-text-soft hover:bg-surface-2 hover:text-text'
                }`
              }
            >
              <UserRound size={16} aria-hidden="true" />
              {fr.nav.profile}
            </NavLink>
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex items-center gap-2">
              <ThemeButton />
              <LanguageSwitcher />
            </div>
            <Link
              to="/connexion"
              onClick={() => setMobileOpen(false)}
              className="btn btn-primary btn-sm"
            >
              <LogIn size={14} aria-hidden="true" />
              {isAuthenticated ? fr.nav.myAccount : fr.nav.login}
            </Link>
          </div>
        </div>
      )}

      <OfflineBanner />
    </header>
  )
}
