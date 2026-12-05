/**
 * [TSA:FICHIER] settings.schema.ts
 * RÔLE      : Valide les réglages de TS-Agent 01 avec Zod et fournit resolveSettings().
 * MODIFIER SI : « je veux ajouter un réglage ou changer ses bornes autorisées » → éditer les schémas et limites ci-dessous.
 * DÉPEND DE : zod, ./settings.defaults.ts
 */
import { z } from 'zod'
import { type AgentSettings, DEFAULT_SETTINGS, cloneDefaultSettings } from './settings.defaults.ts'

// [TSA:EDIT-HERE] Bornes numériques strictes appliquées aux réglages côté serveur et client.
export const SETTINGS_BOUNDS = {
  nbIndicesMin: 0,
  nbIndicesMax: 5,
  scoreMinFloor: 0,
  scoreMinCeil: 20,
  budgetMin: 0,
  budgetMaxCeil: 2_000_000,
  distanceMinKm: 1,
  distanceMaxCeilKm: 500,
  dureeMinMois: 1,
  dureeMaxCeilMois: 120,
  messagesMin: 1,
  messagesMax: 100,
  tokensMin: 150,
  tokensMax: 4096,
  maxPassagesMin: 1,
  maxPassagesMax: 10,
  maxCharsPassageMin: 120,
  maxCharsPassageMax: 1500,
  maxHistoryMin: 0,
  maxHistoryMax: 20,
  maxEdumapsMin: 1,
  maxEdumapsMax: 25,
} as const

// [TSA:SETTINGS] Schéma Zod strict de la section ton.
export const TonSettingsSchema = z.object({
  langue: z.enum(['fr', 'kr']),
  niveauLangage: z.enum(['simple', 'normal', 'soutenu']),
  mode: z.enum(['tuteur', 'direct', 'orientation', 'revision']),
  longueur: z.enum(['courte', 'moyenne', 'detaillee']),
  nbIndicesAvantSolution: z.number().int().min(SETTINGS_BOUNDS.nbIndicesMin).max(SETTINGS_BOUNDS.nbIndicesMax),
})

// [TSA:SETTINGS] Schéma Zod strict de la section fiabilité.
export const FiabiliteSettingsSchema = z.object({
  sourcesObligatoires: z.boolean(),
  scoreMinRecherche: z.number().min(SETTINGS_BOUNDS.scoreMinFloor).max(SETTINGS_BOUNDS.scoreMinCeil),
  siPasDeSource: z.enum(['refuser', 'dire_incertitude']),
  etablissementsVerifiesSeulement: z.boolean(),
})

// [TSA:SETTINGS] Schéma Zod strict des contraintes de l'élève.
export const ContraintesEleveSchema = z.object({
  budgetMax: z.number().min(SETTINGS_BOUNDS.budgetMin).max(SETTINGS_BOUNDS.budgetMaxCeil).nullable(),
  distanceMaxKm: z.number().min(SETTINGS_BOUNDS.distanceMinKm).max(SETTINGS_BOUNDS.distanceMaxCeilKm).nullable(),
  villeDepart: z.string().trim().max(80),
  transport: z.enum(['marche', 'moto', 'tap_tap', 'voiture']),
  boursesSeulement: z.boolean(),
  dureeMaxMois: z.number().int().min(SETTINGS_BOUNDS.dureeMinMois).max(SETTINGS_BOUNDS.dureeMaxCeilMois).nullable(),
})

// [TSA:SETTINGS] Schéma Zod strict des pouvoirs accordés sur l'interface.
export const PouvoirsSettingsSchema = z.object({
  peutModifierCarte: z.boolean(),
  peutModifierProfil: z.boolean(),
  confirmerAvantAction: z.boolean(),
})

// [TSA:SETTINGS] Schéma Zod strict des limites de sobriété et de coût.
export const LimitesSettingsSchema = z.object({
  messagesMaxParSession: z.number().int().min(SETTINGS_BOUNDS.messagesMin).max(SETTINGS_BOUNDS.messagesMax),
  tokensMaxReponse: z.number().int().min(SETTINGS_BOUNDS.tokensMin).max(SETTINGS_BOUNDS.tokensMax),
  modele: z.enum(['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'local-llm', 'auto']),
  maxPassages: z.number().int().min(SETTINGS_BOUNDS.maxPassagesMin).max(SETTINGS_BOUNDS.maxPassagesMax),
  maxCaracteresPassage: z
    .number()
    .int()
    .min(SETTINGS_BOUNDS.maxCharsPassageMin)
    .max(SETTINGS_BOUNDS.maxCharsPassageMax),
  maxMessagesHistorique: z.number().int().min(SETTINGS_BOUNDS.maxHistoryMin).max(SETTINGS_BOUNDS.maxHistoryMax),
  maxResultatsEdumaps: z.number().int().min(SETTINGS_BOUNDS.maxEdumapsMin).max(SETTINGS_BOUNDS.maxEdumapsMax),
})

// [TSA:SETTINGS] Schéma racine complet des réglages de TS-Agent 01.
export const AgentSettingsSchema = z.object({
  ton: TonSettingsSchema,
  fiabilite: FiabiliteSettingsSchema,
  contraintesEleve: ContraintesEleveSchema,
  pouvoirs: PouvoirsSettingsSchema,
  limites: LimitesSettingsSchema,
})

// Valide un champ individuellement et revient à sa valeur par défaut s'il est hors limites ou mal typé.
function safePick<T>(schema: z.ZodType<T>, candidate: unknown, fallback: T): T {
  const parsed = schema.safeParse(candidate)
  return parsed.success ? parsed.data : fallback
}

// [TSA:SETTINGS] [TSA:GUARD] Complète les réglages manquants avec les valeurs par défaut et rejette toute valeur hors limites.
export function resolveSettings(input?: unknown): AgentSettings {
  const defaults = cloneDefaultSettings()
  if (!input || typeof input !== 'object') {
    return defaults
  }

  const raw = input as Record<string, unknown>
  const rawTon = (raw.ton && typeof raw.ton === 'object' ? raw.ton : {}) as Record<string, unknown>
  const rawFiab = (raw.fiabilite && typeof raw.fiabilite === 'object' ? raw.fiabilite : {}) as Record<string, unknown>
  const rawContraintes = (
    raw.contraintesEleve && typeof raw.contraintesEleve === 'object' ? raw.contraintesEleve : {}
  ) as Record<string, unknown>
  const rawPouvoirs = (raw.pouvoirs && typeof raw.pouvoirs === 'object' ? raw.pouvoirs : {}) as Record<string, unknown>
  const rawLimites = (raw.limites && typeof raw.limites === 'object' ? raw.limites : {}) as Record<string, unknown>

  const resolved: AgentSettings = {
    ton: {
      langue: safePick(TonSettingsSchema.shape.langue, rawTon.langue, defaults.ton.langue),
      niveauLangage: safePick(TonSettingsSchema.shape.niveauLangage, rawTon.niveauLangage, defaults.ton.niveauLangage),
      mode: safePick(TonSettingsSchema.shape.mode, rawTon.mode, defaults.ton.mode),
      longueur: safePick(TonSettingsSchema.shape.longueur, rawTon.longueur, defaults.ton.longueur),
      nbIndicesAvantSolution: safePick(
        TonSettingsSchema.shape.nbIndicesAvantSolution,
        rawTon.nbIndicesAvantSolution,
        defaults.ton.nbIndicesAvantSolution,
      ),
    },
    fiabilite: {
      sourcesObligatoires: safePick(
        FiabiliteSettingsSchema.shape.sourcesObligatoires,
        rawFiab.sourcesObligatoires,
        defaults.fiabilite.sourcesObligatoires,
      ),
      scoreMinRecherche: safePick(
        FiabiliteSettingsSchema.shape.scoreMinRecherche,
        rawFiab.scoreMinRecherche,
        defaults.fiabilite.scoreMinRecherche,
      ),
      siPasDeSource: safePick(
        FiabiliteSettingsSchema.shape.siPasDeSource,
        rawFiab.siPasDeSource,
        defaults.fiabilite.siPasDeSource,
      ),
      etablissementsVerifiesSeulement: safePick(
        FiabiliteSettingsSchema.shape.etablissementsVerifiesSeulement,
        rawFiab.etablissementsVerifiesSeulement,
        defaults.fiabilite.etablissementsVerifiesSeulement,
      ),
    },
    contraintesEleve: {
      budgetMax: safePick(
        ContraintesEleveSchema.shape.budgetMax,
        rawContraintes.budgetMax,
        defaults.contraintesEleve.budgetMax,
      ),
      distanceMaxKm: safePick(
        ContraintesEleveSchema.shape.distanceMaxKm,
        rawContraintes.distanceMaxKm,
        defaults.contraintesEleve.distanceMaxKm,
      ),
      villeDepart:
        safePick(
          ContraintesEleveSchema.shape.villeDepart,
          rawContraintes.villeDepart,
          defaults.contraintesEleve.villeDepart,
        ) || DEFAULT_SETTINGS.contraintesEleve.villeDepart,
      transport: safePick(
        ContraintesEleveSchema.shape.transport,
        rawContraintes.transport,
        defaults.contraintesEleve.transport,
      ),
      boursesSeulement: safePick(
        ContraintesEleveSchema.shape.boursesSeulement,
        rawContraintes.boursesSeulement,
        defaults.contraintesEleve.boursesSeulement,
      ),
      dureeMaxMois: safePick(
        ContraintesEleveSchema.shape.dureeMaxMois,
        rawContraintes.dureeMaxMois,
        defaults.contraintesEleve.dureeMaxMois,
      ),
    },
    pouvoirs: {
      peutModifierCarte: safePick(
        PouvoirsSettingsSchema.shape.peutModifierCarte,
        rawPouvoirs.peutModifierCarte,
        defaults.pouvoirs.peutModifierCarte,
      ),
      peutModifierProfil: safePick(
        PouvoirsSettingsSchema.shape.peutModifierProfil,
        rawPouvoirs.peutModifierProfil,
        defaults.pouvoirs.peutModifierProfil,
      ),
      confirmerAvantAction: safePick(
        PouvoirsSettingsSchema.shape.confirmerAvantAction,
        rawPouvoirs.confirmerAvantAction,
        defaults.pouvoirs.confirmerAvantAction,
      ),
    },
    limites: {
      messagesMaxParSession: safePick(
        LimitesSettingsSchema.shape.messagesMaxParSession,
        rawLimites.messagesMaxParSession,
        defaults.limites.messagesMaxParSession,
      ),
      tokensMaxReponse: safePick(
        LimitesSettingsSchema.shape.tokensMaxReponse,
        rawLimites.tokensMaxReponse,
        defaults.limites.tokensMaxReponse,
      ),
      modele: safePick(LimitesSettingsSchema.shape.modele, rawLimites.modele, defaults.limites.modele),
      maxPassages: safePick(
        LimitesSettingsSchema.shape.maxPassages,
        rawLimites.maxPassages,
        defaults.limites.maxPassages,
      ),
      maxCaracteresPassage: safePick(
        LimitesSettingsSchema.shape.maxCaracteresPassage,
        rawLimites.maxCaracteresPassage,
        defaults.limites.maxCaracteresPassage,
      ),
      maxMessagesHistorique: safePick(
        LimitesSettingsSchema.shape.maxMessagesHistorique,
        rawLimites.maxMessagesHistorique,
        defaults.limites.maxMessagesHistorique,
      ),
      maxResultatsEdumaps: safePick(
        LimitesSettingsSchema.shape.maxResultatsEdumaps,
        rawLimites.maxResultatsEdumaps,
        defaults.limites.maxResultatsEdumaps,
      ),
    },
  }

  return AgentSettingsSchema.parse(resolved)
}
