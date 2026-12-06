/**
 * [TSA:FICHIER] searchSite.ts
 * RÔLE      : Outil TS-Agent 01 donnant accès à l'atlas complet du site TeknoSpace (pages, filières du Nouveau Secondaire, et catalogue de ressources vérifiées).
 * MODIFIER SI : « je veux ajouter une nouvelle page ou enrichir les mots-clés du site » → éditer SITE_PAGES ou runSearchSiteTool.
 * DÉPEND DE : node:fs, node:path, ../config/settings.defaults.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

export interface SitePageEntry {
  path: string
  title: string
  category: 'navigation' | 'filieres' | 'orientation' | 'outils' | 'compte'
  summary: string
  features: string[]
  keywords: string[]
}

export interface SiteSeriesEntry {
  id: string
  sigle: string
  nom: string
  type: string
  statut: string
  route: string
  phrase: string
  signification: string
  matieresDominantes: string[]
  debouches: string[]
  vigilance: string
  verifiedAt: string
}

export interface SiteResourceEntry {
  id: string
  title: string
  category: string
  subcategory: string
  route: string
  url: string
  summary: string
  details: string
  verifiedAt: string
}

export interface SearchSiteResult {
  overviewRequested: boolean
  pages: Array<SitePageEntry & { score: number }>
  series: Array<SiteSeriesEntry & { score: number }>
  resources: Array<SiteResourceEntry & { score: number }>
  organisationNote?: string
  verifiedAt: string
}

// [TSA:DATA] Carte complète des pages publiques et outils de TeknoSpace.
export const SITE_PAGES: SitePageEntry[] = [
  {
    path: '/',
    title: 'Accueil TeknoSpace (Edupath AI)',
    category: 'navigation',
    summary: 'Page d’accueil présentant la plateforme d’orientation scolaire en Haïti, l’accès rapide aux filières, à EduMaps, aux ressources et à TS-Agent 01.',
    features: ['Présentation de TeknoSpace', 'Accès direct aux filières, EduMaps et questionnaire', 'Aperçu des parcours'],
    keywords: ['accueil', 'home', 'debut', 'commencer', 'teknospace', 'edupath', 'plateforme', 'site'],
  },
  {
    path: '/avant-de-commencer',
    title: 'Avant de commencer',
    category: 'navigation',
    summary: 'Conseils de préparation et présentation claire de ce que fait TeknoSpace (et de ses limites) avant de choisir sa série ou ses pistes.',
    features: ['Mode d’emploi pour les élèves', 'Limites et vérification officielle MENFP'],
    keywords: ['avant', 'commencer', 'intro', 'demarrer', 'conseils', 'mode d emploi', 'prealable'],
  },
  {
    path: '/tableau-de-bord',
    title: 'Tableau de bord',
    category: 'compte',
    summary: 'Vue d’ensemble personnalisée de ton parcours : progression, pistes enregistrées, évaluation et raccourcis utiles.',
    features: ['Résumé de progression', 'Raccourcis vers le profil et les pistes', 'Vue globale'],
    keywords: ['tableau de bord', 'dashboard', 'espace', 'accueil personnel', 'suivi'],
  },
  {
    path: '/mon-parcours',
    title: 'Mon parcours',
    category: 'compte',
    summary: 'Espace regroupant ton parcours scolaire, tes intérêts, tes objectifs et tes pistes d’orientation.',
    features: ['Suivi de projet d’orientation', 'Liens avec l’évaluation et EduMaps'],
    keywords: ['mon parcours', 'parcours', 'trajet', 'cheminement', 'projet'],
  },
  {
    path: '/mes-pistes',
    title: 'Mes pistes enregistrées',
    category: 'orientation',
    summary: 'Liste de tes séries, formations et ressources sauvegardées pour les comparer et les retrouver facilement.',
    features: ['Sauvegardes d’établissements et ressources', 'Notes personnelles'],
    keywords: ['mes pistes', 'pistes', 'favoris', 'sauvegardes', 'enregistrees'],
  },
  {
    path: '/evaluation',
    title: 'Questionnaire d’orientation (Évaluation)',
    category: 'orientation',
    summary: 'Questionnaire interactif en plusieurs étapes qui évalue tes goûts, matières préférées et objectifs pour suggérer des séries du Nouveau Secondaire.',
    features: ['Calcul de compatibilité SVT, SMP, SES, LLA et technologiques', 'Sauvegarde des résultats'],
    keywords: ['evaluation', 'questionnaire', 'test', 'quizz', 'quiz', 'bilan', 'score', 'orientation'],
  },
  {
    path: '/progression',
    title: 'Progression',
    category: 'compte',
    summary: 'Suivi de l’avancement de tes étapes d’orientation sur TeknoSpace.',
    features: ['Étapes complétées', 'Objectifs restants'],
    keywords: ['progression', 'avancement', 'etapes', 'progres'],
  },
  {
    path: '/edumaps',
    title: 'Carte interactive EduMaps',
    category: 'outils',
    summary: 'Carte interactive des universités, lycées, centres techniques INFP/CFP et écoles de langues en Haïti avec filtres par département, catégorie et comparaison.',
    features: ['Carte MapLibre des 10 départements', 'Filtres par domaine et statut vérifié', 'Comparateur jusqu’à 4 établissements', 'Fiches détaillées et itinéraires'],
    keywords: ['edumaps', 'carte', 'kat', 'map', 'geolocalisation', 'etablissements', 'ecoles', 'universites', 'departements'],
  },
  {
    path: '/ressources',
    title: 'Catalogue des ressources vérifiées',
    category: 'orientation',
    summary: 'Répertoire officiel classé par thèmes : universités, formation technique, langues, cours en ligne, bourses et marché du travail, avec liens web vérifiés.',
    features: ['Filtres par catégorie et département', 'Liens officiels (MENFP, UEH, MSPP, UNIQ, ESIH, etc.)', 'Fiches détaillées /ressources/:id'],
    keywords: ['ressources', 'catalogue', 'liens', 'bourses', 'en ligne', 'cours', 'emploi', 'repertoire'],
  },
  {
    path: '/explorer',
    title: 'Explorer',
    category: 'filieres',
    summary: 'Compagnon d’orientation personnalisé : filières du secondaire (NS1–NS4, séries SMP/SVT/SES/LLA), domaines d’études, établissements recommandés, carrières et ressources.',
    features: ['Recommandations personnalisées selon ton profil', 'Domaines d’études et carrières', 'Filières NS1–NS4 et séries du Nouveau Secondaire'],
    keywords: ['explorer', 'orientation', 'filieres', 'domaines', 'carrieres', 'nouveau secondaire', 'ns1', 'ns2', 'ns3', 'ns4', 'series', 'etablissements'],
  },
  {
    path: '/filieres/choisir',
    title: 'Choisir sa série',
    category: 'filieres',
    summary: 'Outil d’exploration pour découvrir quelle série correspond le mieux à ton profil et tes centres d’intérêt.',
    features: ['Exploration guidée des séries générales et technologiques'],
    keywords: ['choisir', 'choix serie', 'quelle serie', 'chwazi'],
  },
  {
    path: '/filieres/comparateur',
    title: 'Comparateur de séries',
    category: 'filieres',
    summary: 'Outil permettant de comparer côte à côte deux ou plusieurs séries du Nouveau Secondaire (matières, compétences, débouchés, vigilances).',
    features: ['Comparaison côte à côte SVT, SMP, SES, LLA et technologiques'],
    keywords: ['comparateur', 'comparer', 'difference', 'diferans', 'cote a cote'],
  },
  {
    path: '/filieres/technologiques',
    title: 'Séries technologiques (STI, STT, STDR, STMS, SI)',
    category: 'filieres',
    summary: 'Présentation des 5 séries technologiques annoncées par le MENFP en septembre 2024 : STI, STT, STDR, STMS et SI.',
    features: ['Détail des 5 séries technologiques annoncées', 'Avertissements sur l’ouverture locale réelle'],
    keywords: ['technologiques', 'technologique', 'sti', 'stt', 'stdr', 'stms', 'si', 'systemes informatiques', 'tertiaire', 'industriel', 'medico-social', 'rural'],
  },
  {
    path: '/filieres/pedagogique',
    title: 'Filière pédagogique',
    category: 'filieres',
    summary: 'Point documentaire sur la filière pédagogique mentionnée dans les textes de réforme (statut non stabilisé).',
    features: ['Ce qui est confirmé vs non stabilisé', 'Précautions avant tout choix'],
    keywords: ['pedagogique', 'enseignement', 'enseignant', 'professeur', 'education'],
  },
  {
    path: '/filieres/guide',
    title: 'Guide pour choisir sa série',
    category: 'filieres',
    summary: 'Méthode en 5 étapes concrètes et questions clés à poser à son école avant de choisir sa série.',
    features: ['Plan en 5 étapes', 'Questions à poser sur place', 'Plan B'],
    keywords: ['guide', 'methode', 'etapes', 'questions a poser', 'plan b'],
  },
  {
    path: '/filieres/guide/resume',
    title: 'Résumé du guide des séries',
    category: 'filieres',
    summary: 'Synthèse rapide en une page des séries, passerelles et conseils essentiels du guide.',
    features: ['Fiche mémo rapide', 'Passerelles par série'],
    keywords: ['resume', 'synthese', 'fiche memo', 'passerelles'],
  },
  {
    path: '/filieres/ancien-nouveau',
    title: 'Ancien vs Nouveau Secondaire',
    category: 'filieres',
    summary: 'Tableau comparatif entre l’ancien secondaire (Rhéto/Philo) et le Nouveau Secondaire (NS1 à NS4).',
    features: ['Comparaison organisation, accès, séries et baccalauréat'],
    keywords: ['ancien', 'nouveau', 'rheto', 'philo', 'reforme', 'difference systeme'],
  },
  {
    path: '/filieres/sources',
    title: 'Sources documentaires sur les filières',
    category: 'filieres',
    summary: 'Liste des documents officiels, circulaires MENFP et limites méthodologiques utilisés sur les filières.',
    features: ['Références MENFP', 'Dates de consultation'],
    keywords: ['sources', 'references', 'documents officiels', 'menfp', 'methodologie'],
  },
  {
    path: '/mes-documents',
    title: 'Mes documents',
    category: 'compte',
    summary: 'Coffre personnel sur ton appareil pour organiser tes pièces scolaires (relevés, fiches d’examen, certificats) et suivre ta préparation.',
    features: ['Suivi de pièces justificatives', 'Stockage local sécurisé'],
    keywords: ['documents', 'mes documents', 'pieces', 'dossier', 'certificat', 'releve', 'notes'],
  },
  {
    path: '/profil',
    title: 'Mon profil & préférences',
    category: 'compte',
    summary: 'Réglage de ton niveau scolaire (NS1–NS4), département, commune, intérêts, langue (FR / Kreyòl) et thème clair/sombre.',
    features: ['Niveau et localisation', 'Centres d’intérêt', 'Thème et langue'],
    keywords: ['profil', 'compte', 'parametres', 'preferences', 'theme', 'langue', 'niveau'],
  },
  {
    path: '/chat',
    title: 'Discussion plein écran avec TS-Agent 01',
    category: 'outils',
    summary: 'Espace de discussion dédié avec TS-Agent 01, historique multi-discussions, mode tuteur ou orientation et dictée vocale.',
    features: ['Historique des discussions', 'Réglages personnalisés de l’agent', 'Mode tuteur avec indices'],
    keywords: ['chat', 'discussion', 'ts-agent', 'assistant', 'parler'],
  },
  {
    path: '/assistant',
    title: 'Assistant d’orientation',
    category: 'outils',
    summary: 'Page de lancement et de présentation de l’assistant d’orientation Edupath AI.',
    features: ['Accès rapide aux suggestions et au chat'],
    keywords: ['assistant', 'aide orientation'],
  },
  {
    path: '/aide',
    title: 'Aide & FAQ',
    category: 'navigation',
    summary: 'Réponses aux questions fréquentes sur TeknoSpace, l’orientation, la vérification des données et le fonctionnement hors ligne.',
    features: ['Questions fréquentes', 'Conseils d’utilisation'],
    keywords: ['aide', 'faq', 'help', 'comment utiliser', 'mode d emploi', 'support'],
  },
  {
    path: '/confidentialite',
    title: 'Confidentialité et données personnelles',
    category: 'navigation',
    summary: 'Explication claire sur la protection de tes données : aucun nom/email envoyé à l’IA, stockage local maîtrisable et suppression possible.',
    features: ['Respect de la vie privée', 'Minimisation des données envoyées au modèle'],
    keywords: ['confidentialite', 'vie privee', 'donnees', 'securite', 'rgpd', 'privacy'],
  },
  {
    path: '/connexion',
    title: 'Connexion / Créer un espace',
    category: 'compte',
    summary: 'Page de connexion pour synchroniser ton profil et tes pistes sur ton compte TeknoSpace.',
    features: ['Connexion sécurisée', 'Synchronisation du parcours'],
    keywords: ['connexion', 'login', 'se connecter', 'compte'],
  },
  {
    path: '/bienvenue',
    title: 'Bienvenue (prise en main rapide)',
    category: 'navigation',
    summary: 'Parcours rapide d’accueil pour configurer ton niveau, ton département et tes premiers objectifs.',
    features: ['Configuration initiale guidée'],
    keywords: ['bienvenue', 'onboarding', 'configuration initiale', 'byenvini'],
  },
  {
    path: '/admin',
    title: 'Espace d’administration',
    category: 'compte',
    summary: 'Espace réservé aux administrateurs TeknoSpace pour gérer la configuration et le contenu.',
    features: ['Gestion des contenus et paramètres'],
    keywords: ['admin', 'administration', 'gestion'],
  },
]

// Mots trop vagues qui ne doivent JAMAIS déclencher seuls un résultat de site (protège contre les faux positifs hors-sujet).
const GENERIC_NON_MATCH_WORDS = new Set([
  'a', 'ai', 'apres', 'au', 'aucun', 'aussi', 'autre', 'avec', 'avoir', 'bon', 'ce', 'ces', 'cette',
  'chez', 'combien', 'comme', 'comment', 'concours', 'cout', 'dans', 'date', 'de', 'depuis', 'des',
  'donc', 'du', 'ecole', 'ecoles', 'en', 'entre', 'est', 'et', 'exact', 'exacte', 'faire', 'faut',
  'frais', 'gen', 'haiti', 'ayiti', 'hors', 'il', 'imaginaire', 'inscription', 'je', 'ki', 'kote',
  'la', 'le', 'les', 'leur', 'ma', 'mais', 'me', 'mes', 'moi', 'mon', 'nan', 'ne', 'ou', 'oswa',
  'pa', 'par', 'pas', 'peu', 'peux', 'plus', 'pou', 'pour', 'pourquoi', 'prix', 'puis', 'qu', 'que',
  'quel', 'quelle', 'quelles', 'quels', 'question', 'qui', 'quoi', 'sa', 'sans', 'se', 'si', 'son',
  'sont', 'sou', 'suis', 'sur', 'tarif', 'tout', 'tres', 'un', 'une', 'universite', 'universites',
  'veut', 'veux', 'ville', 'vle', 'y', 'yo', 'yon', '2024', '2025', '2026', '2027',
])

let cachedCatalog: {
  series: SiteSeriesEntry[]
  resources: SiteResourceEntry[]
  organisationNote: string
  verifiedAt: string
} | null = null

function normalize(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenizeQuery(query: string): string[] {
  const norm = normalize(query)
  const parts = norm
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length >= 2 && !GENERIC_NON_MATCH_WORDS.has(t))

  // Préserve explicitement le sigle "si" (Systèmes informatiques) lorsqu'il est ciblé comme série ou page.
  if (/(?:^|\b)(?:serie|filiere|ouvre|ouvrir|affiche|va\s+sur|aller\s+sur)\s+(?:la\s+|le\s+)?si\b|\bsi\b(?=\s+(?:serie|filiere|technologique))/i.test(norm)) {
    parts.push('si')
  }

  return [...new Set(parts)]
}

function loadSiteCatalog() {
  if (cachedCatalog) return cachedCatalog

  const root = process.cwd()
  const series: SiteSeriesEntry[] = []
  const resources: SiteResourceEntry[] = []
  let organisationNote =
    'Le Nouveau Secondaire s’organise en 4 ans (NS1 à NS4) : tronc commun en NS1–NS2 puis spécialisation en série jusqu’au baccalauréat.'
  let verifiedAt = '2026-11-14'

  try {
    const filieresRaw = fs.readFileSync(path.join(root, 'src', 'data', 'demo', 'filieres.json'), 'utf8')
    const filieresData = JSON.parse(filieresRaw) as Record<string, any>
    if (filieresData?.meta?.verifiedAt) verifiedAt = String(filieresData.meta.verifiedAt)
    if (filieresData?.organisation?.resume) organisationNote = String(filieresData.organisation.resume)

    const pushSeriesList = (list: any[], fallbackType: string) => {
      if (!Array.isArray(list)) return
      for (const item of list) {
        if (!item?.id) continue
        series.push({
          id: String(item.id),
          sigle: String(item.sigle || item.id).toUpperCase(),
          nom: String(item.nom || ''),
          type: String(item.type || fallbackType),
          statut: String(item.statut || 'documentée'),
          route: `/filieres/series/${String(item.id)}`,
          phrase: String(item.phrase || ''),
          signification: String(item.signification || ''),
          matieresDominantes: Array.isArray(item.matieres_dominantes) ? item.matieres_dominantes.map(String) : [],
          debouches: Array.isArray(item.debouches) ? item.debouches.map(String) : [],
          vigilance: String(item.vigilance || ''),
          verifiedAt,
        })
      }
    }

    pushSeriesList(filieresData.series_generales, 'generale')
    pushSeriesList(filieresData.series_technologiques, 'technologique')

    if (filieresData.filiere_pedagogique) {
      const ped = filieresData.filiere_pedagogique
      series.push({
        id: 'pedagogique',
        sigle: 'Pédagogique',
        nom: String(ped.nom || 'Filière pédagogique'),
        type: 'pedagogique',
        statut: String(ped.statut_label || ped.statut || 'non stabilisé'),
        route: '/filieres/pedagogique',
        phrase: 'Préparation aux métiers de l’enseignement et de l’éducation (statut non stabilisé).',
        signification: String(ped.description || ''),
        matieresDominantes: [],
        debouches: Array.isArray(ped.ce_que_nous_savons) ? ped.ce_que_nous_savons.map(String) : [],
        vigilance: Array.isArray(ped.a_ne_pas_faire) ? ped.a_ne_pas_faire.join(' ') : '',
        verifiedAt,
      })
    }
  } catch (err) {
    console.warn('[TSA:SITE] Impossible de lire src/data/demo/filieres.json:', err)
  }

  try {
    const resRaw = fs.readFileSync(path.join(root, 'src', 'data', 'demo', 'resources.json'), 'utf8')
    const resData = JSON.parse(resRaw) as Record<string, any>
    const resVerified = String(resData?.meta?.verifiedAt || verifiedAt)
    if (Array.isArray(resData.resources)) {
      for (const r of resData.resources) {
        if (!r?.id || !r?.title) continue
        resources.push({
          id: String(r.id),
          title: String(r.title),
          category: String(r.category || ''),
          subcategory: String(r.subcategory || ''),
          route: `/ressources/${String(r.id)}`,
          url: String(r.url || ''),
          summary: String(r.summary || ''),
          details: String(r.details || '').slice(0, 320),
          verifiedAt: String(r.verifiedAt || resVerified),
        })
      }
    }
  } catch (err) {
    console.warn('[TSA:SITE] Impossible de lire src/data/demo/resources.json:', err)
  }

  cachedCatalog = { series, resources, organisationNote, verifiedAt }
  return cachedCatalog
}

export function isSiteOverviewQuery(normQuery: string): boolean {
  return /\b(tout le site|contenu du site|pages du site|quelles pages|plan du site|que fait le site|que contient teknospace|que contient edupath|fonctionnalites|rubriques|sections du site|menu du site|connais tu le site|tu connais le site|comment fonctionne le site|visiter le site|explorer le site|outil.*site)\b/.test(
    normQuery,
  )
}

function scoreField(haystackNorm: string, tokens: string[], weight: number): number {
  let hits = 0
  for (const token of tokens) {
    if (token.length < 2) continue
    // Évite les collisions courtes dans les mots plus longs pour les sigles de 2-3 lettres (ex. "si", "svt").
    if (token.length <= 3) {
      const rx = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
      if (rx.test(haystackNorm)) hits += 1
    } else if (haystackNorm.includes(token)) {
      hits += 1
    }
  }
  return hits * weight
}

// [TSA:TOOL] Définition JSON Schema de l'outil search_site exposé au modèle.
export const SEARCH_SITE_TOOL_DEFINITION = {
  name: 'search_site',
  description:
    'Recherche dans tout le site TeknoSpace / Edupath AI : toutes les pages internes (routes, outils), les filières du Nouveau Secondaire (SVT, SMP, SES, LLA, STI, STT, STDR, STMS, SI, filière pédagogique, tronc commun, ancien vs nouveau) et le catalogue officiel des ressources avec leurs URLs vérifiées.',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description:
          'Mots-clés de recherche (ex. "comparateur", "SVT SMP", "bourses MENFP", "UEH", "tout le site", "mes documents", "séries technologiques").',
      },
      scope: {
        type: 'string',
        enum: ['all', 'pages', 'filieres', 'resources'],
        description: 'Sous-ensemble à interroger (par défaut all).',
      },
    },
    required: ['query'],
  },
}

// [TSA:TOOL] Interroge la carte du site, filieres.json et resources.json de façon sobre et bornée.
export function runSearchSiteTool(
  args: { query?: string; scope?: 'all' | 'pages' | 'filieres' | 'resources' },
  settings: AgentSettings = DEFAULT_SETTINGS,
): SearchSiteResult {
  const catalog = loadSiteCatalog()
  const rawQuery = String(args?.query || '').trim()
  const normQuery = normalize(rawQuery)
  const scope = args?.scope || 'all'
  const overviewRequested = isSiteOverviewQuery(normQuery)
  const tokens = tokenizeQuery(rawQuery)
  const maxItems = Math.max(2, Math.min(6, settings.limites.maxPassages || 4))

  // Correspondance directe si une route interne explicite (/edumaps, /mes-documents, /filieres/series/svt...) est mentionnée.
  const explicitPathMatch = rawQuery.match(/(?:^|\s)(\/[a-z0-9/_-]*)(?=\s|$|[.,!?])/i)
  if (explicitPathMatch) {
    const candidatePath = explicitPathMatch[1].replace(/\/+$/, '') || '/'
    const normalizedPath = candidatePath === '/carte' ? '/edumaps' : candidatePath === '/login' ? '/connexion' : candidatePath
    const directPage = SITE_PAGES.find((p) => p.path === normalizedPath)
    const directSeries = catalog.series.find((s) => s.route === candidatePath)
    const directResource = catalog.resources.find((r) => r.route === candidatePath)
    if (directPage || directSeries || directResource) {
      return {
        overviewRequested: false,
        pages: directPage ? [{ ...directPage, score: 25 }] : [],
        series: directSeries ? [{ ...directSeries, score: 25 }] : [],
        resources: directResource ? [{ ...directResource, score: 25 }] : [],
        verifiedAt: catalog.verifiedAt,
      }
    }
  }

  // Correspondance directe si un identifiant de ressource (ex. res-001) est cité.
  const explicitResMatch = rawQuery.match(/\b(res-\d+)\b/i)
  if (explicitResMatch) {
    const targetId = explicitResMatch[1].toLowerCase()
    const directRes = catalog.resources.find((r) => r.id.toLowerCase() === targetId)
    if (directRes) {
      return {
        overviewRequested: false,
        pages: [],
        series: [],
        resources: [{ ...directRes, score: 25 }],
        verifiedAt: catalog.verifiedAt,
      }
    }
  }

  if (overviewRequested) {
    const keyPaths = new Set([
      '/',
      '/explorer',
      '/filieres/comparateur',
      '/evaluation',
      '/edumaps',
      '/ressources',
      '/mes-documents',
      '/tableau-de-bord',
      '/aide',
    ])
    const pages = SITE_PAGES.filter((p) => keyPaths.has(p.path)).map((p) => ({ ...p, score: 10 }))
    return {
      overviewRequested: true,
      pages,
      series: scope === 'pages' ? [] : catalog.series.slice(0, 4).map((s) => ({ ...s, score: 5 })),
      resources: [],
      organisationNote: catalog.organisationNote,
      verifiedAt: catalog.verifiedAt,
    }
  }

  if (tokens.length === 0) {
    return {
      overviewRequested: false,
      pages: [],
      series: [],
      resources: [],
      verifiedAt: catalog.verifiedAt,
    }
  }

  const scoredPages =
    scope === 'filieres' || scope === 'resources'
      ? []
      : SITE_PAGES.map((p) => {
          const score =
            scoreField(normalize(p.title), tokens, 5) +
            scoreField(normalize(p.keywords.join(' ')), tokens, 4) +
            scoreField(normalize(p.path), tokens, 4) +
            scoreField(normalize(`${p.summary} ${p.features.join(' ')}`), tokens, 2)
          return { ...p, score }
        })
          .filter((p) => p.score >= 4)
          .sort((a, b) => b.score - a.score)
          .slice(0, maxItems)

  const scoredSeries =
    scope === 'pages' || scope === 'resources'
      ? []
      : catalog.series
          .map((s) => {
            const score =
              scoreField(normalize(s.sigle), tokens, 8) +
              scoreField(normalize(s.nom), tokens, 5) +
              scoreField(normalize(`${s.phrase} ${s.signification}`), tokens, 3) +
              scoreField(normalize([...s.matieresDominantes, ...s.debouches].join(' ')), tokens, 2)
            return { ...s, score }
          })
          .filter((s) => s.score >= 4)
          .sort((a, b) => b.score - a.score)
          .slice(0, maxItems)

  const scoredResources =
    scope === 'pages' || scope === 'filieres'
      ? []
      : catalog.resources
          .map((r) => {
            const score =
              scoreField(normalize(r.title), tokens, 6) +
              scoreField(normalize(`${r.category} ${r.subcategory}`), tokens, 3) +
              scoreField(normalize(`${r.summary} ${r.details}`), tokens, 2)
            return { ...r, score }
          })
          .filter((r) => r.score >= 4)
          .sort((a, b) => b.score - a.score)
          .slice(0, maxItems)

  return {
    overviewRequested: false,
    pages: scoredPages,
    series: scoredSeries,
    resources: scoredResources,
    ...(scoredSeries.length > 0 ? { organisationNote: catalog.organisationNote } : {}),
    verifiedAt: catalog.verifiedAt,
  }
}
