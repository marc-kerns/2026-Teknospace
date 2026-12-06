/* ==========================================================================
   roadmapBuilder.ts — Moteur déterministe de parcours d'études (Roadmap).
   --------------------------------------------------------------------------
   À partir du profil, d'une carrière visée et des données éditoriales
   (domaines, établissements EduMaps), construit une PRÉVISUALISATION de
   parcours académique cohérente, explicable et fiable.

   Règles de fiabilité :
   • Aucun diplôme, programme, établissement, durée ni débouché n'est inventé.
   • Un parcours est toujours présenté comme un « parcours général possible »,
     sauf lorsqu'une formation est réellement identifiée dans EduMaps (source:
     « verified ») — dans ce cas l'établissement est cité tel quel.
   • Les durées restent volontairement vagues (« plusieurs années », « cycle »).
   Déterministe : mêmes entrées → mêmes sorties (testable).
   ========================================================================== */

import { buildOrientation, DOMAIN_SEARCH_QUERIES, type DomainLike } from './orientation.ts'
import { normalizeText, type MatchableEstablishment } from './establishmentMatching.ts'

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
  description: string
  kind: RoadmapStepKind
  skills: string[]
  milestones: string[]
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
  domainIds: string[]
  steps: RoadmapStep[]
  establishments: RoadmapEstablishment[]
  resourcesQuery: string
  disclaimer: string
  generatedAt: string
}

/* --- Libellés (français) par situation — utilisés pour le point de départ. --- */
export const SITUATION_LABELS: Record<string, string> = {
  ns3: 'NS3 (Nouveau Secondaire 3)',
  ns4: 'NS4 (Nouveau Secondaire 4)',
  fini_secondaire: 'Secondaire terminé',
  universite: 'Étudiant à l’université',
  diplome: 'Diplômé',
  apprentissage: 'En apprentissage / perfectionnement',
}

/* --- Champs d'étude (mots-clés) rattachés à chaque domaine pour la recherche d'établissements. --- */
const DOMAIN_FIELD_LABELS: Record<string, string> = {
  sante: 'la santé',
  informatique: 'l’informatique',
  gestion: 'la gestion',
  langues: 'les langues',
  agriculture: 'l’agriculture et l’environnement',
  genie: 'le génie et les métiers techniques',
  social: 'l’enseignement et les sciences sociales',
  arts: 'les arts et la création',
}

function slugify(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/* --- Correspondance des établissements EduMaps au domaine visé (aucune invention). --- */
export function matchEstablishmentsForDomain(
  establishments: MatchableEstablishment[],
  domain: DomainLike | null | undefined,
  limit = 3,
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

/* --- Étapes de base selon la situation académique. --- */
function buildBaseSteps(situation: string, domainLabel: string, careerTitle: string | null): Omit<RoadmapStep, 'id' | 'status'>[] {
  const target = careerTitle || `le domaine ${domainLabel}`
  const base: Omit<RoadmapStep, 'id' | 'status'>[] = []

  if (situation === 'ns3' || situation === 'ns4') {
    base.push(
      {
        title: 'Terminer le secondaire',
        description: 'Consolider les matières du tronc commun et réussir les évaluations du Nouveau Secondaire (NS3 → NS4).',
        kind: 'etudes',
        skills: ['Disciplines du tronc commun', 'Méthode de travail', 'Français et mathématiques'],
        milestones: ['Valider le passage en NS4', 'Valider le passage en classe de bac'],
        reason: 'Le baccalauréat est le prérequis général pour entrer dans l’enseignement supérieur en Haïti.',
        source: 'general',
      },
      {
        title: 'Réussir le baccalauréat',
        description: 'Se préparer aux épreuves du bac et viser une moyenne solide dans les matières dominantes liées à ton objectif.',
        kind: 'diplome',
        skills: ['Matières de spécialité', 'Rédaction', 'Gestion du temps'],
        milestones: ['Obtenir le baccalauréat'],
        reason: 'Le bac ouvre l’accès aux concours et aux inscriptions universitaires.',
        source: 'general',
      },
      {
        title: `Entrer dans l’enseignement supérieur (${domainLabel})`,
        description: 'Identifier les établissements qui proposent une formation cohérente avec ton objectif, et préparer les démarches d’inscription.',
        kind: 'formation',
        skills: ['Recherche d’information', 'Préparation d’un dossier'],
        milestones: ['Repérer 2 à 3 établissements pertinents', 'Préparer les pièces du dossier'],
        reason: 'Le choix de l’établissement conditionne la suite du parcours.',
        source: 'verified',
      },
      {
        title: `Se spécialiser en ${domainLabel}`,
        description: 'Suivre un cycle de formation supérieure (licence ou équivalent) dans le domaine visé.',
        kind: 'formation',
        skills: ['Savoirs disciplinaires', 'Travail en équipe'],
        milestones: ['Valider les premières années du cycle'],
        reason: 'La spécialisation construit les compétences du métier visé.',
        source: 'general',
      },
      {
        title: `Débuter la carrière : ${target}`,
        description: 'Consolider l’expérience pratique (stages, projets, premier emploi) et poursuivre la formation continue.',
        kind: 'objectif',
        skills: ['Compétences métier', 'Réseau professionnel'],
        milestones: ['Première expérience professionnelle'],
        reason: 'L’expérience pratique transforme la formation en métier.',
        source: 'general',
      },
    )
  } else if (situation === 'fini_secondaire') {
    base.push(
      {
        title: `Choisir une voie en ${domainLabel}`,
        description: 'Comparer universités, écoles techniques et écoles de langues, et vérifier les conditions d’admission.',
        kind: 'formation',
        skills: ['Recherche d’information', 'Comparaison'],
        milestones: ['Établir une liste de 2 à 3 options'],
        reason: 'Une entrée réussie dépend d’un choix éclairé.',
        source: 'verified',
      },
      {
        title: `Intégrer une formation en ${domainLabel}`,
        description: 'Passer le concours ou finaliser l’inscription dans l’établissement choisi.',
        kind: 'formation',
        skills: ['Préparation au concours', 'Organisation'],
        milestones: ['Réussir le concours ou l’inscription'],
        reason: 'L’admission concrétise le début du parcours supérieur.',
        source: 'general',
      },
      {
        title: `Suivre le cycle de formation (${domainLabel})`,
        description: 'Valider les enseignements et développer les compétences du domaine.',
        kind: 'etudes',
        skills: ['Savoirs disciplinaires', 'Projets'],
        milestones: ['Valider chaque année du cycle'],
        reason: 'La progression régulière sécurise le parcours.',
        source: 'general',
      },
      {
        title: 'Acquérir une expérience pratique',
        description: 'Réaliser des stages, des projets ou un premier emploi en lien avec le domaine.',
        kind: 'competences',
        skills: ['Savoir-faire', 'Communication'],
        milestones: ['Première expérience significative'],
        reason: 'L’expérience complète la formation théorique.',
        source: 'general',
      },
      {
        title: `Débuter la carrière : ${target}`,
        description: 'Entrer dans le métier visé et poursuivre la formation continue.',
        kind: 'objectif',
        skills: ['Compétences métier', 'Réseau professionnel'],
        milestones: ['Premier poste dans le domaine'],
        reason: 'C’est l’aboutissement du parcours visé.',
        source: 'general',
      },
    )
  } else if (situation === 'universite') {
    base.push(
      {
        title: 'Terminer le cycle en cours',
        description: 'Valider les enseignements en cours et consolider les acquis.',
        kind: 'etudes',
        skills: ['Savoirs disciplinaires', 'Méthode'],
        milestones: ['Valider le cycle en cours'],
        reason: 'Le diplôme en cours est la base du parcours.',
        source: 'general',
      },
      {
        title: `Se spécialiser en ${domainLabel}`,
        description: 'Choisir une spécialisation ou des options cohérentes avec l’objectif professionnel.',
        kind: 'formation',
        skills: ['Spécialisation', 'Projets'],
        milestones: ['Valider la spécialisation'],
        reason: 'La spécialisation affine le profil vers le métier visé.',
        source: 'general',
      },
      {
        title: 'Développer des compétences complémentaires',
        description: 'Ajouter des compétences utiles (langue, outil numérique, certification).',
        kind: 'competences',
        skills: ['Langue', 'Outils numériques'],
        milestones: ['Obtenir une certification ou un perfectionnement'],
        reason: 'Les compétences complémentaires renforcent l’employabilité.',
        source: 'general',
      },
      {
        title: 'Acquérir une expérience pratique',
        description: 'Stages, projets ou emploi en lien avec le domaine.',
        kind: 'competences',
        skills: ['Savoir-faire', 'Réseau'],
        milestones: ['Première expérience significative'],
        reason: 'L’expérience facilite l’entrée dans le métier.',
        source: 'general',
      },
      {
        title: `Débuter la carrière : ${target}`,
        description: 'Entrer dans le métier visé.',
        kind: 'objectif',
        skills: ['Compétences métier'],
        milestones: ['Premier poste'],
        reason: 'Aboutissement du parcours.',
        source: 'general',
      },
    )
  } else if (situation === 'diplome') {
    base.push(
      {
        title: 'Faire le point sur ton parcours',
        description: 'Clarifier l’objectif professionnel et les compétences déjà acquises.',
        kind: 'etape',
        skills: ['Bilan de compétences'],
        milestones: ['Objectif professionnel clarifié'],
        reason: 'Un point de départ clair oriente la suite.',
        source: 'general',
      },
      {
        title: `Se perfectionner en ${domainLabel}`,
        description: 'Suivre une spécialisation, un master ou une formation complémentaire.',
        kind: 'formation',
        skills: ['Spécialisation', 'Actualisation des savoirs'],
        milestones: ['Valider le perfectionnement'],
        reason: 'Le perfectionnement actualise et approfondit les compétences.',
        source: 'general',
      },
      {
        title: 'Obtenir une certification professionnelle',
        description: 'Valider une certification reconnue dans le domaine.',
        kind: 'diplome',
        skills: ['Compétences certifiées'],
        milestones: ['Obtenir la certification'],
        reason: 'La certification atteste le niveau professionnel.',
        source: 'general',
      },
      {
        title: 'Construire ton expérience professionnelle',
        description: 'Accumuler expérience et références dans le métier visé.',
        kind: 'competences',
        skills: ['Savoir-faire', 'Réseau'],
        milestones: ['Expériences référençables'],
        reason: 'L’expérience est déterminante pour évoluer.',
        source: 'general',
      },
      {
        title: `Évoluer vers : ${target}`,
        description: 'Progresser dans le métier ou vers des responsabilités.',
        kind: 'objectif',
        skills: ['Leadership', 'Expertise'],
        milestones: ['Poste visé atteint'],
        reason: 'Aboutissement du parcours.',
        source: 'general',
      },
    )
  } else {
    // apprentissage (et situations inconnues) → parcours orienté apprentissage.
    base.push(
      {
        title: 'Clarifier ton objectif d’apprentissage',
        description: 'Définir précisément ce que tu veux apprendre ou perfectionner.',
        kind: 'etape',
        skills: ['Définition d’objectif'],
        milestones: ['Objectif d’apprentissage défini'],
        reason: 'Un objectif clair rend la formation efficace.',
        source: 'general',
      },
      {
        title: `Trouver une formation en ${domainLabel}`,
        description: 'Repérer une formation courte, un cours ou une ressource adaptée.',
        kind: 'formation',
        skills: ['Recherche', 'Autonomie'],
        milestones: ['Formation identifiée'],
        reason: 'La bonne ressource accélère la montée en compétence.',
        source: 'verified',
      },
      {
        title: 'Pratiquer régulièrement',
        description: 'Mettre en pratique par des exercices, projets ou mises en situation.',
        kind: 'competences',
        skills: ['Pratique', 'Projets'],
        milestones: ['Projet ou réalisation concrète'],
        reason: 'La pratique ancre les apprentissages.',
        source: 'general',
      },
      {
        title: 'Valider tes acquis',
        description: 'Obtenir une attestation, une certification ou un retour sur ton travail.',
        kind: 'diplome',
        skills: ['Compétences validées'],
        milestones: ['Attestation ou certification'],
        reason: 'La validation atteste le niveau atteint.',
        source: 'general',
      },
      {
        title: `Appliquer vers : ${target}`,
        description: 'Utiliser les compétences acquises dans un projet ou une activité.',
        kind: 'objectif',
        skills: ['Compétences appliquées'],
        milestones: ['Application concrète'],
        reason: 'Aboutissement du parcours.',
        source: 'general',
      },
    )
  }

  return base
}

/* --- Construction de la prévisualisation de parcours. --- */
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
  const domainLabel = domain ? DOMAIN_FIELD_LABELS[domain.id] || domain.label : 'ton domaine'
  const careerTitle = career?.title || null

  const baseSteps = buildBaseSteps(situation, domainLabel, careerTitle)
  const steps: RoadmapStep[] = baseSteps.map((s, idx) => ({
    ...s,
    id: `${situation}-${idx + 1}`,
    status: idx === 0 ? 'in_progress' : 'todo',
    // Les compétences spécifiques de la carrière enrichissent l'étape d'objectif.
    skills: idx === baseSteps.length - 1 && career?.skills?.length ? career.skills.slice(0, 4) : s.skills,
  }))

  const matchedEstablishments = matchEstablishmentsForDomain(establishments, domain, 3)

  const resourcesQuery = domain ? DOMAIN_SEARCH_QUERIES[domain.id] || `ressources gratuites pour apprendre ${domainLabel}` : 'ressources gratuites pour apprendre'

  return {
    status: 'proposed',
    objective: careerTitle || `Construire un parcours en ${domainLabel}`,
    careerId: career?.id || null,
    situation,
    domainIds: orientation.domainIds,
    steps,
    establishments: matchedEstablishments,
    resourcesQuery,
    disclaimer:
      'Ce parcours est une prévisualisation générale, construite à partir de ton profil et des données éditoriales. Les formations et établissements cités proviennent d’EduMaps ; vérifie toujours les conditions réelles (frais, dates, reconnaissance) auprès des établissements.',
    generatedAt: new Date().toISOString(),
  }
}
