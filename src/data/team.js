/* ==========================================================================
   team.js — Équipe TeknoSpace (données centralisées).
   --------------------------------------------------------------------------
   Modifier cette liste pour mettre à jour la section « L'équipe » de la page
   d'accueil. Les photos sont servies depuis public/images/.
   ========================================================================== */

export const TEAM_MEMBERS = [
  {
    id: 'sanons-marckevyn-kerns',
    name: 'SANON Marckevyn Kerns',
    role: 'Chef de projet',
    github: 'https://github.com/marc-kerns',
    linkedin: 'https://www.linkedin.com/in/sanon-m-kerns/',
    photoUrl: '/images/team-kerns.jpg',
    // Cadrage de la photo dans l'avatar circulaire (object-position). 0% = haut
    // de l'image, 100% = bas. Valeur ajustée pour que la tête soit bien visible.
    objectPosition: '50% 10%',
  },
  {
    id: 'jean-baptiste-samuel',
    name: 'JEAN BAPTISTE Samuel',
    role: 'Développeur Frontend',
    github: 'https://github.com/TeknoPlus5o9',
    linkedin: 'https://www.linkedin.com/in/samuel-jean-baptiste-0b9b90332/',
    photoUrl: '/images/team-samuel.jpg',
    objectPosition: '50% 10%',
  },
  {
    id: 'aristhene-sainvilus-vladimir-antoine',
    name: 'ARISTHENE SAINVILUS Vladimir A.',
    role: 'Développeur Backend et IA',
    github: 'https://github.com/Christian667z',
    linkedin: '',
    photoUrl: '/images/team-antoine.jpg',
    objectPosition: '50% 10%',
  },
]
