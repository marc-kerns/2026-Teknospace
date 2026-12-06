/* Tableau de bord unifié TeknoSpace — connecté au profil, aux filières NS,
   au questionnaire, aux ressources, à EduMaps Haïti et à l’assistant IA. */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Columns3,
  Compass,
  FileText,
  GraduationCap,
  Heart,
  LibraryBig,
  MapPin,
  MessageCircle,
  Route,
  School,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { EDUMAPS_ESTABLISHMENTS } from '../data/edumaps/establishments'
import { getEduMapsFavorites } from '../lib/edumaps/storage'
import { getJourneyMilestones, getJourneyPercent, getNextMilestone } from '../lib/journey'
import { PROFILE_DEPARTMENTS, PROFILE_LEVELS, scoreSeries, suggestPistes } from '../data/scoring'
import { seriesStyle } from '../lib/display'
import { categoryLabel } from '../lib/search'
import Breadcrumbs from '../components/Breadcrumbs'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import ProgressRing from '../components/ProgressRing'
import ResourceCard from '../components/ResourceCard'

const DISCOVERY_TABS = [
  { id: 'all', label: 'Toutes' },
  { id: 'universites', label: 'Universités' },
  { id: 'bourses', label: 'Bourses' },
  { id: 'en-ligne', label: 'En ligne' },
]

function normalizeKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function buildWeeklyActivity(activity = []) {
  const now = new Date()
  return Array.from({ length: 4 }).map((_, index) => {
    const weeksAgo = 3 - index
    const end = new Date(now)
    end.setDate(end.getDate() - weeksAgo * 7)
    const start = new Date(end)
    start.setDate(start.getDate() - 7)
    const actions = activity.filter((event) => {
      const date = new Date(event.at)
      return date >= start && date <= end
    }).length
    return { name: `Sem. ${index + 1}`, actions }
  })
}

export default function Dashboard() {
  const {
    profile,
    isAuthenticated,
    assessment,
    savedSeriesIds,
    savedResourceIds,
    comparedResourceIds,
    comparedSeriesIds,
    resourceViews,
    activity,
    checklist,
    series,
    resources,
    categories,
    addToast,
    syncEduMapsFavorites,
  } = useApp()

  const [workspaceTab, setWorkspaceTab] = useState('selections')
  const [discoveryFilter, setDiscoveryFilter] = useState('all')
  const [edumapsFavIds, setEdumapsFavIds] = useState(() => getEduMapsFavorites())

  const displayName = profile?.firstName?.trim() || fr.profile.guest
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'EA'

  const levelLabel = useMemo(() => {
    if (!profile?.level) return 'Niveau à préciser'
    return PROFILE_LEVELS.find((item) => item.id === profile.level)?.label || profile.level.toUpperCase()
  }, [profile?.level])

  const departmentLabel = useMemo(() => {
    if (!profile?.department) return 'Haïti'
    return PROFILE_DEPARTMENTS.find((item) => item.id === profile.department)?.label || profile.department
  }, [profile?.department])

  const milestones = useMemo(
    () =>
      getJourneyMilestones({
        profile,
        assessment,
        savedResources: savedResourceIds,
        savedSeries: savedSeriesIds,
        comparedResources: comparedResourceIds,
        comparedSeries: comparedSeriesIds,
        resourceViews,
      }),
    [profile, assessment, savedResourceIds, savedSeriesIds, comparedResourceIds, comparedSeriesIds, resourceViews],
  )

  const progress = useMemo(() => getJourneyPercent(milestones), [milestones])
  const completedCount = useMemo(() => milestones.filter((m) => m.done).length, [milestones])
  const nextMilestone = useMemo(() => getNextMilestone(milestones), [milestones])

  const savedSeries = useMemo(
    () => savedSeriesIds.map((id) => series.find((item) => item.id === id)).filter(Boolean),
    [savedSeriesIds, series],
  )
  const savedResources = useMemo(
    () => savedResourceIds.map((id) => resources.find((item) => item.id === id)).filter(Boolean),
    [savedResourceIds, resources],
  )
  const favoriteEstablishments = useMemo(
    () =>
      edumapsFavIds
        .map((id) => EDUMAPS_ESTABLISHMENTS.find((item) => item.id === id))
        .filter(Boolean),
    [edumapsFavIds],
  )

  const pistes = useMemo(() => suggestPistes(profile || {}, resources, series), [profile, resources, series])
  const pistesItems = useMemo(
    () =>
      pistes.groups.flatMap((group) =>
        group.items.slice(0, 2).map((item) => ({ ...item, groupId: group.id })),
      ),
    [pistes],
  )
  const pistesTotal = useMemo(
    () => pistes.groups.reduce((sum, group) => sum + group.items.length, 0),
    [pistes],
  )

  const assessmentSeries = useMemo(() => {
    if (!assessment?.answers) return []
    return scoreSeries(assessment.answers).slice(0, 3)
  }, [assessment])

  const nearbyEstablishments = useMemo(() => {
    const deptNorm = normalizeKey(profile?.department)
    const favSet = new Set(edumapsFavIds)
    const favoritesFirst = EDUMAPS_ESTABLISHMENTS.filter((item) => favSet.has(item.id))
    const inDept = deptNorm
      ? EDUMAPS_ESTABLISHMENTS.filter((item) => !favSet.has(item.id) && normalizeKey(item.department) === deptNorm)
      : []
    const fallback = EDUMAPS_ESTABLISHMENTS.filter(
      (item) => !favSet.has(item.id) && normalizeKey(item.department) !== deptNorm,
    )
    return [...favoritesFirst, ...inDept, ...fallback].slice(0, 3)
  }, [edumapsFavIds, profile?.department])

  const deptEstablishmentsCount = useMemo(() => {
    const deptNorm = normalizeKey(profile?.department)
    if (!deptNorm || deptNorm === 'deplacement' || deptNorm === 'en-ligne') return EDUMAPS_ESTABLISHMENTS.length
    const matches = EDUMAPS_ESTABLISHMENTS.filter((item) => normalizeKey(item.department) === deptNorm)
    return matches.length || EDUMAPS_ESTABLISHMENTS.length
  }, [profile?.department])

  const weeklyActivity = useMemo(() => buildWeeklyActivity(activity), [activity])
  const hasRecordedActivity = weeklyActivity.some((week) => week.actions > 0)

  const nextStep = (() => {
    const situation = profile?.situation || ''
    if (situation && situation !== 'ns3' && situation !== 'ns4') {
      return {
        title: 'Découvre tes prochaines possibilités',
        copy: 'Explore les établissements, formations et ressources adaptés à ta situation actuelle.',
        cta: 'Explorer EduMaps',
        to: '/edumaps',
        icon: MapPin,
      }
    }
    if (!profile?.onboardingComplete) {
      return {
        title: 'Personnalise ton parcours en 3 étapes',
        copy: 'Indique ton niveau, ton département et tes centres d’intérêt pour débloquer tes pistes ciblées.',
        cta: 'Compléter mon parcours',
        to: '/mon-parcours',
        icon: UserRound,
      }
    }
    if (!assessment) {
      return {
        title: fr.dashboard.nextStepTitle,
        copy: fr.dashboard.nextStepCopy,
        cta: fr.dashboard.nextStepCta,
        to: '/evaluation',
        icon: Route,
      }
    }
    if (savedSeriesIds.length + savedResourceIds.length < 2) {
      return {
        title: 'Sauvegarde au moins deux pistes',
        copy: 'Ajoute des séries NS ou des formations à tes favoris pour les retrouver et les comparer.',
        cta: 'Choisir mes filières',
        to: '/filieres/choisir',
        icon: Bookmark,
      }
    }
    if (comparedSeriesIds.length + comparedResourceIds.length < 2) {
      return {
        title: fr.dashboard.nextStepAltTitle,
        copy: fr.dashboard.nextStepAltCopy,
        cta: fr.dashboard.nextStepAltCta,
        to: '/filieres/comparateur',
        icon: Columns3,
      }
    }
    return {
      title: 'Prépare ton résumé d’orientation',
      copy: 'Exporte ou imprime tes repères pour échanger avec un conseiller, un enseignant ou ta famille.',
      cta: 'Ouvrir mon résumé',
      to: '/filieres/guide/resume',
      icon: CheckCircle2,
    }
  })()

  const discoveries = useMemo(() => {
    const pool =
      discoveryFilter === 'all'
        ? resources
        : resources.filter((item) => item.category === discoveryFilter)
    const unseen = pool.filter((item) => !savedResourceIds.includes(item.id))
    return (unseen.length >= 3 ? unseen : pool).slice(0, 3)
  }, [discoveryFilter, resources, savedResourceIds])

  const handleRemoveEduMapsFav = (id, name) => {
    const next = edumapsFavIds.filter((item) => item !== id)
    setEdumapsFavIds(next)
    syncEduMapsFavorites(next)
    addToast(`${name} retiré de vos favoris EduMaps.`, 'info')
  }

  const selectionsCount = savedSeries.length + savedResources.length + favoriteEstablishments.length
  const milestoneRouteMap = {
    profile: '/mon-parcours',
    assessment: '/evaluation',
    saved: '/filieres/choisir',
    compared: '/filieres/comparateur',
    resources: '/ressources',
  }

  const heroSummary = useMemo(() => {
    const situation = profile?.situation || ''
    if (situation && situation !== 'ns3' && situation !== 'ns4') {
      const label = fr.profile.situations.find((s) => s.id === situation)?.label || ''
      const focus =
        situation === 'fini_secondaire'
          ? 'universités, écoles techniques et formations supérieures'
          : situation === 'universite'
            ? 'spécialisations, formations complémentaires et ressources'
            : situation === 'diplome'
              ? 'possibilités de perfectionnement et de certification'
              : 'cours, livres, vidéos et documentations'
      return `${label} · Découvre des ${focus} adaptés à ton profil.`
    }
    if (assessmentSeries.length > 0) {
      return `Questionnaire complété : ${assessmentSeries.map((s) => s.sigle).join(', ')} ressortent en priorité pour ton profil.`
    }
    if (pistes.series.length > 0) {
      return `${pistesTotal} pistes détectées selon ton profil · séries suggérées : ${pistes.series.map((s) => s.sigle).join(', ')}.`
    }
    return 'Centralise tes séries NS, tes établissements favoris sur EduMaps, tes bourses et ton avancement au même endroit.'
  }, [profile?.situation, assessmentSeries, pistes.series, pistesTotal])

  const NextIcon = nextMilestone ? nextStep.icon : CheckCircle2

  return (
    <div className="page-container py-6 md:py-9">
      {/* Fil d'Ariane + lien compte */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Breadcrumbs className="!mb-0" />
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>{isAuthenticated ? 'Compte synchronisé' : 'Session locale'}</span>
          <span aria-hidden="true">·</span>
          <Link to={isAuthenticated ? '/profil' : '/connexion'} className="font-semibold text-primary hover:underline whitespace-nowrap shrink-0">
            {isAuthenticated ? 'Gérer mon profil' : 'Se connecter / Sauvegarder'}
          </Link>
        </div>
      </div>

      {/* === 1. HERO COMMAND BANNER === */}
      <section className="hero-canvas relative overflow-hidden rounded-[24px] p-[18px] text-white shadow-lift sm:p-6 md:p-8">
        <HeroConstellationCanvas variant="stars" />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.45fr_0.95fr] lg:items-center">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-[8px] text-xs font-semibold uppercase tracking-wider text-accent">
              <span>Espace élève Edupath AI</span>
              <span aria-hidden="true">·</span>
              <span>{levelLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{departmentLabel}</span>
            </p>

            <div className="mt-3 flex items-center gap-[12px] sm:gap-3.5">
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-2xl border border-white/25 object-cover shadow-soft"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/10 font-title text-base font-bold text-white"
                >
                  {initials}
                </span>
              )}
              <h1 className="min-w-0 break-words text-2xl min-[380px]:text-3xl sm:text-4xl lg:text-5xl font-title font-bold leading-tight tracking-[-0.03em] !text-white text-balance">
                Bonjour, {displayName}
              </h1>
            </div>

            <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-white/80">
              {heroSummary}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-[8px] sm:gap-2.5">
              <Link
                to={nextStep.to}
                className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-xl bg-white px-[16px] py-[8px] text-center font-title text-sm sm:text-base font-semibold text-primary-deep shadow-soft transition-transform duration-150 hover:-translate-y-0.5 hover:bg-accent-soft sm:px-5 min-[480px]:whitespace-nowrap"
              >
                {nextStep.cta} <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/edumaps"
                className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-[14px] py-[8px] font-title text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/[0.16] sm:px-4 min-[480px]:whitespace-nowrap"
              >
                <MapPin size={15} className="shrink-0" aria-hidden="true" /> EduMaps Haïti
              </Link>
              <Link
                to="/chat"
                className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-1.5 rounded-xl px-[12px] py-[8px] font-title text-sm font-semibold text-white/90 transition-colors hover:bg-white/[0.1] hover:text-accent sm:px-3.5 min-[480px]:whitespace-nowrap"
              >
                <MessageCircle size={15} className="shrink-0" aria-hidden="true" /> Assistant IA
              </Link>
            </div>
          </div>

          {/* Panneau progression & prochaine étape intégré */}
          <div className="flex flex-col gap-[14px] rounded-2xl border border-white/15 bg-white/[0.08] p-[16px] backdrop-blur-md sm:flex-row sm:items-center sm:p-5">
            <ProgressRing
              value={progress}
              size={106}
              stroke={10}
              label={fr.dashboard.progressTitle}
              sublabel="parcours"
              color="#F6C945"
              trackColor="rgba(255, 255, 255, 0.16)"
              valueClassName="!text-white tabular-nums"
              sublabelClassName="!text-white/75"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent tabular-nums">
                Prochaine étape · {completedCount}/{milestones.length} validées
              </p>
              <div className="mt-1 flex items-center gap-2">
                <NextIcon size={16} className="shrink-0 text-white" aria-hidden="true" />
                <h2 className="truncate font-title text-base font-semibold !text-white sm:text-lg">
                  {nextStep.title}
                </h2>
              </div>
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/80">
                {nextStep.copy}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  to="/progression"
                  className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
                >
                  Détail de ma progression <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 2. BANDEAU KPI CONNECTÉ AUX 4 PILIERS === */}
      <section aria-label="Indicateurs de votre orientation" className="mt-5 grid grid-cols-1 min-[360px]:grid-cols-2 gap-[10px] sm:gap-3.5 lg:grid-cols-4">
        <Link to="/filieres/comparateur" className="card card-hover group flex min-w-0 flex-col justify-between p-[14px] sm:p-4">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="min-w-0 text-sm font-semibold text-text-soft">Filières & Séries</span>
            <GraduationCap size={17} className="shrink-0 text-primary transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-[8px] gap-y-0.5">
            <span className="font-title text-2xl font-bold text-text tabular-nums">{savedSeries.length}</span>
            <span className="text-xs text-muted tabular-nums">{comparedSeriesIds.length}/3 comparées</span>
          </div>
        </Link>

        <Link to="/edumaps" className="card card-hover group flex min-w-0 flex-col justify-between p-[14px] sm:p-4">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="min-w-0 text-sm font-semibold text-text-soft">Écoles EduMaps</span>
            <MapPin size={17} className="shrink-0 text-primary transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-[8px] gap-y-0.5">
            <span className="font-title text-2xl font-bold text-text tabular-nums">{favoriteEstablishments.length}</span>
            <span className="min-w-0 truncate text-xs text-muted tabular-nums">{deptEstablishmentsCount} fiches · {departmentLabel}</span>
          </div>
        </Link>

        <Link to="/ressources" className="card card-hover group flex min-w-0 flex-col justify-between p-[14px] sm:p-4">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="min-w-0 text-sm font-semibold text-text-soft">Ressources & Bourses</span>
            <LibraryBig size={17} className="shrink-0 text-primary transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-[8px] gap-y-0.5">
            <span className="font-title text-2xl font-bold text-text tabular-nums">{savedResources.length}</span>
            <span className="text-xs text-muted tabular-nums">{resourceViews.length} consultées</span>
          </div>
        </Link>

        <Link to="/mes-pistes" className="card card-hover group flex min-w-0 flex-col justify-between p-[14px] sm:p-4">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="min-w-0 text-sm font-semibold text-text-soft">Pistes & Repères</span>
            <Compass size={17} className="shrink-0 text-primary transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-[8px] gap-y-0.5">
            <span className="font-title text-2xl font-bold text-text tabular-nums">{pistesTotal}</span>
            <span className="text-xs text-muted tabular-nums">{checklist.length} points validés</span>
          </div>
        </Link>
      </section>

      {/* === 3. WORKSPACE PRINCIPAL À DEUX COLONNES === */}
      <div className="mt-6 grid gap-[16px] lg:grid-cols-[1.45fr_0.95fr] lg:items-start lg:gap-5">
        {/* Colonne gauche : Onglets interactifs (Sélections / Recommandations / Activité) */}
        <section className="card min-w-0 p-[16px] sm:p-5 md:p-6">
          <div className="flex flex-col justify-between gap-[12px] border-b border-line pb-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="font-title text-lg font-bold text-text sm:text-xl">Mon carnet d’orientation</h2>
              <p className="mt-0.5 text-sm text-muted">
                Sélections enregistrées, pistes calculées et jalons réels de ton parcours.
              </p>
            </div>
            <div className="tabs-scroll inline-flex max-w-full rounded-xl bg-surface-2 p-[4px]" role="tablist" aria-label="Vues du carnet">
              {[
                { id: 'selections', label: `Sélections (${selectionsCount})` },
                { id: 'suggestions', label: 'Pistes profil' },
                { id: 'activity', label: 'Jalons' },
              ].map((tab) => {
                const active = workspaceTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setWorkspaceTab(tab.id)}
                    className={`min-h-[44px] lg:min-h-[36px] rounded-lg px-[12px] py-[8px] lg:py-1.5 font-title text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'bg-surface text-primary shadow-soft' : 'text-text-soft hover:text-text'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* ONGLET 1 : MES SÉLECTIONS (Séries + Ressources + Favoris EduMaps) */}
          {workspaceTab === 'selections' && (
            <div className="mt-4">
              {selectionsCount === 0 ? (
                <div className="rounded-xl border border-dashed border-line-strong bg-surface-2 px-[16px] py-8 text-center sm:px-5">
                  <Bookmark size={24} className="mx-auto text-primary" aria-hidden="true" />
                  <h3 className="mt-2.5 font-title text-base font-semibold text-text sm:text-lg">
                    Aucune piste enregistrée pour le moment
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                    Sauvegarde une série du Nouveau Secondaire, un établissement sur EduMaps ou une bourse pour retrouver tes choix ici.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-[8px]">
                    <Link to="/filieres/choisir" className="btn btn-primary btn-sm">
                      Explorer les séries
                    </Link>
                    <Link to="/edumaps" className="btn btn-secondary btn-sm">
                      Ouvrir EduMaps
                    </Link>
                    <Link to="/ressources" className="btn btn-ghost btn-sm">
                      Voir les ressources
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {savedSeries.map((item) => (
                    <div
                      key={item.id}
                      style={seriesStyle(item)}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-title text-xs font-bold"
                          style={{ background: 'var(--series-soft)', color: 'var(--series-color)' }}
                        >
                          {item.sigle}
                        </span>
                        <div className="min-w-0">
                          <Link to={`/filieres/series/${item.id}`} className="block truncate font-title text-sm font-semibold text-text hover:text-primary sm:text-base">
                            {item.nom}
                          </Link>
                          <p className="truncate text-xs text-muted sm:text-sm">
                            Série NS · {item.phrase || item.signification}
                          </p>
                        </div>
                      </div>
                      <Link
                        to={`/filieres/series/${item.id}`}
                        className="btn btn-ghost btn-sm shrink-0"
                        aria-label={`Ouvrir la fiche ${item.nom}`}
                      >
                        Fiche <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  ))}

                  {favoriteEstablishments.map((est) => (
                    <div key={est.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-title text-xs font-bold text-white"
                          style={{ background: est.logoBg || '#5141DF' }}
                        >
                          {(est.shortName || est.name).slice(0, 3).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <Link to="/edumaps" className="block truncate font-title text-sm font-semibold text-text hover:text-primary sm:text-base">
                            {est.name}
                          </Link>
                          <p className="truncate text-xs text-muted sm:text-sm">
                            EduMaps · {est.commune}, {est.department}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleRemoveEduMapsFav(est.id, est.shortName || est.name)}
                          className="btn btn-ghost btn-sm !px-2 text-primary"
                          aria-label={`Retirer ${est.name} des favoris`}
                          title="Retirer des favoris"
                        >
                          <Heart size={14} className="fill-current" aria-hidden="true" />
                        </button>
                        <Link to="/edumaps" className="btn btn-ghost btn-sm">
                          Carte <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  ))}

                  {savedResources.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-on-accent">
                          <LibraryBig size={17} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <Link to={`/ressources/${item.id}`} className="block truncate font-title text-sm font-semibold text-text hover:text-primary sm:text-base">
                            {item.title}
                          </Link>
                          <p className="truncate text-xs text-muted sm:text-sm">
                            {categoryLabel(item.category, categories)} · {item.source || 'Répertoire Edupath AI'}
                          </p>
                        </div>
                      </div>
                      <Link
                        to={`/ressources/${item.id}`}
                        className="btn btn-ghost btn-sm shrink-0"
                        aria-label={`Ouvrir ${item.title}`}
                      >
                        Voir <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <div className="flex flex-wrap gap-2">
                  <Link to="/filieres/choisir" className="btn btn-secondary btn-sm">
                    Choisir une série
                  </Link>
                  <Link to="/filieres/comparateur" className="btn btn-ghost btn-sm">
                    <Columns3 size={14} aria-hidden="true" /> Comparateur
                  </Link>
                </div>
                <Link to="/mes-pistes" className="link-primary text-sm whitespace-nowrap">
                  Toutes mes pistes <ArrowRight size={13} className="inline" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* ONGLET 2 : PISTES & QUESTIONNAIRE */}
          {workspaceTab === 'suggestions' && (
            <div className="mt-4 space-y-5">
              {assessmentSeries.length > 0 ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-[8px]">
                    <h3 className="font-title text-base font-semibold text-text">
                      Résultats de ton questionnaire d’orientation
                    </h3>
                    <Link to="/evaluation" className="text-xs font-semibold text-primary hover:underline">
                      Revoir le bilan
                    </Link>
                  </div>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                    {assessmentSeries.map((match) => (
                      <Link
                        key={match.id}
                        to={`/filieres/series/${match.id}`}
                        className="rounded-xl border border-line bg-surface-2 p-3.5 transition-colors hover:border-primary"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-title text-sm font-bold text-primary">{match.sigle}</span>
                          <span className="font-title text-xs font-semibold text-text-soft tabular-nums">{match.score}%</span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-text">{match.nom}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-muted">{match.reasons?.[0]}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-line bg-surface-2 p-[16px] sm:flex-row sm:items-center sm:p-4">
                  <div>
                    <h3 className="font-title text-base font-semibold text-text">
                      Questionnaire d’orientation non complété
                    </h3>
                    <p className="mt-0.5 text-sm text-muted">
                      5 questions rapides pour comparer SVT, SMP, SES, LLA ou des formations post-NS4.
                    </p>
                  </div>
                  <Link to="/evaluation" className="btn btn-primary btn-sm shrink-0">
                    Commencer <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-[8px]">
                  <h3 className="font-title text-base font-semibold text-text">
                    Formations & ressources alignées avec ton profil
                  </h3>
                  <Link to="/mes-pistes" className="text-xs font-semibold text-primary hover:underline">
                    Voir les {pistesTotal} pistes
                  </Link>
                </div>
                {pistesItems.length > 0 ? (
                  <div className="mt-2.5 divide-y divide-line">
                    {pistesItems.slice(0, 4).map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <Link to={`/ressources/${item.id}`} className="block truncate font-title text-sm font-semibold text-text hover:text-primary">
                            {item.title}
                          </Link>
                          <p className="truncate text-xs text-muted">
                            {item.locationLabel || categoryLabel(item.category, categories)} · {(item.why && item.why[0]) || item.summary}
                          </p>
                        </div>
                        <Link to={`/ressources/${item.id}`} className="btn btn-ghost btn-sm shrink-0">
                          Ouvrir <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    Complète ton niveau et tes centres d’intérêt dans <Link to="/mon-parcours" className="font-semibold text-primary hover:underline">Mon parcours</Link> pour affiner ces suggestions.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ONGLET 3 : JALONS ET ACTIVITÉ RÉELLE */}
          {workspaceTab === 'activity' && (
            <div className="mt-4 space-y-5">
              <ol className="divide-y divide-line">
                {fr.progress.milestones.map((milestone, index) => {
                  const done = milestones[index]?.done
                  const isCurrent = nextMilestone?.key === milestone.key
                  return (
                    <li key={milestone.key} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                            done
                              ? 'bg-success-soft text-success'
                              : isCurrent
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface-2 text-muted'
                          }`}
                        >
                          {done ? <Check size={13} aria-hidden="true" /> : index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate font-title text-sm font-semibold ${done ? 'text-text' : 'text-text-soft'}`}>
                            {milestone.title}
                          </p>
                          <p className="truncate text-xs text-muted">{milestone.text}</p>
                        </div>
                      </div>
                      {done ? (
                        <span className="text-xs font-semibold text-success whitespace-nowrap shrink-0">Validée</span>
                      ) : (
                        <Link to={milestoneRouteMap[milestone.key] || '/mon-parcours'} className="btn btn-secondary btn-sm shrink-0">
                          {isCurrent ? 'Continuer' : 'Ouvrir'}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ol>

              <div className="border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-[8px]">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-text-soft">
                    <TrendingUp size={14} className="text-primary" aria-hidden="true" />
                    Activité récente sur 4 semaines
                  </p>
                  <Link to="/progression" className="text-xs font-semibold text-primary hover:underline">
                    Voir les graphiques complets
                  </Link>
                </div>
                {hasRecordedActivity ? (
                  <div className="mt-3 h-[110px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={weeklyActivity} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="dashRealActivity" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#5141DF" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#5141DF" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                        <XAxis dataKey="name" tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            background: 'var(--color-surface)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 12,
                            fontSize: 12,
                          }}
                          formatter={(value) => [`${value} actions`, 'Activité']}
                        />
                        <Area type="monotone" dataKey="actions" stroke="#5141DF" strokeWidth={2.2} fill="url(#dashRealActivity)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="mt-2.5 text-sm text-muted">
                    Tes actions (questionnaire, fiches consultées, sauvegardes) apparaîtront automatiquement ici.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Colonne droite : EduMaps Haïti + Boîte à outils */}
        <aside className="space-y-4">
          {/* Pont direct avec EduMaps */}
          <section className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-title text-lg font-bold text-text">Établissements près de toi</h2>
                <p className="mt-0.5 text-xs text-muted">
                  EduMaps Haïti · {profile?.department ? departmentLabel : '10 départements couverts'}
                </p>
              </div>
              <Link to="/edumaps" className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0">
                Carte complète
              </Link>
            </div>

            <div className="mt-3 divide-y divide-line">
              {nearbyEstablishments.map((est) => {
                const isFav = edumapsFavIds.includes(est.id)
                return (
                  <Link
                    key={est.id}
                    to="/edumaps"
                    className="group flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-title text-xs font-bold text-white"
                        style={{ background: est.logoBg || '#5141DF' }}
                      >
                        {(est.shortName || est.name).slice(0, 3).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                          {est.shortName ? `${est.shortName} — ${est.name}` : est.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {est.commune}, {est.department} · {isFav ? 'Favori' : est.recognitionLevel || 'Établissement répertorié'}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight size={15} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                  </Link>
                )
              })}
            </div>

            <Link to="/edumaps" className="btn btn-primary btn-sm mt-3 w-full">
              <MapPin size={14} aria-hidden="true" /> Localiser les écoles sur EduMaps
            </Link>
          </section>

          {/* Outils & accompagnement connectés */}
          <section className="card p-5">
            <h2 className="font-title text-lg font-bold text-text">Outils de ton espace</h2>
            <div className="mt-3 divide-y divide-line">
              <Link to="/profil" className="group flex items-center justify-between gap-3 py-3 first:pt-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="icon-box !h-9 !w-9 !rounded-xl">
                    <UserRound size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                      Profil & scolarité
                    </p>
                    <p className="truncate text-xs text-muted">
                      {profile?.school || `${levelLabel} · ${departmentLabel}`}
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-primary" aria-hidden="true" />
              </Link>

              <Link to="/mes-documents" className="group flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="icon-box !h-9 !w-9 !rounded-xl">
                    <FileText size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                      Mes documents scolaires
                    </p>
                    <p className="truncate text-xs text-muted">
                      Relevés, attestations et dossiers privés
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-primary" aria-hidden="true" />
              </Link>

              <Link to="/filieres/guide/resume" className="group flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-on-accent">
                    <Target size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                      Résumé imprimable conseiller
                    </p>
                    <p className="truncate text-xs text-muted tabular-nums">
                      {checklist.length} points vérifiés dans le guide
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-primary" aria-hidden="true" />
              </Link>

              <Link to="/chat" className="group flex items-center justify-between gap-3 py-3 last:pb-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
                    <Sparkles size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title text-sm font-semibold text-text group-hover:text-primary">
                      Assistant IA Edupath AI
                    </p>
                    <p className="truncate text-xs text-muted">
                      Poser une question sur une série ou une bourse
                    </p>
                  </div>
                </div>
                <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-primary" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </aside>
      </div>

      {/* === 4. DÉCOUVERTES FILTRABLES === */}
      <section className="mt-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-title text-xl font-bold text-text sm:text-2xl">{fr.dashboard.discoverTitle}</h2>
            <p className="mt-1 text-sm text-muted">{fr.dashboard.discoverCopy}</p>
          </div>
          <div className="flex flex-wrap items-center gap-[10px] sm:gap-3">
            <div className="tabs-scroll inline-flex max-w-full rounded-xl bg-surface-2 p-[4px]" role="group" aria-label="Filtrer les découvertes">
              {DISCOVERY_TABS.map((tab) => {
                const active = discoveryFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiscoveryFilter(tab.id)}
                    className={`min-h-[44px] lg:min-h-[36px] rounded-lg px-[12px] py-[8px] lg:py-1.5 font-title text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'bg-surface text-primary shadow-soft' : 'text-text-soft hover:text-text'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
            <Link to="/ressources" className="link-primary text-sm whitespace-nowrap shrink-0">
              {fr.dashboard.discoverCta} <ArrowRight size={13} className="inline" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid gap-[14px] md:grid-cols-3 md:gap-4">
          {discoveries.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} compact />
          ))}
        </div>
      </section>

      {/* === 5. CONTINUER SUR TEKNOSPACE === */}
      <section className="mt-8 card p-[16px] sm:p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-title text-lg font-bold text-text sm:text-xl">{fr.dashboard.exploreTitle}</h2>
          <Link to="/aide" className="text-sm font-semibold text-primary hover:underline">
            Conseils & vérification des sources
          </Link>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Link
            to="/filieres"
            className="group flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-4 transition-colors hover:border-primary-muted hover:bg-primary-soft"
          >
            <span className="icon-box !h-10 !w-10 !rounded-xl">
              <BookOpen size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-title text-sm font-semibold text-text group-hover:text-primary sm:text-base">
                Comprendre les séries NS
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                SVT, SMP, SES, LLA et les filières technologiques annoncées par le MENFP.
              </p>
            </div>
          </Link>

          <Link
            to="/ressources?category=bourses"
            className="group flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-4 transition-colors hover:border-primary-muted hover:bg-primary-soft"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-on-accent">
              <School size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-title text-sm font-semibold text-text group-hover:text-primary sm:text-base">
                Chercher une bourse ou un financement
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                Programmes de bourses et aides recensés avec source et date de vérification.
              </p>
            </div>
          </Link>

          <Link
            to="/filieres/comparateur"
            className="group flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-4 transition-colors hover:border-primary-muted hover:bg-primary-soft"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
              <Columns3 size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-title text-sm font-semibold text-text group-hover:text-primary sm:text-base">
                Comparer jusqu’à 3 filières
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                Matières dominantes, coefficients et débouchés côte à côte avant de choisir.
              </p>
            </div>
          </Link>
        </div>

        <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-xs leading-relaxed text-muted sm:text-sm">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
          <span>
            <strong className="text-text-soft">{fr.dashboard.eventsTitle} :</strong> {fr.dashboard.eventsCopy}
          </span>
        </p>
      </section>
    </div>
  )
}
