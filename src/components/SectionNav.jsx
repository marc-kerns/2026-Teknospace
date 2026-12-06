/* ==========================================================================
   SectionNav.jsx — Navigation par ancres entre les sections d'une page longue.
   --------------------------------------------------------------------------
   Barre d'ancres horizontale, collante sous le header. Suit la section visible
   via IntersectionObserver et défile en douceur (respecte prefers-reduced-motion).
   Réutilisable : passer `sections = [{ id, label }]` correspondant aux vrais
   identifiants HTML des sections de la page.
   ========================================================================== */
import { useEffect, useRef, useState } from 'react'
import { fr } from '../i18n/fr'

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function SectionNav({ sections = [] }) {
  const [activeId, setActiveId] = useState(null)
  const navRef = useRef(null)

  useEffect(() => {
    if (!sections || sections.length === 0) return undefined

    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean)

    if (elements.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        // On retient la section dont le haut est dans la zone d'activation.
        const intersecting = entries.filter((e) => e.isIntersecting)
        if (intersecting.length > 0) {
          intersecting.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          setActiveId(intersecting[0].target.id)
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sections])

  const scrollTo = (id) => {
    const el = document.getElementById(id)
    if (!el) return
    const reduced = prefersReducedMotion()
    if (reduced) {
      el.scrollIntoView({ behavior: 'auto', block: 'start' })
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  if (!sections || sections.length === 0) return null

  return (
    <nav
      ref={navRef}
      aria-label={fr.scroll.sections}
      className="sticky top-[var(--topbar-height)] z-30 -mx-[16px] border-b border-line bg-bg/95 px-[16px] py-2 backdrop-blur-md md:-mx-[24px] md:px-[24px]"
    >
      <div className="tabs-scroll no-scrollbar flex gap-[6px]">
        {sections.map((section) => {
          const active = activeId === section.id
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollTo(section.id)}
              aria-current={active ? 'true' : undefined}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-surface text-text-soft hover:border-primary-muted hover:bg-primary-soft hover:text-primary'
              }`}
            >
              {section.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
