import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, MapPin, MessageCircle, Plus, Target, Trash2 } from 'lucide-react'
import Badge from '../components/Badge'
import { useApp } from '../context/AppContext'
import { fr } from '../i18n/fr'

function defaultSteps(situation, domain) {
  const domaine = domain || 'ton domaine'
  const base = [
    { id: '1', title: fr.roadmap.step1.replace('{domain}', domaine), done: false },
    { id: '2', title: fr.roadmap.step2, done: false },
    { id: '3', title: fr.roadmap.step3, done: false },
    { id: '4', title: fr.roadmap.step4, done: false },
    { id: '5', title: fr.roadmap.step5, done: false },
  ]
  if (situation === 'fini_secondaire') {
    base[1].title = fr.roadmap.step2_fini
  } else if (situation === 'universite') {
    base[1].title = fr.roadmap.step2_univ
  } else if (situation === 'apprentissage') {
    base[1].title = fr.roadmap.step2_apprentissage
  }
  return base
}

export default function Roadmap() {
  const { roadmap, saveRoadmap, toggleRoadmapStep, updateRoadmapObjective, profile } = useApp()
  const [objective, setObjective] = useState('')
  const [domain, setDomain] = useState('')
  const [editing, setEditing] = useState(false)
  const [editObjective, setEditObjective] = useState('')

  const situation = profile?.situation || ''

  const createRoadmap = () => {
    if (!objective.trim()) return
    const next = {
      objective: objective.trim(),
      situation,
      domain: domain.trim(),
      steps: defaultSteps(situation, domain),
      skills: [],
      resources: [],
      updatedAt: new Date().toISOString(),
    }
    saveRoadmap(next)
    setObjective('')
    setDomain('')
  }

  const doneCount = roadmap?.steps?.filter((s) => s.done).length || 0
  const totalCount = roadmap?.steps?.length || 0

  return (
    <div className="page-container py-7 md:py-9">
      <div className="mb-6">
        <p className="eyebrow">{fr.roadmap.eyebrow}</p>
        <h1 className="text-2xl md:text-3xl mt-2 font-title font-bold text-text">{fr.roadmap.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {fr.roadmap.copy}
        </p>
      </div>

      {!roadmap ? (
        <div className="card p-5 md:p-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Target size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-title text-base font-semibold text-text">{fr.roadmap.emptyTitle}</h2>
                <p className="mt-1 text-sm text-muted">
                  {fr.roadmap.emptyCopy}
                </p>
              </div>
            </div>
            <Link to="/chat" className="btn btn-secondary btn-sm shrink-0">
              <MessageCircle size={15} aria-hidden="true" /> {fr.roadmap.talkCta}
            </Link>
          </div>

          <div className="mt-5 grid gap-3">
            <div>
              <label htmlFor="roadmap-objective" className="label">{fr.roadmap.objectiveLabel}</label>
              <input
                id="roadmap-objective"
                className="input"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder={fr.roadmap.objectivePlaceholder}
              />
            </div>
            <div>
              <label htmlFor="roadmap-domain" className="label">{fr.roadmap.domainLabel}</label>
              <input
                id="roadmap-domain"
                className="input"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder={fr.roadmap.domainPlaceholder}
              />
            </div>
            <button type="button" onClick={createRoadmap} disabled={!objective.trim()} className="btn btn-primary justify-center">
              <Plus size={16} aria-hidden="true" /> {fr.roadmap.createCta}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {editing ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input className="input max-w-md" value={editObjective} onChange={(e) => setEditObjective(e.target.value)} />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        updateRoadmapObjective(editObjective.trim() || roadmap.objective)
                        setEditing(false)
                      }}
                    >
                      {fr.roadmap.save}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>{fr.roadmap.cancel}</button>
                  </div>
                ) : (
                  <div>
                    <h2 className="font-title text-base font-semibold text-text">{roadmap.objective}</h2>
                    {roadmap.domain && <p className="mt-1 text-sm text-muted">{fr.roadmap.domain} : {roadmap.domain}</p>}
                    {roadmap.situation && (
                      <div className="mt-2">
                        <Badge tone="primary">{roadmap.situation}</Badge>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditObjective(roadmap.objective); setEditing(true) }}>
                  {fr.roadmap.editObjective}
                </button>
                <button type="button" className="btn btn-ghost btn-sm text-danger" onClick={() => saveRoadmap(null)}>
                  <Trash2 size={14} aria-hidden="true" /> {fr.roadmap.reset}
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold text-muted">
                <span>{fr.roadmap.progress}</span>
                <span>{fr.roadmap.stepsCount.replace('{done}', doneCount).replace('{total}', totalCount)}</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${totalCount ? Math.round((doneCount / totalCount) * 100) : 0}%` }} />
              </div>
            </div>
          </div>

          <div className="card p-5 md:p-6">
            <h3 className="font-title text-base font-semibold text-text">{fr.roadmap.stepsTitle}</h3>
            <ul className="mt-4 space-y-2">
              {(roadmap.steps || []).map((step) => (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => toggleRoadmapStep(step.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      step.done ? 'border-success/30 bg-success-soft' : 'border-line bg-surface hover:border-primary-muted'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${step.done ? 'border-success bg-success text-white' : 'border-line-strong'}`}>
                      {step.done && <Check size={13} aria-hidden="true" />}
                    </span>
                    <span className={`text-sm ${step.done ? 'text-success line-through' : 'text-text'}`}>{step.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/edumaps" className="btn btn-secondary btn-sm"><MapPin size={14} aria-hidden="true" /> {fr.roadmap.exploreEduMaps}</Link>
              <Link to="/chat" className="btn btn-ghost btn-sm"><MessageCircle size={14} aria-hidden="true" /> {fr.roadmap.askAdvice}</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
