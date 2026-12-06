/* ==========================================================================
   careers.js — Carrières et métiers (base éditoriale évolutive).
   --------------------------------------------------------------------------
   Informations GÉNÉRALES sur les métiers (missions, compétences, études,
   secteurs). Aucun salaire, taux d'emploi ni débouché garanti n'est indiqué.
   La mention « établissements » relie chaque carrière aux formations réellement
   proposées par les établissements EduMaps (via les mots-clés du domaine).
   ========================================================================== */

export const CAREERS = {
  sante: [
    {
      id: 'medecin',
      title: 'Médecin',
      summary: 'Diagnostique les maladies et soigne les patients.',
      missions: ['Examiner les patients', 'Établir des diagnostics', 'Prescrire des traitements et assurer le suivi'],
      skills: ['Sciences biologiques et médicales', 'Empathie et écoute', 'Rigueur et méthode'],
      studies: 'Études de médecine (plusieurs années) puis spécialisation éventuelle.',
      sectors: ['Hôpitaux publics et privés', 'Cliniques', 'Organisations de santé'],
      haiti: 'L’UEH forme des médecins (facultés à Port-au-Prince et en régions).',
    },
    {
      id: 'infirmier',
      title: 'Infirmier / Infirmière',
      summary: 'Accompagne les patients et applique les soins prescrits.',
      missions: ['Réaliser les soins', 'Surveiller l’état des patients', 'Éduquer les patients et leurs proches'],
      skills: ['Soins et hygiène', 'Communication', 'Sens de l’organisation'],
      studies: 'Formation en sciences infirmières (diplôme ou licence).',
      sectors: ['Hôpitaux', 'Centres de santé', 'Soins à domicile'],
      haiti: 'École nationale d’infirmières et écoles reconnues forment au métier.',
    },
    {
      id: 'pharmacien',
      title: 'Pharmacien',
      summary: 'Prépare et délivre les médicaments, conseille les patients.',
      missions: ['Délivrer les médicaments', 'Conseiller sur les traitements', 'Contrôler la qualité et la sécurité'],
      skills: ['Pharmacologie', 'Précision', 'Conseil et pédagogie'],
      studies: 'Études de pharmacie.',
      sectors: ['Pharmacies', 'Industrie pharmaceutique', 'Laboratoires'],
      haiti: 'La faculté de pharmacie de l’UEH forme des pharmaciens.',
    },
  ],
  informatique: [
    {
      id: 'developpeur',
      title: 'Développeur logiciel',
      summary: 'Conçoit et développe des applications et des sites.',
      missions: ['Écrire du code', 'Tester et corriger', 'Collaborer en équipe'],
      skills: ['Programmation', 'Logique et algorithmique', 'Résolution de problèmes'],
      studies: 'Formation en informatique (université, écoles techniques ou autodidacte).',
      sectors: ['Entreprises tech', 'Freelance', 'Banques et ONG'],
      haiti: 'Des écoles techniques et facultés d’informatique forment au développement.',
    },
    {
      id: 'administrateur-reseau',
      title: 'Administrateur systèmes et réseaux',
      summary: 'Installe, configure et maintient les systèmes informatiques.',
      missions: ['Gérer les serveurs', 'Assurer la sécurité', 'Diagnostiquer les pannes'],
      skills: ['Réseaux', 'Systèmes d’exploitation', 'Sécurité informatique'],
      studies: 'Formation technique en informatique ou réseaux.',
      sectors: ['Opérateurs télécoms', 'Entreprises', 'Administrations'],
      haiti: 'Les opérateurs et entreprises recrutent des profils réseaux.',
    },
  ],
  gestion: [
    {
      id: 'comptable',
      title: 'Comptable',
      summary: 'Tient et contrôle les comptes d’une organisation.',
      missions: ['Enregistrer les opérations', 'Préparer les états financiers', 'Veiller à la conformité'],
      skills: ['Comptabilité', 'Rigueur', 'Maîtrise des outils numériques'],
      studies: 'Formation en comptabilité ou gestion.',
      sectors: ['Cabinets comptables', 'Entreprises', 'Administrations'],
      haiti: 'La comptabilité est un débouché courant des études de gestion.',
    },
    {
      id: 'gestionnaire-projet',
      title: 'Gestionnaire de projet',
      summary: 'Planifie et coordonne des projets de bout en bout.',
      missions: ['Définir les objectifs', 'Coordonner les équipes', 'Suivre le budget et les délais'],
      skills: ['Organisation', 'Communication', 'Leadership'],
      studies: 'Formation en gestion, management ou spécialisation en gestion de projet.',
      sectors: ['ONG', 'Entreprises', 'Administrations'],
      haiti: 'Les ONG et institutions recrutent des profils en gestion de projet.',
    },
  ],
}

export const CAREERS_BY_DOMAIN = CAREERS

export function careersForDomains(domainIds) {
  const result = []
  for (const id of domainIds || []) {
    for (const c of CAREERS[id] || []) result.push({ ...c, domainId: id })
  }
  return result
}

/* --- Liste aplatie de toutes les carrières (avec leur domaine) --- */
export function findAllCareers() {
  const result = []
  for (const [domainId, list] of Object.entries(CAREERS)) {
    for (const c of list) result.push({ ...c, domainId })
  }
  return result
}

function norm(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/* --- Retrouve la carrière la plus proche d'un texte libre (objectif saisi). --- */
export function findCareerByText(text) {
  const n = norm(text)
  if (!n) return null
  const all = findAllCareers()
  const byTitle = all.find((c) => n.includes(norm(c.title)) || norm(c.title).includes(n))
  if (byTitle) return byTitle
  const bySkill = all.find((c) => (c.skills || []).some((s) => s && n.includes(norm(s))))
  if (bySkill) return bySkill
  return null
}
