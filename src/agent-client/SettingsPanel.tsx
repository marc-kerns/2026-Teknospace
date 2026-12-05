/**
 * [TSA:FICHIER] SettingsPanel.tsx
 * RÔLE      : Panneau « Réglages de l'agent » permettant à l'élève de régler le ton, la fiabilité, ses contraintes, les pouvoirs et les limites de TS-Agent 01.
 * MODIFIER SI : « je veux changer le libellé ou l'ordre d'un réglage affiché » → modifier les sections ci-dessous.
 * DÉPEND DE : react, lucide-react, ../../ts-agent-01/config/settings.defaults.ts
 */
import { RotateCcw, Shield, SlidersHorizontal, Sparkles, Compass, Cpu } from 'lucide-react'
import { type AgentSettings } from '../../ts-agent-01/config/settings.defaults.ts'

interface SettingsPanelProps {
  settings: AgentSettings
  onChange: (next: AgentSettings) => void
  onReset: () => void
  compact?: boolean
}

function ToggleRow({
  label,
  help,
  checked,
  onToggle,
}: {
  label: string
  help: string
  checked: boolean
  onToggle: (next: boolean) => void
}) {
  return (
    <label className="flex min-h-[48px] cursor-pointer items-start justify-between gap-[12px] rounded-xl border border-line bg-surface-2/60 p-[12px]">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-text">{label}</span>
        <span className="block text-xs leading-snug text-muted">{help}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onToggle(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-primary lg:h-4 lg:w-4"
      />
    </label>
  )
}

// [TSA:UI] [TSA:SETTINGS] Panneau complet des réglages modifiables uniquement par l'utilisateur.
export default function SettingsPanel({ settings, onChange, onReset, compact = false }: SettingsPanelProps) {
  const patchTon = <K extends keyof AgentSettings['ton']>(key: K, value: AgentSettings['ton'][K]) =>
    onChange({ ...settings, ton: { ...settings.ton, [key]: value } })

  const patchFiabilite = <K extends keyof AgentSettings['fiabilite']>(
    key: K,
    value: AgentSettings['fiabilite'][K],
  ) => onChange({ ...settings, fiabilite: { ...settings.fiabilite, [key]: value } })

  const patchContraintes = <K extends keyof AgentSettings['contraintesEleve']>(
    key: K,
    value: AgentSettings['contraintesEleve'][K],
  ) => onChange({ ...settings, contraintesEleve: { ...settings.contraintesEleve, [key]: value } })

  const patchPouvoirs = <K extends keyof AgentSettings['pouvoirs']>(
    key: K,
    value: AgentSettings['pouvoirs'][K],
  ) => onChange({ ...settings, pouvoirs: { ...settings.pouvoirs, [key]: value } })

  const patchLimites = <K extends keyof AgentSettings['limites']>(key: K, value: AgentSettings['limites'][K]) =>
    onChange({ ...settings, limites: { ...settings.limites, [key]: value } })

  return (
    <section
      className={`space-y-[16px] rounded-2xl border border-line bg-surface ${compact ? 'p-[12px]' : 'p-[14px] sm:p-[16px]'}`}
      aria-label="Réglages de l'agent TS-Agent 01"
    >
      <div className="flex flex-wrap items-center justify-between gap-[8px] border-b border-line pb-2.5">
        <div className="flex min-w-0 items-center gap-[8px]">
          <SlidersHorizontal size={16} className="shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="font-title text-sm font-bold text-text">Réglages de l’agent</h3>
            <p className="text-xs text-muted">Toi seul peux modifier ces paramètres. L’IA les suit strictement.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="btn btn-ghost btn-sm !min-h-[40px] !px-2.5 text-xs lg:!min-h-[34px]"
        >
          <RotateCcw size={13} aria-hidden="true" /> Réinitialiser
        </button>
      </div>

      {/* 1. Ton & pédagogie */}
      <div className="space-y-2.5">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Sparkles size={12} className="text-primary" aria-hidden="true" /> Ton et pédagogie
        </p>
        <div className="grid gap-[10px] sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-semibold text-text">Langue des réponses</span>
            <select
              value={settings.ton.langue}
              onChange={(e) => patchTon('langue', e.target.value as 'fr' | 'kr')}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="fr">Français</option>
              <option value="kr">Kreyòl ayisyen</option>
            </select>
            <span className="mt-0.5 block text-[11px] text-muted">Langue principale utilisée par TS-Agent 01.</span>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-text">Mode d’aide</span>
            <select
              value={settings.ton.mode}
              onChange={(e) => patchTon('mode', e.target.value as 'tuteur' | 'direct' | 'orientation' | 'revision')}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="orientation">Orientation (pistes & conseils)</option>
              <option value="tuteur">Tuteur (indices avant solution)</option>
              <option value="revision">Révision (entraînement Bac)</option>
              <option value="direct">Direct (réponse factuelle rapide)</option>
            </select>
            <span className="mt-0.5 block text-[11px] text-muted">En mode tuteur, l’agent te guide par étapes.</span>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-text">Niveau de langage</span>
            <select
              value={settings.ton.niveauLangage}
              onChange={(e) => patchTon('niveauLangage', e.target.value as 'simple' | 'normal' | 'soutenu')}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="simple">Simple (très accessible)</option>
              <option value="normal">Normal</option>
              <option value="soutenu">Soutenu (académique)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-text">Longueur des réponses</span>
            <select
              value={settings.ton.longueur}
              onChange={(e) => patchTon('longueur', e.target.value as 'courte' | 'moyenne' | 'detaillee')}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="courte">Courte (idéal petit écran)</option>
              <option value="moyenne">Moyenne</option>
              <option value="detaillee">Détaillée</option>
            </select>
          </label>
        </div>

        <label className="block rounded-xl border border-line bg-surface-2/60 p-[12px] text-xs">
          <div className="flex items-center justify-between gap-[8px]">
            <span className="font-semibold text-text">Indices avant solution (mode tuteur)</span>
            <span className="font-bold text-primary tabular-nums">{settings.ton.nbIndicesAvantSolution}</span>
          </div>
          <input
            type="range"
            min={0}
            max={5}
            step={1}
            value={settings.ton.nbIndicesAvantSolution}
            onChange={(e) => patchTon('nbIndicesAvantSolution', Number(e.target.value))}
            className="mt-1.5 h-7 w-full cursor-pointer accent-primary"
          />
          <span className="block text-[11px] text-muted">0 = explication immédiate ; 1 à 5 = indices progressifs.</span>
        </label>
      </div>

      {/* 2. Fiabilité */}
      <div className="space-y-[10px] border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Shield size={12} className="text-primary" aria-hidden="true" /> Fiabilité et sources
        </p>
        <div className="grid gap-[8px] sm:grid-cols-2">
          <ToggleRow
            label="Exiger des sources"
            help="Bloque toute réponse factuelle sans source vérifiée."
            checked={settings.fiabilite.sourcesObligatoires}
            onToggle={(v) => patchFiabilite('sourcesObligatoires', v)}
          />
          <ToggleRow
            label="Établissements confirmés uniquement"
            help="Filtre EduMaps sur le statut « confirmé » seulement."
            checked={settings.fiabilite.etablissementsVerifiesSeulement}
            onToggle={(v) => patchFiabilite('etablissementsVerifiesSeulement', v)}
          />
        </div>
        <div className="grid gap-[10px] sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-semibold text-text">Si aucune source fiable</span>
            <select
              value={settings.fiabilite.siPasDeSource}
              onChange={(e) => patchFiabilite('siPasDeSource', e.target.value as 'refuser' | 'dire_incertitude')}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="refuser">Refuser de répondre</option>
              <option value="dire_incertitude">Dire l’incertitude clairement</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Score minimum TS-o1 ({settings.fiabilite.scoreMinRecherche})</span>
            <input
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={settings.fiabilite.scoreMinRecherche}
              onChange={(e) => patchFiabilite('scoreMinRecherche', Number(e.target.value) || 0)}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            />
          </label>
        </div>
      </div>

      {/* 3. Contraintes élève */}
      <div className="space-y-2.5 border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Compass size={12} className="text-primary" aria-hidden="true" /> Tes contraintes pratiques (filtres EduMaps)
        </p>
        <div className="grid gap-[10px] sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-semibold text-text">Ville / commune de départ</span>
            <input
              type="text"
              value={settings.contraintesEleve.villeDepart}
              onChange={(e) => patchContraintes('villeDepart', e.target.value)}
              placeholder="Ex. Pétion-Ville, Cap-Haïtien"
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Mode de transport</span>
            <select
              value={settings.contraintesEleve.transport}
              onChange={(e) =>
                patchContraintes('transport', e.target.value as 'marche' | 'moto' | 'tap_tap' | 'voiture')
              }
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            >
              <option value="tap_tap">Tap-tap / transport public</option>
              <option value="marche">À pied</option>
              <option value="moto">Moto-taxi</option>
              <option value="voiture">Voiture</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Distance max (km)</span>
            <input
              type="number"
              min={1}
              max={500}
              value={settings.contraintesEleve.distanceMaxKm ?? ''}
              placeholder="Tout Haïti"
              onChange={(e) =>
                patchContraintes('distanceMaxKm', e.target.value === '' ? null : Number(e.target.value))
              }
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Budget max (HTG)</span>
            <input
              type="number"
              min={0}
              step={500}
              value={settings.contraintesEleve.budgetMax ?? ''}
              placeholder="Aucune limite"
              onChange={(e) => patchContraintes('budgetMax', e.target.value === '' ? null : Number(e.target.value))}
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Durée max (mois)</span>
            <input
              type="number"
              min={1}
              max={120}
              value={settings.contraintesEleve.dureeMaxMois ?? ''}
              placeholder="Toutes durées"
              onChange={(e) =>
                patchContraintes('dureeMaxMois', e.target.value === '' ? null : Number(e.target.value))
              }
              className="input mt-1 !min-h-[44px] !py-1.5 text-base lg:!min-h-[38px] lg:text-sm"
            />
          </label>
          <div className="flex items-end">
            <ToggleRow
              label="Bourses / public en priorité"
              help="Filtre sur les options publiques ou boursières."
              checked={settings.contraintesEleve.boursesSeulement}
              onToggle={(v) => patchContraintes('boursesSeulement', v)}
            />
          </div>
        </div>
      </div>

      {/* 4. Pouvoirs & Limites */}
      <div className="space-y-2.5 border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Cpu size={12} className="text-primary" aria-hidden="true" /> Pouvoirs d’interface et limites
        </p>
        <div className="grid gap-[8px] sm:grid-cols-3">
          <ToggleRow
            label="Piloter EduMaps"
            help="Filtrer et zoomer la carte."
            checked={settings.pouvoirs.peutModifierCarte}
            onToggle={(v) => patchPouvoirs('peutModifierCarte', v)}
          />
          <ToggleRow
            label="Modifier mon profil"
            help="Proposer des mises à jour."
            checked={settings.pouvoirs.peutModifierProfil}
            onToggle={(v) => patchPouvoirs('peutModifierProfil', v)}
          />
          <ToggleRow
            label="Confirmer avant action"
            help="Demande ton accord avant d'agir."
            checked={settings.pouvoirs.confirmerAvantAction}
            onToggle={(v) => patchPouvoirs('confirmerAvantAction', v)}
          />
        </div>
        <div className="grid gap-[8px] sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-semibold text-text">Modèle IA</span>
            <select
              value={settings.limites.modele}
              onChange={(e) => patchLimites('modele', e.target.value)}
              className="input mt-1 !min-h-[44px] !py-1 text-base lg:!min-h-[36px] lg:text-xs"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (général)</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash-Lite (rapide)</option>
              <option value="local-llm">Modèle local (Ollama / llama.cpp)</option>
              <option value="auto">Auto (selon le mode)</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Messages / session</span>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.limites.messagesMaxParSession}
              onChange={(e) => patchLimites('messagesMaxParSession', Number(e.target.value) || 30)}
              className="input mt-1 !min-h-[44px] !py-1 text-base lg:!min-h-[36px] lg:text-xs"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Tokens max / réponse</span>
            <input
              type="number"
              min={150}
              max={4096}
              step={50}
              value={settings.limites.tokensMaxReponse}
              onChange={(e) => patchLimites('tokensMaxReponse', Number(e.target.value) || 900)}
              className="input mt-1 !min-h-[44px] !py-1 text-base lg:!min-h-[36px] lg:text-xs"
            />
          </label>
          <label className="block text-xs">
            <span className="font-semibold text-text">Résultats EduMaps max</span>
            <input
              type="number"
              min={1}
              max={25}
              value={settings.limites.maxResultatsEdumaps}
              onChange={(e) => patchLimites('maxResultatsEdumaps', Number(e.target.value) || 10)}
              className="input mt-1 !min-h-[44px] !py-1 text-base lg:!min-h-[36px] lg:text-xs"
            />
          </label>
        </div>
      </div>
    </section>
  )
}
