/* ==========================================================================
   establishmentMatching.ts — Moteur de correspondance profil ↔ établissements.
   --------------------------------------------------------------------------
   Classe les établissements EduMaps selon la pertinence académique (intérêts
   et objectifs du profil), puis la proximité géographique. Déterministe,
   explicable et testable. Aucune donnée n'est inventée : tout repose sur les
   champs réels des établissements (programs, category, department, commune…).
   ========================================================================== */

export interface MatchProfile {
  situation?: string
  interests?: string[]
  goals?: string[]
  commune?: string
  department?: string
}

export interface MatchableEstablishment {
  id?: string
  name?: string
  category?: string
  categories?: string[]
  programs?: string[]
  summary?: string
  department?: string
  commune?: string
  referenceBody?: string
  verificationStatus?: string
  website?: string
  coordinates?: [number, number]
}

export interface MatchResult {
  est: MatchableEstablishment
  score: number
  matchedInterests: string[]
  matchedKeywords: string[]
  matchedPrograms: string[]
  proximityLevel: 'proche' | 'modere' | 'eloigne' | 'inconnu'
}

/* --- Normalisation : minuscules + suppression des accents --- */
export function normalizeText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/* --- Taxonomie d'intérêts → mots-clés de domaine (documentée, évolutive).
   Les clés sont les valeurs normalisées des intérêts d'EDUPATH. --- */
export const INTEREST_KEYWORDS: Record<string, string[]> = {
  'sciences et sante': ['medecine', 'sante', 'infirmier', 'pharmacie', 'biologie medicale', 'biomedical', 'sante publique', 'kinesitherapie', 'odontologie', 'medecine veterinaire'],
  'informatique et technologie': ['informatique', 'numerique', 'logiciel', 'programmation', 'reseau', 'telecommunication', 'web', 'technologie', 'code', 'data'],
  'commerce et gestion': ['gestion', 'commerce', 'finance', 'comptabilite', 'economie', 'administration', 'management', 'entrepreneuriat', 'marketing'],
  'langues et communication': ['langue', 'communication', 'anglais', 'francais', 'espagnol', 'traduction', 'journalisme', 'interpretation'],
  'enseignement et social': ['enseignement', 'education', 'pedagogie', 'sciences sociales', 'psychologie', 'travail social', 'sociologie', 'sciences humaines'],
  'arts et creation': ['art', 'creation', 'design', 'architecture', 'musique', 'beaux-arts', 'graphisme'],
  'batiment et travaux': ['batiment', 'construction', 'travaux', 'genie civil', 'electricite', 'plomberie', 'mecanique', 'soudure', 'topographie'],
  'agriculture et environnement': ['agriculture', 'agronomie', 'environnement', 'agroeconomie', 'veterinaire', 'rural', 'foresterie'],
}

/* --- Objectifs → catégorie privilégiée (secondaire) --- */
export function goalCategory(goal: string): string | null {
  const g = normalizeText(goal)
  if (g.includes('universite')) return 'universites'
  if (g.includes('courte') || g.includes('travail') || g.includes('pratique')) return 'techniques'
  if (g.includes('activite') || g.includes('entreprendre')) return 'techniques'
  return null
}

/* --- Poids documentés du score --- */
export const WEIGHTS = {
  interestMatch: 5, // pertinence académique dominante
  goalMatch: 2, // cohérence avec l'objectif
  communeMatch: 2, // proximité : commune
  departmentMatch: 1, // proximité : département
} as const

export function proximityLevel(est: MatchableEstablishment, profile: MatchProfile): MatchResult['proximityLevel'] {
  const commune = normalizeText(profile.commune || '')
  const department = normalizeText(profile.department || '')
  const estCommune = normalizeText(est.commune || '')
  const estDept = normalizeText(est.department || '')

  if (!commune && !department) return 'inconnu'
  if (commune && estCommune === commune) return 'proche'
  if (department && estDept === department) return 'modere'
  return 'eloigne'
}

/* --- Correspondance d'un établissement au profil --- */
export function matchEstablishment(est: MatchableEstablishment, profile: MatchProfile): MatchResult {
  const haystack = normalizeText(
    [est.name, est.summary, est.category, ...(est.categories || []), ...(est.programs || [])].filter(Boolean).join(' '),
  )
  const programsText = normalizeText((est.programs || []).join(' '))

  let score = 0
  const matchedInterests: string[] = []
  const matchedKeywords: string[] = []
  const matchedPrograms: string[] = []

  // 1. Pertinence académique (dominante) : mots-clés des intérêts.
  for (const interest of profile.interests || []) {
    const keywords = INTEREST_KEYWORDS[normalizeText(interest)]
    if (!keywords) continue
    let matched = false
    for (const kw of keywords) {
      if (haystack.includes(normalizeText(kw))) {
        score += WEIGHTS.interestMatch
        matchedKeywords.push(kw)
        matched = true
      }
    }
    if (matched) matchedInterests.push(interest)
  }

  // 2. Objectif (secondaire) : catégorie privilégiée.
  for (const goal of profile.goals || []) {
    const cat = goalCategory(goal)
    if (cat && (est.category === cat || (est.categories || []).includes(cat))) {
      score += WEIGHTS.goalMatch
    }
  }

  // 3. Proximité (tertiaire).
  const level = proximityLevel(est, profile)
  if (level === 'proche') score += WEIGHTS.communeMatch
  else if (level === 'modere') score += WEIGHTS.departmentMatch

  // Programmes correspondant aux mots-clés (pour l'affichage).
  for (const program of est.programs || []) {
    const p = normalizeText(program)
    if (matchedKeywords.some((kw) => p.includes(normalizeText(kw)))) {
      matchedPrograms.push(program)
    }
  }

  return { est, score, matchedInterests, matchedKeywords, matchedPrograms, proximityLevel: level }
}

/* --- Classement déterministe des établissements --- */
export function rankEstablishments(establishments: MatchableEstablishment[], profile: MatchProfile): MatchResult[] {
  return establishments
    .map((est) => matchEstablishment(est, profile))
    .sort((a, b) => b.score - a.score)
}

/* --- Distance réelle à vol d'oiseau (Haversine), en kilomètres --- */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const [lng1, lat1] = a
  const [lng2, lat2] = b
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s))
}

/* --- Recherche des coordonnées d'une commune (source : HAITI_CITIES) --- */
export interface CityLike {
  name: string
  coordinates: [number, number]
}

export function findCityCoordinates(commune: string, cities: CityLike[]): [number, number] | null {
  const n = normalizeText(commune)
  const city = cities.find((c) => normalizeText(c.name) === n)
  return city?.coordinates ? (city.coordinates as [number, number]) : null
}

/* --- Distance entre deux points, ou null si l'un est indisponible --- */
export function distanceKm(
  a: [number, number] | null | undefined,
  b: [number, number] | null | undefined,
): number | null {
  if (!a || !b) return null
  if (![a[0], a[1], b[0], b[1]].every((v) => Number.isFinite(v))) return null
  return haversineKm(a, b)
}

/* --- Libellé de proximité (distance à vol d'oiseau) --- */
export function distanceLabel(km: number | null): 'same' | 'near' | 'moderate' | 'far' {
  if (km === null) return 'far'
  if (km < 1) return 'same'
  if (km < 25) return 'near'
  if (km < 100) return 'moderate'
  return 'far'
}

/* --- Points forts dérivés UNIQUEMENT des données vérifiables --- */
export function establishmentStrengths(est: MatchableEstablishment, result: MatchResult): string[] {
  const strengths: string[] = []
  if (result.matchedPrograms.length > 0) {
    strengths.push(`Propose une formation correspondant à ton domaine (${result.matchedPrograms[0]})`)
  }
  const programCount = (est.programs || []).length
  if (programCount >= 4) {
    strengths.push(`Large choix de programmes (${programCount})`)
  }
  if (est.verificationStatus === 'confirmed') {
    strengths.push('Informations vérifiées')
  }
  if (est.website) {
    strengths.push('Site officiel consultable')
  }
  if (est.referenceBody) {
    strengths.push(`Reconnu par ${est.referenceBody}`)
  }
  return strengths
}
