/* ==========================================================================
   orientation.ts — Moteur central de personnalisation d'Explorer.
   --------------------------------------------------------------------------
   À partir du profil (situation, intérêts, objectifs, localisation), produit
   une orientation structurée : domaines prioritaires / secondaires,
   spécialisations, domaines complémentaires et requête de recherche Web.
   Déterministe, testable et réutilisable par toutes les sections d'Explorer.
   ========================================================================== */

export interface OrientationProfile {
  situation?: string
  interests?: string[]
  goals?: string[]
  commune?: string
  department?: string
}

export interface ComplementaryItem {
  label: string
  reason: string
}

/* --- Intérêt (libellé standard EDUPATH) → identifiant de domaine --- */
export const INTEREST_TO_DOMAIN: Record<string, string> = {
  'Sciences et santé': 'sante',
  'Informatique et technologie': 'informatique',
  'Commerce et gestion': 'gestion',
  'Langues et communication': 'langues',
  'Enseignement et social': 'social',
  'Arts et création': 'arts',
  'Bâtiment et travaux': 'genie',
  'Agriculture et environnement': 'agriculture',
}

/* --- Domaines complémentaires par domaine principal (éditorial, non obligatoire) --- */
export const COMPLEMENTARY_DOMAINS: Record<string, ComplementaryItem[]> = {
  sante: [
    { label: 'Anglais médical', reason: 'Pour lire la littérature médicale internationale et échanger avec des collègues.' },
    { label: 'Biostatistiques', reason: 'Pour comprendre les études cliniques et les données de santé.' },
    { label: 'Informatique médicale', reason: 'Pour les dossiers médicaux électroniques et la santé numérique.' },
  ],
  informatique: [
    { label: 'Anglais technique', reason: 'La documentation technique et les ressources sont majoritairement en anglais.' },
    { label: 'Mathématiques appliquées', reason: 'Bases de l’algorithmique, de la logique et de l’analyse.' },
    { label: 'Gestion de projets', reason: 'Pour mener des projets logiciels de bout en bout.' },
  ],
  gestion: [
    { label: 'Outils numériques', reason: 'Tableurs, bases de données et outils de gestion courants.' },
    { label: 'Communication', reason: 'Pour présenter, convaincre et négocier.' },
    { label: 'Analyse de données', reason: 'Pour décider sur la base de chiffres fiables.' },
  ],
  langues: [
    { label: 'Traduction technique', reason: 'Pour combiner une langue et un domaine spécialisé.' },
    { label: 'Communication interculturelle', reason: 'Pour travailler avec des publics variés.' },
    { label: 'Rédaction', reason: 'Pour produire des contenus clairs et professionnels.' },
  ],
  agriculture: [
    { label: 'Gestion de projet', reason: 'Pour coordonner des projets agricoles ou environnementaux.' },
    { label: 'Environnement', reason: 'Pour relier production et durabilité.' },
    { label: 'Informatique (SIG)', reason: 'Pour la cartographie et le suivi des parcelles.' },
  ],
  genie: [
    { label: 'Dessin technique', reason: 'Pour lire et produire des plans.' },
    { label: 'Mathématiques appliquées', reason: 'Pour le calcul de structures et de dimensionnement.' },
    { label: 'Gestion de chantier', reason: 'Pour organiser les travaux et les équipes.' },
  ],
  social: [
    { label: 'Communication', reason: 'Pour animer, écouter et transmettre.' },
    { label: 'Psychologie', reason: 'Pour mieux comprendre les comportements.' },
    { label: 'Gestion de projet', reason: 'Pour coordonner des actions éducatives ou sociales.' },
  ],
  arts: [
    { label: 'Outils numériques', reason: 'Pour le graphisme et la production assistée par ordinateur.' },
    { label: 'Communication', reason: 'Pour présenter et diffuser ses créations.' },
    { label: 'Entrepreneuriat', reason: 'Pour vivre de sa pratique créative.' },
  ],
}

/* --- Requêtes de recherche Web par domaine prioritaire --- */
export const DOMAIN_SEARCH_QUERIES: Record<string, string> = {
  sante: 'cours gratuits de biologie humaine, anatomie et physiologie pour débutants',
  informatique: 'initiation à la programmation et à l’algorithmique pour débutants',
  gestion: 'introduction à la gestion et à l’économie pour débutants',
  langues: 'ressources gratuites pour apprendre une langue étrangère pour débutants',
  agriculture: 'introduction à l’agronomie et à l’environnement pour débutants',
  genie: 'initiation aux métiers techniques et du génie pour débutants',
  social: 'introduction aux sciences de l’éducation et aux sciences sociales',
  arts: 'initiation aux arts et au design pour débutants',
}

export interface DomainLike {
  id: string
  label: string
  description: string
  specializations: string[]
  keywords: string[]
  count?: number
}

export interface OrientationResult {
  mainDomain: DomainLike | null
  priorityDomains: DomainLike[]
  secondaryDomains: DomainLike[]
  complementary: ComplementaryItem[]
  searchQuery: string
  domainIds: string[]
}

export function buildOrientation(
  profile: OrientationProfile | null | undefined,
  domains: DomainLike[],
): OrientationResult {
  const interests = profile?.interests || []
  const situation = profile?.situation || ''

  // Domaines prioritaires, dans l'ordre des intérêts renseignés.
  const priorityIds: string[] = []
  for (const interest of interests) {
    const id = INTEREST_TO_DOMAIN[interest]
    if (id && !priorityIds.includes(id)) priorityIds.push(id)
  }
  const priorityDomains = priorityIds
    .map((id) => domains.find((d) => d.id === id))
    .filter((d): d is DomainLike => Boolean(d))
  const secondaryDomains = domains.filter((d) => !priorityIds.includes(d.id))

  const mainDomain = priorityDomains[0] || null
  const complementary = mainDomain ? COMPLEMENTARY_DOMAINS[mainDomain.id] || [] : []
  const searchQuery =
    (mainDomain && DOMAIN_SEARCH_QUERIES[mainDomain.id]) || `ressources gratuites pour apprendre : ${interests[0] || 'un domaine'}`

  return {
    mainDomain,
    priorityDomains,
    secondaryDomains,
    complementary,
    searchQuery,
    domainIds: priorityIds,
  }
}
