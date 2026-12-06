/* ==========================================================================
   ScrollControls.jsx — Boutons flottants « Remonter en haut » / « Descendre en bas ».
   --------------------------------------------------------------------------
   Système de navigation discret, positionné en bas à gauche (pour ne pas
   masquer le widget chat en bas à droite ni la barre mobile). Chaque bouton
   n'apparaît que lorsqu'il est utile. Défilement fluide, respecte
   prefers-reduced-motion. Réutilisable (monté globalement dans Layout).
   ========================================================================== */
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { fr } from '../i18n/fr'

const SHOW_THRESHOLD = 400

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export default function ScrollControls() {
  const [showTop, setShowTop] = useState(false)
  const [showBottom, setShowBottom] = useState(false)

  useEffect(() => {
    const update = () => {
      const y = window.scrollY
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      setShowTop(y > SHOW_THRESHOLD)
      setShowBottom(max - y > SHOW_THRESHOLD)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const buttonClass =
    'flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-text-soft shadow-soft transition-colors hover:border-primary-muted hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

  return (
    <div
      className="pointer-events-none fixed bottom-[calc(var(--mobile-nav-height)+16px)] left-[12px] z-40 flex flex-col gap-2 lg:bottom-6 lg:left-6"
      aria-label={fr.scroll.sections}
    >
      {showTop && (
        <button type="button" onClick={scrollToTop} aria-label={fr.scroll.top} title={fr.scroll.top} className={`pointer-events-auto ${buttonClass}`}>
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      )}
      {showBottom && (
        <button type="button" onClick={scrollToBottom} aria-label={fr.scroll.bottom} title={fr.scroll.bottom} className={`pointer-events-auto ${buttonClass}`}>
          <ArrowDown size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
