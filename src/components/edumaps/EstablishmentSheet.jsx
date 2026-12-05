import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Award,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  GitCompare,
  GraduationCap,
  HelpCircle,
  MapPin,
  Navigation,
  Phone,
  Share2,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import { CATEGORY_IMAGES, CATEGORY_MAP, VERIFICATION_STATUS } from '../../data/edumaps/categories'
import { safeHttpUrl } from '../../lib/url'

const PRECISION_LABELS = {
  campus: 'Position campus / rue identifiée',
  quartier: 'Position centrée sur le quartier',
  commune: 'Position indicative au chef-lieu de commune',
}

export default function EstablishmentSheet({
  establishment,
  onClose,
  isFavorite,
  onToggleFavorite,
  isCompared,
  onToggleCompare,
  onDirections,
  onShare,
}) {
  const [copiedCoords, setCopiedCoords] = useState(false)
  const [imageBroken, setImageBroken] = useState(false)

  useEffect(() => {
    setImageBroken(false)
  }, [establishment?.id])

  if (!establishment) return null

  const primaryCat = CATEGORY_MAP[establishment.category] || {
    label: 'Établissement',
    color: '#5141DF',
    imageKey: 'university',
  }
  const allCats = (establishment.categories || [establishment.category])
    .map((id) => CATEGORY_MAP[id]?.shortLabel)
    .filter(Boolean)
  const verif = VERIFICATION_STATUS[establishment.verificationStatus] || VERIFICATION_STATUS.to_verify
  const VerifIcon =
    establishment.verificationStatus === 'confirmed'
      ? CheckCircle2
      : establishment.verificationStatus === 'partial'
        ? HelpCircle
        : AlertTriangle

  const photoUrl = CATEGORY_IMAGES[primaryCat.imageKey] || CATEGORY_IMAGES.university
  const hasValidCoords =
    Array.isArray(establishment.coordinates) &&
    establishment.coordinates.length >= 2 &&
    Number.isFinite(Number(establishment.coordinates[0])) &&
    Number.isFinite(Number(establishment.coordinates[1]))
  const coordsText = hasValidCoords
    ? `${Number(establishment.coordinates[1]).toFixed(5)}, ${Number(establishment.coordinates[0]).toFixed(5)}`
    : 'Non confirmées'

  const copyCoords = async () => {
    let ok = false
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(coordsText)
        ok = true
      } catch {
        ok = false
      }
    }
    if (!ok && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = coordsText
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        ok = document.execCommand('copy')
        textarea.remove()
      } catch {
        ok = false
      }
    }
    if (ok) {
      setCopiedCoords(true)
      setTimeout(() => setCopiedCoords(false), 1800)
    }
  }

  return (
    <section
      className="flex h-full w-full flex-col overflow-hidden bg-surface text-text"
      aria-label={`Fiche de ${establishment.name}`}
    >
      {/* En-tête visuel & actions rapides */}
      <div className="relative h-40 shrink-0 overflow-hidden bg-primary-deep">
        {!imageBroken ? (
          <img
            src={photoUrl}
            alt={`Illustration ${primaryCat.label} — ${establishment.name}`}
            width={800}
            height={447}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageBroken(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-deep to-primary text-white">
            <GraduationCap size={40} aria-hidden="true" />
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-primary-deep/95 via-primary-deep/35 to-black/25"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-[10px] top-[10px] flex h-11 w-11 lg:h-9 lg:w-9 items-center justify-center rounded-full bg-primary-deep/75 text-white hover:bg-primary-deep"
          aria-label="Fermer la fiche"
        >
          <X size={17} aria-hidden="true" />
        </button>

        <div className="absolute bottom-[12px] left-[12px] right-[12px] flex items-end gap-[10px] text-white">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-accent font-title text-xs font-bold text-white shadow-md"
            style={{ backgroundColor: establishment.logoBg || primaryCat.color }}
          >
            {(establishment.shortName || establishment.name).slice(0, 4).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-accent">
              {allCats.join(' · ')}
            </p>
            <h2 className="line-clamp-2 font-title text-base sm:text-lg font-bold leading-snug text-white">
              {establishment.name}
            </h2>
          </div>
        </div>
      </div>

      {/* Corps défilant */}
      <div className="scrollbar-thin flex-1 overflow-y-auto p-[16px] space-y-4">
        <p className="text-xs italic text-muted">
          Visuel représentatif de la catégorie « {primaryCat.shortLabel} » (photo officielle non disponible).
        </p>

        {/* Boutons d'action principaux */}
        <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-[8px]">
          <button
            type="button"
            onClick={() => onDirections(establishment)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl bg-primary px-[8px] py-[8px] text-xs font-semibold text-on-primary transition-colors hover:bg-primary-strong"
          >
            <Navigation size={15} aria-hidden="true" />
            <span>Itinéraire</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(establishment.id)}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-[8px] py-[8px] text-xs font-semibold transition-colors ${
              isFavorite
                ? 'border-accent bg-accent-soft text-on-accent'
                : 'border-line bg-surface-2 text-text-soft hover:bg-surface'
            }`}
          >
            <Bookmark size={15} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
            <span>{isFavorite ? 'Enregistré' : 'Favori'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(establishment.id)}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-[8px] py-[8px] text-xs font-semibold transition-colors ${
              isCompared
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-line bg-surface-2 text-text-soft hover:bg-surface'
            }`}
          >
            <GitCompare size={15} aria-hidden="true" />
            <span>{isCompared ? 'Comparé' : 'Comparer'}</span>
          </button>
          <button
            type="button"
            onClick={() => onShare(establishment)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-line bg-surface-2 px-[8px] py-[8px] text-xs font-semibold text-text-soft hover:bg-surface"
          >
            <Share2 size={15} aria-hidden="true" />
            <span>Partager</span>
          </button>
        </div>

        {/* Statut de vérification explicite */}
        <div className={`rounded-xl border p-3 ${verif.badgeClass}`}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <VerifIcon size={15} aria-hidden="true" />
            <span>Statut : {verif.label}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{verif.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-85">
            <span className="inline-flex items-center gap-1">
              <Calendar size={11} aria-hidden="true" /> Vérifié le {establishment.verifiedAt}
            </span>
            <span>Source : {establishment.verificationSource}</span>
          </div>
        </div>

        {establishment.summary && (
          <p className="text-sm leading-relaxed text-text-soft">{establishment.summary}</p>
        )}

        {/* Adresse, GPS & Contacts */}
        <div className="space-y-2.5 border-t border-line pt-3 text-xs">
          <div className="flex items-start gap-2.5">
            <MapPin size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-text">{establishment.address}</p>
              <p className="text-xs text-muted">
                {establishment.commune} · Département : {establishment.department}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="font-mono tabular-nums">GPS : {coordsText}</span>
                <button
                  type="button"
                  onClick={copyCoords}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  {copiedCoords ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
                  {copiedCoords ? 'Copié' : 'Copier'}
                </button>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {PRECISION_LABELS[establishment.coordPrecision] || PRECISION_LABELS.commune}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-muted">Téléphone</p>
              <p className="text-xs text-text">
                {establishment.phone ? establishment.phone : 'Non confirmé (contacter l’établissement)'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ExternalLink size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Site web officiel</p>
              {safeHttpUrl(establishment.website) ? (
                <a
                  href={safeHttpUrl(establishment.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 break-all text-xs font-semibold text-primary underline"
                >
                  {establishment.website}
                </a>
              ) : (
                <p className="text-xs text-text">{establishment.website || 'Non confirmé'}</p>
              )}
            </div>
          </div>
        </div>

        {/* Formations, Admission, Durée, Frais, Reconnaissance */}
        <div className="space-y-3 border-t border-line pt-3 text-xs">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-text">
              <GraduationCap size={14} className="text-primary" aria-hidden="true" />
              Formations & Filières proposées
            </p>
            <ul className="list-disc space-y-1 pl-4 text-text-soft">
              {(establishment.programs || []).map((prog) => (
                <li key={prog}>{prog}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold text-text">Conditions d’admission</p>
              <p className="mt-0.5 leading-relaxed text-text-soft">
                {establishment.admissionConditions || 'À confirmer directement auprès de l’établissement.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold text-text">Durée des formations</p>
              <p className="mt-0.5 text-text-soft">{establishment.duration || 'À confirmer'}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Wallet size={15} className="mt-0.5 shrink-0 text-accent-strong" aria-hidden="true" />
            <div>
              <p className="font-semibold text-text">Frais de scolarité</p>
              <p className="mt-0.5 text-text-soft">
                {establishment.tuition || 'Frais non confirmés — contacter directement l’établissement.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Award size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold text-text">Reconnaissance & Organisme de référence</p>
              <p className="mt-0.5 text-text-soft">
                {establishment.recognitionLevel} · Référence : <strong className="text-text">{establishment.referenceBody}</strong>
              </p>
            </div>
          </div>
        </div>

        {establishment.resourceId && (
          <div className="border-t border-line pt-3">
            <Link
              to={`/ressources/${establishment.resourceId}`}
              className="btn btn-secondary w-full border-primary/25 bg-primary-soft text-primary hover:bg-primary-muted"
            >
              Ouvrir la fiche complète Edupath AI →
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
