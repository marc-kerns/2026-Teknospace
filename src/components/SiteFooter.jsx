/* ==========================================================================
   SiteFooter.jsx — PIED DE PAGE GLOBAL UNIQUE DE TEKNOSPACE
   ========================================================================== */
import { Link } from 'react-router-dom'
import { fr } from '../i18n/fr'
import Logo from './Logo'

export default function SiteFooter({ homeAnchors = false }) {
  const copy = fr.home.footer

  return (
    <footer className="app-footer border-t border-line bg-surface">
      <div className="mx-auto max-w-[var(--content-max)] px-[16px] py-10 md:px-[24px]">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo showBadge={false} />
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {copy.note}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 min-[380px]:grid-cols-2 sm:grid-cols-3 sm:gap-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">{copy.modules}</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/explorer" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.filieres}</Link></li>
                <li><Link to="/edumaps" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.edumaps}</Link></li>
                <li><Link to="/ressources" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.resources}</Link></li>
                <li><Link to="/chat" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.assistant}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">{copy.mySpace}</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/tableau-de-bord" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.dashboard}</Link></li>
                <li><Link to="/mon-parcours" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.journey}</Link></li>
                <li><Link to="/evaluation" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.questionnaire}</Link></li>
                <li><Link to="/connexion" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.login}</Link></li>
              </ul>
            </div>

            <div className="min-[380px]:col-span-2 sm:col-span-1">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">{copy.about}</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/aide" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.help}</Link></li>
                <li><Link to="/confidentialite" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.privacy}</Link></li>
                {homeAnchors ? (
                  <>
                    <li><a href="#faq" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.faq}</a></li>
                    <li><a href="#equipe" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.team}</a></li>
                  </>
                ) : (
                  <li><Link to="/#faq" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.faq}</Link></li>
                )}
                <li><Link to="/admin" className="inline-flex min-h-[36px] items-center text-text-soft transition-colors hover:text-primary">{copy.admin}</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
          <span>{copy.copyright}</span>
          <span>{copy.madeWith}</span>
        </div>
      </div>
    </footer>
  )
}
