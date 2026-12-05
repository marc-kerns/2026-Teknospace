/**
 * [TSA:FICHIER] WhyPanel.tsx
 * RÔLE      : Bouton et panneau dépliable « Pourquoi cette réponse ? » affichant le résumé de raisonnement structuré, le mode/fournisseur réel, les outils appelés, les réglages actifs et les sources vérifiées.
 * MODIFIER SI : « je veux ajouter des détails dans l'explication de transparence » → éditer WhyPanel ci-dessous.
 * DÉPEND DE : react, lucide-react, ./useAgent.ts
 */
import { useState } from 'react'
import { ChevronDown, ChevronUp, FileSearch, GitBranch, HelpCircle, ShieldAlert } from 'lucide-react'
import { type AgentMetaPayload, type AgentSourceItem } from './useAgent.ts'

interface WhyPanelProps {
  meta?: AgentMetaPayload
  sources?: AgentSourceItem[]
}

const INTENT_LABELS: Record<string, string> = {
  salutation: 'Échange conversationnel',
  calcul_logique: 'Calcul / logique déterministe',
  navigation_site: 'Navigation sur TeknoSpace',
  comparaison_etablissements: 'Comparaison d’établissements EduMaps',
  orientation_etablissements: 'Orientation et recherche EduMaps',
  revision_cours: 'Révision de cours (TS-o1)',
  systeme_educatif: 'Système éducatif haïtien (MENFP / INFP / UEH)',
  multi_criteres: 'Analyse multi-critères (profil, territoire, filières)',
}

// [TSA:UI] Panneau de transparence pédagogique sous chaque réponse de TS-Agent 01.
export default function WhyPanel({ meta, sources = [] }: WhyPanelProps) {
  const [open, setOpen] = useState(false)

  if (!meta && sources.length === 0) return null

  const outils = meta?.outilsAppeles || []
  const reglages = meta?.reglagesActifs
  const raisonnement = meta?.raisonnement
  const isSimplified = Boolean(meta?.modeSimplifie || meta?.modeLocal)
  const isLocalLlm =
    !isSimplified &&
    (meta?.fournisseur === 'local-ollama' || meta?.fournisseur === 'local-openai-compatible')

  return (
    <div className="mt-[8px]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[8px] border border-line bg-surface-2 px-[12px] py-[6px] text-[12px] font-semibold text-text-soft transition-colors hover:border-primary hover:text-primary lg:min-h-0 lg:px-[10px] lg:py-[4px]"
      >
        <HelpCircle size={12} aria-hidden="true" />
        <span>Pourquoi cette réponse ?</span>
        {open ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
      </button>

      {open && (
        <div className="mt-[8px] space-y-[8px] break-words rounded-[12px] border border-line bg-surface-2/80 p-[12px] text-[12px] leading-relaxed text-text-soft">
          {meta?.refus && (
            <p className="flex items-start gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1.5 font-medium text-[var(--color-warning)]">
              <ShieldAlert size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Réponse de prudence : aucune source suffisamment fiable n’a été trouvée (réglage «{' '}
                {reglages?.fiabilite.siPasDeSource === 'refuser' ? 'Refuser' : 'Dire incertitude'} »).
              </span>
            </p>
          )}

          {isSimplified ? (
            <p className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-text-soft">
              Mode simplifié actif (sans modèle LLM distant ou local connecté) : réponse construite de façon déterministe sur EduMaps et TS-o1.
            </p>
          ) : isLocalLlm ? (
            <p className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-text-soft">
              Modèle IA local connecté ({meta?.modeleUtilise || meta?.fournisseur}) avec vérification directe sur EduMaps et TS-o1.
            </p>
          ) : meta?.fournisseur ? (
            <p className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-text-soft">
              Fournisseur IA : {meta.fournisseur}
              {meta.modeleUtilise ? ` (${meta.modeleUtilise})` : ''}.
            </p>
          ) : null}

          {raisonnement && (
            <div className="space-y-1 rounded-lg border border-line bg-surface px-2.5 py-2 text-[11.5px]">
              <p className="flex items-center gap-1 font-bold text-text">
                <GitBranch size={12} className="shrink-0 text-primary" aria-hidden="true" /> Raisonnement structuré :
              </p>
              <p className="text-muted">
                <strong>Intention :</strong> {INTENT_LABELS[raisonnement.intention] || raisonnement.intention} ·{' '}
                <strong>Langue :</strong> {raisonnement.langueDetectee.toUpperCase()}
                {raisonnement.langueMixte ? ' (mixte)' : ''} → réponse en{' '}
                {raisonnement.langueReponse === 'kr' ? 'Kreyòl' : 'Français'}
              </p>
              {(raisonnement.contexteSession.domaine ||
                raisonnement.contexteSession.localisation ||
                raisonnement.contexteSession.departement ||
                raisonnement.contexteSession.niveau ||
                raisonnement.contexteSession.contraintes.length > 0) && (
                <p className="text-muted">
                  <strong>Contexte retenu{raisonnement.contexteSession.heriteDeHistorique ? ' (suite multi-tours)' : ''} :</strong>{' '}
                  {[
                    raisonnement.contexteSession.domaine ? `domaine « ${raisonnement.contexteSession.domaine} »` : null,
                    raisonnement.contexteSession.niveau ? `niveau ${raisonnement.contexteSession.niveau}` : null,
                    raisonnement.contexteSession.localisation ? `ville ${raisonnement.contexteSession.localisation}` : null,
                    raisonnement.contexteSession.departement ? `département ${raisonnement.contexteSession.departement}` : null,
                    ...raisonnement.contexteSession.contraintes,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {raisonnement.noeudsGraphe.length > 0 && (
                <p className="text-muted">
                  <strong>Repères TS-o1 reliés :</strong> {raisonnement.noeudsGraphe.slice(0, 4).join(' · ')}
                </p>
              )}
              {raisonnement.verifications.length > 0 && (
                <p className="text-muted">
                  <strong>Vérifications :</strong> {raisonnement.verifications.join(' · ')}
                </p>
              )}
            </div>
          )}

          <div>
            <p className="font-bold text-text">Outils interrogés :</p>
            <p className="text-muted">
              {outils.length > 0 ? outils.join(' · ') : 'Aucun outil appelé (réponse conversationnelle).'}
            </p>
          </div>

          {reglages && (
            <div>
              <p className="font-bold text-text">Réglages appliqués :</p>
              <p className="text-muted">
                Mode <strong>{reglages.ton.mode}</strong> · Modèle{' '}
                <strong>{reglages.limites.modele}</strong> · Langue{' '}
                <strong>{reglages.ton.langue === 'kr' ? 'Kreyòl' : 'Français'}</strong> · Départ{' '}
                <strong>{reglages.contraintesEleve.villeDepart}</strong>
                {reglages.contraintesEleve.distanceMaxKm ? ` (≤ ${reglages.contraintesEleve.distanceMaxKm} km)` : ''}
                {reglages.contraintesEleve.budgetMax !== null
                  ? ` · Budget ≤ ${reglages.contraintesEleve.budgetMax} HTG`
                  : ''}
                {reglages.fiabilite.etablissementsVerifiesSeulement ? ' · Confirmés uniquement' : ''}
              </p>
            </div>
          )}

          <div>
            <p className="flex items-center gap-1 font-bold text-text">
              <FileSearch size={12} className="shrink-0 text-primary" aria-hidden="true" /> Sources ({sources.length}) :
            </p>
            {sources.length === 0 ? (
              <p className="text-muted">Aucune source documentaire ou fiche EduMaps retenue.</p>
            ) : (
              <ul className="mt-1 space-y-1">
                {sources.map((src, idx) => (
                  <li key={`${src.id || src.chemin || src.titre}-${idx}`} className="break-words text-muted">
                    <span className="font-semibold text-text">{src.titre}</span>{' '}
                    <span className="break-all font-mono text-[11px]">({src.chemin || src.id || src.url})</span>
                    {src.dateVerification ? ` — vérifié le ${src.dateVerification}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
