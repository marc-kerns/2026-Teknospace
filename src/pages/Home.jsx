/* ==========================================================================
   Home.jsx — page d'atterrissage (marketing) TeknoSpace :
   header structuré + modale de connexion → hero interactif & contrasté →
   réalité en Haïti → fonctionnalités → étapes → résilience → parcours →
   équipe → FAQ → appel final → footer.
   ========================================================================== */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  Globe,
  GraduationCap,
  Layers,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { fr } from '../i18n/fr'
import { api } from '../lib/api'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import { safeHttpUrl } from '../lib/url'

const revealCallbacks = typeof WeakMap !== 'undefined' ? new WeakMap() : null
let sharedRevealObserver = null

function observeReveal(el, onVisible) {
  if (!el || typeof IntersectionObserver === 'undefined') {
    onVisible()
    return () => {}
  }
  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            const cb = revealCallbacks?.get(entry.target)
            if (cb) {
              revealCallbacks.delete(entry.target)
              sharedRevealObserver?.unobserve(entry.target)
              cb()
            }
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -16px 0px' },
    )
  }
  revealCallbacks?.set(el, onVisible)
  sharedRevealObserver.observe(el)
  return () => {
    revealCallbacks?.delete(el)
    sharedRevealObserver?.unobserve(el)
  }
}

function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return undefined
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return undefined
    }
    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true)
      return undefined
    }
    return observeReveal(el, () => setVisible(true))
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  )
}

const HERO_SERIES_PREVIEW = [
  { id: 'svt', sigle: 'SVT', ratio: 86, color: 'var(--serie-svt)' },
  { id: 'smp', sigle: 'SMP', ratio: 74, color: 'var(--serie-smp)' },
  { id: 'ses', sigle: 'SES', ratio: 62, color: 'var(--serie-ses)' },
]

function TeamAvatar({ member }) {
  const safePhoto = safeHttpUrl(member.photoUrl, { allowRelative: true })
  if (safePhoto) {
    return (
      <img
        src={safePhoto}
        alt={member.name}
        width={64}
        height={64}
        loading="lazy"
        decoding="async"
        className="h-16 w-16 rounded-full object-cover ring-2 ring-[var(--color-primary-muted)]"
      />
    )
  }
  const initials = (member.name || '?')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-gradient font-title text-lg font-bold text-on-primary">
      {initials}
    </span>
  )
}

export default function Home() {
  const { series } = useApp()
  const copy = fr.home.landing
  const [members, setMembers] = useState(null)
  const [heroTab, setHeroTab] = useState('series')
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const general = series.filter((item) => item.type === 'generale').slice(0, 4)
  const teamMembers = members || copy.team.fallback
  const previewSeries = HERO_SERIES_PREVIEW.map((item, index) => ({
    ...item,
    ...copy.hero.preview.series[index],
  }))

  useEffect(() => {
    let cancelled = false
    api
      .get('/team')
      .then((data) => {
        if (!cancelled && Array.isArray(data?.members) && data.members.length > 0) {
          setMembers(data.members)
        }
      })
      .catch(() => {
        /* on garde l'équipe de repli */
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="min-h-screen bg-bg">
      <SiteHeader />

      {/* === HERO === */}
      <section className="hero-canvas relative overflow-hidden text-white">
        <HeroConstellationCanvas />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_50%,rgba(7,5,28,0.52)_0%,rgba(7,5,28,0.28)_55%,rgba(7,5,28,0.12)_100%)]"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-[16px] py-10 md:px-[24px] md:py-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10 lg:py-14">
          {/* Colonne gauche : proposition de valeur */}
          <div className="min-w-0">
            <p className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {copy.hero.eyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl animate-fade-up delay-1 mt-4 max-w-xl font-title font-bold leading-[1.06] tracking-[-0.03em] !text-white [text-wrap:balance] drop-shadow-[0_2px_16px_rgba(7,5,28,0.65)]">
              {copy.hero.title}
            </h1>
            <p className="animate-fade-up delay-2 mt-5 max-w-xl text-base leading-relaxed text-white/90 drop-shadow-[0_1px_10px_rgba(7,5,28,0.65)]">
              {copy.hero.copy}
            </p>

            <div className="animate-fade-up delay-3 mt-8 flex flex-wrap items-center gap-[10px] sm:gap-3">
              <Link
                to="/bienvenue"
                className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl bg-white px-[18px] py-[10px] text-center font-title text-sm font-semibold text-primary-deep shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-soft sm:px-6 sm:text-base min-[480px]:whitespace-nowrap"
                aria-label={copy.hero.start}
              >
                {copy.hero.start} <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/filieres"
                className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-[18px] py-[10px] text-center font-title text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:border-white/45 hover:bg-white/[0.15] sm:px-5 sm:text-base min-[480px]:whitespace-nowrap"
              >
                {copy.hero.explore}
              </Link>
              <Link
                to="/edumaps"
                className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 px-2 font-title text-sm font-semibold text-white/90 transition-colors hover:text-accent min-[480px]:whitespace-nowrap"
              >
                <MapPin size={16} className="shrink-0" aria-hidden="true" />
                {copy.hero.map}
                <ArrowRight size={14} className="shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="animate-fade-up delay-4 mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-white/80">
              {copy.hero.promises.map((promise, index) => (
                <span key={promise} className="inline-flex items-center gap-x-3">
                  {index > 0 && <span aria-hidden="true" className="text-accent">·</span>}
                  {promise}
                </span>
              ))}
            </div>
          </div>

          {/* Colonne droite : aperçu interactif de la plateforme */}
          <div className="animate-fade-up delay-2 relative mx-auto w-full min-w-0 max-w-[440px] lg:ml-auto lg:mr-0">
            <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-[6px] sm:p-2 shadow-2xl backdrop-blur-md">
              <div className="overflow-hidden rounded-[12px] bg-surface text-text">
                {/* Barre d'onglets fluide */}
                <div className="flex items-center justify-between gap-[8px] border-b border-line bg-surface-2 px-[10px] py-[8px] sm:px-3 sm:py-2.5">
                  <div className="no-scrollbar flex max-w-full items-center gap-[4px] overflow-x-auto rounded-lg bg-surface-3/70 p-[3px]" role="tablist" aria-label={copy.hero.preview.label}>
                    {[
                      { id: 'series', label: copy.hero.preview.tabs[0], icon: Layers },
                      { id: 'edumaps', label: copy.hero.preview.tabs[1], icon: MapPin },
                      { id: 'offline', label: copy.hero.preview.tabs[2], icon: WifiOff },
                    ].map((tabItem) => {
                      const TabIcon = tabItem.icon
                      const active = heroTab === tabItem.id
                      return (
                        <button
                          key={tabItem.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setHeroTab(tabItem.id)}
                          className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-md px-[10px] py-[6px] text-xs sm:text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                            active
                              ? 'bg-surface text-primary shadow-sm'
                              : 'text-muted hover:text-text'
                          }`}
                        >
                          <TabIcon size={13} aria-hidden="true" />
                          {tabItem.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="hidden whitespace-nowrap shrink-0 text-xs font-medium text-muted sm:inline">
                    {copy.hero.preview.label}
                  </span>
                </div>

                {/* Contenu à hauteur minimale uniforme sans troncature sur tablette/mobile */}
                <div className="flex min-h-[364px] flex-col p-[16px] sm:p-5">
                  {heroTab === 'series' && (
                    <div key="series" className="animate-fade-in flex flex-1 flex-col justify-between gap-[12px]">
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-title text-base font-bold text-text sm:text-lg">
                            {copy.hero.preview.seriesTitle}
                          </h3>
                          <span className="whitespace-nowrap shrink-0 text-xs font-medium text-muted">
                            {copy.hero.preview.seriesCount}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          {copy.hero.preview.seriesCopy}
                        </p>
                        <div className="mt-3 space-y-2">
                          {previewSeries.map((item) => (
                            <Link
                              key={item.id}
                              to={`/filieres/series/${item.id}`}
                              className="group block rounded-xl border border-line bg-surface-2/70 px-3 py-2.5 transition-colors duration-150 hover:border-primary-muted hover:bg-surface"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="block truncate font-title text-sm font-bold text-text group-hover:text-primary">
                                    {item.sigle} — {item.title}
                                  </span>
                                  <p className="truncate text-xs text-muted">{item.focus}</p>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">
                                  {item.ratio}%
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${item.ratio}%`, backgroundColor: item.color }}
                                />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
                        <span className="text-muted">{copy.hero.preview.reassurance}</span>
                        <Link to="/filieres/comparateur" className="font-semibold text-primary hover:underline whitespace-nowrap">
                          {copy.hero.preview.compare}
                        </Link>
                      </div>
                    </div>
                  )}

                  {heroTab === 'edumaps' && (
                    <div key="edumaps" className="animate-fade-in flex flex-1 flex-col justify-between gap-[12px]">
                      <div>
                        <div className="relative h-36 overflow-hidden rounded-xl border border-line bg-primary-deep">
                          <img
                            src="/assets/aistudio/edumaps_university_campus_1796445633739_a8739438.jpg"
                            alt={copy.hero.preview.mapAlt}
                            width={800}
                            height={447}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-primary-deep/90 via-primary-deep/35 to-transparent" />
                          <div className="absolute inset-x-3 bottom-3 text-white">
                            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                              {copy.hero.preview.mapEyebrow}
                            </p>
                            <p className="mt-0.5 font-title text-base font-bold leading-snug !text-white">
                              {copy.hero.preview.mapTitle}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-[6px] sm:gap-[8px] text-center">
                          <div className="min-w-0 rounded-xl border border-line bg-surface-2/70 p-[8px] sm:p-2.5">
                            <p className="font-title text-base sm:text-lg font-bold tabular-nums text-text">54</p>
                            <p className="truncate text-[11px] sm:text-xs text-muted">{copy.hero.preview.mapStats[0]}</p>
                          </div>
                          <div className="min-w-0 rounded-xl border border-line bg-surface-2/70 p-[8px] sm:p-2.5">
                            <p className="font-title text-base sm:text-lg font-bold tabular-nums text-text">10</p>
                            <p className="truncate text-[11px] sm:text-xs text-muted">{copy.hero.preview.mapStats[1]}</p>
                          </div>
                          <div className="min-w-0 rounded-xl border border-line bg-surface-2/70 p-[8px] sm:p-2.5">
                            <p className="font-title text-base sm:text-lg font-bold tabular-nums text-text">OSRM</p>
                            <p className="truncate text-[11px] sm:text-xs text-muted">{copy.hero.preview.mapStats[2]}</p>
                          </div>
                        </div>
                      </div>
                      <Link
                        to="/edumaps"
                        className="btn btn-primary w-full !min-h-[44px] text-sm"
                      >
                        {copy.hero.preview.mapCta} <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  )}

                  {heroTab === 'offline' && (
                    <div key="offline" className="animate-fade-in flex flex-1 flex-col justify-between gap-[12px]">
                      <div>
                        <h3 className="font-title text-base font-bold text-text sm:text-lg">
                          {copy.hero.preview.offlineTitle}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                        {copy.hero.preview.offlineCopy}
                        </p>
                        <div className="mt-3 space-y-2">
                        {copy.hero.preview.offlineItems.map((row) => (
                            <div key={row.title} className="rounded-xl border border-line bg-surface-2/70 px-3 py-2.5">
                              <p className="text-sm font-semibold text-text">{row.title}</p>
                              <p className="mt-0.5 text-xs text-muted">{row.sub}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <Link
                        to="/ressources"
                        className="btn btn-secondary w-full !min-h-[42px] text-sm"
                      >
                        {copy.hero.preview.resourcesCta} <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === POUR QUI ? — EDUPATH S'ADAPTE À CHAQUE PARCOURS === */}
      <section className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{fr.home.audiences.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl section-title mt-3">{fr.home.audiences.title}</h2>
          <p className="section-copy mt-3">{fr.home.audiences.copy}</p>
        </Reveal>
        <div className="mt-8 grid gap-[14px] sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
          {fr.home.audiences.items.map((item, idx) => {
            const Icon = [BookOpenCheck, MapPin, GraduationCap, Sparkles, Globe][idx % 5]
            return (
              <Reveal key={item.title} delay={idx * 70}>
                <Link
                  to={item.to}
                  className="card group flex h-full flex-col p-[18px] transition-all duration-200 hover:-translate-y-1 hover:border-primary-muted hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-title text-base font-semibold text-text">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.copy}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    {item.cta} <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* === LA RÉALITÉ EN HAÏTI === */}
      <section className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{copy.reality.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl section-title mt-3">{copy.reality.title}</h2>
        </Reveal>
        <div className="mt-8 grid gap-[14px] md:grid-cols-3 md:gap-4">
          {copy.reality.items.map((item, idx) => {
            const Icon = [WifiOff, BookOpenCheck, Users][idx]
            return (
              <Reveal key={item.title} delay={idx * 90}>
                <div className="card h-full p-[18px] sm:p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-title text-base font-semibold text-text sm:text-lg">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{item.text}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* === FONCTIONNALITÉS === */}
      <section id="features" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{copy.features.eyebrow}</p>
            <h2 className="text-2xl md:text-3xl section-title mt-3">{copy.features.title}</h2>
            <p className="section-copy mt-3">{copy.features.copy}</p>
          </Reveal>
          <div className="mt-8 grid gap-[14px] sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {copy.features.items.map((item, idx) => {
              const Icon = [Compass, GraduationCap, MapPin, ShieldCheck, MessageCircle, Globe][idx]
              const featureRoutes = ['/evaluation', '/filieres/comparateur', '/edumaps', '/ressources', '/chat', '/profil']
              const useGold = idx % 2 === 1
              return (
                <Reveal key={item.title} delay={(idx % 3) * 80}>
                  <Link
                    to={featureRoutes[idx] || '/filieres'}
                    className="card group flex h-full flex-col p-[18px] sm:p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary-muted hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${
                        useGold
                          ? 'bg-accent-soft text-on-accent'
                          : 'bg-primary-soft text-primary'
                      }`}
                    >
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-title text-base font-semibold text-text group-hover:text-primary sm:text-lg">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{item.text}</p>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* === COMMENT ÇA MARCHE === */}
      <section className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{fr.home.steps.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl section-title mt-3">{fr.home.steps.title}</h2>
        </Reveal>
        <div className="mt-8 grid gap-[16px] md:grid-cols-3 md:gap-5">
          {fr.home.steps.items.map((step, index) => {
            const Icon = [Users, Compass, BookOpenCheck][index]
            return (
              <Reveal key={step.number} delay={index * 110}>
                <div className="relative card h-full p-[18px] sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-3xl font-bold text-primary">
                      {step.number}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface-2 text-muted">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-title text-base font-semibold text-text sm:text-lg">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">{step.text}</p>
                  {index < 2 && (
                    <span className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-muted md:flex" aria-hidden="true">
                      <ArrowRight size={12} />
                    </span>
                  )}
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* === RÉSILIENCE === */}
      <section id="resilience" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{copy.resilience.eyebrow}</p>
            <h2 className="text-2xl md:text-3xl section-title mt-3">{copy.resilience.title}</h2>
            <p className="section-copy mt-3">{copy.resilience.copy}</p>
          </Reveal>
          <div className="mt-8 grid gap-[14px] md:grid-cols-3 md:gap-4">
            {copy.resilience.items.map((item, idx) => {
              const Icon = [WifiOff, Sparkles, Zap][idx]
              return (
                <Reveal key={item.title} delay={idx * 90}>
                  <div className="card h-full p-[18px] sm:p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-title text-base font-semibold text-text sm:text-lg">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{item.text}</p>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* === TON PARCOURS === */}
      <section className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{fr.home.pathways.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl section-title mt-3">{fr.home.pathways.title}</h2>
          <p className="section-copy mt-3">{fr.home.pathways.copy}</p>
        </Reveal>
        <div className="mt-8 grid gap-[14px] md:grid-cols-2 md:gap-4">
          {/* Carte A — Nouveau Secondaire */}
          <Reveal>
            <Link
              to="/filieres"
              className="card group flex h-full flex-col p-[22px] sm:p-7 transition-all duration-200 hover:-translate-y-1 hover:border-primary-muted hover:shadow-lift"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BookOpenCheck size={21} aria-hidden="true" />
              </span>
              <div className="mt-4 flex flex-wrap gap-[6px]">
                {general.map((item) => (
                  <span
                    key={item.id}
                    className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-title text-xs font-bold text-text-soft"
                  >
                    {item.sigle}
                  </span>
                ))}
              </div>
              <h3 className="mt-4 font-title text-lg font-semibold text-text">{fr.home.pathways.cardSecondary.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{fr.home.pathways.cardSecondary.copy}</p>
              <span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                {fr.home.pathways.cardSecondary.cta}{' '}
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
          {/* Carte B — Après le secondaire */}
          <Reveal delay={90}>
            <Link
              to="/edumaps"
              className="card group flex h-full flex-col p-[22px] sm:p-7 transition-all duration-200 hover:-translate-y-1 hover:border-primary-muted hover:shadow-lift"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-on-accent">
                <GraduationCap size={21} aria-hidden="true" />
              </span>
              <div className="mt-4 flex flex-wrap gap-[6px]">
                {fr.home.pathways.cardPostSecondary.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-title text-xs font-bold text-text-soft"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <h3 className="mt-4 font-title text-lg font-semibold text-text">{fr.home.pathways.cardPostSecondary.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{fr.home.pathways.cardPostSecondary.copy}</p>
              <span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                {fr.home.pathways.cardPostSecondary.cta}{' '}
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* === ÉQUIPE === */}
      <section id="equipe" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-[16px] py-12 md:px-[24px] md:py-16">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{copy.team.eyebrow}</p>
            <h2 className="text-2xl md:text-3xl section-title mt-3">{copy.team.title}</h2>
          </Reveal>
          <div className="mt-8 grid gap-[14px] sm:grid-cols-3 md:gap-4">
            {teamMembers.map((member, idx) => (
              <Reveal key={member.id || `${member.name}-${idx}`} delay={idx * 90}>
                <div className="card flex h-full flex-col items-center p-[18px] sm:p-6 text-center">
                  <div>
                    <TeamAvatar member={member} />
                  </div>
                  <h3 className="mt-4 font-title text-base font-semibold text-text sm:text-lg">{member.name}</h3>
                  <p className="mt-0.5 text-sm font-semibold text-primary">{member.role}</p>
                  {member.university && <p className="mt-1 text-xs text-muted">{member.university}</p>}
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            {copy.team.note}
          </p>
        </div>
      </section>

      {/* === FAQ === */}
      <section id="faq" className="scroll-mt-20 mx-auto max-w-3xl px-[16px] py-12 md:px-[24px] md:py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{copy.faq.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl section-title mt-3">{copy.faq.title}</h2>
        </Reveal>
        <div className="mt-8 space-y-3">
          {copy.faq.items.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <Reveal key={item.q} delay={idx * 60}>
                <div className={`card overflow-hidden transition-colors duration-200 ${isOpen ? 'border-primary-muted' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 p-[16px] sm:p-5 text-left font-title text-sm font-semibold text-text transition-colors hover:bg-surface-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:text-base"
                  >
                    <span>{item.q}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted transition-all duration-200 ${
                        isOpen ? 'rotate-45 bg-primary-soft text-primary' : ''
                      }`}
                      aria-hidden="true"
                    >
                      <Plus size={15} />
                    </span>
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-[16px] pb-[16px] sm:px-5 sm:pb-5 text-sm leading-relaxed text-muted sm:text-base">{item.a}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* === APPEL FINAL === */}
      <section className="mx-auto max-w-6xl px-[16px] pb-12 md:px-[24px]">
        <Reveal>
          <div className="hero-canvas relative overflow-hidden rounded-[26px] px-[20px] py-[28px] text-white sm:px-8 md:px-10 md:py-10">
            <HeroConstellationCanvas variant="stars" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl md:text-3xl font-title font-bold leading-tight !text-white">
                  {fr.home.finalCta.title}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-white/80">
                  {fr.home.finalCta.copy}
                </p>
              </div>
              <div className="flex w-full shrink-0 flex-col gap-2.5 sm:flex-row md:w-auto">
                <Link
                  to="/bienvenue"
                  className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl bg-white px-[18px] py-[10px] text-center font-title text-sm font-semibold text-primary-deep shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-soft sm:px-6 sm:text-base min-[480px]:whitespace-nowrap"
                >
                  {fr.home.finalCta.cta} <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  to="/avant-de-commencer"
                  className="inline-flex min-h-[48px] max-w-full items-center justify-center rounded-xl border border-white/25 bg-white/[0.08] px-[18px] py-[10px] text-center font-title text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:border-white/45 hover:bg-white/[0.15] sm:px-5 sm:text-base min-[480px]:whitespace-nowrap"
                >
                  {fr.home.finalCta.secondary}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <SiteFooter homeAnchors />
    </div>
  )
}
