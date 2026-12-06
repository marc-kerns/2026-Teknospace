/* ==========================================================================
   FiliereOverview.jsx — Page Filières interactive et immersive :
   Hero constellation + sélecteur express des séries → Simulateur NS1 → NS4 →
   Atelier interactif des séries (filtre, affinités, inspecteur en direct,
   ressources liées) → Tronc commun & Approche par Compétences (APC) →
   Passerelles & Outils du module → Barre flottante de comparaison.
   ========================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Columns3,
  Compass,
  FileText,
  GitCompareArrows,
  Globe,
  GraduationCap,
  History,
  Info,
  Layers,
  ListChecks,
  MapPin,
  Megaphone,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import Breadcrumbs from '../components/Breadcrumbs'
import DisclaimerBanner from '../components/DisclaimerBanner'
import FilieresSubnav from '../components/FilieresSubnav'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import { PageLoading } from '../components/LoadingState'
import { useApp } from '../context/AppContext'
import { PROFILE_LEVELS, scoreSeries } from '../data/scoring'
import { fr } from '../i18n/fr'
import { seriesStatusLabel, seriesStyle, seriesTypeLabel } from '../lib/display'
import { categoryLabel, createSearchIndex, normalizeText, toDateLabel } from '../lib/search'
import { isProfileComplete, missingProfileFields } from '../lib/profileCompleteness.ts'
import { distanceKm, establishmentStrengths, findCityCoordinates, rankEstablishments } from '../lib/establishmentMatching.ts'
import { buildOrientation } from '../lib/orientation.ts'
import { buildStudyPath, matchEstablishmentsForDomain } from '../lib/roadmapBuilder.ts'
import AdvanceResources from '../components/AdvanceResources'
import SectionNav from '../components/SectionNav'
import Modal from '../components/Modal'
import { STUDY_DOMAINS } from '../data/domains'
import { careersForDomains, findAllCareers } from '../data/careers'
import { HAITI_CITIES } from '../data/edumaps/departments'
import { EDUMAPS_CATEGORIES } from '../data/edumaps/categories'
import { EDUMAPS_ESTABLISHMENTS } from '../data/edumaps/establishments'

/* Données pédagogiques indicatives associées aux étapes NS1 -> NS4
   (illustrations de progression — jamais présentées comme un horaire officiel). */
const NS_STAGE_PROGRESSION = {
  ns1: {
    troncShare: 88,
    serieShare: 12,
    bacShare: 0,
    focus: 'Socle partagé & méthode APC',
    highlights: [
      'Consolidation des bases après la 9e année fondamentale',
      'Découverte équilibrée : sciences, lettres, langues et société',
      'Apprendre à argumenter et travailler par situations concrètes',
    ],
    ctaLabel: 'Explorer le tronc commun',
    ctaTarget: '#tronc-commun',
  },
  ns2: {
    troncShare: 76,
    serieShare: 24,
    bacShare: 0,
    focus: 'Approfondissement & repérage d’affinités',
    highlights: [
      'Les matières scientifiques, littéraires et sociales restent communes',
      'Premiers indices sur ce qui te motive vraiment en classe',
      'Moment idéal pour tester des pistes sans te fermer de portes',
    ],
    ctaLabel: 'Tester mes affinités ci-dessous',
    ctaTarget: '#atelier-filieres',
  },
  ns3: {
    troncShare: 44,
    serieShare: 56,
    bacShare: 0,
    focus: 'Choix structurant de la série',
    highlights: [
      'Entrée dans une série : SVT, SMP, SES, LLA ou voie technologique confirmée',
      'Matières dominantes renforcées tout en gardant un socle commun',
      'Vérifier l’ouverture réelle et les professeurs disponibles dans ton école',
    ],
    ctaLabel: 'Comparer les séries (max 3)',
    ctaTo: '/filieres/comparateur',
  },
  ns4: {
    troncShare: 26,
    serieShare: 46,
    bacShare: 28,
    focus: 'Baccalauréat & passerelles post-secondaire',
    highlights: [
      'Préparation des épreuves du Bac selon la circulaire annuelle du MENFP',
      'Repérage des concours universitaires, CFP et bourses d’études',
      'Préparation des dossiers (relevés, pièces, choix d’établissements)',
    ],
    ctaLabel: 'Ouvrir le parcours Terminale & Bac',
    ctaTo: '/filieres/choisir',
  },
}

/* Mots-clés pour le mini-simulateur interactif d'affinités */
const AFFINITY_OPTIONS = [
  {
    id: 'sante',
    label: 'Sciences & santé',
    seriesIds: ['svt', 'stms', 'stdr'],
    reason: 'Biologie, vivant, soins ou environnement',
  },
  {
    id: 'maths',
    label: 'Maths & logique',
    seriesIds: ['smp', 'si', 'sti'],
    reason: 'Raisonnement, modélisation, physique et calcul',
  },
  {
    id: 'eco',
    label: 'Économie & droit',
    seriesIds: ['ses', 'stt'],
    reason: 'Société, gestion, droit et organisation',
  },
  {
    id: 'langues',
    label: 'Langues & arts',
    seriesIds: ['lla', 'pedagogique'],
    reason: 'Littérature, expression, langues et transmission',
  },
  {
    id: 'numerique',
    label: 'Numérique & systèmes',
    seriesIds: ['si', 'smp', 'stt'],
    reason: 'Informatique, outils numériques et systèmes logiques',
  },
  {
    id: 'terrain',
    label: 'Ateliers & terrain',
    seriesIds: ['sti', 'stdr', 'stms'],
    reason: 'Pratique technique, énergie, agriculture ou soin encadré',
  },
]

/* Correspondance indicative entre matières du tronc commun et séries */
const TRONC_SERIES_MAP = {
  français: ['lla', 'ses', 'svt', 'pedagogique'],
  mathématiques: ['smp', 'ses', 'svt', 'si', 'sti'],
  'sciences expérimentales': ['svt', 'smp', 'stms', 'stdr', 'sti'],
  'sciences humaines et sociales': ['ses', 'lla', 'pedagogique'],
  langues: ['lla', 'ses', 'stt'],
  'éducation physique et artistique': ['lla', 'pedagogique'],
}

function getModuleLinks() {
  return [
    {
      to: '/filieres/choisir',
      title: fr.filieres.overview.cardChoose,
      copy: fr.filieres.overview.chooseCopy,
      icon: Compass,
      tone: 'bg-primary-soft text-primary',
    },
    {
      to: '/filieres/technologiques',
      title: fr.filieres.overview.cardTech,
      copy: fr.filieres.overview.techCopy,
      icon: Wrench,
      tone: 'bg-[var(--serie-tech-soft)] text-[var(--serie-tech)]',
    },
    {
      to: '/filieres/pedagogique',
      title: fr.filieres.series.pedagogique.title,
      copy: fr.filieres.series.pedagogique.copy,
      icon: GraduationCap,
      tone: 'bg-info-soft text-info',
    },
    {
      to: '/filieres/comparateur',
      title: fr.filieres.overview.cardCompare,
      copy: fr.filieres.comparator.copy,
      icon: Columns3,
      tone: 'bg-accent-soft text-[var(--color-warning)]',
    },
    {
      to: '/filieres/guide',
      title: fr.filieres.overview.cardGuide,
      copy: fr.filieres.overview.guideCopy,
      icon: ListChecks,
      tone: 'bg-success-soft text-success',
    },
    {
      to: '/filieres/ancien-nouveau',
      title: fr.filieres.overview.cardOldNew,
      copy: fr.filieres.overview.oldNewCopy,
      icon: History,
      tone: 'bg-surface-3 text-text-soft',
    },
  ]
}

/* Écran d'accueil Explorer quand le profil est insuffisant : invite à compléter
   le profil sans afficher de recommandations par défaut. */
function ExplorerWelcome({ profile }) {
  const missing = missingProfileFields(profile)
  const missingLabels = {
    situation: fr.explorer.welcome.missingSituation,
    level: fr.explorer.welcome.missingLevel,
    interests: fr.explorer.welcome.missingInterests,
    goals: fr.explorer.welcome.missingGoals,
  }
  return (
    <div className="page-container py-7 md:py-10">
      <Breadcrumbs className="!mb-0" />
      <div className="mt-6 grid max-w-5xl items-center gap-8 md:grid-cols-[1fr_0.9fr] md:gap-12">
        <div className="min-w-0">
          <p className="eyebrow">{fr.explorer.welcome.eyebrow}</p>
          <h1 className="mt-4 font-title text-2xl md:text-3xl font-bold leading-[1.15] tracking-[-0.03em] text-text text-balance">
            {fr.explorer.welcome.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">{fr.explorer.welcome.copy}</p>

          {missing.length > 0 && (
            <div className="mt-6 rounded-xl border border-line bg-surface p-4">
              <p className="text-sm font-semibold text-text-soft">{fr.explorer.welcome.missingLabel}</p>
              <ul className="mt-2 space-y-1.5">
                {missing.map((key) => (
                  <li key={key} className="flex items-start gap-2 text-sm text-muted">
                    <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {missingLabels[key]}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/profil" className="btn btn-primary">
              {fr.explorer.welcome.cta} <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/bienvenue" className="btn btn-secondary">
              {fr.explorer.welcome.ctaSecondary}
            </Link>
          </div>
        </div>

        <div className="min-w-0">
          <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft">
            <img
              src="/images/edupath-journey-hub.png"
              alt={fr.explorer.welcome.imageAlt}
              width={1280}
              height={720}
              decoding="async"
              className="h-auto w-full"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/* Carte d'un domaine d'études (partagée entre domaines prioritaires et secondaires). */
function DomainCard({ domain }) {
  const advisorQ = encodeURIComponent(`Quelles spécialisations puis-je envisager dans le domaine « ${domain.label} » ?`)
  return (
    <div className="card flex h-full flex-col p-4">
      <h3 className="font-title text-base font-semibold text-text">{domain.label}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{domain.description}</p>
      <p className="mt-2.5 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.domains.specializations}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {domain.specializations.map((s) => (
          <span key={s} className="chip !py-0.5 !text-xs">{s}</span>
        ))}
      </div>
      <p className="mt-3 text-xs font-semibold text-primary">
        {fr.explorer.domains.establishmentsCount.replace('{count}', domain.count)}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3">
        <Link to="/edumaps" className="text-xs font-semibold text-primary hover:underline">{fr.explorer.domains.viewEstablishments}</Link>
        <Link to={`/chat?q=${advisorQ}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-primary">
          <Sparkles size={12} aria-hidden="true" /> {fr.explorer.domains.askAdvisor}
        </Link>
      </div>
    </div>
  )
}

/* Carte d'une carrière — hiérarchie claire, jaune EDUPATH pour le métier fort,
   accès direct à la prévisualisation d'études. */
function CareerCard({ career, isStrong, establishments, onPreviewStudies, onAddToRoadmap }) {
  const advisorQ = encodeURIComponent(`Quel parcours dois-je suivre pour exercer le métier de ${career.title} ?`)
  return (
    <div className={`card flex h-full flex-col p-5 ${isStrong ? 'border-accent shadow-lift' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-title text-lg font-semibold text-text">{career.title}</h3>
        {isStrong && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-accent px-2.5 py-1 text-[11px] font-bold text-on-accent">
            <Sparkles size={11} aria-hidden="true" /> {fr.explorer.careers.strongMatch}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-muted">{career.summary}</p>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.careers.missions}</p>
      <ul className="mt-1.5 space-y-1">
        {career.missions.map((m) => (
          <li key={m} className="flex items-start gap-2 text-sm text-text-soft">
            <span aria-hidden="true" className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${isStrong ? 'bg-accent' : 'bg-primary'}`} />
            {m}
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.careers.skills}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {career.skills.map((s) => (
          <span key={s} className="chip !py-0.5 !text-xs">{s}</span>
        ))}
      </div>

      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.careers.studies}</p>
      <p className="mt-1 text-sm text-text-soft">{career.studies}</p>

      {career.sectors && (
        <>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.careers.perspectives}</p>
          <p className="mt-1 text-sm text-text-soft">{career.sectors.join(' · ')}</p>
        </>
      )}
      {career.haiti && (
        <p className="mt-2 text-sm text-muted"><span className="font-semibold text-text-soft">{fr.explorer.careers.haiti} : </span>{career.haiti}</p>
      )}

      {establishments?.length > 0 && (
        <>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.careers.establishments}</p>
          <p className="mt-1 text-sm text-text-soft">{establishments.map((e) => e.name).join(' · ')}</p>
        </>
      )}

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={() => onPreviewStudies(career)}
          className={`btn w-full justify-center ${isStrong ? '!bg-accent !text-on-accent hover:!bg-accent-strong' : 'btn-primary'}`}
        >
          <Sparkles size={15} aria-hidden="true" /> {fr.explorer.careers.previewStudies}
        </button>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link to={`/chat?q=${advisorQ}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <Sparkles size={12} aria-hidden="true" /> {fr.explorer.careers.askAdvisor}
          </Link>
          <button type="button" onClick={() => onAddToRoadmap(career)} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-primary">
            <Plus size={12} aria-hidden="true" /> {fr.explorer.careers.addToRoadmap}
          </button>
        </div>
      </div>
    </div>
  )
}

/* Panneau de distance entre l'étudiant et un établissement (modale). */
function DistancePanel({ result, studentCoords, profile, onClose }) {
  const navigate = useNavigate()
  const est = result?.est

  // Ouvre EduMaps directement sur l'établissement concerné (?school=<id>).
  const handleViewInEduMaps = () => {
    const id = est?.id
    onClose()
    if (id) navigate(`/edumaps?school=${encodeURIComponent(id)}`)
  }

  return (
    <Modal
      open={Boolean(result)}
      onClose={onClose}
      title={fr.explorer.distance.title}
      size="sm"
      footer={
        <div className="flex flex-wrap items-center gap-2">
          {est?.id ? (
            <button type="button" onClick={handleViewInEduMaps} className="btn !bg-accent !text-on-accent hover:!bg-accent-strong">
              <MapPin size={15} aria-hidden="true" /> {fr.explorer.distance.viewInEduMaps}
            </button>
          ) : (
            <span className="text-xs text-muted">{fr.explorer.distance.notFound}</span>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {fr.explorer.distance.close}
          </button>
        </div>
      }
    >
      {!profile?.commune ? (
        <div>
          <p className="font-title text-base font-semibold text-text">{fr.explorer.distance.noAddress}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.explorer.distance.noAddressCopy}</p>
          <Link to="/profil" className="btn btn-primary btn-sm mt-3">{fr.explorer.distance.completeProfile}</Link>
        </div>
      ) : !est?.coordinates ? (
        <div>
          <p className="font-title text-base font-semibold text-text">{fr.explorer.distance.unavailable}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.explorer.distance.approx}</p>
        </div>
      ) : studentCoords ? (
        <div className="space-y-2">
          <p className="text-sm">
            <span className="text-muted">{fr.explorer.distance.from} : </span>
            <span className="font-semibold text-text">{profile.commune}</span>
          </p>
          <p className="text-sm">
            <span className="text-muted">{fr.explorer.distance.establishment} : </span>
            <span className="font-semibold text-text">{est.name}</span>
          </p>
          <p className="text-sm">
            <span className="text-muted">{fr.explorer.distance.to} : </span>
            <span className="font-semibold text-text">{est.commune}</span>
          </p>
          <p className="text-sm">
            <span className="text-muted">{fr.explorer.distance.distance} : </span>
            <span className="font-title text-base font-bold text-primary">{distanceKm(studentCoords, est.coordinates).toFixed(1)} {fr.explorer.distance.km}</span>
          </p>
          <p className="pt-1 text-xs leading-relaxed text-muted">{fr.explorer.distance.approx}</p>
        </div>
      ) : (
        <div>
          <p className="font-title text-base font-semibold text-text">{fr.explorer.distance.noAddress}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.explorer.distance.noAddressCopy}</p>
          <Link to="/profil" className="btn btn-primary btn-sm mt-3">{fr.explorer.distance.completeProfile}</Link>
        </div>
      )}
    </Modal>
  )
}

export default function FiliereOverview() {
  const {
    series,
    filieresData,
    filieresLoading,
    resources,
    categories,
    profile,
    profileUpdatedAt,
    roadmap,
    addRoadmapItem,
    setRoadmapPreview,
    assessment,
    savedSeriesIds,
    comparedSeriesIds,
    toggleSavedSeries,
    toggleComparedSeries,
    setComparedSeriesSelection,
    addToast,
  } = useApp()

  const navigate = useNavigate()

  const atelierRef = useRef(null)

  /* Situation académique : les profils post-secondaires voient une expérience
     Explorer dédiée (établissements / formations), les élèves du secondaire
     voient le parcours des quatre filières. */
  const situation = profile?.situation || ''
  const isSecondary = !situation || situation === 'ns3' || situation === 'ns4'

  const edumapsCategoryCounts = useMemo(() => {
    const counts = {}
    for (const est of EDUMAPS_ESTABLISHMENTS) {
      const key = est.category || est.categories?.[0]
      if (key) counts[key] = (counts[key] || 0) + 1
    }
    return counts
  }, [])

  /* Établissements recommandés : pertinence académique (intérêts + objectifs)
     d'abord, proximité ensuite. Classement déterministe et explicable. */
  const recommendedEstablishments = useMemo(() => {
    const ranked = rankEstablishments(EDUMAPS_ESTABLISHMENTS, {
      situation: profile?.situation,
      interests: profile?.interests || [],
      goals: profile?.goals || [],
      commune: profile?.commune,
      department: profile?.department,
    })
    const academic = ranked.filter((r) => r.matchedInterests.length > 0)
    const byProximity = ranked.filter((r) => r.matchedInterests.length === 0 && r.score > 0)
    // Priorité à la pertinence académique, complétée par la proximité.
    const selected = [...academic, ...byProximity].slice(0, 6)
    return { selected, hasAcademicMatch: academic.length > 0 }
  }, [profile?.situation, profile?.interests, profile?.goals, profile?.commune, profile?.department])

  const roadmapDone = (roadmap?.steps || []).filter((s) => s.done).length
  const roadmapTotal = (roadmap?.steps || []).length

  /* Nombre d'établissements recensés proposant chaque domaine (données réelles). */
  const domainCounts = useMemo(() => {
    const haystacks = EDUMAPS_ESTABLISHMENTS.map((est) =>
      normalizeText([est.name, est.summary, ...(est.programs || [])].filter(Boolean).join(' ')),
    )
    return STUDY_DOMAINS.map((domain) => ({
      ...domain,
      count: haystacks.filter((h) => domain.keywords.some((kw) => h.includes(normalizeText(kw)))).length,
    }))
  }, [])

  /* Orientation personnalisée : domaines prioritaires / secondaires / complémentaires
     + requête de recherche, recalculée à chaque changement de profil. */
  const orientation = useMemo(() => {
    const base = buildOrientation(profile, STUDY_DOMAINS)
    const counts = Object.fromEntries(domainCounts.map((d) => [d.id, d.count]))
    const withCount = (d) => ({ ...d, count: counts[d.id] || 0 })
    return {
      ...base,
      priorityDomains: base.priorityDomains.map(withCount),
      secondaryDomains: base.secondaryDomains.map(withCount),
    }
  }, [profile, domainCounts])

  /* Carrières liées aux domaines prioritaires du profil + autres métiers à découvrir. */
  const careers = useMemo(() => {
    const priority = careersForDomains(orientation.domainIds)
    const all = findAllCareers()
    const discover = all.filter((c) => !priority.some((p) => p.id === c.id))
    return { priority, discover }
  }, [orientation.domainIds])

  // Lance une prévisualisation de parcours pour un métier (sans rien enregistrer).
  const handlePreviewStudies = (career) => {
    const proposal = buildStudyPath(profile, career, STUDY_DOMAINS, EDUMAPS_ESTABLISHMENTS)
    setRoadmapPreview(proposal)
    navigate('/feuille-de-route')
  }

  /* Coordonnées de la ville de l'étudiant (source : HAITI_CITIES). */
  const studentCoords = useMemo(
    () => findCityCoordinates(profile?.commune || '', HAITI_CITIES),
    [profile?.commune],
  )

  /* Indicateur discret de recalcul lors d'une modification effective du profil. */
  const profileSignature = useMemo(
    () => JSON.stringify({ s: profile?.situation, i: profile?.interests, g: profile?.goals, c: profile?.commune, d: profile?.department }),
    [profile],
  )
  const prevSignatureRef = useRef(null)
  const [personalizing, setPersonalizing] = useState(false)
  const [distanceTarget, setDistanceTarget] = useState(null)
  useEffect(() => {
    const recentlyUpdated = typeof profileUpdatedAt === 'number' && profileUpdatedAt > 0 && Date.now() - profileUpdatedAt < 8000
    const start = () => {
      setPersonalizing(true)
      const t = window.setTimeout(() => setPersonalizing(false), 5000)
      return () => window.clearTimeout(t)
    }
    if (prevSignatureRef.current == null) {
      prevSignatureRef.current = profileSignature
      // Après une sauvegarde sur /profil puis navigation vers Explorer.
      if (recentlyUpdated) return start()
      return undefined
    }
    if (prevSignatureRef.current !== profileSignature) {
      prevSignatureRef.current = profileSignature
      return start()
    }
    return undefined
  }, [profileSignature, profileUpdatedAt])

  const etapes = filieresData?.organisation?.etapes || []
  const troncCommun = filieresData?.organisation?.tronc_commun || []
  const apc = filieresData?.organisation?.approche_par_competences || { ce_que_cela_change: [] }
  const acces = filieresData?.organisation?.acces || {}
  const passerelles = filieresData?.passerelles || []

  const generalSeries = useMemo(() => series.filter((item) => item.type === 'generale'), [series])
  const techSeries = useMemo(() => series.filter((item) => item.type === 'technologique'), [series])
  const pedaSeries = useMemo(() => series.filter((item) => item.type === 'pedagogique'), [series])

  /* État du Hero : aperçu express des 4 séries générales */
  const [heroSeriesId, setHeroSeriesId] = useState('svt')

  /* État du simulateur NS1 -> NS4 */
  const [activeStageIdx, setActiveStageIdx] = useState(() => {
    const lvl = profile?.level
    if (lvl === 'ns2') return 1
    if (lvl === 'ns3') return 2
    if (lvl === 'ns4' || lvl === 'bachelier') return 3
    return 0
  })
  const [isPlayingStages, setIsPlayingStages] = useState(false)

  /* État de l'Atelier interactif des Filières */
  const [trackFilter, setTrackFilter] = useState('all')
  const [selectedAffinities, setSelectedAffinities] = useState([])
  const [selectedSeriesId, setSelectedSeriesId] = useState('svt')
  const [inspectorTab, setInspectorTab] = useState('dominantes')

  /* État Tronc commun & APC */
  const [selectedTroncIdx, setSelectedTroncIdx] = useState(0)
  const [apcMode, setApcMode] = useState('apc') // 'classique' | 'apc'
  const [selectedPasserelleIdx, setSelectedPasserelleIdx] = useState(0)

  /* Lecture automatique du stepper NS1 -> NS4 (respecte prefers-reduced-motion) */
  useEffect(() => {
    if (!isPlayingStages || etapes.length === 0) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsPlayingStages(false)
      return undefined
    }
    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % etapes.length)
    }, 3200)
    return () => window.clearInterval(timer)
  }, [isPlayingStages, etapes.length])

  /* Correspondance issue du questionnaire si complété */
  const assessmentScores = useMemo(() => {
    if (!assessment?.answers) return {}
    const ranked = scoreSeries(assessment.answers)
    return Object.fromEntries(ranked.map((entry) => [entry.id, entry]))
  }, [assessment])

  const topAssessmentSeries = useMemo(() => {
    if (!assessment?.answers) return null
    return scoreSeries(assessment.answers)[0] || null
  }, [assessment])

  const levelLabel = useMemo(() => {
    if (!profile?.level) return 'NS1 à NS4'
    return PROFILE_LEVELS.find((l) => l.id === profile.level)?.label || profile.level.toUpperCase()
  }, [profile?.level])

  /* Calcul d'affinités en direct dans l'atelier */
  const affinityScores = useMemo(() => {
    if (selectedAffinities.length === 0) return {}
    const map = {}
    selectedAffinities.forEach((affId) => {
      const option = AFFINITY_OPTIONS.find((opt) => opt.id === affId)
      if (!option) return
      option.seriesIds.forEach((sid, rank) => {
        const bonus = rank === 0 ? 3 : 2
        map[sid] = (map[sid] || 0) + bonus
      })
    })
    return map
  }, [selectedAffinities])

  const maxAffinityScore = useMemo(
    () => Math.max(1, ...Object.values(affinityScores)),
    [affinityScores],
  )

  const filteredSeries = useMemo(() => {
    let list = series
    if (trackFilter === 'generale') list = generalSeries
    else if (trackFilter === 'technologique') list = techSeries
    else if (trackFilter === 'pedagogique') list = pedaSeries

    if (selectedAffinities.length > 0) {
      return [...list].sort((a, b) => (affinityScores[b.id] || 0) - (affinityScores[a.id] || 0))
    }
    return list
  }, [series, generalSeries, techSeries, pedaSeries, trackFilter, selectedAffinities, affinityScores])

  const inspectedSeries = useMemo(() => {
    return (
      series.find((item) => item.id === selectedSeriesId) ||
      filteredSeries[0] ||
      generalSeries[0] ||
      series[0] ||
      null
    )
  }, [series, selectedSeriesId, filteredSeries, generalSeries])

  const heroPreviewSeries = useMemo(() => {
    return generalSeries.find((item) => item.id === heroSeriesId) || generalSeries[0] || null
  }, [generalSeries, heroSeriesId])

  /* Ressources du répertoire correspondant à la série inspectée */
  const matchedResources = useMemo(() => {
    if (!inspectedSeries || resources.length === 0) return []
    const keywords = (
      inspectedSeries.mots_cles_ressources ||
      inspectedSeries.matieres_dominantes ||
      []
    )
      .map((kw) => normalizeText(kw))
      .filter((kw) => kw.length >= 3)
    if (keywords.length === 0) return []
    return resources
      .filter((resource) => {
        const hay = createSearchIndex(resource)
        return keywords.some((kw) => hay.includes(kw))
      })
      .slice(0, 3)
  }, [inspectedSeries, resources])

  const comparedSeriesList = useMemo(
    () => comparedSeriesIds.map((id) => series.find((s) => s.id === id)).filter(Boolean),
    [comparedSeriesIds, series],
  )

  const toggleAffinity = (id) => {
    setSelectedAffinities((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= 3) {
        addToast('Tu peux combiner jusqu’à 3 affinités à la fois.', 'info')
        return prev
      }
      return [...prev, id]
    })
  }

  const handleCompare = (serie) => {
    if (serie.type === 'pedagogique') {
      addToast('La filière pédagogique n’a pas encore de statut stabilisé pour le comparateur.', 'info')
      return
    }
    const allowed = toggleComparedSeries(serie.id)
    if (!allowed) addToast(fr.filieres.series.compareFull, 'info')
  }

  const jumpToSeriesInAtelier = (seriesId) => {
    const target = series.find((s) => s.id === seriesId)
    if (!target) return
    setTrackFilter('all')
    setSelectedSeriesId(target.id)
    setInspectorTab('dominantes')
    atelierRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const activeStage = etapes[activeStageIdx] || etapes[0]
  const activeStageMeta = activeStage ? NS_STAGE_PROGRESSION[activeStage.id] || NS_STAGE_PROGRESSION.ns1 : NS_STAGE_PROGRESSION.ns1
  const activeTronc = troncCommun[selectedTroncIdx] || troncCommun[0]
  const activeTroncKey = activeTronc ? normalizeText(activeTronc.matiere) : ''
  const activeTroncSeriesIds = Object.entries(TRONC_SERIES_MAP).find(([k]) =>
    activeTroncKey.includes(normalizeText(k)),
  )?.[1] || ['svt', 'smp', 'ses', 'lla']

  if (filieresLoading && series.length === 0) {
    return <PageLoading label={fr.common.loading} />
  }

  // Profil incomplet → invitation à compléter (aucune recommandation par défaut).
  if (!isProfileComplete(profile)) {
    return <ExplorerWelcome profile={profile} />
  }

  return (
    <div className="page-container py-6 md:py-9">
      {/* Fil d'Ariane + lien source discret */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Breadcrumbs className="!mb-0" />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>{fr.filieres.statusSource}</span>
          <span aria-hidden="true">·</span>
          <Link to="/filieres/sources" className="font-semibold text-primary hover:underline whitespace-nowrap shrink-0">
            {fr.filieres.statusVerified}
          </Link>
        </div>
      </div>

      {isSecondary && <FilieresSubnav />}

      {/* === 0. EXPLORATION ADAPTATIVE — PROFILS POST-SECONDAIRES === */}
      {!isSecondary && (
        <div className="space-y-6">
          {/* HERO */}
          <section className="hero-canvas relative overflow-hidden rounded-[24px] p-[16px] text-white shadow-lift sm:p-6 md:p-8">
            <HeroConstellationCanvas variant="stars" />
            <div className="relative z-10">
              <p className="flex flex-wrap items-center gap-[6px] text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                <Compass size={14} aria-hidden="true" />
                {fr.explorer.eyebrow} · {fr.profile.situations.find((s) => s.id === situation)?.label || ''}
              </p>
              <h1 id="explorer-postsecondaire-heading" className="mt-2 font-title text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight tracking-[-0.02em] text-balance !text-white">
                {fr.explorer.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-white/80">
                {situation === 'fini_secondaire'
                  ? fr.explorer.finiSecondaireCopy
                  : situation === 'universite'
                    ? fr.explorer.universiteCopy
                    : situation === 'diplome'
                      ? fr.explorer.diplomeCopy
                      : fr.explorer.apprentissageCopy}
              </p>
            </div>
          </section>

          {/* INDICATEUR DE RECALCUL (après modification du profil) */}
          {personalizing && (
            <div className="animate-fade-in flex items-center gap-2 rounded-xl border border-primary-muted bg-primary-soft px-4 py-2.5 text-sm font-medium text-text" role="status">
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary animate-pulse-soft" aria-hidden="true" />
              {fr.explorer.personalizing}
            </div>
          )}

          {/* NAVIGATION PAR ANCRES */}
          <SectionNav
            sections={[
              { id: 'explorer-orientation', label: fr.explorer.anchors.orientation },
              { id: 'explorer-establishments', label: fr.explorer.anchors.establishments },
              { id: 'explorer-domains', label: fr.explorer.anchors.domains },
              { id: 'explorer-careers', label: fr.explorer.anchors.careers },
              { id: 'explorer-roadmap', label: fr.explorer.anchors.roadmap },
              { id: 'explorer-resources', label: fr.explorer.anchors.resources },
            ]}
          />

          {/* PROFIL D'ORIENTATION */}
          <section id="explorer-orientation" className="section-anchor rounded-card border border-line bg-surface p-5 sm:p-6" aria-label={fr.explorer.profile.eyebrow}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">{fr.explorer.profile.eyebrow}</p>
              <Link to="/profil" className="btn btn-ghost btn-sm">{fr.explorer.profile.modify}</Link>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.profile.situationLabel}</p>
                <p className="mt-1 text-sm font-semibold text-text">{fr.profile.situations.find((s) => s.id === situation)?.label || ''}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.profile.interestsLabel}</p>
                {(profile?.interests || []).length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(profile.interests || []).slice(0, 4).map((i) => <span key={i} className="chip !py-0.5 !text-xs">{i}</span>)}
                  </div>
                ) : <p className="mt-1 text-sm text-muted">{fr.explorer.profile.noInterests}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.profile.goalsLabel}</p>
                {(profile?.goals || []).length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(profile.goals || []).slice(0, 3).map((g) => <span key={g} className="chip !py-0.5 !text-xs">{g}</span>)}
                  </div>
                ) : <p className="mt-1 text-sm text-muted">{fr.explorer.profile.noGoals}</p>}
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">
              {fr.explorer.profile.locationLabel} : {profile?.commune || profile?.department || fr.explorer.profile.noLocation}
            </p>
          </section>

          {/* ÉTABLISSEMENTS RECOMMANDÉS */}
          <section id="explorer-establishments" className="section-anchor" aria-labelledby="explorer-recommended-heading">
            <p className="eyebrow">{fr.explorer.recommended.eyebrow}</p>
            <h2 id="explorer-recommended-heading" className="section-title mt-2">{fr.explorer.recommended.title}</h2>
            <p className="section-copy mt-2">{fr.explorer.recommended.copy}</p>
            {recommendedEstablishments.selected.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {recommendedEstablishments.selected.map((result) => {
                  const est = result.est
                  const catLabel = fr.explorer.categories[est.category]?.label || est.category
                  const status = est.verificationStatus === 'confirmed'
                    ? fr.explorer.recommended.verified
                    : est.verificationStatus === 'partial'
                      ? fr.explorer.recommended.partial
                      : fr.explorer.recommended.toVerify
                  const proximityMeta = {
                    proche: { label: fr.explorer.recommended.proximityProche, tone: 'text-success' },
                    modere: { label: fr.explorer.recommended.proximityModere, tone: 'text-warning' },
                    eloigne: { label: fr.explorer.recommended.proximityEloigne, tone: 'text-danger' },
                    inconnu: { label: fr.explorer.recommended.proximityInconnu, tone: 'text-muted' },
                  }[result.proximityLevel] || { label: '', tone: 'text-muted' }
                  const strengths = establishmentStrengths(est, result)
                  const advisorQ = encodeURIComponent(`Présente-moi les formations de ${est.name} qui correspondent à mon profil, et explique-moi pourquoi cet établissement me convient.`)
                  return (
                    <div key={est.id} className="card flex h-full flex-col p-4">
                      <p className="text-xs font-semibold text-muted">{catLabel} · <span className="text-success">{status}</span></p>
                      <Link to="/edumaps" className="mt-1.5 font-title text-base font-semibold text-text transition-colors hover:text-primary">{est.name}</Link>
                      <p className="mt-0.5 text-sm text-muted">{est.commune}{est.department && est.department !== est.commune ? ` · ${est.department}` : ''}</p>
                      {result.matchedPrograms.length > 0 && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                          <span className="font-semibold text-text-soft">{fr.explorer.recommended.programs} : </span>
                          {result.matchedPrograms.slice(0, 3).join(', ')}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {result.matchedInterests.length > 0 ? (
                          <span className="chip chip-accent !py-0.5 !text-xs">{fr.explorer.recommended.matchFor} : {result.matchedInterests[0]}</span>
                        ) : (
                          <span className="chip !py-0.5 !text-xs">{fr.explorer.recommended.proximityOnly}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setDistanceTarget(result)}
                          className={`inline-flex items-center gap-1 text-xs font-semibold underline-offset-2 transition-colors hover:underline ${proximityMeta.tone}`}
                          aria-label={`${fr.explorer.distance.title} : ${est.name}`}
                        >
                          <MapPin size={12} aria-hidden="true" /> {proximityMeta.label}
                        </button>
                      </div>
                      {strengths.length > 0 && (
                        <ul className="mt-2.5 space-y-1">
                          {strengths.slice(0, 2).map((s) => (
                            <li key={s} className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                              <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
                              {s}
                            </li>
                          ))}
                        </ul>
                      )}
                      <Link to={`/chat?q=${advisorQ}`} className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary hover:underline">
                        <Sparkles size={12} aria-hidden="true" /> {fr.explorer.recommended.askAdvisor}
                      </Link>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="mt-4 rounded-card border border-line bg-surface p-4 text-sm text-muted">
                {fr.explorer.recommended.noMatch}{' '}
                <Link to="/profil" className="font-semibold text-primary underline">{fr.explorer.profile.modify}</Link>
              </div>
            )}
            <Link to="/edumaps" className="link-primary mt-3 inline-block text-sm">{fr.explorer.recommended.viewAll} →</Link>
          </section>

          {/* DOMAINES D'ÉTUDES */}
          <section id="explorer-domains" className="section-anchor" aria-labelledby="explorer-domains-heading">
            <p className="eyebrow">{fr.explorer.domains.eyebrow}</p>
            <h2 id="explorer-domains-heading" className="section-title mt-2">{fr.explorer.domains.title}</h2>
            <p className="section-copy mt-2">{fr.explorer.domains.copy}</p>

            {orientation.priorityDomains.length > 0 && (
              <>
                <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-primary">{fr.explorer.domains.priorityLabel}</p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {orientation.priorityDomains.map((domain) => <DomainCard key={domain.id} domain={domain} />)}
                </div>
              </>
            )}

            {orientation.complementary.length > 0 && (
              <div className="mt-5 rounded-card border border-line bg-surface-2/50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.explorer.domains.complementaryLabel}</p>
                <p className="mt-1 text-sm text-muted">{fr.explorer.domains.complementaryCopy}</p>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  {orientation.complementary.map((c) => (
                    <li key={c.label} className="rounded-lg border border-line bg-surface p-2.5">
                      <p className="text-sm font-semibold text-text">{c.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">{c.reason}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted">{fr.explorer.domains.complementaryNote}</p>
              </div>
            )}

            {orientation.secondaryDomains.length > 0 && (
              <details className="mt-5 group">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 font-title text-sm font-semibold text-text-soft transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  <ChevronDown size={16} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
                  {fr.explorer.domains.secondaryLabel}
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {orientation.secondaryDomains.map((domain) => <DomainCard key={domain.id} domain={domain} />)}
                </div>
              </details>
            )}

            <p className="mt-3 text-xs text-muted">{fr.explorer.domains.generalNote}</p>
          </section>

          {/* CARRIÈRES ET DÉBOUCHÉS */}
          <section id="explorer-careers" className="section-anchor" aria-labelledby="explorer-careers-heading">
            <p className="eyebrow">{fr.explorer.careers.eyebrow}</p>
            <h2 id="explorer-careers-heading" className="section-title mt-2">{fr.explorer.careers.title}</h2>
            <p className="section-copy mt-2">{fr.explorer.careers.copy}</p>

            {careers.priority.length > 0 ? (
              <>
                {/* Métier qui correspond le plus (mis en avant, jaune) */}
                {careers.priority[0] && (
                  <div className="mt-5">
                    <CareerCard
                      career={careers.priority[0]}
                      isStrong
                      establishments={matchEstablishmentsForDomain(EDUMAPS_ESTABLISHMENTS, STUDY_DOMAINS.find((d) => d.id === careers.priority[0].domainId), 2)}
                      onPreviewStudies={handlePreviewStudies}
                      onAddToRoadmap={(c) => {
                        addRoadmapItem({ step: `Explorer le métier de ${c.title}` })
                        addToast(fr.explorer.careers.addedToRoadmap, 'success')
                      }}
                    />
                  </div>
                )}

                {/* Autres métiers prioritaires */}
                {careers.priority.slice(1).length > 0 && (
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    {careers.priority.slice(1).map((career) => (
                      <CareerCard
                        key={career.id}
                        career={career}
                        establishments={matchEstablishmentsForDomain(EDUMAPS_ESTABLISHMENTS, STUDY_DOMAINS.find((d) => d.id === career.domainId), 2)}
                        onPreviewStudies={handlePreviewStudies}
                        onAddToRoadmap={(c) => {
                          addRoadmapItem({ step: `Explorer le métier de ${c.title}` })
                          addToast(fr.explorer.careers.addedToRoadmap, 'success')
                        }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">{fr.explorer.careers.noCareers}</p>
            )}

            {/* Autres métiers à découvrir (repliés) */}
            {careers.discover.length > 0 && (
              <details className="mt-5 group">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 font-title text-sm font-semibold text-text-soft transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  <ChevronDown size={16} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
                  {fr.explorer.careers.discover} ({careers.discover.length})
                </summary>
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {careers.discover.map((career) => (
                    <CareerCard
                      key={career.id}
                      career={career}
                      establishments={matchEstablishmentsForDomain(EDUMAPS_ESTABLISHMENTS, STUDY_DOMAINS.find((d) => d.id === career.domainId), 2)}
                      onPreviewStudies={handlePreviewStudies}
                      onAddToRoadmap={(c) => {
                        addRoadmapItem({ step: `Explorer le métier de ${c.title}` })
                        addToast(fr.explorer.careers.addedToRoadmap, 'success')
                      }}
                    />
                  ))}
                </div>
              </details>
            )}

            <p className="mt-3 text-xs text-muted">{fr.explorer.careers.disclaimer}</p>
          </section>

          {/* CATÉGORIES EDUMAPS */}
          <section>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
              {EDUMAPS_CATEGORIES.map((cat) => {
                const CatIcon = cat.id === 'universites' ? GraduationCap : cat.id === 'techniques' ? Wrench : Globe
                const count = edumapsCategoryCounts[cat.id] || 0
                const label = fr.explorer.categories[cat.id]?.label || cat.label
                const hint = fr.explorer.categories[cat.id]?.hint || cat.infoHint
                return (
                  <Link
                    key={cat.id}
                    to="/edumaps"
                    className="card group flex h-full flex-col p-[18px] transition-colors hover:border-primary-muted"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <CatIcon size={19} aria-hidden="true" />
                    </span>
                    <h2 className="mt-3 font-title text-base font-semibold text-text">{label}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{hint}</p>
                    <p className="mt-3 text-sm font-semibold text-primary">
                      {count} {fr.explorer.countUnit} <ArrowRight size={14} className="inline" aria-hidden="true" />
                    </p>
                  </Link>
                )
              })}
            </div>
          </section>

          {/* MA FEUILLE DE ROUTE */}
          <section id="explorer-roadmap" className="section-anchor" aria-label={fr.explorer.roadmap.eyebrow}>
            {roadmap ? (
              <div className="rounded-card border border-line bg-surface p-5 sm:p-6">
                <p className="eyebrow">{fr.explorer.roadmap.eyebrow}</p>
                <h2 className="section-title mt-2">{fr.explorer.roadmap.title}</h2>
                {roadmap.objective && <p className="mt-2 text-sm font-semibold text-text">{roadmap.objective}</p>}
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${roadmapTotal ? Math.round((roadmapDone / roadmapTotal) * 100) : 0}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-muted">{fr.explorer.roadmap.progress.replace('{done}', roadmapDone).replace('{total}', roadmapTotal)}</span>
                </div>
                <ul className="mt-4 space-y-1.5">
                  {(roadmap.steps || []).slice(0, 4).map((step) => (
                    <li key={step.id} className="flex items-start gap-2 text-sm">
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${step.done ? 'bg-success' : 'bg-surface-3'}`} aria-hidden="true" />
                      <span className={step.done ? 'text-muted line-through' : 'text-text-soft'}>{step.title}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/feuille-de-route" className="btn btn-secondary btn-sm mt-4">{fr.explorer.roadmap.open}</Link>
              </div>
            ) : (
              <div className="rounded-card border border-line bg-surface p-5 sm:p-6">
                <p className="eyebrow">{fr.explorer.roadmap.eyebrow}</p>
                <p className="mt-2 text-sm text-muted">{fr.explorer.roadmap.empty}</p>
                <Link to="/feuille-de-route" className="btn btn-primary btn-sm mt-3">{fr.explorer.roadmap.cta}</Link>
              </div>
            )}
          </section>

          {/* ÊTRE EN AVANCE (recherche Web réelle) */}
          <section id="explorer-resources" className="section-anchor">
            <AdvanceResources profile={profile} searchQuery={orientation.searchQuery} />
          </section>

          <div className="flex flex-wrap gap-2">
            <Link to="/edumaps" className="btn btn-primary">{fr.explorer.ctaMap}</Link>
            <Link to="/ressources" className="btn btn-secondary">{fr.explorer.ctaResources}</Link>
            <Link to="/chat" className="btn btn-ghost">{fr.explorer.ctaChat}</Link>
            <Link to="/explorer" className="btn btn-ghost">{fr.explorer.ctaFilieres}</Link>
          </div>

          <p className="text-xs leading-relaxed text-muted">{fr.explorer.disclaimer}</p>
        </div>
      )}

      {isSecondary && (
        <>
      {/* === 1. HERO IMMERSIF AVEC SÉLECTEUR EXPRESS DES SÉRIES === */}
      <section className="hero-canvas relative overflow-hidden rounded-[24px] p-[16px] text-white shadow-lift sm:p-6 md:p-8">
        <HeroConstellationCanvas variant="stars" />
        <div className="relative z-10 grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-6">
          {/* Colonne gauche : cap éditorial & actions */}
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-[6px] text-xs font-semibold uppercase tracking-[0.12em] text-accent">
              <span>Nouveau Secondaire · Haïti</span>
              <span aria-hidden="true">·</span>
              <span>{levelLabel}</span>
            </p>

            <h1 className="mt-3 max-w-xl font-title text-2xl font-bold leading-[1.1] tracking-[-0.03em] !text-white text-balance min-[380px]:text-3xl sm:text-4xl lg:text-5xl">
              Comprends chaque série. Construis ton choix sans pression.
            </h1>

            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              De la NS1 au Baccalauréat : explore les quatre séries générales, découvre les cinq séries technologiques annoncées et compare leurs matières, compétences et débouchés en temps réel.
            </p>

            {topAssessmentSeries && (
              <div className="mt-4 inline-flex max-w-full flex-wrap items-center gap-[8px] rounded-xl border border-white/20 bg-white/[0.08] px-[14px] py-[10px] text-sm text-white/90 backdrop-blur-sm">
                <Sparkles size={14} className="shrink-0 text-accent" aria-hidden="true" />
                <span>
                  Selon ton questionnaire : <strong className="text-accent">{topAssessmentSeries.sigle}</strong> ({topAssessmentSeries.score}% d’affinité indicative)
                </span>
                <button
                  type="button"
                  onClick={() => jumpToSeriesInAtelier(topAssessmentSeries.id)}
                  className="inline-flex min-h-[36px] items-center font-semibold text-accent underline underline-offset-2 hover:text-white whitespace-nowrap shrink-0"
                >
                  Inspecter
                </button>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-[10px] sm:mt-6">
              <Link
                to="/filieres/choisir"
                className="inline-flex min-h-[46px] max-w-full items-center justify-center gap-[8px] rounded-xl bg-white px-[18px] py-2 font-title text-sm font-semibold text-primary-deep shadow-soft transition-transform duration-150 hover:-translate-y-0.5 hover:bg-accent-soft text-center min-[480px]:whitespace-nowrap sm:px-5 sm:text-base"
              >
                {fr.filieres.introCta} <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/filieres/comparateur"
                className="inline-flex min-h-[46px] max-w-full items-center justify-center gap-[8px] rounded-xl border border-white/25 bg-white/[0.08] px-[16px] font-title text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/[0.16] min-[480px]:whitespace-nowrap"
              >
                <Columns3 size={15} className="shrink-0" aria-hidden="true" />
                Comparateur ({comparedSeriesIds.length}/3)
              </Link>
              <Link
                to="/evaluation"
                className="inline-flex min-h-[44px] items-center justify-center gap-[6px] rounded-xl px-[12px] font-title text-sm font-semibold text-white/90 transition-colors hover:bg-white/[0.1] hover:text-accent whitespace-nowrap shrink-0"
              >
                <Compass size={15} aria-hidden="true" /> Faire le test
              </Link>
            </div>
          </div>

          {/* Colonne droite : Aperçu interactif immédiat des 4 séries générales */}
          <div className="min-w-0 rounded-2xl border border-white/15 bg-white/[0.09] p-[16px] backdrop-blur-md sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-[8px]">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                Aperçu rapide · Séries générales
              </span>
              <span className="text-xs text-white/75 tabular-nums">
                {savedSeriesIds.length} sauvegardée{savedSeriesIds.length > 1 ? 's' : ''}
              </span>
            </div>

            {/* Sélecteur 4 boutons */}
            <div className="mt-3 grid grid-cols-4 gap-[6px]" role="tablist" aria-label="Aperçu rapide des séries générales">
              {generalSeries.map((item) => {
                const active = heroPreviewSeries?.id === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHeroSeriesId(item.id)}
                    className={`flex min-h-[44px] items-center justify-center rounded-xl px-[6px] py-2 font-title text-sm font-bold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white text-primary-deep shadow-soft'
                        : 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.14]'
                    }`}
                  >
                    {item.sigle}
                  </button>
                )
              })}
            </div>

            {heroPreviewSeries && (
              <div key={heroPreviewSeries.id} className="animate-fade-in mt-3.5 rounded-xl border border-white/15 bg-black/25 p-[14px] sm:p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-title text-lg font-bold leading-snug !text-white sm:text-2xl">
                      {heroPreviewSeries.nom}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-white/80">
                      {heroPreviewSeries.phrase}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-[6px]">
                  {(heroPreviewSeries.matieres_dominantes || []).slice(0, 3).map((mat) => (
                    <span
                      key={mat}
                      className="rounded-lg border border-white/15 bg-white/[0.08] px-[10px] py-[4px] text-xs font-medium text-white/90"
                    >
                      {mat}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-[8px] border-t border-white/15 pt-2.5">
                  <button
                    type="button"
                    onClick={() => jumpToSeriesInAtelier(heroPreviewSeries.id)}
                    className="inline-flex min-h-[40px] items-center gap-[6px] text-sm font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
                  >
                    Explorer dans l’atelier <ArrowRight size={13} aria-hidden="true" />
                  </button>
                  <Link
                    to={`/filieres/series/${heroPreviewSeries.id}`}
                    className="inline-flex min-h-[40px] items-center gap-[4px] text-sm font-semibold text-white/90 hover:text-white whitespace-nowrap shrink-0"
                  >
                    Fiche {heroPreviewSeries.sigle} <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            {/* 3 repères chiffrés propres */}
            <div className="mt-3 grid grid-cols-1 gap-[8px] text-center min-[360px]:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-[8px] py-[10px]">
                <p className="font-title text-lg font-bold text-white tabular-nums">{generalSeries.length || 4}</p>
                <p className="text-xs text-white/75">Générales</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-[8px] py-[10px]">
                <p className="font-title text-lg font-bold text-accent tabular-nums">{techSeries.length || 5}</p>
                <p className="text-xs text-white/75">Techno annoncées</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-[8px] py-[10px]">
                <p className="font-title text-lg font-bold text-white tabular-nums">{filieresData.organisation.duree || '4 ans'}</p>
                <p className="text-xs text-white/75">NS1 → NS4</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <DisclaimerBanner tone="warning" className="mt-5">
        {fr.filieres.banner}
      </DisclaimerBanner>

      {/* === 2. SIMULATEUR DE PROGRESSION NS1 -> NS4 === */}
      <section className="card mt-6 overflow-hidden p-[16px] sm:p-5 md:p-7" aria-labelledby="timeline-heading">
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Progression du Nouveau Secondaire</p>
            <h2 id="timeline-heading" className="section-title mt-1.5">
              {fr.filieres.overview.timelineTitle}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Clique sur chaque année (NS1 à NS4) ou lance la visite guidée pour comprendre comment le tronc commun laisse place à ta série.
            </p>
          </div>

          {/* Contrôles Lecture / Pas à pas */}
          <div className="flex flex-wrap items-center gap-[8px] self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                setIsPlayingStages(false)
                setActiveStageIdx((prev) => (prev - 1 + etapes.length) % Math.max(1, etapes.length))
              }}
              className="btn btn-secondary btn-sm !min-h-[44px] !min-w-[44px] !px-2.5 lg:!min-h-[38px] lg:!min-w-[38px]"
              aria-label="Étape précédente"
              disabled={etapes.length === 0}
            >
              <ArrowLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlayingStages((prev) => !prev)}
              className={`btn btn-sm !min-h-[44px] lg:!min-h-[38px] ${isPlayingStages ? 'btn-accent' : 'btn-primary'}`}
              disabled={etapes.length === 0}
            >
              {isPlayingStages ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              {isPlayingStages ? 'Pause' : 'Visite guidée'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlayingStages(false)
                setActiveStageIdx((prev) => (prev + 1) % Math.max(1, etapes.length))
              }}
              className="btn btn-secondary btn-sm !min-h-[44px] !min-w-[44px] !px-2.5 lg:!min-h-[38px] lg:!min-w-[38px]"
              aria-label="Étape suivante"
              disabled={etapes.length === 0}
            >
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sélecteur 4 étapes interactives */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="tablist" aria-label="Étapes de la NS1 à la NS4">
          {etapes.map((etape, index) => {
            const active = index === activeStageIdx
            const passed = index < activeStageIdx
            return (
              <button
                key={etape.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setIsPlayingStages(false)
                  setActiveStageIdx(index)
                }}
                className={`group relative rounded-2xl border p-[16px] text-left transition-all duration-200 ${
                  active
                    ? 'border-primary bg-primary-soft shadow-soft'
                    : 'border-line bg-surface-2 hover:border-primary-muted hover:bg-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-9 min-w-[3rem] items-center justify-center rounded-xl px-2.5 font-title text-sm font-bold transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : passed
                          ? 'bg-success-soft text-success'
                          : 'bg-surface text-primary border border-line'
                    }`}
                  >
                    {etape.titre}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted tabular-nums">
                    Année {index + 1}/4
                  </span>
                </div>
                <p className={`mt-3 font-title text-sm font-semibold leading-snug sm:text-base ${active ? 'text-primary' : 'text-text'}`}>
                  {etape.sous_titre}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                  {etape.description}
                </p>
              </button>
            )
          })}
        </div>

        {/* Panneau dynamique de l'année sélectionnée */}
        {activeStage && (
          <div key={activeStage.id} className="animate-fade-in mt-5 grid gap-5 rounded-2xl border border-line bg-surface-2 p-[16px] sm:p-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <div className="flex flex-wrap items-center gap-[8px] text-xs font-semibold uppercase tracking-wider text-primary">
                <span>{activeStage.titre} · {activeStage.sous_titre}</span>
                <span aria-hidden="true" className="text-muted">·</span>
                <span className="text-muted">{activeStageMeta.focus}</span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-text-soft sm:text-base">
                {activeStage.description}
              </p>

              {/* Équilibre visuel indicatif */}
              <div className="mt-5 rounded-xl border border-line bg-surface p-[14px] sm:p-[16px]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-title font-semibold text-text">Équilibre indicatif du parcours</span>
                  <span className="text-xs text-muted">Illustration pédagogique (pas un horaire officiel)</span>
                </div>
                <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full bg-primary transition-all duration-500"
                    style={{ width: `${activeStageMeta.troncShare}%` }}
                    title={`Tronc commun : ${activeStageMeta.troncShare}%`}
                  />
                  <div
                    className="h-full bg-accent transition-all duration-500"
                    style={{ width: `${activeStageMeta.serieShare}%` }}
                    title={`Spécialisation série : ${activeStageMeta.serieShare}%`}
                  />
                  {activeStageMeta.bacShare > 0 && (
                    <div
                      className="h-full bg-success transition-all duration-500"
                      style={{ width: `${activeStageMeta.bacShare}%` }}
                      title={`Préparation Bac & post-secondaire : ${activeStageMeta.bacShare}%`}
                    />
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />
                    Tronc commun ({activeStageMeta.troncShare}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
                    Dominantes & série ({activeStageMeta.serieShare}%)
                  </span>
                  {activeStageMeta.bacShare > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-success" aria-hidden="true" />
                      Bac & orientation ({activeStageMeta.bacShare}%)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-line bg-surface p-[16px] sm:p-5">
              <div>
                <h3 className="font-title text-base font-semibold text-text sm:text-lg">
                  Ce qui compte en {activeStage.titre}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {activeStageMeta.highlights.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm leading-relaxed text-text-soft">
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-[10px] border-t border-line pt-3.5">
                <span className="text-xs text-muted">
                  {acces.condition || 'Accès après la 9e AF'}
                </span>
                {activeStageMeta.ctaTo ? (
                  <Link to={activeStageMeta.ctaTo} className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">
                    {activeStageMeta.ctaLabel} <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                ) : (
                  <a href={activeStageMeta.ctaTarget} className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">
                    {activeStageMeta.ctaLabel} <ArrowRight size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* === 3. ATELIER INTERACTIF DES FILIÈRES (EXPLORATEUR + SIMULATEUR D'AFFINITÉS) === */}
      <section id="atelier-filieres" ref={atelierRef} className="mt-8 scroll-mt-24" aria-labelledby="atelier-heading">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Atelier interactif des filières</p>
            <h2 id="atelier-heading" className="section-title mt-1.5">
              Explore, teste tes affinités et inspecte chaque série en direct.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Clique sur une série à gauche pour afficher ses matières, débouchés, ressources du répertoire et points de vigilance à droite.
            </p>
          </div>
          <Link to="/filieres/comparateur" className="btn btn-secondary btn-sm self-start md:self-auto">
            <GitCompareArrows size={15} aria-hidden="true" />
            Comparer ({comparedSeriesIds.length}/3)
          </Link>
        </div>

        {/* Barre de filtres + Simulateur d'affinités express */}
        <div className="card mt-5 p-[16px] md:p-5">
          <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-[8px]" role="tablist" aria-label="Filtrer par catégorie de série">
              {[
                { id: 'all', label: `Toutes (${series.length})` },
                { id: 'generale', label: `Générales (${generalSeries.length})` },
                { id: 'technologique', label: `Technologiques (${techSeries.length})` },
                { id: 'pedagogique', label: `Pédagogique (${pedaSeries.length})` },
              ].map((tab) => {
                const active = trackFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTrackFilter(tab.id)}
                    className={`inline-flex min-h-[42px] items-center rounded-xl border px-[14px] py-2 font-title text-sm font-semibold transition-all whitespace-nowrap shrink-0 lg:min-h-[38px] ${
                      active
                        ? 'border-primary bg-primary text-on-primary shadow-soft'
                        : 'border-line bg-surface-2 text-text-soft hover:border-primary-muted hover:text-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {selectedAffinities.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAffinities([])}
                className="btn btn-ghost btn-sm !min-h-[42px] self-start lg:self-auto lg:!min-h-[36px]"
              >
                <RotateCcw size={13} aria-hidden="true" /> Réinitialiser mes affinités
              </button>
            )}
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-text-soft sm:text-base">
                Test express · Qu’est-ce qui t’attire le plus ? (jusqu’à 3 choix)
              </p>
              <span className="text-xs text-muted tabular-nums">
                {selectedAffinities.length}/3 sélectionnées
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-[8px]">
              {AFFINITY_OPTIONS.map((opt) => {
                const active = selectedAffinities.includes(opt.id)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleAffinity(opt.id)}
                    title={opt.reason}
                    className={`inline-flex min-h-[42px] items-center gap-[6px] rounded-xl border px-[12px] py-1.5 text-sm font-semibold transition-all lg:min-h-[36px] ${
                      active
                        ? 'border-primary bg-primary-soft text-primary shadow-sm'
                        : 'border-line bg-surface-2 text-text-soft hover:border-primary-muted hover:text-text'
                    }`}
                  >
                    {active ? <Check size={13} className="shrink-0" aria-hidden="true" /> : <Sparkles size={12} className="shrink-0" aria-hidden="true" />}
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Split Interactive Stage: Left Grid + Right Live Inspector */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          {/* Colonne gauche : cartes interactives des séries */}
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredSeries.map((item) => {
              const isSelected = inspectedSeries?.id === item.id
              const isSaved = savedSeriesIds.includes(item.id)
              const isCompared = comparedSeriesIds.includes(item.id)
              const affPoints = affinityScores[item.id] || 0
              const affPercent =
                selectedAffinities.length > 0 && affPoints > 0
                  ? Math.min(96, Math.round(48 + (affPoints / maxAffinityScore) * 48))
                  : 0
              const quizScore = assessmentScores[item.id]?.score || 0

              return (
                <article
                  key={item.id}
                  style={seriesStyle(item)}
                  className={`card relative flex flex-col overflow-hidden p-[16px] transition-all duration-200 ${
                    isSelected
                      ? 'border-2 shadow-lift ring-2 ring-primary/15'
                      : 'hover:-translate-y-0.5 hover:border-primary-muted hover:shadow-soft'
                  }`}
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ backgroundColor: isSelected ? 'var(--series-color)' : 'var(--series-soft)' }}
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={() => setSelectedSeriesId(item.id)}
                    aria-pressed={isSelected}
                    className="flex flex-1 flex-col text-left focus-visible:outline-none"
                  >
                    <div className="flex w-full items-start justify-between gap-2 pt-1">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-title text-sm font-bold"
                          style={{ backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}
                        >
                          {item.sigle || 'PÉD'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--series-color)' }}>
                            {seriesTypeLabel(item)}
                          </p>
                          <h3 className="mt-0.5 truncate font-title text-base font-semibold text-text sm:text-lg">
                            {item.nom}
                          </h3>
                        </div>
                      </div>
                      {isSelected && (
                        <span
                          className="shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold"
                          style={{ backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}
                        >
                          Inspectée
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-muted">
                      {item.phrase || item.description}
                    </p>

                    {/* Barre d'affinité en direct (si affinité ou quiz actif) */}
                    {(affPercent > 0 || quizScore > 0) && (
                      <div className="mt-3 w-full">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span style={{ color: 'var(--series-color)' }}>
                            {affPercent > 0 ? 'Affinité express' : 'Questionnaire'}
                          </span>
                          <span className="tabular-nums text-text">
                            {affPercent > 0 ? `${affPercent}%` : `${quizScore}%`}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${affPercent > 0 ? affPercent : quizScore}%`,
                              backgroundColor: 'var(--series-color)',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </button>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-[8px] border-t border-line pt-3">
                    <span className="text-xs font-medium text-muted">
                      {seriesStatusLabel(item)}
                    </span>
                    <div className="flex items-center gap-[4px]">
                      <button
                        type="button"
                        onClick={() => toggleSavedSeries(item.id)}
                        className={`btn btn-ghost !min-h-[44px] !min-w-[44px] !px-2 text-sm lg:!min-h-[36px] lg:!min-w-[36px] ${isSaved ? '!text-primary' : ''}`}
                        aria-label={isSaved ? fr.common.unsave : fr.filieres.series.save}
                        aria-pressed={isSaved}
                        title={isSaved ? fr.common.unsave : fr.filieres.series.save}
                      >
                        {isSaved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
                      </button>
                      {item.type !== 'pedagogique' && (
                        <button
                          type="button"
                          onClick={() => handleCompare(item)}
                          className={`btn !min-h-[44px] !px-[10px] text-sm lg:!min-h-[36px] ${
                            isCompared
                              ? 'border-primary bg-primary-soft text-primary'
                              : 'btn-ghost text-text-soft'
                          }`}
                          aria-pressed={isCompared}
                        >
                          {isCompared ? <Check size={13} aria-hidden="true" /> : <GitCompareArrows size={13} aria-hidden="true" />}
                          {isCompared ? 'Sélectionnée' : 'Comparer'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Colonne droite : Inspecteur en direct (sticky desktop) */}
          {inspectedSeries && (
            <aside
              key={inspectedSeries.id}
              style={seriesStyle(inspectedSeries)}
              className="animate-fade-in card min-w-0 overflow-hidden lg:sticky lg:top-24"
              aria-label={`Détails en direct : ${inspectedSeries.nom}`}
            >
              <div className="h-1.5" style={{ backgroundColor: 'var(--series-color)' }} aria-hidden="true" />

              {/* En-tête de l'inspecteur */}
              <div className="border-b border-line p-[16px] sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-title text-base font-bold"
                      style={{ backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}
                    >
                      {inspectedSeries.sigle || 'PÉD'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--series-color)' }}>
                        {seriesTypeLabel(inspectedSeries)} · {seriesStatusLabel(inspectedSeries)}
                      </p>
                      <h3 className="mt-0.5 font-title text-lg font-bold leading-snug text-text">
                        {inspectedSeries.nom}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSavedSeries(inspectedSeries.id)}
                    className={`btn btn-sm !min-h-[44px] shrink-0 lg:!min-h-[38px] ${
                      savedSeriesIds.includes(inspectedSeries.id)
                        ? 'btn-secondary !border-primary !text-primary'
                        : 'btn-ghost'
                    }`}
                    aria-pressed={savedSeriesIds.includes(inspectedSeries.id)}
                  >
                    {savedSeriesIds.includes(inspectedSeries.id) ? (
                      <BookmarkCheck size={15} aria-hidden="true" />
                    ) : (
                      <Bookmark size={15} aria-hidden="true" />
                    )}
                    {savedSeriesIds.includes(inspectedSeries.id) ? 'Sauvegardée' : 'Sauvegarder'}
                  </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-text-soft">
                  {inspectedSeries.signification || inspectedSeries.description}
                </p>

                {inspectedSeries.type === 'technologique' && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--color-warning)] bg-warning-soft px-3 py-2.5 text-xs leading-relaxed text-[var(--color-warning)]">
                    <Megaphone size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {inspectedSeries.annonce || 'Annoncée par le MENFP en septembre 2024'} — vérifie l’ouverture réelle et les ateliers dans ton établissement.
                    </span>
                  </div>
                )}

                {inspectedSeries.type === 'pedagogique' && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--color-warning)] bg-warning-soft px-3 py-2.5 text-xs leading-relaxed text-[var(--color-warning)]">
                    <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      Statut non stabilisé : aucun sigle officiel attribué. Ne la considère pas comme une 5e série générale.
                    </span>
                  </div>
                )}

                {/* Onglets de l'inspecteur */}
                <div className="tabs-scroll mt-4 flex gap-[4px] rounded-xl bg-surface-2 p-[4px]" role="tablist" aria-label="Sections de la série inspectée">
                  {[
                    { id: 'dominantes', label: 'Dominantes & Profil' },
                    { id: 'debouches', label: `Débouchés (${matchedResources.length})` },
                    { id: 'vigilance', label: 'Vigilance & Repères' },
                  ].map((tab) => {
                    const active = inspectorTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setInspectorTab(tab.id)}
                        className={`flex min-h-[42px] flex-1 items-center justify-center rounded-lg px-[10px] py-1.5 font-title text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm lg:min-h-[36px] ${
                          active ? 'bg-surface text-primary shadow-soft' : 'text-text-soft hover:text-text'
                        }`}
                      >
                        {tab.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Corps de l'inspecteur */}
              <div className="p-[16px] sm:p-5">
                {inspectorTab === 'dominantes' && (
                  <div key="tab-dominantes" className="animate-fade-in space-y-4">
                    {inspectedSeries.matieres_dominantes?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          Matières dominantes
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {inspectedSeries.matieres_dominantes.map((mat) => (
                            <span
                              key={mat}
                              className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                              style={{
                                borderColor: 'var(--series-color)',
                                backgroundColor: 'var(--series-soft)',
                                color: 'var(--series-color)',
                              }}
                            >
                              {mat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(inspectedSeries.competences || inspectedSeries.ce_que_nous_savons)?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          {inspectedSeries.type === 'pedagogique' ? 'Ce que nous savons' : 'Compétences travaillées'}
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {(inspectedSeries.competences || inspectedSeries.ce_que_nous_savons).map((comp) => (
                            <li key={comp} className="flex items-start gap-2 text-sm leading-relaxed text-text-soft">
                              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                              <span>{comp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {inspectedSeries.profil && (
                      <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text">
                          <UserRound size={13} className="text-primary" aria-hidden="true" /> Profil indicatif
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">{inspectedSeries.profil}</p>
                      </div>
                    )}
                  </div>
                )}

                {inspectorTab === 'debouches' && (
                  <div key="tab-debouches" className="animate-fade-in space-y-4">
                    {inspectedSeries.debouches?.length > 0 ? (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          Pistes de poursuites possibles
                        </p>
                        <div className="mt-2 grid gap-2">
                          {inspectedSeries.debouches.map((deb) => (
                            <div key={deb} className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm text-text-soft">
                              <Target size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--series-color)' }} aria-hidden="true" />
                              <span>{deb}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted">
                        Aucun débouché stabilisé documenté pour cette filière à ce stade.
                      </p>
                    )}

                    <div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">
                          Ressources liées dans Edupath AI
                        </p>
                        <Link to="/ressources" className="text-xs font-semibold text-primary hover:underline">
                          Tout voir →
                        </Link>
                      </div>
                      {matchedResources.length > 0 ? (
                        <div className="mt-2 space-y-2">
                          {matchedResources.map((res) => (
                            <Link
                              key={res.id}
                              to={`/ressources/${res.id}`}
                              className="group flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 transition-colors hover:border-primary-muted hover:bg-surface"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                                  {res.title}
                                </p>
                                <p className="truncate text-xs text-muted">
                                  {categoryLabel(res.category, categories)} · {res.source || 'Source vérifiée'}
                                </p>
                              </div>
                              <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-primary" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 rounded-xl border border-dashed border-line-strong bg-surface-2 p-3 text-sm text-muted">
                          Parcours le répertoire ou EduMaps pour repérer les établissements liés à cette voie.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {inspectorTab === 'vigilance' && (
                  <div key="tab-vigilance" className="animate-fade-in space-y-4">
                    {(inspectedSeries.vigilance || inspectedSeries.a_ne_pas_faire) && (
                      <div className="rounded-xl border border-[var(--color-warning)] bg-warning-soft p-3.5 text-sm leading-relaxed text-[var(--color-warning)]">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <AlertTriangle size={15} aria-hidden="true" /> Point de vigilance
                        </p>
                        {inspectedSeries.vigilance ? (
                          <p className="mt-1.5">{inspectedSeries.vigilance}</p>
                        ) : (
                          <ul className="mt-1.5 space-y-1">
                            {inspectedSeries.a_ne_pas_faire.map((rule) => (
                              <li key={rule}>• {rule}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {inspectedSeries.epreuves_historiques && (
                      <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-text">
                          <History size={14} className="text-primary" aria-hidden="true" />
                          Repères d’épreuves ({inspectedSeries.epreuves_historiques.periode})
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(inspectedSeries.epreuves_historiques.matieres || []).map((m) => (
                            <span key={m} className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-text-soft">
                              {m}
                            </span>
                          ))}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {inspectedSeries.epreuves_historiques.observation}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <ShieldCheck size={13} className="text-success" aria-hidden="true" />
                        {inspectedSeries.source || 'MENFP'}
                      </span>
                      <span>Vérifié le {toDateLabel(filieresData.meta.verifiedAt)}</span>
                    </div>
                  </div>
                )}

                {/* Actions bas de l'inspecteur */}
                <div className="mt-5 flex flex-wrap items-center gap-[8px] border-t border-line pt-4">
                  <Link
                    to={
                      inspectedSeries.type === 'pedagogique'
                        ? '/filieres/pedagogique'
                        : `/filieres/series/${inspectedSeries.id}`
                    }
                    className="btn btn-primary btn-sm !min-h-[44px] flex-1"
                  >
                    Ouvrir la fiche complète <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  {inspectedSeries.type !== 'pedagogique' && (
                    <button
                      type="button"
                      onClick={() => handleCompare(inspectedSeries)}
                      className={`btn btn-sm !min-h-[44px] ${
                        comparedSeriesIds.includes(inspectedSeries.id)
                          ? 'btn-secondary !border-primary !text-primary'
                          : 'btn-secondary'
                      }`}
                    >
                      <GitCompareArrows size={14} aria-hidden="true" />
                      {comparedSeriesIds.includes(inspectedSeries.id) ? 'Dans le comparateur' : 'Comparer'}
                    </button>
                  )}
                  <Link to="/edumaps" className="btn btn-ghost btn-sm !min-h-[44px]" title="Voir les établissements sur EduMaps">
                    <MapPin size={14} aria-hidden="true" /> EduMaps
                  </Link>
                </div>
              </div>
            </aside>
          )}
        </div>
      </section>

      {/* === 4. TRONC COMMUN INTERACTIF & APPROCHE PAR COMPÉTENCES (APC) === */}
      <section id="tronc-commun" className="mt-8 grid gap-5 scroll-mt-24 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Tronc commun cliquable -> montre les séries associées */}
        <div className="card p-[16px] sm:p-5 md:p-6">
          <div className="flex items-center gap-2.5">
            <span className="icon-box !h-10 !w-10 !rounded-xl">
              <BookOpenCheck size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-title text-lg font-bold text-text sm:text-xl">{fr.filieres.overview.commonTitle}</h2>
              <p className="text-sm text-muted">Clique sur une matière du tronc commun pour voir quelles séries la prolongent.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {troncCommun.map((subject, idx) => {
              const active = idx === selectedTroncIdx
              return (
                <button
                  key={subject.matiere}
                  type="button"
                  onClick={() => setSelectedTroncIdx(idx)}
                  aria-pressed={active}
                  className={`rounded-xl border p-[14px] text-left transition-all ${
                    active
                      ? 'border-primary bg-primary-soft shadow-sm'
                      : 'border-line bg-surface-2 hover:border-primary-muted hover:bg-surface'
                  }`}
                >
                  <p className={`flex items-center gap-1.5 font-title text-sm font-semibold ${active ? 'text-primary' : 'text-text'}`}>
                    <CheckCircle2 size={14} className={active ? 'text-primary' : 'text-success'} aria-hidden="true" />
                    {subject.matiere}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{subject.description}</p>
                </button>
              )
            })}
          </div>

          {activeTronc && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-[14px] py-[12px]">
              <span className="text-sm font-medium text-text-soft">
                Si tu aimes <strong className="text-text">{activeTronc.matiere}</strong>, regarde :
              </span>
              <div className="flex flex-wrap gap-[6px]">
                {activeTroncSeriesIds.map((sid) => {
                  const target = series.find((s) => s.id === sid)
                  if (!target) return null
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => jumpToSeriesInAtelier(sid)}
                      style={seriesStyle(target)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 font-title text-sm font-bold transition-transform hover:-translate-y-0.5"
                    >
                      <span style={{ color: 'var(--series-color)' }}>{target.sigle || 'Pédagogique'}</span>
                      <ArrowRight size={11} style={{ color: 'var(--series-color)' }} aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Approche par compétences interactive + Accès 9e AF */}
        <div className="space-y-4">
          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="icon-box !h-10 !w-10 !rounded-xl">
                  <Layers size={18} aria-hidden="true" />
                </span>
                <h2 className="font-title text-lg font-bold text-text sm:text-xl">{fr.filieres.overview.approachTitle}</h2>
              </div>
            </div>

            {/* Switcher interactif Classique vs APC */}
            <div className="mt-3.5 grid grid-cols-1 gap-[4px] rounded-xl bg-surface-2 p-[4px] min-[380px]:grid-cols-2" role="tablist" aria-label="Comparer les approches pédagogiques">
              <button
                type="button"
                role="tab"
                aria-selected={apcMode === 'classique'}
                onClick={() => setApcMode('classique')}
                className={`flex min-h-[42px] items-center justify-center rounded-lg px-2.5 py-1.5 font-title text-sm font-semibold transition-colors text-center lg:min-h-[36px] ${
                  apcMode === 'classique' ? 'bg-surface text-text shadow-soft' : 'text-muted hover:text-text'
                }`}
              >
                Mémorisation seule
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={apcMode === 'apc'}
                onClick={() => setApcMode('apc')}
                className={`flex min-h-[42px] items-center justify-center rounded-lg px-2.5 py-1.5 font-title text-sm font-semibold transition-colors text-center lg:min-h-[36px] ${
                  apcMode === 'apc' ? 'bg-surface text-primary shadow-soft' : 'text-muted hover:text-text'
                }`}
              >
                Approche APC (NS)
              </button>
            </div>

            {apcMode === 'apc' ? (
              <div key="mode-apc" className="animate-fade-in mt-3.5">
                <p className="text-sm leading-relaxed text-muted">{apc.description}</p>
                <div className="mt-3 space-y-2">
                  {(apc.ce_que_cela_change || []).map((item) => (
                    <p key={item} className="flex items-start gap-2 text-sm leading-relaxed text-text-soft">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                      <span>{item}</span>
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div key="mode-classique" className="animate-fade-in mt-3.5 space-y-2.5 text-sm leading-relaxed text-muted">
                <p>
                  Dans une approche centrée uniquement sur la mémorisation, l’élève récite des définitions avant l’examen sans toujours relier le cours à des situations réelles.
                </p>
                <p className="rounded-xl border border-line bg-surface-2 p-3 text-text-soft">
                  Le Nouveau Secondaire cherche à dépasser ce modèle en évaluant ta capacité à analyser un document, argumenter à l’oral et résoudre un problème concret.
                </p>
              </div>
            )}

            {apc.limite && (
              <p className="mt-3.5 rounded-xl bg-warning-soft px-3 py-2.5 text-sm leading-relaxed text-[var(--color-warning)]">
                {apc.limite}
              </p>
            )}
          </section>

          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="icon-box !h-9 !w-9 !rounded-xl">
                <GraduationCap size={17} aria-hidden="true" />
              </span>
              <h2 className="font-title text-base font-bold text-text sm:text-lg">{fr.filieres.overview.accessDetailTitle}</h2>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-text">{acces.condition}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{acces.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Link to="/filieres/ancien-nouveau" className="link-primary min-h-[40px] text-xs">
                Ancien vs Nouveau Secondaire →
              </Link>
              <Link to="/filieres/sources" className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-primary hover:underline">
                <FileText size={12} aria-hidden="true" /> Sources MENFP
              </Link>
            </div>
          </section>
        </div>
      </section>

      {/* === 5. PASSERELLES POST-SECONDAIRE INTERACTIVES === */}
      {passerelles.length > 0 && (
        <section className="card mt-8 p-[16px] sm:p-5 md:p-6" aria-labelledby="passerelles-heading">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">Et après le Baccalauréat ?</p>
              <h2 id="passerelles-heading" className="section-title mt-1">
                Passerelles entre ta série et les études supérieures
              </h2>
            </div>
            <Link to="/mes-pistes" className="link-primary min-h-[40px] text-sm">
              Voir mes pistes personnalisées →
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-[8px]" role="tablist" aria-label="Passerelles par série">
            {passerelles.map((p, idx) => {
              const active = idx === selectedPasserelleIdx
              return (
                <button
                  key={p.depuis}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedPasserelleIdx(idx)}
                  className={`inline-flex min-h-[42px] items-center rounded-xl border px-[14px] py-2 font-title text-sm font-semibold transition-all whitespace-nowrap shrink-0 lg:min-h-[38px] ${
                    active
                      ? 'border-primary bg-primary text-on-primary shadow-soft'
                      : 'border-line bg-surface-2 text-text-soft hover:border-primary-muted'
                  }`}
                >
                  Depuis {p.depuis}
                </button>
              )
            })}
          </div>

          {passerelles[selectedPasserelleIdx] && (
            <div key={passerelles[selectedPasserelleIdx].depuis} className="animate-fade-in mt-4 grid gap-4 rounded-2xl border border-line bg-surface-2 p-[14px] sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {passerelles[selectedPasserelleIdx].depuis} → {passerelles[selectedPasserelleIdx].vers}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-text-soft sm:text-base">
                  {passerelles[selectedPasserelleIdx].condition}
                </p>
              </div>
              <div className="flex flex-wrap gap-[8px]">
                <Link to="/ressources" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">
                  <BookOpen size={14} aria-hidden="true" /> Ressources
                </Link>
                <Link to="/edumaps" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]">
                  <MapPin size={14} aria-hidden="true" /> Carte EduMaps
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {/* === 6. OUTILS & SOUS-PAGES DU MODULE === */}
      <section className="mt-8" aria-labelledby="modules-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Boîte à outils</p>
            <h2 id="modules-heading" className="section-title mt-1">
              {fr.filieres.overview.exploreModule}
            </h2>
          </div>
          <Link to="/chat" className="link-primary min-h-[40px] text-sm">
            Poser une question à l’assistant →
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {getModuleLinks().map((link) => (
            <Link key={link.to} to={link.to} className="card card-hover group flex items-start gap-3 p-[16px]">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${link.tone}`}>
                <link.icon size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-title text-sm font-semibold text-text group-hover:text-primary sm:text-base">{link.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">{link.copy}</p>
              </div>
              <ArrowRight size={14} className="mt-1 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      {/* === 7. RAPPEL DOCUMENTAIRE === */}
      <section className="mt-8 rounded-card border border-line bg-surface p-[16px] sm:p-5 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-[var(--color-warning)]">
              <FileText size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.overview.disclaimerTitle}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{fr.filieres.overview.disclaimer}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-[8px]">
            <Link to="/filieres/sources" className="btn btn-secondary btn-sm !min-h-[44px] lg:!min-h-[38px]">{fr.filieres.sources.eyebrow}</Link>
            <Link to="/filieres/guide/resume" className="btn btn-primary btn-sm !min-h-[44px] lg:!min-h-[38px]">Préparer ma discussion</Link>
          </div>
        </div>
      </section>

      {/* === BARRE FLOTTANTE DE COMPARAISON === */}
      {comparedSeriesList.length > 0 && (
        <div className="sticky bottom-[calc(var(--mobile-nav-height)+10px)] z-30 mt-6 lg:bottom-3">
          <div className="flex flex-wrap items-center justify-between gap-[10px] rounded-2xl border border-primary-muted bg-surface/95 px-[14px] py-[10px] shadow-lift backdrop-blur-md sm:px-4 sm:py-3">
            <div className="flex flex-wrap items-center gap-[8px]">
              <span className="inline-flex items-center gap-1.5 font-title text-sm font-bold text-primary">
                <GitCompareArrows size={15} aria-hidden="true" />
                Comparateur ({comparedSeriesList.length}/3)
              </span>
              <div className="flex flex-wrap gap-[6px]">
                {comparedSeriesList.map((item) => (
                  <span
                    key={item.id}
                    style={seriesStyle(item)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold"
                  >
                    <span style={{ color: 'var(--series-color)' }}>{item.sigle}</span>
                    <button
                      type="button"
                      onClick={() => toggleComparedSeries(item.id)}
                      aria-label={`Retirer ${item.sigle} du comparateur`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:text-danger"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setComparedSeriesSelection([])}
                className="btn btn-ghost btn-sm !min-h-[42px] lg:!min-h-[36px]"
              >
                Vider
              </button>
              <Link
                to="/filieres/comparateur"
                className={`btn btn-sm !min-h-[42px] lg:!min-h-[36px] ${comparedSeriesList.length >= 2 ? 'btn-primary' : 'btn-secondary'}`}
              >
                {comparedSeriesList.length >= 2 ? 'Comparer maintenant' : 'Ajouter une 2e série'} <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

        </>
      )}

      <DistancePanel result={distanceTarget} studentCoords={studentCoords} profile={profile} onClose={() => setDistanceTarget(null)} />
    </div>
  )
}
