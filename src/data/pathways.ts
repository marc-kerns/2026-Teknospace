/* ==========================================================================
   pathways.js — Base éditoriale des parcours académiques par domaine.
   --------------------------------------------------------------------------
   Définit, pour chaque domaine d'études, les GRANDES ÉTAPES d'un cursus type
   (nom, niveau, durée indicative, conditions, actions, aboutissement) ainsi
   que les PERSPECTIVES INTERNATIONALES.

   Règles de fiabilité :
   • Les durées sont INDICATIVES et libellées comme telles ; elles varient
     selon les systèmes éducatifs et le rythme de l'élève.
   • Aucun établissement ni programme n'est inventé ici : les établissements
     proviennent d'EduMaps (base locale) ou d'une recherche Web réelle.
   • Les informations internationales décrivent des voies GÉNÉRALES connues
     (LMD, etc.) ; elles doivent être vérifiées auprès des sources officielles.
   ========================================================================== */

export interface PathwayStage {
  id: string
  title: string
  level: string
  duration: string // durée indicative (ex. « 3 ans ») ou « Variable »
  kind: 'etudes' | 'formation' | 'diplome' | 'competences' | 'etape' | 'objectif'
  prerequisites: string[]
  nextActions: string[]
  outcome: string
}

export interface InternationalOption {
  country: string
  access: string
  institutions: string // exemples génériques, à vérifier
  admission: string
  language: string
  recognition: string
  duration: string
  funding: string
  officialSteps: string
  note: string
}

export interface AcademicPathway {
  label: string
  stages: PathwayStage[]
  international: InternationalOption[]
}

export const ACADEMIC_PATHWAYS: Record<string, AcademicPathway> = {
  sante: {
    label: 'Sciences de la santé et médecine',
    stages: [
      {
        id: 'secondaire',
        title: 'Terminer les études secondaires',
        level: 'Études secondaires',
        duration: 'NS3 → NS4 → bac (indicatif)',
        kind: 'etudes',
        prerequisites: [],
        nextActions: ['Consolider les sciences (SVT, chimie)', 'Préparer le bac'],
        outcome: 'Baccalauréat',
      },
      {
        id: 'admission',
        title: "Concours d'admission en faculté de médecine",
        level: 'Admission universitaire',
        duration: 'Variable',
        kind: 'formation',
        prerequisites: ['Baccalauréat (ou équivalent)', 'Dossier et/ou concours'],
        nextActions: ['Identifier les facultés (UEH et autres)', 'Préparer le concours'],
        outcome: 'Admission en médecine',
      },
      {
        id: 'preclinique',
        title: 'Cycle de base / sciences précliniques',
        level: 'Formation universitaire en médecine',
        duration: '2 à 3 ans (indicatif)',
        kind: 'formation',
        prerequisites: ['Admission validée'],
        nextActions: ['Valider les sciences fondamentales', 'Anatomie, physiologie'],
        outcome: 'Validation du cycle préclinique',
      },
      {
        id: 'clinique',
        title: 'Cycle clinique / externat',
        level: 'Formation clinique',
        duration: '2 à 3 ans (indicatif)',
        kind: 'formation',
        prerequisites: ['Cycle préclinique validé'],
        nextActions: ['Stages hospitaliers', 'Sémiologie, services cliniques'],
        outcome: 'Validation du cycle clinique',
      },
      {
        id: 'internat',
        title: 'Internat / année de service',
        level: 'Formation clinique',
        duration: '1 à 2 ans (indicatif)',
        kind: 'formation',
        prerequisites: ['Cycle clinique validé'],
        nextActions: ['Rotations en milieu hospitalier', 'Service social'],
        outcome: 'Fin du cursus de base',
      },
      {
        id: 'diplome',
        title: 'Diplôme de docteur en médecine',
        level: 'Diplôme de médecine',
        duration: 'Selon le système éducatif',
        kind: 'diplome',
        prerequisites: ['Tous les cycles validés', 'Thèse / examen final selon le pays'],
        nextActions: ['Soutenir la thèse ou passer l’examen final'],
        outcome: 'Diplôme de docteur en médecine',
      },
      {
        id: 'specialisation',
        title: 'Spécialisation / résidanat',
        level: 'Formation postdoctorale / spécialisation',
        duration: '3 à 5 ans (variable selon la spécialité)',
        kind: 'formation',
        prerequisites: ['Diplôme de médecine', 'Concours de spécialité selon le pays'],
        nextActions: ['Choisir une spécialité', 'S’inscrire au résidanat'],
        outcome: 'Spécialisation (pédiatrie, chirurgie…)',
      },
    ],
    international: [
      {
        country: 'République dominicaine',
        access: 'Accès possible après le secondaire (programmes de médecine en espagnol).',
        institutions: 'Universités dominicaines de médecine (à vérifier).',
        admission: 'Baccalauréat + tests d’entrée selon l’université.',
        language: 'Espagnol.',
        recognition: 'Reconnaissance du diplôme en Haïti à vérifier (procédure de validation).',
        duration: '~6 ans (indicatif).',
        funding: 'Frais de scolarité à prévoir ; bourses à vérifier.',
        officialSteps: 'Consulter le ministère de l’Enseignement supérieur dominicain.',
        note: 'Distinguer les études et l’autorisation d’exercer ensuite.',
      },
      {
        country: 'France',
        access: 'Après le secondaire : PASS/L.AS (1re année) puis études de médecine.',
        institutions: 'Facultés de médecine françaises (à vérifier).',
        admission: 'Sélection via PASS/L.AS ; concours très sélectif.',
        language: 'Français (niveau avancé requis).',
        recognition: 'Diplôme français ; exercice en Haïti soumis à validation.',
        duration: '6 à 10 ans selon spécialité (indicatif).',
        funding: 'Bourses possibles (Campus France, etc.) à vérifier.',
        officialSteps: 'Campus France, Parcoursup, ministère de l’Enseignement supérieur.',
        note: 'Admission jamais garantie ; procédure de reconnaissance professionnelle distincte.',
      },
      {
        country: 'Canada',
        access: 'Après le secondaire : études pré-médicales puis faculté de médecine.',
        institutions: 'Universités canadiennes (à vérifier).',
        admission: 'Très sélectif ; prérequis universitaires + MCAT selon province.',
        language: 'Français ou anglais selon la province.',
        recognition: 'Diplôme canadien ; retour en Haïti soumis à validation.',
        duration: '8 ans et plus (indicatif).',
        funding: 'Frais élevés ; bourses à vérifier.',
        officialSteps: 'Sites des universités et organismes provinciaux.',
        note: 'Admission très compétitive.',
      },
      {
        country: 'États-Unis',
        access: 'Après le secondaire : bachelor (4 ans) puis faculté de médecine (MD).',
        institutions: 'Universités américaines (à vérifier).',
        admission: 'Bachelor + MCAT + candidature (AMCAS).',
        language: 'Anglais.',
        recognition: 'MD américain ; exercice à l’étranger soumis à validation.',
        duration: '11 ans et plus (indicatif).',
        funding: 'Coût très élevé ; bourses à vérifier.',
        officialSteps: 'AMCAS, sites des universités.',
        note: 'Coût et sélectivité très élevés.',
      },
    ],
  },

  informatique: {
    label: 'Informatique et technologies',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer les mathématiques', 'S’initier à la programmation'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence ou formation technique en informatique', level: 'Formation universitaire', duration: '3 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir université ou école technique', 'Apprendre les bases (algorithmique, programmation)'], outcome: 'Licence / diplôme technique' },
      { id: 'specialisation', title: 'Spécialisation ou certifications', level: 'Formation avancée', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence ou base solide'], nextActions: ['Choisir une spécialité (web, données, réseaux…)', 'Obtenir des certifications'], outcome: 'Spécialisation / certification' },
      { id: 'projet', title: 'Projets et première expérience', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: ['Compétences de base'], nextActions: ['Réaliser des projets', 'Stage ou premier emploi'], outcome: 'Portfolio / première expérience' },
      { id: 'carriere', title: 'Débuter ou approfondir sa carrière', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Formation continue'], outcome: 'Emploi / évolution' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : BUT/Licence informatique puis master.', institutions: 'Universités et écoles d’ingénieurs (à vérifier).', admission: 'Candidature via Parcoursup / Campus France.', language: 'Français.', recognition: 'Diplôme français reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses Campus France à vérifier.', officialSteps: 'Campus France, Parcoursup.', note: '' },
      { country: 'Canada', access: 'Après le secondaire : DEC/CEGEP ou bachelor.', institutions: 'Collèges et universités (à vérifier).', admission: 'Candidature directe aux établissements.', language: 'Français ou anglais.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 4 ans (indicatif).', funding: 'Frais élevés ; bourses à vérifier.', officialSteps: 'Sites des établissements.', note: '' },
    ],
  },

  genie: {
    label: 'Génie et métiers techniques',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer maths et physique'], outcome: 'Baccalauréat (série scientifique)' },
      { id: 'prepa', title: 'Préparation scientifique ou tronc commun', level: 'Formation préparatoire', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Bac scientifique'], nextActions: ['Valider les mathématiques et la physique'], outcome: 'Admission en cycle ingénieur' },
      { id: 'ingenieur', title: 'Cycle d’ingénieur ou licence génie civil', level: 'Formation universitaire', duration: '3 à 5 ans (indicatif)', kind: 'formation', prerequisites: ['Prépa ou licence'], nextActions: ['Choisir une spécialité (civil, électrique…)', 'Projets techniques'], outcome: 'Diplôme d’ingénieur / licence' },
      { id: 'stage', title: 'Stage et première expérience', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Stage en entreprise', 'Chantier / bureau d’études'], outcome: 'Première expérience' },
      { id: 'carriere', title: 'Exercer ou se spécialiser', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Ordre professionnel si requis'], outcome: 'Emploi / spécialisation' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : prépa ou BUT puis école d’ingénieurs.', institutions: 'Écoles d’ingénieurs (à vérifier).', admission: 'Concours ou dossier.', language: 'Français.', recognition: 'Diplôme reconnu selon procédure.', duration: '5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
      { country: 'Canada', access: 'Après le secondaire : bachelor en génie.', institutions: 'Universités (à vérifier).', admission: 'Candidature directe.', language: 'Français ou anglais.', recognition: 'Diplôme reconnu selon procédure.', duration: '4 ans (indicatif).', funding: 'Frais élevés.', officialSteps: 'Sites des universités.', note: '' },
    ],
  },

  gestion: {
    label: 'Gestion, économie et administration',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer maths et français'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence en gestion, économie ou comptabilité', level: 'Formation universitaire', duration: '3 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir une filière (gestion, économie, comptabilité)'], outcome: 'Licence' },
      { id: 'master', title: 'Master ou spécialisation professionnelle', level: 'Formation avancée', duration: '2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence'], nextActions: ['Choisir une spécialisation (finance, marketing…)'], outcome: 'Master / spécialisation' },
      { id: 'experience', title: 'Stage et première expérience', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Stage', 'Premier emploi'], outcome: 'Première expérience' },
      { id: 'carriere', title: 'Évoluer dans sa carrière', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Certifications'], outcome: 'Emploi / évolution' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : licence puis master en économie/gestion.', institutions: 'Universités et écoles de commerce (à vérifier).', admission: 'Parcoursup / Campus France.', language: 'Français.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
    ],
  },

  droit: {
    label: 'Droit',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer français et expression'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence en droit', level: 'Formation universitaire', duration: '3 à 4 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir une faculté de droit'], outcome: 'Licence en droit' },
      { id: 'master', title: 'Master ou spécialisation juridique', level: 'Formation avancée', duration: '2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence'], nextActions: ['Choisir une spécialité'], outcome: 'Master' },
      { id: 'barreau', title: 'Examen d’entrée au barreau / stage professionnel', level: 'Formation professionnelle', duration: 'Variable', kind: 'diplome', prerequisites: ['Master ou licence selon pays'], nextActions: ['Préparer le barreau', 'Stage'], outcome: 'Autorisation d’exercer' },
      { id: 'carriere', title: 'Exercer comme juriste / avocat', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler / ouvrir un cabinet'], outcome: 'Emploi / exercice' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : licence de droit puis master.', institutions: 'Facultés de droit (à vérifier).', admission: 'Parcoursup / Campus France.', language: 'Français.', recognition: 'Exercice en Haïti soumis à validation.', duration: '5 ans et plus (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
    ],
  },

  social: {
    label: 'Enseignement et sciences sociales',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer français et culture générale'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence en éducation, psychologie ou sciences sociales', level: 'Formation universitaire', duration: '3 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir une filière'], outcome: 'Licence' },
      { id: 'formation', title: 'Formation pédagogique ou spécialisation', level: 'Formation avancée', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence'], nextActions: ['Formation à l’enseignement', 'Spécialisation'], outcome: 'Qualification / master' },
      { id: 'pratique', title: 'Stage et pratique professionnelle', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Stage en établissement', 'Encadrement'], outcome: 'Première expérience' },
      { id: 'carriere', title: 'Exercer (enseigner, accompagner…)', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Concours si requis'], outcome: 'Emploi' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : licence en sciences de l’éducation.', institutions: 'Universités (à vérifier).', admission: 'Parcoursup / Campus France.', language: 'Français.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
    ],
  },

  agriculture: {
    label: 'Agriculture et environnement',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Renforcer les sciences de la vie'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence en agronomie ou environnement', level: 'Formation universitaire', duration: '3 à 5 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir une faculté d’agronomie'], outcome: 'Licence / ingénieur agronome' },
      { id: 'specialisation', title: 'Spécialisation ou master', level: 'Formation avancée', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence'], nextActions: ['Choisir une spécialité'], outcome: 'Master / spécialisation' },
      { id: 'pratique', title: 'Stage et expérience de terrain', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Projets agricoles', 'Terrain'], outcome: 'Première expérience' },
      { id: 'carriere', title: 'Exercer dans le secteur', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Projets / entreprise'], outcome: 'Emploi' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : BTSA / licence / école d’agronomie.', institutions: 'Écoles d’agronomie (à vérifier).', admission: 'Parcoursup / Campus France.', language: 'Français.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
    ],
  },

  arts: {
    label: 'Arts et création',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Développer un portfolio', 'Pratiquer'], outcome: 'Baccalauréat' },
      { id: 'formation', title: 'Formation en arts, design ou architecture', level: 'Formation supérieure', duration: '3 à 5 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat', 'Portfolio selon la filière'], nextActions: ['Choisir une école', 'Préparer un portfolio'], outcome: 'Diplôme d’art / design / architecture' },
      { id: 'specialisation', title: 'Spécialisation ou master', level: 'Formation avancée', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Diplôme'], nextActions: ['Choisir une spécialité'], outcome: 'Master' },
      { id: 'pratique', title: 'Projets et première expérience', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Projets personnels', 'Expositions / commandes'], outcome: 'Portfolio / expérience' },
      { id: 'carriere', title: 'Vivre de sa pratique créative', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Développer son activité', 'Réseau'], outcome: 'Activité / emploi' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : écoles d’art ou licence arts.', institutions: 'Écoles d’art (à vérifier).', admission: 'Concours ou dossier.', language: 'Français.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus Art / Campus France.', note: '' },
    ],
  },

  langues: {
    label: 'Langues et communication',
    stages: [
      { id: 'secondaire', title: 'Terminer les études secondaires', level: 'Études secondaires', duration: 'NS3 → NS4 → bac', kind: 'etudes', prerequisites: [], nextActions: ['Pratiquer les langues'], outcome: 'Baccalauréat' },
      { id: 'licence', title: 'Licence en langues ou communication', level: 'Formation universitaire', duration: '3 ans (indicatif)', kind: 'formation', prerequisites: ['Baccalauréat'], nextActions: ['Choisir une filière'], outcome: 'Licence' },
      { id: 'specialisation', title: 'Spécialisation (traduction, interprétation…)', level: 'Formation avancée', duration: '1 à 2 ans (indicatif)', kind: 'formation', prerequisites: ['Licence'], nextActions: ['Choisir une spécialité'], outcome: 'Master / spécialisation' },
      { id: 'pratique', title: 'Pratique et première expérience', level: 'Expérience pratique', duration: 'En continu', kind: 'competences', prerequisites: [], nextActions: ['Traductions', 'Communication'], outcome: 'Expérience' },
      { id: 'carriere', title: 'Exercer (traduction, enseignement…)', level: 'Vie professionnelle', duration: 'Selon le projet', kind: 'objectif', prerequisites: [], nextActions: ['Postuler', 'Freelance'], outcome: 'Emploi' },
    ],
    international: [
      { country: 'France', access: 'Après le bac : licence LLCE/LEA.', institutions: 'Universités (à vérifier).', admission: 'Parcoursup / Campus France.', language: 'Français + langue cible.', recognition: 'Diplôme reconnu selon procédure.', duration: '3 à 5 ans (indicatif).', funding: 'Bourses à vérifier.', officialSteps: 'Campus France.', note: '' },
    ],
  },
}

export function pathwayForDomain(domainId: string): AcademicPathway | null {
  return ACADEMIC_PATHWAYS[domainId] || null
}
