/* ==========================================================================
   CustomDomain.jsx — Proposition et validation d'un domaine personnalisé.
   --------------------------------------------------------------------------
   Composant contrôlé, intégré à la rubrique « Centres d'intérêt » de la page
   Profil. L'étudiant propose un domaine absent de la liste ; EDUPATH le vérifie
   via une recherche Web réelle (Tavily, côté serveur) puis permet de l'ajouter
   aux intérêts UNIQUEMENT après validation. Le domaine validé est ajouté via
   `onAdd` au formulaire du profil (jamais directement à la taxonomie).
   ========================================================================== */
import { useCallback, useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { fr } from '../i18n/fr'
import { STUDY_DOMAINS } from '../data/domains'
import { normalizeText } from '../lib/establishmentMatching'

export default function CustomDomain({ interests = [], onAdd }) {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const isDuplicate = useCallback(
    (name) => {
      const n = normalizeText(name)
      if ((interests || []).some((i) => normalizeText(i) === n)) return true
      if (STUDY_DOMAINS.some((d) => normalizeText(d.label) === n || d.keywords.includes(n))) return true
      return false
    },
    [interests],
  )

  const verify = useCallback(async () => {
    const name = input.trim()
    if (!name || busy) return
    if (isDuplicate(name)) {
      setResult({ status: 'duplicate' })
      return
    }
    setBusy(true)
    setResult({ status: 'loading' })
    try {
      const res = await fetch('/api/agent/verify-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: name }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) {
        setResult({ status: 'error' })
      } else if (data.found) {
        setResult({ status: 'valid', domain: data.domain, sources: data.results || [] })
      } else {
        setResult({ status: 'invalid', sources: data.results || [] })
      }
    } catch {
      setResult({ status: 'error' })
    } finally {
      setBusy(false)
    }
  }, [input, busy, isDuplicate])

  const addToInterests = useCallback(() => {
    // On conserve la saisie originale de l'étudiant (casse, accents) ; le
    // champ `result.domain` n'a servi qu'à confirmer l'existence du domaine.
    const domain = input.trim()
    if (!domain) return
    if (onAdd) onAdd(domain)
    setResult(null)
    setInput('')
  }, [input, onAdd])

  const statusLabel = {
    valid: fr.profile.customDomain.valid,
    invalid: fr.profile.customDomain.invalid,
    duplicate: fr.profile.customDomain.duplicate,
    error: fr.profile.customDomain.error,
  }[result?.status]

  return (
    <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{fr.profile.customDomain.label}</p>
      <p className="mt-1 text-sm text-muted">{fr.profile.customDomain.copy}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && verify()}
          placeholder={fr.profile.customDomain.placeholder}
          maxLength={60}
          className="input !w-auto min-w-[200px] flex-1"
          aria-label={fr.profile.customDomain.label}
        />
        <button type="button" onClick={verify} disabled={busy || !input.trim()} className="btn btn-secondary btn-sm">
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Search size={14} aria-hidden="true" />}
          {busy ? fr.profile.customDomain.verifying : fr.profile.customDomain.verify}
        </button>
      </div>

      {result?.status && (
        <div
          className={`mt-3 rounded-xl border px-3 py-2.5 text-sm ${
            result.status === 'valid'
              ? 'border-success bg-success-soft text-success'
              : result.status === 'duplicate'
                ? 'border-warning bg-warning-soft text-warning'
                : 'border-line bg-surface text-muted'
          }`}
          role="status"
        >
          <p className="font-semibold">{statusLabel}</p>
          {result.status === 'valid' && <p className="mt-1 text-muted">{fr.profile.customDomain.explanationValid}</p>}
          {result.status === 'invalid' && <p className="mt-1 text-muted">{fr.profile.customDomain.explanationInvalid}</p>}
          {result.status === 'duplicate' && <p className="mt-1 text-muted">{fr.profile.customDomain.explanationDuplicate}</p>}

          {result.status === 'valid' && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={addToInterests} className="btn btn-primary btn-sm">
                <Plus size={14} aria-hidden="true" /> {fr.profile.customDomain.addToInterests}
              </button>
              {result.sources?.length > 0 && (
                <p className="text-xs text-muted">{fr.profile.customDomain.sources} : {result.sources.slice(0, 3).map((s) => s.title).join(' · ')}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
