/* ==========================================================================
   profileCompleteness.ts — Vérification centralisée de la complétion du profil.
   --------------------------------------------------------------------------
   Un profil est « complet » pour une personnalisation quand on dispose de :
   • la situation académique,
   • le niveau (ou domaine),
   • au moins un centre d'intérêt,
   • au moins un objectif.
   Le prénom seul ne suffit jamais. Fonctions pures, réutilisables et testables.
   ========================================================================== */

export interface ProfileLike {
  situation?: string
  level?: string
  interests?: string[]
  goals?: string[]
}

export function isProfileComplete(profile: ProfileLike | null | undefined): boolean {
  if (!profile) return false
  if (!profile.situation) return false
  if (!Array.isArray(profile.interests) || profile.interests.length === 0) return false
  if (!Array.isArray(profile.goals) || profile.goals.length === 0) return false
  // Le « niveau » (NS1-NS4) n'est exigé que pour les situations du secondaire ;
  // pour le post-secondaire (secondaire terminé, université, diplômé, apprentissage),
  // la situation + intérêts + objectifs suffisent.
  if (profile.situation === 'ns3' || profile.situation === 'ns4') {
    if (!profile.level) return false
  }
  return true
}

export type MissingProfileField = 'situation' | 'level' | 'interests' | 'goals'

export function missingProfileFields(profile: ProfileLike | null | undefined): MissingProfileField[] {
  const missing: MissingProfileField[] = []
  if (!profile?.situation) missing.push('situation')
  if (!Array.isArray(profile?.interests) || profile.interests.length === 0) missing.push('interests')
  if (!Array.isArray(profile?.goals) || profile.goals.length === 0) missing.push('goals')
  if ((profile?.situation === 'ns3' || profile?.situation === 'ns4') && !profile?.level) missing.push('level')
  return missing
}
