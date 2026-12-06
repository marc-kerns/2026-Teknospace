/* ==========================================================================
   Catégories EduMaps — ÉTABLISSEMENTS POST-SECONDAIRES UNIQUEMENT.
   --------------------------------------------------------------------------
   EduMaps ne référence plus les écoles primaires/fondamentales, les collèges
   classiques ni les lycées (niveaux scolaires). Trois grandes catégories :
   1. Universités & Enseignement supérieur
   2. Écoles techniques & professionnelles
   3. Écoles de langues
   ========================================================================== */

export const CATEGORY_IMAGES = {
  university: '/assets/aistudio/edumaps_university_campus_1796445633739_a8739438.jpg',
  workshop: '/assets/aistudio/edumaps_technical_workshop_1796445635270_45527163.jpg',
  digital: '/assets/aistudio/edumaps_digital_hub_1796445634995_9bcf7c52.jpg',
}

export const EDUMAPS_CATEGORIES = [
  {
    id: 'universites',
    label: 'Universités & Enseignement supérieur',
    shortLabel: 'Universités',
    color: '#D97706',
    softBg: '#FEF3C7',
    textColor: '#92400E',
    infoHint: 'Universités, facultés, instituts et écoles supérieures spécialisées',
    imageKey: 'university',
  },
  {
    id: 'techniques',
    label: 'Écoles techniques & professionnelles',
    shortLabel: 'Techniques',
    color: '#059669',
    softBg: '#D1FAE5',
    textColor: '#065F46',
    infoHint: 'CFP, écoles techniques, informatique, métiers et formations courtes',
    imageKey: 'workshop',
  },
  {
    id: 'langues',
    label: 'Écoles de langues',
    shortLabel: 'Langues',
    color: '#DB2777',
    softBg: '#FCE7F3',
    textColor: '#9D174D',
    infoHint: 'Anglais, français, espagnol, créole haïtien',
    imageKey: 'digital',
  },
]

export const CATEGORY_MAP = Object.fromEntries(EDUMAPS_CATEGORIES.map((c) => [c.id, c]))

export const VERIFICATION_STATUS = {
  confirmed: {
    id: 'confirmed',
    label: 'Confirmé',
    description: 'Établissement et source vérifiés dans le répertoire EDUPATH AI / organismes publics.',
    badgeClass: 'bg-success-soft text-success border-success/30',
  },
  partial: {
    id: 'partial',
    label: 'Partiellement confirmé',
    description: 'Établissement réel identifié ; certains détails (frais, téléphone, date ou GPS exact) restent à confirmer.',
    badgeClass: 'bg-accent-soft text-on-accent border-accent/40',
  },
  to_verify: {
    id: 'to_verify',
    label: 'À vérifier',
    description: 'Donnée issue d’OpenStreetMap ou fiche en attente de vérification directe auprès de l’établissement.',
    badgeClass: 'bg-surface-2 text-text-soft border-line-strong',
  },
}
