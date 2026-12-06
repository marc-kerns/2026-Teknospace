/* ==========================================================================
   Roadmap.jsx — Feuille de route personnalisée.
   --------------------------------------------------------------------------
   • Prévisualisation (parcours proposé) distincte de la feuille de route
     confirmée : l'étudiant confirme, modifie ou discute avant enregistrement.
   • Timeline verticale avec statuts (à faire / en cours / terminé / à revoir).
   • Le parcours est construit par le moteur déterministe roadmapBuilder.ts
     (aucun diplôme ni établissement inventé).
   ========================================================================== */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Check,
  Flag,
  Globe,
  GraduationCap,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  Wrench,
} from 'lucide-react'
import Badge from '../components/Badge'
import SectionNav from '../components/SectionNav'
import AdvanceResources from '../components/AdvanceResources'
import { useApp } from '../context/AppContext'
import { fr } from '../i18n/fr'
import { buildStudyPath } from '../lib/roadmapBuilder.ts'
import { STUDY_DOMAINS } from '../data/domains'
import { EDUMAPS_ESTABLISHMENTS } from '../data/edumaps/establishments'
import { findCareerByText } from '../data/careers'

/* --- Icône par type d'étape --- */
const KIND_ICONS = {
  etudes: BookOpen,
  formation: GraduationCap,
  diplome: Award,
  competences: Wrench,
  etape: Flag,
  objectif: Target,
}

/* --- Métadonnées visuelles par statut --- */
const STATUS_META = {
  todo: { tone: 'border-line-strong bg-surface text-muted', dot: 'bg-surface-2 border-line-strong' },
  in_progress: { tone: 'border-accent bg-accent-soft text-text', dot: 'bg-accent ring-4 ring-accent/25' },
  done: { tone: 'border-success/30 bg-success-soft text-success', dot: 'bg-success text-white' },
  review: { tone: 'border-warning/40 bg-warning-soft text-warning', dot: 'bg-warning text-white' },
}

const STATUS_ORDER = ['todo', 'in_progress', 'done', 'review']

function stepStatus(step) {
  if (step.status && STATUS_META[step.status]) return step.status
  return step.done ? 'done' : 'todo'
}

/* --- Carte d'une étape de la timeline --- */
function TimelineStep({ step, index, isLast, interactive, onCycle }) {
  const status = stepStatus(step)
  const meta = STATUS_META[status]
  const KindIcon = KIND_ICONS[step.kind] || Flag
  const kindLabel = fr.roadmap.stepKind[step.kind] || fr.roadmap.stepKind.etape

  const node = (
    <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all ${meta.dot}`}>
      {status === 'done' ? <Check size={14} aria-hidden="true" /> : status === 'in_progress' ? <span className="h-2 w-2 rounded-full bg-[var(--color-on-accent)]" /> : <span className="text-[11px] font-bold">{index + 1}</span>}
    </span>
  )

  return (
    <li className="relative flex gap-3">
      {!isLast && <span aria-hidden="true" className="absolute left-[13px] top-8 h-[calc(100%-16px)] w-0.5 bg-line" />}
      {interactive ? (
        <button type="button" onClick={onCycle} className="mt-0.5" title={fr.roadmap.cycleStatus} aria-label={`${fr.roadmap.cycleStatus} : ${step.title}`}>
          {node}
        </button>
      ) : (
        <span className="mt-0.5">{node}</span>
      )}
      <div className={`flex-1 rounded-2xl border p-4 transition-colors ${meta.tone}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
            <KindIcon size={13} aria-hidden="true" /> {kindLabel}
          </span>
          <Badge tone={status === 'review' ? 'warning' : status === 'done' ? 'success' : status === 'in_progress' ? 'neutral' : 'neutral'}>
            {fr.roadmap.status[status]}
          </Badge>
          {step.source === 'verified' && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
              <MapPin size={11} aria-hidden="true" /> {fr.roadmap.preview.sourceVerified}
            </span>
          )}
        </div>
        <h3 className="mt-2 font-title text-base font-semibold text-text">{step.title}</h3>

        {(step.level || step.duration) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {step.level && (
              <span className="inline-flex items-center gap-1">
                <GraduationCap size={12} aria-hidden="true" /> <span className="font-semibold text-text-soft">{fr.roadmap.level} :</span> {step.level}
              </span>
            )}
            {step.duration && (
              <span className="inline-flex items-center gap-1">
                <Flag size={12} aria-hidden="true" /> <span className="font-semibold text-text-soft">{fr.roadmap.duration} :</span> {step.duration}
              </span>
            )}
          </div>
        )}

        {step.description && <p className="mt-1 text-sm leading-relaxed text-text-soft">{step.description}</p>}

        {step.prerequisites?.length > 0 && (
          <div className="mt-3 rounded-xl bg-surface-2 p-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.roadmap.prerequisites}</p>
            <ul className="mt-1 space-y-0.5">
              {step.prerequisites.map((p) => (
                <li key={p} className="flex items-start gap-2 text-xs text-text-soft">
                  <Check size={12} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}

        {step.skills?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {step.skills.map((s) => (
              <span key={s} className="chip !py-0.5 !text-xs">{s}</span>
            ))}
          </div>
        )}

        {step.milestones?.length > 0 && (
          <ul className="mt-3 space-y-1">
            {step.milestones.map((m) => (
              <li key={m} className="flex items-start gap-2 text-xs text-muted">
                <Target size={12} className="mt-0.5 shrink-0 text-accent-strong" aria-hidden="true" />
                {m}
              </li>
            ))}
          </ul>
        )}

        {step.reason && (
          <p className="mt-3 border-t border-line pt-2 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-text-soft">{fr.roadmap.reason} : </span>{step.reason}
          </p>
        )}
      </div>
    </li>
  )
}

/* --- En-tête d'objectif (partagé prévisualisation / confirmé) --- */
function ObjectiveHeader({ preview, onEditObjective, editObjective, setEditObjective, editing, setEditing, onReset }) {
  const situationLabel = fr.profile.situations.find((s) => s.id === preview.situation)?.label || fr.roadmap.preview.situationEmpty
  return (
    <div className="card overflow-hidden">
      <div className="bg-primary-gradient px-5 py-5 text-on-primary sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wider text-on-primary/70">{fr.roadmap.preview.objective}</p>
        {editing ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input className="input !border-on-primary/20 !bg-transparent !text-on-primary placeholder:text-on-primary/60" value={editObjective} onChange={(e) => setEditObjective(e.target.value)} />
            <button type="button" className="btn !bg-accent !text-on-accent hover:!bg-accent-strong" onClick={() => { onEditObjective(editObjective.trim() || preview.objective); setEditing(false) }}>
              {fr.roadmap.save}
            </button>
            <button type="button" className="btn btn-ghost !text-on-primary" onClick={() => setEditing(false)}>{fr.roadmap.cancel}</button>
          </div>
        ) : (
          <h2 className="mt-1 font-title text-xl font-bold sm:text-2xl !text-on-primary">{preview.objective}</h2>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-on-primary/15 px-3 py-1 text-xs font-semibold">
            <Target size={12} aria-hidden="true" /> {situationLabel}
          </span>
          {preview.targetLevel && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-on-primary/15 px-3 py-1 text-xs font-semibold">
              <Award size={12} aria-hidden="true" /> {fr.roadmap.targetLevel} : {preview.targetLevel}
            </span>
          )}
          {preview.totalDuration && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-on-primary/15 px-3 py-1 text-xs font-semibold">
              <Flag size={12} aria-hidden="true" /> {preview.totalDuration}
            </span>
          )}
          <button type="button" className="inline-flex items-center gap-1 rounded-full bg-on-primary/15 px-3 py-1 text-xs font-semibold hover:bg-on-primary/25" onClick={() => { setEditObjective(preview.objective); setEditing(true) }}>
            {fr.roadmap.editObjective}
          </button>
        </div>
      </div>
      {onReset && (
        <div className="flex justify-end border-t border-line px-5 py-2">
          <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={onReset}>
            <Trash2 size={14} aria-hidden="true" /> {fr.roadmap.reset}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Roadmap() {
  const {
    roadmap,
    roadmapPreview,
    setRoadmapPreview,
    clearRoadmapPreview,
    confirmRoadmap,
    saveRoadmap,
    updateRoadmapObjective,
    setRoadmapStepStatus,
    profile,
    addToast,
  } = useApp()

  const [objective, setObjective] = useState('')
  const [domain, setDomain] = useState('')
  const [editing, setEditing] = useState(false)
  const [editObjective, setEditObjective] = useState('')

  // Prévisualisation active (transitoire) ou feuille de route confirmée.
  const preview = roadmapPreview || (roadmap?.status === 'confirmed' || roadmap?.status === 'proposed' ? roadmap : null)
  const isPreview = Boolean(roadmapPreview) && roadmap?.status !== 'confirmed'

  const situation = profile?.situation || ''

  // Construit une prévisualisation déterministe à partir d'un objectif libre.
  const buildPreview = (career = null, overrideObjective = '') => {
    const proposal = buildStudyPath(profile, career, STUDY_DOMAINS, EDUMAPS_ESTABLISHMENTS)
    if (overrideObjective) proposal.objective = overrideObjective
    setRoadmapPreview(proposal)
  }

  const handlePreviewFromInput = () => {
    if (!objective.trim()) return
    const career = findCareerByText(objective)
    buildPreview(career, objective.trim())
  }

  const handleConfirm = () => {
    confirmRoadmap()
    addToast('Feuille de route confirmée.', 'success')
  }

  const handleCycleStep = (stepId, currentStatus) => {
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(currentStatus) + 1) % STATUS_ORDER.length]
    setRoadmapStepStatus(stepId, next)
  }

  const modifyQ = encodeURIComponent(`Je veux modifier mon parcours d'études : ${preview?.objective || ''}. Propose-moi des ajustements.`)

  return (
    <div className="page-container py-7 md:py-9">
      <div className="mb-6">
        <p className="eyebrow">{isPreview ? fr.roadmap.preview.eyebrow : fr.roadmap.eyebrow}</p>
        <h1 className="text-2xl md:text-3xl mt-2 font-title font-bold text-text">{isPreview ? fr.roadmap.preview.title : fr.roadmap.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{isPreview ? fr.roadmap.preview.copy : fr.roadmap.copy}</p>
      </div>

      {!preview ? (
        <div className="card p-5 md:p-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Target size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-title text-base font-semibold text-text">{fr.roadmap.emptyTitle}</h2>
                <p className="mt-1 text-sm text-muted">{fr.roadmap.emptyCopy}</p>
              </div>
            </div>
            <Link to="/chat" className="btn btn-secondary btn-sm shrink-0">
              <MessageCircle size={15} aria-hidden="true" /> {fr.roadmap.talkCta}
            </Link>
          </div>

          <div className="mt-5 grid gap-3">
            <div>
              <label htmlFor="roadmap-objective" className="label">{fr.roadmap.objectiveLabel}</label>
              <input id="roadmap-objective" className="input" value={objective} onChange={(e) => setObjective(e.target.value)} placeholder={fr.roadmap.objectivePlaceholder} />
            </div>
            <div>
              <label htmlFor="roadmap-domain" className="label">{fr.roadmap.domainLabel}</label>
              <input id="roadmap-domain" className="input" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder={fr.roadmap.domainPlaceholder} />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handlePreviewFromInput} disabled={!objective.trim()} className="btn btn-primary justify-center">
                <Sparkles size={16} aria-hidden="true" /> {fr.roadmap.previewCta}
              </button>
              <Link to="/chat" className="btn btn-ghost">{fr.roadmap.askAdvice}</Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <section id="roadmap-objective" className="section-anchor">
            <ObjectiveHeader
              preview={preview}
              editObjective={editObjective}
              setEditObjective={setEditObjective}
              editing={editing}
              setEditing={setEditing}
              onEditObjective={(val) => updateRoadmapObjective(val)}
              onReset={isPreview ? undefined : () => saveRoadmap(null)}
            />
          </section>

          {/* Bannière d'état proposé / confirmé */}
          <div className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 ${isPreview ? 'border-accent bg-accent-soft' : 'border-success/30 bg-success-soft'}`}>
            {isPreview ? <Sparkles size={16} className="text-accent-strong" aria-hidden="true" /> : <Check size={16} className="text-success" aria-hidden="true" />}
            <span className="text-sm font-semibold">{isPreview ? fr.roadmap.status.proposed : fr.roadmap.status.confirmed}</span>
            {isPreview && <span className="text-sm text-muted">{fr.roadmap.preview.confirmNote}</span>}
          </div>

          {/* NAVIGATION PAR ANCRES */}
          <SectionNav
            sections={[
              { id: 'roadmap-objective', label: fr.roadmap.anchors.objective },
              { id: 'roadmap-steps', label: fr.roadmap.anchors.steps },
              ...(preview.establishments?.length > 0 ? [{ id: 'roadmap-establishments', label: fr.roadmap.anchors.establishments }] : []),
              ...(preview.international?.length > 0 ? [{ id: 'roadmap-international', label: fr.roadmap.international.eyebrow }] : []),
              { id: 'roadmap-resources', label: fr.roadmap.anchors.resources },
            ]}
          />

          {/* Timeline */}
          <section id="roadmap-steps" className="section-anchor card p-5 md:p-6" aria-label={fr.roadmap.preview.steps}>
            <h3 className="font-title text-base font-semibold text-text">{fr.roadmap.preview.steps}</h3>
            <ol className="mt-5 space-y-4">
              {(preview.steps || []).map((step, idx) => (
                <TimelineStep
                  key={step.id}
                  step={step}
                  index={idx}
                  isLast={idx === (preview.steps || []).length - 1}
                  interactive={!isPreview}
                  onCycle={() => handleCycleStep(step.id, stepStatus(step))}
                />
              ))}
            </ol>
          </section>

          {/* Établissements identifiés */}
          {preview.establishments?.length > 0 && (
            <section id="roadmap-establishments" className="section-anchor card p-5 md:p-6" aria-label={fr.roadmap.preview.establishments}>
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-primary" aria-hidden="true" />
                <h3 className="font-title text-base font-semibold text-text">{fr.roadmap.preview.establishments}</h3>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {preview.establishments.map((est) => (
                  <li key={est.id}>
                    <Link to={`/edumaps?school=${encodeURIComponent(est.id)}`} className="flex h-full flex-col rounded-xl border border-line bg-surface-2 p-3 transition-colors hover:border-primary-muted hover:bg-primary-soft">
                      <p className="font-title text-sm font-semibold text-text">{est.name}</p>
                      <p className="mt-0.5 text-xs text-muted">{est.commune} · {est.category}</p>
                      {est.matchedPrograms?.length > 0 && (
                        <p className="mt-1.5 text-xs text-text-soft">{est.matchedPrograms.join(' · ')}</p>
                      )}
                      <span className="mt-auto flex items-center gap-1 pt-1.5 text-xs font-semibold text-primary">
                        <MapPin size={11} aria-hidden="true" /> {fr.roadmap.preview.establishments}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Perspectives internationales */}
          {preview.international?.length > 0 && (
            <section id="roadmap-international" className="section-anchor card p-5 md:p-6" aria-label={fr.roadmap.international.title}>
              <div className="flex items-center gap-2">
                <Globe size={17} className="text-accent-strong" aria-hidden="true" />
                <div>
                  <p className="eyebrow !text-accent-strong">{fr.roadmap.international.eyebrow}</p>
                  <h3 className="font-title text-base font-semibold text-text">{fr.roadmap.international.title}</h3>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted">{fr.roadmap.international.copy}</p>

              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {preview.international.map((opt) => (
                  <div key={opt.country} className="rounded-xl border border-line bg-surface-2 p-4">
                    <p className="font-title text-base font-semibold text-text">{opt.country}</p>
                    <dl className="mt-2 space-y-1.5 text-sm">
                      {opt.access && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.access} : </dt><dd className="inline text-muted">{opt.access}</dd></div>}
                      {opt.institutions && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.institutions} : </dt><dd className="inline text-muted">{opt.institutions}</dd></div>}
                      {opt.admission && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.admission} : </dt><dd className="inline text-muted">{opt.admission}</dd></div>}
                      {opt.language && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.language} : </dt><dd className="inline text-muted">{opt.language}</dd></div>}
                      {opt.recognition && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.recognition} : </dt><dd className="inline text-muted">{opt.recognition}</dd></div>}
                      {opt.duration && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.duration} : </dt><dd className="inline text-muted">{opt.duration}</dd></div>}
                      {opt.funding && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.funding} : </dt><dd className="inline text-muted">{opt.funding}</dd></div>}
                      {opt.officialSteps && <div><dt className="inline font-semibold text-text-soft">{fr.roadmap.international.officialSteps} : </dt><dd className="inline text-muted">{opt.officialSteps}</dd></div>}
                    </dl>
                    {opt.note && <p className="mt-2 rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs text-warning"><span className="font-semibold">{fr.roadmap.international.note} : </span>{opt.note}</p>}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">{fr.roadmap.international.disclaimer}</p>
            </section>
          )}

          {/* Ressources */}
          <section id="roadmap-resources" className="section-anchor card p-5 md:p-6" aria-label={fr.roadmap.preview.resources}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Search size={17} className="text-primary" aria-hidden="true" />
                <div>
                  <h3 className="font-title text-base font-semibold text-text">{fr.roadmap.preview.resources}</h3>
                  <p className="mt-0.5 text-sm text-muted">{preview.resourcesQuery}</p>
                </div>
              </div>
              <Link to={`/ressources?q=${encodeURIComponent(preview.resourcesQuery || '')}`} className="btn btn-secondary btn-sm">
                {fr.roadmap.preview.resourcesCta}
              </Link>
            </div>
          </section>

          {/* Recherche Web réelle (formations & établissements) */}
          <AdvanceResources
            profile={profile}
            searchQuery={`formations ${preview.objective} Haïti universités établissements conditions admission`}
          />

          {/* Actions de prévisualisation */}
          {isPreview ? (
            <div className="card border-accent p-5">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleConfirm} className="btn btn-primary">
                  <Check size={16} aria-hidden="true" /> {fr.roadmap.preview.confirm}
                </button>
                <Link to={`/chat?q=${modifyQ}`} className="btn btn-secondary">
                  <Sparkles size={15} aria-hidden="true" /> {fr.roadmap.preview.modify}
                </Link>
                <Link to={`/chat?q=${modifyQ}`} className="btn btn-ghost">
                  <MessageCircle size={15} aria-hidden="true" /> {fr.roadmap.preview.askAdvisor}
                </Link>
                <button type="button" onClick={clearRoadmapPreview} className="btn btn-ghost ml-auto">
                  {fr.roadmap.cancel}
                </button>
              </div>
            </div>
          ) : (
            <div className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/edumaps" className="btn btn-secondary btn-sm"><MapPin size={14} aria-hidden="true" /> {fr.roadmap.exploreEduMaps}</Link>
                <Link to="/chat" className="btn btn-ghost btn-sm"><MessageCircle size={14} aria-hidden="true" /> {fr.roadmap.askAdvice}</Link>
                <Link to="/explorer" className="btn btn-ghost btn-sm"><Sparkles size={14} aria-hidden="true" /> {fr.explorer.careers.eyebrow}</Link>
              </div>
            </div>
          )}

          <p className="px-1 text-xs leading-relaxed text-muted">{preview.disclaimer || fr.roadmap.copy}</p>
        </div>
      )}
    </div>
  )
}
