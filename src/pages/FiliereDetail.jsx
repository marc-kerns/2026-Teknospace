/* Fiche détaillée d’une série du Nouveau Secondaire.
   MODIFIER ICI : les textes viennent de filieres.json ; la correspondance
   avec les ressources du répertoire est dans src/lib/search.js. */
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  GitCompareArrows,
  GraduationCap,
  History,
  Info,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react'
import Badge from '../components/Badge'
import CollapsibleSection from '../components/CollapsibleSection'
import DisclaimerBanner from '../components/DisclaimerBanner'
import EmptyState from '../components/EmptyState'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import ResourceCard from '../components/ResourceCard'
import FilieresSubnav from '../components/FilieresSubnav'
import { PageLoading } from '../components/LoadingState'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { api } from '../lib/api'
import { findRelatedResourcesForSeries, toDateLabel } from '../lib/search'
import { seriesStatusLabel, seriesStyle, seriesTypeLabel, statusTone } from '../lib/display'

export default function FiliereDetail() {
  const { id } = useParams()
  const {
    series,
    resources: catalogResources,
    filieresData,
    filieresLoading,
    user,
    savedSeriesIds,
    comparedSeriesIds,
    toggleSavedSeries,
    toggleComparedSeries,
    addToast,
  } = useApp()
  const item = series.find((serie) => serie.id === id)
  const [related, setRelated] = useState([])
  const [relatedLoading, setRelatedLoading] = useState(false)
  const [openSections, setOpenSections] = useState({ debouches: true, profil: true })

  useEffect(() => {
    let active = true
    if (!item?.id) return undefined
    setRelatedLoading(true)
    api.get(`/filieres?related=${encodeURIComponent(item.id)}`)
      .then((data) => {
        if (!active) return
        const list = Array.isArray(data?.resources) && data.resources.length > 0
          ? data.resources
          : findRelatedResourcesForSeries(item, catalogResources)
        setRelated(list)
      })
      .catch(() => {
        if (active) setRelated(findRelatedResourcesForSeries(item, catalogResources))
      })
      .finally(() => {
        if (active) setRelatedLoading(false)
      })
    return () => {
      active = false
    }
  }, [item, user?.id, catalogResources])

  if (filieresLoading && !item) return <PageLoading label={fr.common.loading} />

  if (!item) {
    return (
      <div className="page-container py-10">
        <EmptyState
          icon={Compass}
          title={fr.filieres.series.notFound}
          copy={fr.filieres.overview.disclaimer}
          action={<Link to="/filieres/choisir" className="btn btn-primary">{fr.filieres.series.ficheBack}</Link>}
        />
      </div>
    )
  }

  if (item.type === 'pedagogique') {
    return <Navigate to="/filieres/pedagogique" replace />
  }

  const isSaved = savedSeriesIds.includes(item.id)
  const isCompared = comparedSeriesIds.includes(item.id)
  const isTech = item.type === 'technologique'
  const sections = [
    { id: 'signification', label: fr.filieres.comparator.rows.signification },
    { id: 'objectifs', label: fr.filieres.series.objectifs },
    { id: 'matieres', label: fr.filieres.comparator.rows.dominantes },
    { id: 'competences', label: fr.filieres.comparator.rows.competences },
    { id: 'debouches', label: fr.filieres.comparator.rows.debouches },
    { id: 'profil', label: fr.filieres.comparator.rows.profil },
    { id: 'vigilance', label: fr.filieres.comparator.rows.vigilance },
    ...(item.epreuves_historiques ? [{ id: 'epreuves', label: fr.filieres.series.epreuves }] : []),
  ]

  const toggleSection = (sectionId) => {
    setOpenSections((current) => ({
      ...current,
      [sectionId]: !(current[sectionId] ?? ['debouches', 'profil'].includes(sectionId)),
    }))
  }

  const handleCompare = () => {
    const allowed = toggleComparedSeries(item.id)
    if (!allowed) addToast(fr.filieres.series.compareFull, 'info')
  }

  return (
    <div className="page-container py-7 md:py-9">
      <nav className="mb-4 flex flex-wrap items-center gap-[6px] text-xs text-muted" aria-label={fr.common.breadcrumb}>
        <Link to="/explorer" className="hover:text-primary">{fr.nav.filieres}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link to="/filieres/choisir" className="hover:text-primary">{fr.filieres.chooser.eyebrow}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span>{item.sigle}</span>
      </nav>
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      {/* En-tête de la fiche */}
      <header className="relative overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft" style={seriesStyle(item)}>
        <div className="h-2" style={{ background: 'var(--series-color)' }} aria-hidden="true" />
        <div className="grid gap-5 p-[16px] sm:p-5 md:p-7 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-[8px]">
              <Badge tone={statusTone(item)} icon={isTech ? 'announced' : 'verified'}>{seriesStatusLabel(item)}</Badge>
              <Badge tone="neutral">{seriesTypeLabel(item)}</Badge>
              {isTech && <Badge tone="tech"><Megaphone size={11} aria-hidden="true" /> {fr.filieres.series.september2024}</Badge>}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-title text-sm font-bold sm:h-14 sm:w-14 sm:text-base" style={{ background: 'var(--series-soft)', color: 'var(--series-color)' }}>
                {item.sigle}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="font-title text-2xl font-bold leading-tight tracking-tight text-text min-[380px]:text-3xl sm:text-4xl lg:text-5xl">{item.nom}</h1>
                <p className="mt-1 text-sm font-medium sm:text-base" style={{ color: 'var(--series-color)' }}>{item.phrase}</p>
              </div>
            </div>
            <ExpandableText text={item.signification || item.description} className="mt-3 text-sm leading-relaxed text-muted sm:text-base" />
            <div className="mt-4 flex flex-wrap gap-[8px]">
              <button type="button" onClick={() => toggleSavedSeries(item.id)} className={`btn btn-sm !min-h-[44px] ${isSaved ? 'btn-secondary !border-primary !text-primary' : 'btn-primary'}`}>
                {isSaved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
                {isSaved ? fr.filieres.series.saved : fr.filieres.series.save}
              </button>
              <button type="button" onClick={handleCompare} className={`btn btn-sm !min-h-[44px] ${isCompared ? 'btn-secondary !border-primary !text-primary' : 'btn-secondary'}`} aria-pressed={isCompared}>
                {isCompared ? <Check size={14} aria-hidden="true" /> : <GitCompareArrows size={14} aria-hidden="true" />}
                {isCompared ? fr.filieres.series.removeCompare : fr.filieres.series.addCompare}
              </button>
              <Link to="/filieres/comparateur" className="btn btn-ghost btn-sm !min-h-[44px]">{fr.filieres.comparator.eyebrow} <ArrowRight size={13} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-[8px] lg:flex lg:w-auto lg:min-w-[148px] lg:flex-col lg:justify-center">
            <div className="min-w-0 rounded-xl bg-surface-2 p-[12px] text-center">
              <p className="font-title text-xl font-bold tabular-nums" style={{ color: 'var(--series-color)' }}>{item.matieres_dominantes?.length || 0}</p>
              <p className="text-xs text-muted">{fr.filieres.series.subjectCount}</p>
            </div>
            <div className="min-w-0 rounded-xl bg-surface-2 p-[12px] text-center">
              <p className="font-title text-xl font-bold tabular-nums" style={{ color: 'var(--series-color)' }}>{item.debouches?.length || 0}</p>
              <p className="text-xs text-muted">{fr.filieres.series.debouches}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation interne */}
      <nav className="tabs-scroll sticky top-[var(--topbar-height)] z-20 -mx-[16px] mt-4 flex gap-[8px] bg-surface/95 px-[16px] pb-2 pt-1 backdrop-blur sm:mx-0 sm:px-0" aria-label={fr.filieres.series.ficheBack}>
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            onClick={(event) => {
              event.preventDefault()
              setOpenSections((current) => ({ ...current, [section.id]: true }))
              window.requestAnimationFrame(() => {
                document.getElementById(section.id)?.scrollIntoView({
                  behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                  block: 'start',
                })
              })
            }}
            className="chip min-h-[44px] shrink-0 !px-[12px] !text-sm hover:border-primary-muted hover:text-primary"
          >
            {section.label}
          </a>
        ))}
      </nav>

      {isTech && (
        <div className="mt-4 flex items-start gap-2.5 rounded-card border border-[var(--color-warning)] bg-warning-soft p-[16px] text-sm leading-relaxed text-[var(--color-warning)]">
          <Megaphone size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{fr.filieres.series.announcementLabel}</p>
            <p className="mt-0.5">{item.vigilance || fr.filieres.series.limitFallback}</p>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-3">
          <CollapsibleSection
            id="signification"
            title={fr.filieres.comparator.rows.signification}
            icon={<BookOpen size={17} aria-hidden="true" />}
            open={openSections.signification ?? false}
            onToggle={() => toggleSection('signification')}
          >
            <ExpandableText text={item.signification || item.description} />
          </CollapsibleSection>

          <CollapsibleSection
            id="objectifs"
            title={fr.filieres.series.objectifs}
            icon={<Target size={17} aria-hidden="true" />}
            open={openSections.objectifs ?? false}
            onToggle={() => toggleSection('objectifs')}
          >
            <ExpandableItems
              items={item.objectifs || []}
              className="grid gap-2 sm:grid-cols-2"
              renderItem={(objective) => (
                <span className="flex items-start gap-2 rounded-xl bg-surface-2 p-3 text-sm leading-relaxed text-text-soft">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" style={{ color: 'var(--series-color)' }} aria-hidden="true" />
                  {objective}
                </span>
              )}
            />
          </CollapsibleSection>

          <CollapsibleSection
            id="matieres"
            title={fr.filieres.comparator.rows.dominantes}
            icon={<GraduationCap size={17} aria-hidden="true" />}
            open={openSections.matieres ?? false}
            onToggle={() => toggleSection('matieres')}
          >
            <p className="mb-3 text-sm leading-relaxed text-muted">{fr.filieres.series.dominantesNote}</p>
            <ExpandableItems
              items={item.matieres_dominantes || []}
              className="flex flex-wrap gap-2"
              renderItem={(matiere) => (
                <span className="inline-flex min-h-[44px] items-center rounded-xl border px-3 py-2 text-sm font-semibold" style={{ borderColor: 'var(--series-color)', backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}>
                  {matiere}
                </span>
              )}
            />
          </CollapsibleSection>

          <CollapsibleSection
            id="competences"
            title={fr.filieres.comparator.rows.competences}
            icon={<Sparkles size={17} aria-hidden="true" />}
            open={openSections.competences ?? false}
            onToggle={() => toggleSection('competences')}
          >
            <ExpandableItems
              items={item.competences || []}
              className="space-y-2"
              renderItem={(competence) => (
                <span className="flex items-start gap-2 rounded-lg p-2 text-sm leading-relaxed text-text-soft">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                  {competence}
                </span>
              )}
            />
          </CollapsibleSection>

          <CollapsibleSection
            id="debouches"
            title={fr.filieres.comparator.rows.debouches}
            icon={<Compass size={17} aria-hidden="true" />}
            open={openSections.debouches ?? true}
            onToggle={() => toggleSection('debouches')}
          >
            <p className="mb-3 text-sm leading-relaxed text-muted">{fr.filieres.series.relatedCopy}</p>
            <ExpandableItems
              items={item.debouches || []}
              className="grid gap-2 sm:grid-cols-2"
              renderItem={(debouche) => (
                <span className="rounded-xl border border-line bg-surface-2 p-3 text-sm leading-relaxed text-text-soft">
                  {debouche}
                </span>
              )}
            />
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-3 text-sm leading-relaxed text-[var(--color-warning)]">
              <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {fr.assessment.disclaimer}
            </p>
          </CollapsibleSection>

          {item.epreuves_historiques && (
            <CollapsibleSection
              id="epreuves"
              title={fr.filieres.series.epreuves}
              icon={<History size={17} aria-hidden="true" />}
              open={openSections.epreuves ?? false}
              onToggle={() => toggleSection('epreuves')}
            >
            <div className="rounded-xl border border-line bg-surface-2 p-[16px]">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent" icon="info">{fr.filieres.series.epreuvesNote}</Badge>
                <span className="text-sm font-semibold text-muted">{item.epreuves_historiques.periode}</span>
              </div>
              <ExpandableItems
                items={item.epreuves_historiques.matieres || []}
                className="mt-3 flex flex-wrap gap-2"
                renderItem={(matiere) => <span className="chip !py-1 !text-xs">{matiere}</span>}
              />
              <ExpandableText text={item.epreuves_historiques.observation} className="mt-3 text-sm leading-relaxed text-muted" />
              <ExpandableText text={fr.filieres.series.epreuvesCopy} className="mt-2 text-sm leading-relaxed text-muted" />
            </div>
          </CollapsibleSection>
          )}

          <CollapsibleSection
            id="vigilance"
            title={fr.filieres.comparator.rows.vigilance}
            icon={<AlertTriangle size={17} aria-hidden="true" />}
            open={openSections.vigilance ?? false}
            onToggle={() => toggleSection('vigilance')}
          >
            <div className="flex items-start gap-3 rounded-xl border border-[var(--color-warning)] bg-warning-soft p-[16px]">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
              <ExpandableText text={item.vigilance || fr.filieres.series.limitFallback} className="text-sm leading-relaxed text-[var(--color-warning)]" />
            </div>
          </CollapsibleSection>

          {isTech && (
            <section className="rounded-xl border border-[var(--color-warning)] bg-warning-soft p-[16px]">
              <h2 className="flex items-center gap-2 font-title text-base font-semibold text-[var(--color-warning)] sm:text-lg">
                <Megaphone size={17} aria-hidden="true" /> {fr.filieres.series.limitTitle}
              </h2>
              <ExpandableText text={fr.filieres.series.limitFallback} className="mt-2 text-sm leading-relaxed text-[var(--color-warning)]" />
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm text-muted">
            <span className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /> {fr.filieres.series.source} : {item.source}</span>
            <span>{fr.filieres.series.verified} : {toDateLabel(filieresData.meta.verifiedAt)}</span>
          </div>
        </div>

        {/* Colonne latérale */}
        <aside className="space-y-4">
          <CollapsibleSection
            id="profil"
            title={fr.filieres.comparator.rows.profil}
            icon={<UserRound size={17} aria-hidden="true" />}
            open={openSections.profil ?? true}
            onToggle={() => toggleSection('profil')}
          >
            <ExpandableText text={item.profil || fr.filieres.comparator.noData} className="text-sm leading-relaxed text-muted" />
          </CollapsibleSection>

          <section className="card overflow-hidden">
            <div className="px-[16px] py-[14px] sm:px-5 sm:py-4" style={{ backgroundColor: 'var(--series-soft)' }}>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--series-color)' }}>{fr.filieres.series.statut}</p>
              <p className="mt-1 font-title text-base font-semibold text-text">{seriesStatusLabel(item)}</p>
            </div>
            <div className="p-[16px] sm:p-5">
              <div className="flex flex-wrap gap-[8px]">
                <button type="button" onClick={() => toggleSavedSeries(item.id)} className={`btn btn-sm !min-h-[44px] flex-1 ${isSaved ? 'btn-secondary !border-primary !text-primary' : 'btn-secondary'}`}>
                  {isSaved ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
                  {isSaved ? fr.filieres.series.saved : fr.filieres.series.save}
                </button>
                <button type="button" onClick={handleCompare} className="btn btn-secondary btn-sm !min-h-[44px] flex-1">
                  <GitCompareArrows size={14} aria-hidden="true" /> {fr.common.compare}
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{fr.filieres.comparator.fixedNote}</p>
            </div>
          </section>

          <section className="card p-[16px] sm:p-5">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.series.relatedTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.filieres.series.relatedCopy}</p>
            <Link to="/ressources" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 w-full">{fr.filieres.series.relatedCta}</Link>
          </section>

          <DisclaimerBanner tone="warning">{fr.filieres.banner}</DisclaimerBanner>

          <div className="card p-[16px]">
            <p className="flex items-center gap-2 text-sm font-semibold text-text"><Info size={16} className="shrink-0 text-info" aria-hidden="true" /> {fr.filieres.sources.consulted}</p>
            <Link to="/filieres/sources" className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-primary">{fr.filieres.sources.title} →</Link>
          </div>
        </aside>
      </div>

      {/* Ressources liées */}
      <section className="mt-8 border-t border-line pt-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="section-title">{fr.filieres.series.relatedTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted sm:text-base">{fr.filieres.series.relatedCopy}</p>
          </div>
          <Badge tone="primary">{related.length} {fr.resources.countMany}</Badge>
        </div>
        {relatedLoading ? (
          <p className="mt-4 text-sm text-muted">{fr.common.loading}</p>
        ) : related.length > 0 ? (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {related.map((resource) => <ResourceCard key={resource.id} resource={resource} compact />)}
            </div>
            {!user && <p className="mt-2 text-sm text-muted">{fr.resources.guestRelatedNote}</p>}
          </>
        ) : (
          <div className="mt-4 rounded-card border border-dashed border-[var(--color-border-strong)] p-6 text-center text-sm text-muted">
            {fr.filieres.series.relatedEmpty}
          </div>
        )}
        <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {fr.filieres.series.relatedCopy}
        </p>
      </section>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link to="/filieres/choisir" className="btn btn-ghost !min-h-[44px]"><ArrowLeft size={16} aria-hidden="true" /> {fr.filieres.series.ficheBack}</Link>
        <Link to="/evaluation" className="btn btn-primary !min-h-[44px] !whitespace-normal text-left">{fr.filieres.comparator.tryQuestions}</Link>
        <Link to="/filieres/comparateur" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.anotherSeries}</Link>
        <Link to="/edumaps" className="btn btn-secondary !min-h-[44px] !whitespace-normal">{fr.filieres.comparator.schools}</Link>
      </div>
    </div>
  )
}
