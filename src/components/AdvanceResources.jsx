/* ==========================================================================
   AdvanceResources.jsx — Section « Être en avance » d'Explorer.
   --------------------------------------------------------------------------
   Recherche des ressources pédagogiques RÉELLES via Tavily (endpoint serveur
   /api/agent/search), adaptées au profil. Cache local + actualisation manuelle.
   Aucune ressource n'est inventée : seuls les résultats Web sont affichés.
   ========================================================================== */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, RefreshCw, Sparkles } from 'lucide-react'
import { fr } from '../i18n/fr'

const CACHE_KEY = 'edupath.advance-resources.v1'
const CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

/* Requêtes de recherche adaptées à chaque centre d'intérêt. */
const INTEREST_QUERIES = {
  'Sciences et santé': 'cours gratuits introduction aux sciences médicales pour débutants',
  'Informatique et technologie': 'initiation à la programmation cours gratuits pour débutants',
  'Commerce et gestion': 'introduction à la gestion et à l’économie cours gratuits débutants',
  'Langues et communication': 'apprendre une langue étrangère ressources gratuites débutants',
  'Enseignement et social': 'introduction aux sciences de l’éducation ressources débutants',
  'Arts et création': 'initiation aux arts et au design cours gratuits',
  'Bâtiment et travaux': 'initiation aux métiers techniques et du bâtiment',
  'Agriculture et environnement': 'introduction à l’agronomie et à l’environnement',
}

function buildQuery(profile) {
  const interest = profile?.interests?.[0] || ''
  const q = INTEREST_QUERIES[interest]
  return q || `ressources gratuites pour apprendre : ${interest}`.trim()
}

function readCache() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || Date.now() - Number(parsed.at || 0) > CACHE_TTL_MS) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(query, results) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ query, results, at: Date.now() }))
  } catch {
    /* stockage indisponible */
  }
}

function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function typeKeyOf(url) {
  if (/youtu\.?be|youtube\.com/i.test(String(url || ''))) return 'typeVideo'
  if (/\.pdf(?:$|\?)/i.test(String(url || ''))) return 'typePdf'
  return 'typeSite'
}

export default function AdvanceResources({ profile, searchQuery }) {
  const [state, setState] = useState({ status: 'idle', results: [], error: null })

  const load = useCallback(
    async (force = false) => {
      const query = searchQuery || buildQuery(profile)
      if (!force) {
        const cached = readCache()
        if (cached && cached.query === query && Array.isArray(cached.results)) {
          setState({ status: cached.results.length ? 'ready' : 'empty', results: cached.results, error: null })
          return
        }
      }
      setState({ status: 'loading', results: [], error: null })
      try {
        const res = await fetch('/api/agent/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, maxResults: 6 }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data || data.ok !== true) {
          setState({ status: 'error', results: [], error: data?.error || 'SEARCH_FAILED' })
          return
        }
        const results = Array.isArray(data.results) ? data.results : []
        writeCache(query, results)
        setState({ status: results.length ? 'ready' : 'empty', results, error: null })
      } catch {
        setState({ status: 'error', results: [], error: 'NETWORK' })
      }
    },
    [profile, searchQuery],
  )

  useEffect(() => {
    load(false)
  }, [load])

  return (
    <section aria-label={fr.explorer.advance.eyebrow} className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{fr.explorer.advance.eyebrow}</p>
          <h2 className="section-title mt-2">{fr.explorer.advance.title}</h2>
          <p className="section-copy mt-2">{fr.explorer.advance.copy}</p>
        </div>
        <button type="button" onClick={() => load(true)} className="btn btn-secondary btn-sm" disabled={state.status === 'loading'}>
          <RefreshCw size={14} aria-hidden="true" /> {fr.explorer.advance.refresh}
        </button>
      </div>

      {state.status === 'loading' && (
        <p className="mt-4 text-sm text-muted">{fr.explorer.advance.loading}</p>
      )}
      {state.status === 'empty' && (
        <p className="mt-4 text-sm text-muted">{fr.explorer.advance.empty}</p>
      )}
      {state.status === 'error' && (
        <div className="mt-4 rounded-xl border border-warning bg-warning-soft px-3 py-2 text-sm text-warning" role="alert">
          {fr.explorer.advance.error}
        </div>
      )}
      {state.status === 'ready' && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.results.map((r) => {
            const typeKey = typeKeyOf(r.url)
            const domain = domainOf(r.url)
            const advisorQ = encodeURIComponent(`Pourquoi me recommandes-tu cette ressource : « ${r.title} » ? Est-elle adaptée à mon niveau ?`)
            return (
              <div key={r.url} className="flex h-full flex-col rounded-xl border border-line bg-surface-2/50 p-3.5">
                <p className="text-xs font-semibold text-muted">
                  {fr.explorer.advance[typeKey]}{domain ? ` · ${domain}` : ''}
                </p>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 line-clamp-2 font-title text-sm font-semibold text-text transition-colors hover:text-primary"
                >
                  {r.title}
                </a>
                {r.content && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{r.content}</p>}
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    {fr.explorer.advance.open} <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                  <Link to={`/chat?q=${advisorQ}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-primary">
                    <Sparkles size={12} aria-hidden="true" /> {fr.explorer.advance.askAdvisorShort}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">{fr.explorer.advance.disclaimer}</p>
    </section>
  )
}
