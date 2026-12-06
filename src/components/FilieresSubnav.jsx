/* Sous-navigation du module Filières, commune à toutes les pages.
   MODIFIER ICI : ajoutez une page du module dans cette liste.
   Les onglets défilent horizontalement sur mobile (voir .tabs-scroll). */
import { NavLink } from 'react-router-dom'
import {
  BookOpenCheck,
  Columns3,
  Compass,
  FileText,
  ListChecks,
} from 'lucide-react'
import { fr } from '../i18n/fr'

const LINKS = [
  { to: '/explorer', label: fr.filieres.overview.cardOverview, icon: BookOpenCheck, end: true },
  { to: '/filieres/choisir', label: fr.filieres.overview.cardChoose, icon: Compass },
  { to: '/filieres/comparateur', label: fr.filieres.overview.cardCompare, icon: Columns3 },
  { to: '/filieres/guide', label: fr.filieres.overview.cardGuide, icon: ListChecks },
  { to: '/filieres/sources', label: fr.filieres.overview.cardSources, icon: FileText },
]

export default function FilieresSubnav() {
  return (
    <nav className="tabs-scroll no-scrollbar -mx-[16px] mb-[20px] px-[16px] pb-[4px] md:mx-0 md:px-0" aria-label={fr.nav.filieres}>
      {LINKS.map((link) => {
        const Icon = link.icon
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            title={link.label}
            className={({ isActive }) =>
              `flex min-h-[44px] max-w-[13rem] shrink-0 items-center gap-[6px] rounded-xl border px-[14px] py-[8px] text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'border-primary bg-primary text-on-primary shadow-soft'
                  : 'border-line bg-surface text-text-soft hover:border-primary-muted hover:bg-primary-soft hover:text-primary'
              }`
            }
          >
            <Icon size={14} className="shrink-0" aria-hidden="true" />
            <span className="text-ellipsis-1">{link.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
