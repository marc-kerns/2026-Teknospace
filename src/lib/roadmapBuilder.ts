/* ==========================================================================
   roadmapBuilder.ts — Moteur de planification académique (Roadmap).
   --------------------------------------------------------------------------
   Construit un parcours d'études PERSONNALISÉ et DÉTAILLÉ à partir du profil
   (situation, intérêts, objectifs, localisation), de la carrière visée et de
   la base de connaissances éditoriale par domaine (pathways.js).

   Règles de fiabilité :
   • Aucun diplôme, programme, établissement ni durée officielle n'est inventé.
   • Les étapes proviennent de la base éditoriale (niveaux, durées INDICATIVES).
   • Les établissements proviennent d'EduMaps (base locale réelle).
   • Les perspectives internationales décrivent des voies générales connues,
     marquées « à vérifier » auprès des sources officielles.
   Déterministe : mêmes entrées → mêmes sorties (testable).
   ========================================================================== */

import { buildOrientation, DOMAIN_SEARCH_QUERIES, type DomainLike } from './orientation.ts'
import { normalizeText, type MatchableEstablishment } from './establishmentMatching.ts'
import { pathwayForDomain, type InternationalOption } from '../data/pathways.ts'

export interface RoadmapBuilderProfile {
  situation?: string
  interests?: string[]
  goals?: string[]
  commune?: string
  department?: string
}

export interface RoadmapBuilderCareer {
  id?: string
  title?: string
  domainId?: string
  studies?: string
  skills?: string[]
  sectors?: string[]
}

export type RoadmapStepKind = 'etudes' | 'formation' | 'diplome' | 'competences' | 'etape' | 'objectif'
export type RoadmapStepStatus = 'todo' | 'in_progress' | 'done' | 'review'
export type RoadmapSource = 'general' | 'verified'

export interface RoadmapStep {
  id: string
  title: string
  level: string
  duration: string
  kind: RoadmapStepKind
  description: string
  skills: string[]
  milestones: string[]
  prerequisites: string[]
  outcome: string
  reason: string
  status: RoadmapStepStatus
  source: RoadmapSource
}

export interface RoadmapEstablishment {
  id: string
  name: string
  commune: string
  department: string
  category: string
  matchedPrograms: string[]
}

export interface RoadmapProposal {
  status: 'proposed'
  objective: string
  careerId: string | null
  situation: string
  domainId: string | null
  domainIds: string[]
  targetLevel: string
  totalDuration: string
  steps: RoadmapStep[]
  establishments: RoadmapEstablishment[]
  international: InternationalOption[]
  resourcesQuery: string
  disclaimer: string
  generatedAt: string
}

/* --- Libellés (français) par situation --- */
export const SITUATION_LABELS: Record<string, string> = {
  ns3: 'NS3 (Nouveau Secondaire 3)',
  ns4: 'NS4 (Nouveau Secondaire 4)',
  fini_secondaire: 'Secondaire terminé',
  universite: 'Étudiant à l’université',
  diplome: 'Diplômé',
  apprentissage: 'En apprentissage / perfectionnement',
}

/* --- Nombre d'étapes déjà accomplies selon la situation --- */
export function completedStageCount(situation: string, totalStages: number): number {
  switch (situation) {
    case 'ns3':
    case 'ns4':
      return 0
    case 'fini_secondaire':
      return 1 // le secondaire est terminé
    case 'universite':
      return 2 // secondaire + admission/entrée déjà faits
    case 'diplome':
      return Math.max(0, totalStages - 2) // il ne reste que spécialisation + carrière
    case 'apprentissage':
    default:
      return 0
  }
}

/* --- Correspondance des établissements EduMaps au domaine visé (aucune invention). --- */
export function matchEstablishmentsForDomain(
  establishments: MatchableEstablishment[],
  domain: DomainLike | null | undefined,
  limit = 4,
): RoadmapEstablishment[] {
  if (!domain) return []
  const keywords = (domain.keywords || []).map(normalizeText)
  const matches: RoadmapEstablishment[] = []
  for (const est of establishments) {
    if (matches.length >= limit) break
    const haystack = normalizeText(
      [est.name, est.summary, est.category, ...(est.categories || []), ...(est.programs || [])].filter(Boolean).join(' '),
    )
    const matchedKeywords = keywords.filter((kw) => kw && haystack.includes(kw))
    if (matchedKeywords.length === 0) continue
    const matchedPrograms = (est.programs || []).filter((p) => matchedKeywords.some((kw) => normalizeText(p).includes(kw)))
    matches.push({
      id: String(est.id || est.name || ''),
      name: String(est.name || ''),
      commune: String(est.commune || ''),
      department: String(est.department || ''),
      category: String(est.category || ''),
      matchedPrograms: matchedPrograms.slice(0, 2),
    })
  }
  return matches
}

/* --- Construction d'un parcours détaillé à partir du profil + carrière + domaine. --- */
export function buildStudyPath(
  profile: RoadmapBuilderProfile | null | undefined,
  career: RoadmapBuilderCareer | null | undefined,
  domains: DomainLike[],
  establishments: MatchableEstablishment[],
): RoadmapProposal {
  const situation = profile?.situation || 'fini_secondaire'
  const orientation = buildOrientation(profile || {}, domains)
  const mainDomain = orientation.mainDomain

  // Domaine ciblé : celui de la carrière si connu, sinon le domaine prioritaire du profil.
  const domain = career?.domainId
    ? domains.find((d) => d.id === career.domainId) || mainDomain
    : mainDomain
  const domainId = domain?.id || null
  const careerTitle = career?.title || null

  const pathway = domainId ? pathwayForDomain(domainId) : null

  // Étapes détaillées depuis la base de connaissances, ou repli générique.
  const rawStages = pathway
    ? pathway.stages
    : fallbackStages(careerTitle)

  const completed = completedStageCount(situation, rawStages.length)
  const steps: RoadmapStep[] = rawStages.map((stage, idx) => {
    const status: RoadmapStepStatus = idx < completed ? 'done' : idx === completed ? 'in_progress' : 'todo'
    const isFinal = idx === rawStages.length - 1
    return {
      id: `${domainId || 'domaine'}-${idx + 1}`,
      title: stage.title,
      level: stage.level,
      duration: stage.duration,
      kind: stage.kind,
      description: `Aboutit à : ${stage.outcome}`,
      skills: isFinal && career?.skills?.length ? career.skills.slice(0, 4) : [],
      milestones: stage.nextActions,
      prerequisites: stage.prerequisites,
      outcome: stage.outcome,
      reason: stage.prerequisites.length > 0
        ? `Conditions : ${stage.prerequisites.join(' ; ')}.`
        : `Étape du parcours vers : ${careerTitle || stage.outcome}.`,
      status,
      source: stage.kind === 'formation' && establishments.length > 0 ? 'verified' : 'general',
    }
  })

  const matchedEstablishments = matchEstablishmentsForDomain(establishments, domain, 4)
  const international = pathway?.international || []
  const targetLevel = steps.length > 0 ? steps[steps.length - 1].outcome : 'Objectif visé'

  const resourcesQuery = domain
    ? DOMAIN_SEARCH_QUERIES[domain.id] || `ressources pour apprendre ${domain.label}`
    : 'ressources gratuites pour apprendre'

  return {
    status: 'proposed',
    objective: careerTitle || `Construire un parcours en ${pathway?.label || 'ton domaine'}`,
    careerId: career?.id || null,
    situation,
    domainId,
    domainIds: orientation.domainIds,
    targetLevel,
    totalDuration: 'Plusieurs années (indicatif — voir les étapes)',
    steps,
    establishments: matchedEstablishments,
    international,
    resourcesQuery,
    disclaimer:
      'Ce parcours est une proposition construite à partir de ton profil et de données éditoriales. Les durées sont indicatives et varient selon les systèmes éducatifs. Les établissements cités proviennent d’EduMaps ou d’une recherche Web ; vérifie toujours les conditions réelles (frais, dates, reconnaissance) auprès des sources officielles.',
    generatedAt: new Date().toISOString(),
  }
}

/* --- Repli générique si aucun parcours éditorial n'existe pour le domaine. --- */
function fallbackStages(careerTitle: string | null): Array<{
  title: string
  level: string
  duration: string
  kind: RoadmapStepKind
  nextActions: string[]
  prerequisites: string[]
  outcome: string
}> {
  const target = careerTitle || 'ton objectif'
  return [
    { title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', nextActions: ['Réussir le bac'], prerequisites: [], outcome: 'Baccalauréat' },
    { title: 'Entrer dans l’enseignement supérieur', level: 'Admission universitaire', duration: 'Variable', kind: 'formation', nextActions: ['Choisir un établissement', 'Préparer le dossier'], prerequisites: ['Baccalauréat'], outcome: 'Admission' },
    { title: 'Suivre la formation supérieure', level: 'Formation universitaire', duration: 'Variable (indicatif)', kind: 'formation', nextActions: ['Valider les cycles'], prerequisites: [], outcome: 'Diplôme de la formation' },
    { title: 'Se spécialiser ou acquérir de l’expérience', level: 'Formation avancée', duration: 'Variable', kind: 'formation', nextActions: ['Choisir une spécialité', 'Stages'], prerequisites: [], outcome: 'Spécialisation' },
    { title: `Atteindre l’objectif : ${target}`, level: 'Objectif visé', duration: 'Selon le projet', kind: 'objectif', nextActions: ['Postuler', 'Formation continue'], prerequisites: [], outcome: target },
  ]
}
