/* ==========================================================================
   Home.jsx — page d'atterrissage (marketing) EDUPATH AI :
   direction éditoriale « carnet d'orientation » — en-têtes asymétriques,
   index numérotés (chiffres fantômes), filets fins, une bande bleu nuit
   (manifeste résilience), compositions variées et animations minimales.
   ========================================================================== */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Github, Linkedin, Plus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { fr } from '../i18n/fr'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import { TEAM_MEMBERS } from '../data/team'
import { safeHttpUrl } from '../lib/url'

const FEATURE_ROUTES = ['/evaluation', '/filieres/comparateur', '/edumaps', '/ressources', '/chat', '/profil']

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

/* Rend un titre avec « AI » en jaune (couleur d'accent de la marque), sans
   modifier le reste du texte ni la disposition. */
function HighlightAI({ text }) {
  const value = String(text || '')
  const idx = value.lastIndexOf('AI')
  if (idx < 0) return value
  return (
    <>
      {value.slice(0, idx)}
      <span className="text-accent">AI</span>
      {value.slice(idx + 2)}
    </>
  )
}

function TeamAvatar({ member }) {
  const safePhoto = safeHttpUrl(member.photoUrl, { allowRelative: true })
  if (safePhoto) {
    return (
      <img
        src={safePhoto}
        alt={member.name}
        width={112}
        height={112}
        loading="lazy"
        decoding="async"
        style={member.objectPosition ? { objectPosition: member.objectPosition } : undefined}
        className="h-24 w-24 rounded-full object-cover ring-2 ring-[var(--color-primary-muted)] sm:h-28 sm:w-28"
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
    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-gradient font-title text-xl font-bold text-on-primary sm:h-28 sm:w-28">
      {initials}
    </span>
  )
}

export default function Home() {
  const { series } = useApp()
  const copy = fr.home.landing
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const general = series.filter((item) => item.type === 'generale').slice(0, 4)

  return (
    <div className="min-h-screen bg-bg">
      <SiteHeader />

      {/* === HERO === */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_28%,rgba(124,58,237,0.10)_0%,transparent_58%),radial-gradient(ellipse_at_12%_18%,rgba(59,130,246,0.10)_0%,transparent_52%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-[16px] py-12 md:grid-cols-[1.05fr_0.95fr] md:px-[24px] md:py-16 lg:gap-14 lg:py-20">
          <div className="min-w-0">
            <p className="animate-fade-up text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {copy.hero.eyebrow}
            </p>
            <h1 className="animate-fade-up delay-1 mt-4 max-w-xl font-title text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.08] tracking-[-0.03em] text-text [text-wrap:balance]">
              {copy.hero.title}
            </h1>
            <p className="animate-fade-up delay-2 mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              {copy.hero.copy}
            </p>
            <div className="animate-fade-up delay-3 mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/explorer"
                className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl bg-primary px-[20px] py-[10px] text-center font-title text-sm font-semibold text-on-primary shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-deep sm:px-6 sm:text-base min-[480px]:whitespace-nowrap"
              >
                {copy.hero.start} <ArrowRight size={17} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/chat"
                className="inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-[18px] py-[10px] text-center font-title text-sm font-semibold text-text transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-muted hover:bg-primary-soft sm:px-5 sm:text-base min-[480px]:whitespace-nowrap"
              >
                {copy.hero.advisor}
              </Link>
            </div>
          </div>

          <div className="animate-fade-up delay-2 relative min-w-0">
            <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft">
              <img
                src="/images/edupath-journey-hub.png"
                alt={copy.hero.imageAlt}
                width={1280}
                height={720}
                decoding="async"
                className="h-auto w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* === POUR QUI ? — INDEX ÉDITORIAL === */}
      <section className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.35fr] lg:gap-20">
          <Reveal>
            <div className="lg:sticky lg:top-28">
              <p className="eyebrow">{fr.home.audiences.eyebrow}</p>
              <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text text-balance">
                {fr.home.audiences.title}
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{fr.home.audiences.copy}</p>
            </div>
          </Reveal>
          <div>
            {fr.home.audiences.items.map((item, idx) => (
              <Reveal key={item.title} delay={idx * 50}>
                <Link
                  to={item.to}
                  className={`group -mx-2 flex items-baseline gap-5 rounded-lg px-2 py-5 transition-colors duration-200 hover:bg-surface-2/60 ${
                    idx > 0 ? 'border-t border-line' : ''
                  }`}
                >
                  <span className="ghost-numeral w-8 shrink-0 text-2xl">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-title text-base font-semibold text-text transition-colors duration-200 group-hover:text-primary sm:text-lg">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{item.copy}</span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-primary sm:inline-flex">
                    {item.cta}
                  </span>
                  <ArrowRight
                    size={16}
                    className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* === LA RÉALITÉ EN HAÏTI === */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <Reveal>
              <div>
                <p className="eyebrow">{copy.reality.eyebrow}</p>
                <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text text-balance">
                  {copy.reality.title}
                </h2>
              </div>
            </Reveal>
            <div>
              {copy.reality.items.map((item, idx) => (
                <Reveal key={item.title} delay={idx * 60}>
                  <div className={`flex gap-5 py-5 ${idx > 0 ? 'border-t border-line' : ''}`}>
                    <span className="ghost-numeral w-8 shrink-0 text-2xl">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <h3 className="font-title text-base font-semibold text-text sm:text-lg">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted sm:text-base">{item.text}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === FONCTIONNALITÉS — INDEX NUMÉROTÉ === */}
      <section id="features" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{copy.features.eyebrow}</p>
            <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text">
              {copy.features.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">{copy.features.copy}</p>
          </Reveal>
          <div className="mt-12 grid gap-x-12 gap-y-2 sm:grid-cols-2">
            {copy.features.items.map((item, idx) => (
              <Reveal key={item.title} delay={(idx % 2) * 60}>
                <Link to={FEATURE_ROUTES[idx] || '/explorer'} className="group block py-5">
                  <div className="flex items-baseline gap-4">
                    <span className="ghost-numeral w-8 shrink-0 text-xl">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="min-w-0">
                      <span className="block font-title text-base font-semibold text-text transition-colors duration-200 group-hover:text-primary">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted">{item.text}</span>
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* === COMMENT ÇA MARCHE — LIGNE DU TEMPS === */}
      <section className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">{fr.home.steps.eyebrow}</p>
          <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text">
            {fr.home.steps.title}
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-10">
          {fr.home.steps.items.map((step, index) => (
            <Reveal key={step.number} delay={index * 90}>
              <div className="relative">
                <div className="flex items-center gap-4">
                  <span className="ghost-numeral text-5xl">{step.number}</span>
                  {index < 2 && <span className="rule hidden flex-1 md:block" aria-hidden="true" />}
                </div>
                <h3 className="mt-5 font-title text-base font-semibold text-text sm:text-lg">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* === RÉSILIENCE — MANIFESTE BLEU NUIT === */}
      <section id="resilience" className="scroll-mt-20 hero-canvas relative overflow-hidden text-white">
        <div className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
          <Reveal className="max-w-3xl">
            <p className="eyebrow !text-accent">{copy.resilience.eyebrow}</p>
            <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] !text-white text-balance">
              {copy.resilience.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/75 sm:text-lg">{copy.resilience.copy}</p>
          </Reveal>
          <div className="mt-12 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-3 md:gap-10">
            {copy.resilience.items.map((item, idx) => (
              <Reveal key={item.title} delay={idx * 80}>
                <div>
                  <span className="font-title text-2xl font-bold tabular-nums text-white/40">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 font-title text-base font-semibold !text-white sm:text-lg">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* === TON PARCOURS === */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">{fr.home.pathways.eyebrow}</p>
            <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text">
              {fr.home.pathways.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">{fr.home.pathways.copy}</p>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-8">
            <Reveal>
              <Link
                to="/explorer"
                className="card group flex h-full flex-col p-6 sm:p-8 transition-colors duration-200 hover:border-primary-muted"
              >
                <span className="ghost-numeral text-3xl">01</span>
                <div className="mt-6 flex flex-wrap gap-[6px]">
                  {general.map((item) => (
                    <span key={item.id} className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-title text-xs font-bold text-text-soft">
                      {item.sigle}
                    </span>
                  ))}
                </div>
                <h3 className="mt-6 font-title text-xl font-semibold text-text">{fr.home.pathways.cardSecondary.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{fr.home.pathways.cardSecondary.copy}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-semibold text-primary">
                  {fr.home.pathways.cardSecondary.cta}{' '}
                  <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
            <Reveal delay={90}>
              <Link
                to="/edumaps"
                className="card group flex h-full flex-col p-6 sm:p-8 transition-colors duration-200 hover:border-primary-muted"
              >
                <span className="ghost-numeral text-3xl">02</span>
                <div className="mt-6 flex flex-wrap gap-[6px]">
                  {fr.home.pathways.cardPostSecondary.tags.map((tag) => (
                    <span key={tag} className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-title text-xs font-bold text-text-soft">
                      {tag}
                    </span>
                  ))}
                </div>
                <h3 className="mt-6 font-title text-xl font-semibold text-text">{fr.home.pathways.cardPostSecondary.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{fr.home.pathways.cardPostSecondary.copy}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-semibold text-primary">
                  {fr.home.pathways.cardPostSecondary.cta}{' '}
                  <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* === ÉQUIPE === */}
      <section id="equipe" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-6xl px-[16px] py-14 md:px-[24px] md:py-20">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">{copy.team.eyebrow}</p>
            <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text">
              <HighlightAI text={copy.team.title} />
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {TEAM_MEMBERS.map((member, idx) => (
              <Reveal key={member.id} delay={idx * 80}>
                <div className="flex flex-col items-center text-center">
                  <TeamAvatar member={member} />
                  <h3 className="mt-4 max-w-[260px] font-title text-base font-bold leading-snug text-text">{member.name}</h3>
                  <p className="mt-1 text-sm font-medium text-muted">{member.role}</p>
                  {(member.github || member.linkedin) && (
                    <div className="mt-3 flex items-center gap-2">
                      {member.github && (
                        <a
                          href={member.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`GitHub de ${member.name}`}
                          title="GitHub"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-primary-muted hover:text-primary"
                        >
                          <Github size={16} aria-hidden="true" />
                        </a>
                      )}
                      {member.linkedin && (
                        <a
                          href={member.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`LinkedIn de ${member.name}`}
                          title="LinkedIn"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-primary-muted hover:text-primary"
                        >
                          <Linkedin size={16} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* === FAQ === */}
      <section id="faq" className="scroll-mt-20 mx-auto max-w-3xl px-[16px] py-14 md:px-[24px] md:py-20">
        <Reveal>
          <p className="eyebrow">{copy.faq.eyebrow}</p>
          <h2 className="mt-4 font-title text-2xl md:text-3xl lg:text-4xl font-bold leading-[1.12] tracking-[-0.03em] text-text">
            {copy.faq.title}
          </h2>
        </Reveal>
        <div className="mt-8 space-y-0">
          {copy.faq.items.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <Reveal key={item.q} delay={idx * 50}>
                <div className={`border-b border-line transition-colors duration-200 ${isOpen ? '' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 py-4 text-left font-title text-sm font-semibold text-text transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:text-base"
                  >
                    <span>{item.q}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-transform duration-200 ${
                        isOpen ? 'rotate-45 text-primary' : ''
                      }`}
                      aria-hidden="true"
                    >
                      <Plus size={16} />
                    </span>
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-5 text-sm leading-relaxed text-muted sm:text-base">{item.a}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* === APPEL FINAL === */}
      <section className="mx-auto max-w-6xl px-[16px] pb-14 md:px-[24px] md:pb-20">
        <Reveal>
          <div className="hero-canvas relative overflow-hidden rounded-[26px] px-[20px] py-[28px] text-white sm:px-8 md:px-10 md:py-10">
            <HeroConstellationCanvas variant="stars" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl md:text-3xl font-title font-bold leading-tight !text-white">
                  {fr.home.finalCta.title}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-white/80">{fr.home.finalCta.copy}</p>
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
