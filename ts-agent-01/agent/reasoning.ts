/**
 * [TSA:FICHIER] reasoning.ts
 * RÔLE      : Moteur de raisonnement structuré de TS-Agent 01 : Compréhension (NLU + mémoire multi-tours) -> Planification -> Sélection d'outils -> Vérification -> Résumé transparent.
 * MODIFIER SI : « je veux ajuster la mémoire conversationnelle temporaire ou la planification multi-critères » → éditer les couches ci-dessous.
 * DÉPEND DE : ../config/settings.defaults.ts, ../language/creoleNlu.ts, ../brain/knowledgeGraph.ts
 */
import { type AgentSettings } from '../config/settings.defaults.ts'
import { expandQueryWithKnowledgeGraph, type KnowledgeGraphExpansion } from '../brain/knowledgeGraph.ts'
import {
  detectLanguageWithContext,
  type LanguageAnalysis,
  normalizeCreoleInput,
  type NormalizedCreoleResult,
} from '../language/creoleNlu.ts'
import type { PromptPageContext, SanitizedStudentProfile } from './prompt.ts'

export interface HistoryTurnInput {
  role: 'user' | 'assistant' | 'model'
  content: string
}

export interface SessionContextState {
  domaine: string | null
  objectif: string | null
  niveau: string | null
  localisation: string | null
  mentionedCities: string[]
  departement: string | null
  lowBudget: boolean
  boursesExplicit: boolean
  wantsShortPath: boolean
  wantsZoneProximity: boolean
  wantsCompare: boolean
  turnsAnalyzed: number
  carriedOverFromHistory: boolean
}

export type ReasoningIntent =
  | 'salutation'
  | 'calcul_logique'
  | 'navigation_site'
  | 'comparaison_etablissements'
  | 'orientation_etablissements'
  | 'revision_cours'
  | 'systeme_educatif'
  | 'multi_criteres'

export interface ReasoningPlan {
  intention: ReasoningIntent
  complexite: 'simple' | 'moderee' | 'multi_criteres'
  outilsCibles: string[]
  etapesPlan: string[]
  informationsManquantes: string[]
  reconstructedQuery: string
}

export interface ReasoningSummary {
  langueDetectee: LanguageAnalysis['primary']
  langueReponse: 'fr' | 'kr'
  langueMixte: boolean
  intention: ReasoningIntent
  complexite: ReasoningPlan['complexite']
  etapesPlan: string[]
  noeudsGraphe: string[]
  contexteSession: {
    domaine: string | null
    niveau: string | null
    localisation: string | null
    departement: string | null
    contraintes: string[]
    heriteDeHistorique: boolean
  }
  verifications: string[]
}

export interface UnderstandingResult {
  rawMessage: string
  language: LanguageAnalysis
  nlu: NormalizedCreoleResult
  kg: KnowledgeGraphExpansion
  session: SessionContextState
  plan: ReasoningPlan
}

function isPurelyNeutralShortTurn(nlu: NormalizedCreoleResult, lang: LanguageAnalysis): boolean {
  const words = nlu.asciiLower.split(/\s+/).filter(Boolean)
  if (words.length > 5) return false
  if (lang.frenchScore >= 1.4 || lang.englishScore >= 1.4 || lang.kreyolScore >= 1.4) return false
  return true
}

function isShortRefinementTurn(nlu: NormalizedCreoleResult): boolean {
  const words = nlu.asciiLower.split(/\s+/).filter(Boolean)
  const hasExplicitAction = nlu.constraints.wantsSiteOpen || nlu.constraints.wantsGreetingOnly
  if (hasExplicitAction) return false
  const hasAnySlot =
    Boolean(nlu.detectedCity) ||
    Boolean(nlu.detectedDepartment) ||
    Boolean(nlu.detectedLevel) ||
    nlu.domainKeywords.length > 0 ||
    nlu.constraints.lowBudget ||
    nlu.constraints.wantsShortPath ||
    nlu.constraints.wantsCompare ||
    /^(oui|ouais|wi|ok|d\s*accord|et|ak|nan|pou)\b/.test(nlu.asciiLower)
  return words.length <= 16 && hasAnySlot
}

// [TSA:MEMORY] Construit une mémoire conversationnelle temporaire à partir de l'historique récent (jamais écrite dans le profil persistant).
export function extractSessionContext(
  history: HistoryTurnInput[] = [],
  currentMessage: string,
  profile?: SanitizedStudentProfile | null,
): { session: SessionContextState; inheritedLanguage: 'fr' | 'kr' | null } {
  const userTurns = (history || [])
    .filter((m) => m.role === 'user' && String(m.content || '').trim().length > 0)
    .slice(-8)

  const state: SessionContextState = {
    domaine: null,
    objectif: null,
    niveau: profile?.level ? String(profile.level).toUpperCase() : null,
    localisation: profile?.commune || null,
    mentionedCities: [],
    departement: profile?.department || null,
    lowBudget: false,
    boursesExplicit: false,
    wantsShortPath: false,
    wantsZoneProximity: false,
    wantsCompare: false,
    turnsAnalyzed: userTurns.length + 1,
    carriedOverFromHistory: false,
  }

  let lastDetectedUserLang: 'fr' | 'kr' | null = null

  for (const turn of userTurns) {
    const lang = detectLanguageWithContext(turn.content, 'fr')
    if (lang.kreyolScore >= 1.4 || lang.responseLanguage === 'kr') {
      lastDetectedUserLang = 'kr'
    } else if (lang.frenchScore >= 1.4) {
      lastDetectedUserLang = 'fr'
    }

    const nlu = normalizeCreoleInput(turn.content)
    if (nlu.constraints.wantsGreetingOnly || nlu.constraints.wantsSiteOpen) continue

    if (nlu.domainKeywords.length > 0) {
      state.domaine = nlu.domainKeywords.slice(0, 4).join(' ')
    }
    if (nlu.detectedLevel) {
      state.niveau = nlu.detectedLevel
    }
    if (nlu.mentionedCities.length > 0) {
      state.mentionedCities = nlu.mentionedCities
      state.localisation = nlu.mentionedCities[0]
    }
    if (nlu.detectedDepartment) {
      state.departement = nlu.detectedDepartment
    }
    if (nlu.constraints.lowBudget) state.lowBudget = true
    if (nlu.constraints.boursesExplicit) state.boursesExplicit = true
    if (nlu.constraints.wantsShortPath) state.wantsShortPath = true
    if (nlu.constraints.wantsZoneProximity) state.wantsZoneProximity = true
    if (nlu.constraints.wantsCompare) state.wantsCompare = true
  }

  const currentLang = detectLanguageWithContext(currentMessage, 'fr')
  const currentNlu = normalizeCreoleInput(currentMessage)

  const hadPriorContext = Boolean(
    state.domaine || state.localisation || state.departement || state.niveau || state.lowBudget || state.wantsShortPath,
  )

  const looksFollowUp = isShortRefinementTurn(currentNlu) || currentNlu.domainKeywords.length === 0

  if (currentNlu.domainKeywords.length > 0) {
    if (looksFollowUp && state.domaine && currentNlu.constraints.wantsCompare) {
      state.domaine = [...new Set([...state.domaine.split(/\s+/), ...currentNlu.domainKeywords])].slice(0, 5).join(' ')
      state.carriedOverFromHistory = true
    } else {
      state.domaine = currentNlu.domainKeywords.slice(0, 4).join(' ')
    }
  } else if (hadPriorContext && looksFollowUp && state.domaine) {
    state.carriedOverFromHistory = true
  }

  if (currentNlu.detectedLevel) {
    if (state.domaine && currentNlu.domainKeywords.length === 0) state.carriedOverFromHistory = true
    state.niveau = currentNlu.detectedLevel
  }
  if (currentNlu.mentionedCities.length > 0) {
    if (state.domaine || state.wantsShortPath || state.lowBudget) state.carriedOverFromHistory = true
    state.mentionedCities = currentNlu.mentionedCities
    state.localisation = currentNlu.mentionedCities[0]
  }
  if (currentNlu.detectedDepartment) {
    if (state.domaine || state.wantsShortPath || state.lowBudget) state.carriedOverFromHistory = true
    state.departement = currentNlu.detectedDepartment
  }
  if (currentNlu.constraints.lowBudget) {
    if (state.domaine || state.localisation) state.carriedOverFromHistory = true
    state.lowBudget = true
  }
  if (currentNlu.constraints.boursesExplicit) state.boursesExplicit = true
  if (currentNlu.constraints.wantsShortPath) state.wantsShortPath = true
  if (currentNlu.constraints.wantsZoneProximity) state.wantsZoneProximity = true
  if (currentNlu.constraints.wantsCompare) state.wantsCompare = true

  if (state.wantsCompare) state.objectif = 'comparaison'
  else if (state.wantsShortPath) state.objectif = 'formation_courte'
  else if (state.boursesExplicit || state.lowBudget) state.objectif = 'bourse_et_cout'
  else if (currentNlu.constraints.wantsStudyHelp) state.objectif = 'revision_cours'
  else if (state.domaine || state.localisation || state.departement) state.objectif = 'orientation'

  const inheritedLanguage = isPurelyNeutralShortTurn(currentNlu, currentLang) ? lastDetectedUserLang : null

  return { session: state, inheritedLanguage }
}

// [TSA:REASONING] Analyse complète : Compréhension -> Graphe -> Planification structurée.
export function understandAndPlanRequest(input: {
  message: string
  history?: HistoryTurnInput[]
  settings: AgentSettings
  profile?: SanitizedStudentProfile | null
  pageContext?: PromptPageContext
  isMathOrLogic?: boolean
}): UnderstandingResult {
  const rawMessage = String(input.message || '').trim()
  const baseLang = detectLanguageWithContext(rawMessage, input.settings.ton.langue)
  const { session, inheritedLanguage } = extractSessionContext(input.history, rawMessage, input.profile)

  const responseLanguage: 'fr' | 'kr' =
    baseLang.primary === 'kr' || baseLang.responseLanguage === 'kr'
      ? 'kr'
      : inheritedLanguage === 'kr'
        ? 'kr'
        : input.settings.ton.langue === 'kr' && baseLang.frenchScore < 1.5
          ? 'kr'
          : baseLang.responseLanguage

  const language: LanguageAnalysis = {
    ...baseLang,
    responseLanguage,
  }

  const nlu = normalizeCreoleInput(rawMessage)
  const kg = expandQueryWithKnowledgeGraph(nlu)

  // Requête enrichie lorsque le tour actuel complète un tour précédent (ex. "Pétion-Ville." après "Mwen vle etidye enfòmatik.").
  const extraContextPieces: string[] = []
  if (session.carriedOverFromHistory) {
    if (session.domaine && nlu.domainKeywords.length === 0) extraContextPieces.push(session.domaine)
    if (session.wantsShortPath && !nlu.constraints.wantsShortPath) extraContextPieces.push('formation courte INFP')
    if (session.lowBudget && !nlu.constraints.lowBudget) extraContextPieces.push('petit budget public bourse')
    if (session.localisation && nlu.mentionedCities.length === 0) extraContextPieces.push(session.localisation)
    if (session.departement && !nlu.detectedDepartment) extraContextPieces.push(session.departement)
    if (session.niveau && !nlu.detectedLevel) extraContextPieces.push(session.niveau)
  }

  const reconstructedQuery =
    extraContextPieces.length > 0 ? `${rawMessage} ${extraContextPieces.join(' ')}`.trim() : rawMessage

  // Planification d'intention et d'outils
  let intention: ReasoningIntent = 'orientation_etablissements'
  const outilsCibles: string[] = []
  const etapesPlan: string[] = []
  const informationsManquantes: string[] = []

  if (nlu.constraints.wantsGreetingOnly && !session.carriedOverFromHistory) {
    intention = 'salutation'
    etapesPlan.push('Accueillir chaleureusement l’élève et proposer une piste concrète')
  } else if (nlu.constraints.wantsSiteOpen) {
    intention = 'navigation_site'
    outilsCibles.push('search_site', 'ui_action')
    etapesPlan.push('Identifier la page ou ressource TeknoSpace visée')
    etapesPlan.push('Déclencher une action sécurisée de navigation ou visionneuse')
  } else if (input.isMathOrLogic && !nlu.constraints.wantsSiteOpen) {
    intention = 'calcul_logique'
    outilsCibles.push('solve_math_logic')
    etapesPlan.push('Extraire les valeurs et contraintes mathématiques ou logiques')
    etapesPlan.push('Calculer le résultat déterministe et formater les étapes pédagogiques')
  } else if (
    session.wantsCompare &&
    (nlu.mentionedCities.length >= 2 ||
      /\b(esih|quisqueya|uniq|undh|unitech|inuka|unifa|ueh|canado|ecole|inivesite|universite|lekol)\b/i.test(
        nlu.asciiLower,
      ))
  ) {
    intention = 'comparaison_etablissements'
    outilsCibles.push('query_edumaps', 'compare_edumaps')
    etapesPlan.push('Identifier les critères et établissements à comparer dans EduMaps')
    etapesPlan.push('Comparer localisation, programmes, frais et statut de vérification')
  } else {
    const multiCriteresCount = [
      Boolean(session.domaine),
      Boolean(session.localisation || session.departement),
      Boolean(session.niveau),
      session.lowBudget || session.boursesExplicit,
      session.wantsShortPath,
      nlu.constraints.wantsStudyHelp,
    ].filter(Boolean).length

    if (nlu.constraints.wantsStudyHelp && !session.localisation && !session.departement) {
      intention = 'revision_cours'
      outilsCibles.push('search_brain')
      etapesPlan.push('Rechercher la notion et les formules officielles dans TS-o1')
      etapesPlan.push('Restituer selon le mode actif (tuteur progressif ou révision)')
    } else if (multiCriteresCount >= 3 || kg.matchedNodes.length >= 2) {
      intention = 'multi_criteres'
      outilsCibles.push('search_brain', 'search_site', 'query_edumaps')
      etapesPlan.push('Décomposer les critères : niveau, domaine, territoire et contraintes')
      etapesPlan.push('Croiser repères MENFP/TS-o1, fiches séries et établissements EduMaps')
      etapesPlan.push('Vérifier distances à vol d’oiseau et statuts avant rédaction')
    } else if (session.localisation || session.departement || session.domaine) {
      intention = 'orientation_etablissements'
      outilsCibles.push('query_edumaps', 'search_brain')
      etapesPlan.push('Normaliser la zone géographique et le domaine recherché')
      etapesPlan.push('Filtrer les établissements réels et repères TS-o1 associés')
    } else {
      intention = 'systeme_educatif'
      outilsCibles.push('search_brain', 'search_site')
      etapesPlan.push('Consulter le référentiel MENFP/INFP/UEH dans TS-o1 et le catalogue')
    }
  }

  if (!session.localisation && !session.departement && intention === 'orientation_etablissements') {
    informationsManquantes.push('commune ou département non précisé (repère par défaut : Port-au-Prince)')
  }

  const complexite: ReasoningPlan['complexite'] =
    intention === 'multi_criteres' || intention === 'comparaison_etablissements'
      ? 'multi_criteres'
      : outilsCibles.length >= 2
        ? 'moderee'
        : 'simple'

  return {
    rawMessage,
    language,
    nlu,
    kg,
    session,
    plan: {
      intention,
      complexite,
      outilsCibles: [...new Set(outilsCibles)],
      etapesPlan,
      informationsManquantes,
      reconstructedQuery,
    },
  }
}

// [TSA:GUARD] Couche de vérification finale avant exposition de la réponse et du résumé de raisonnement.
export function buildVerifiedReasoningSummary(params: {
  understanding: UnderstandingResult
  sourcesCount: number
  edumapsCount: number
  brainCount: number
  refus: boolean
  hasUnknownTuition?: boolean
}): ReasoningSummary {
  const { understanding, sourcesCount, edumapsCount, brainCount, refus, hasUnknownTuition } = params
  const verifications: string[] = []

  if (refus) {
    verifications.push('Aucune donnée fiable suffisante : garde-fou anti-invention activé')
  } else {
    if (brainCount > 0) verifications.push(`${brainCount} passage(s) vérifié(s) dans TS-o1`)
    if (edumapsCount > 0) {
      verifications.push(`${edumapsCount} établissement(s) EduMaps filtré(s) (distance Haversine à vol d’oiseau)`)
    }
    if (hasUnknownTuition) {
      verifications.push('Champs incomplets (frais/téléphone) signalés comme « à confirmer »')
    }
    if (sourcesCount === 0 && understanding.plan.intention === 'calcul_logique') {
      verifications.push('Calcul/logique résolu de façon déterministe (sans source documentaire requise)')
    } else if (sourcesCount === 0 && understanding.plan.intention === 'salutation') {
      verifications.push('Échange conversationnel simple')
    }
  }

  const contraintes: string[] = []
  if (understanding.session.lowBudget) contraintes.push('budget limité')
  if (understanding.session.boursesExplicit) contraintes.push('bourses/public')
  if (understanding.session.wantsShortPath) contraintes.push('formation courte/sans université')
  if (understanding.session.wantsZoneProximity) contraintes.push('proximité de zone')

  return {
    langueDetectee: understanding.language.primary,
    langueReponse: understanding.language.responseLanguage,
    langueMixte: understanding.language.isMixed,
    intention: understanding.plan.intention,
    complexite: understanding.plan.complexite,
    etapesPlan: understanding.plan.etapesPlan,
    noeudsGraphe: understanding.kg.matchedNodes.map((n) => n.label),
    contexteSession: {
      domaine: understanding.session.domaine,
      niveau: understanding.session.niveau,
      localisation: understanding.session.localisation,
      departement: understanding.session.departement,
      contraintes,
      heriteDeHistorique: understanding.session.carriedOverFromHistory,
    },
    verifications,
  }
}
