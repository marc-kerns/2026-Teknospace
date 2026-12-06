/* Logo EDUPATH AI — image officielle fournie (fond blanc, coins arrondis).
   Remplace l'ancien logo SVG + texte pour harmoniser l'identité visuelle
   partout où le logo est affiché (en-tête, pied de page, connexion, assistant). */
import { Link } from 'react-router-dom'
import { fr } from '../i18n/fr'

export default function Logo({ compact = false, link = true, inverted = false, className = '', label = fr.app.shortName }) {
  const img = (
    <img
      src="/images/edupath-logo.png"
      alt={label}
      width={600}
      height={207}
      decoding="async"
      className={`${compact ? 'h-8' : 'h-10'} w-auto rounded-[14px] ${inverted ? 'shadow-soft' : ''}`}
    />
  )

  if (!link) return <span className={`inline-flex items-center ${className}`}>{img}</span>
  return (
    <Link to="/" className={`inline-flex items-center rounded-xl ${className}`} title={fr.nav.home} aria-label={label}>
      {img}
    </Link>
  )
}
