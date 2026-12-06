/* ==========================================================================
   domains.js — Domaines d'études (base éditoriale évolutive).
   --------------------------------------------------------------------------
   Domaines GÉNÉRAUX (possibilités) : libellés, description, spécialisations
   usuelles et mots-clés de correspondance. Ces mots-clés sont utilisés pour
   relier chaque domaine aux FORMATIONS RÉELLEMENT proposées par les
   établissements EduMaps (jamais un programme n'est inventé).
   ========================================================================== */

export const STUDY_DOMAINS = [
  {
    id: 'informatique',
    label: 'Informatique et technologies',
    description: 'Étude des systèmes informatiques, du développement logiciel et des réseaux.',
    specializations: ['Développement logiciel', 'Intelligence artificielle', 'Cybersécurité', 'Réseaux'],
    keywords: ['informatique', 'logiciel', 'programmation', 'reseau', 'numerique', 'telecommunication', 'web'],
  },
  {
    id: 'sante',
    label: 'Sciences médicales et de la santé',
    description: 'Étude de la médecine, de la pharmacie et des soins de santé.',
    specializations: ['Médecine', 'Sciences infirmières', 'Pharmacie', 'Biologie médicale'],
    keywords: ['medecine', 'sante', 'infirmier', 'pharmacie', 'biologie medicale', 'sante publique'],
  },
  {
    id: 'gestion',
    label: 'Gestion, économie et administration',
    description: 'Étude de la gestion des organisations, de la finance et de l’économie.',
    specializations: ['Gestion d’entreprise', 'Finance et comptabilité', 'Sciences économiques', 'Administration'],
    keywords: ['gestion', 'economie', 'finance', 'comptabilite', 'administration', 'commerce', 'management'],
  },
  {
    id: 'langues',
    label: 'Langues et communication',
    description: 'Étude des langues, de la traduction et de la communication.',
    specializations: ['Langues vivantes', 'Traduction', 'Communication', 'Journalisme'],
    keywords: ['langue', 'communication', 'anglais', 'francais', 'espagnol', 'traduction'],
  },
  {
    id: 'agriculture',
    label: 'Agriculture et environnement',
    description: 'Étude de l’agronomie, de l’environnement et des sciences vétérinaires.',
    specializations: ['Agronomie', 'Génie rural', 'Environnement', 'Médecine vétérinaire'],
    keywords: ['agriculture', 'agronomie', 'environnement', 'veterinaire', 'rural', 'agroeconomie'],
  },
  {
    id: 'genie',
    label: 'Génie et métiers techniques',
    description: 'Étude des sciences de l’ingénieur et des métiers techniques.',
    specializations: ['Génie civil', 'Électricité', 'Mécanique', 'Topographie'],
    keywords: ['genie', 'technique', 'batiment', 'electricite', 'mecanique', 'construction', 'topographie'],
  },
  {
    id: 'social',
    label: 'Enseignement et sciences sociales',
    description: 'Étude de l’éducation, de la psychologie et des sciences humaines et sociales.',
    specializations: ['Sciences de l’éducation', 'Psychologie', 'Travail social', 'Sciences humaines'],
    keywords: ['enseignement', 'education', 'pedagogie', 'psychologie', 'travail social', 'sciences sociales', 'sciences humaines', 'sociologie'],
  },
  {
    id: 'arts',
    label: 'Arts et création',
    description: 'Étude des arts visuels, du design et de la création.',
    specializations: ['Arts visuels', 'Design', 'Architecture', 'Graphisme'],
    keywords: ['art', 'creation', 'design', 'architecture', 'musique', 'beaux-arts', 'graphisme'],
  },
]
