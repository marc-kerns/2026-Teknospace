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
  if (!profile.level) return false
  if (!Array.isArray(profile.interests) || profile.interests.length === 0) return false
  if (!Array.isArray(profile.goals) || profile.goals.length === 0) return false
  return true
}

export type MissingProfileField = 'situation' | 'level' | 'interests' | 'goals'

export function missingProfileFields(profile: ProfileLike | null | undefined): MissingProfileField[] {
  const missing: MissingProfileField[] = []
  if (!profile?.situation) missing.push('situation')
  if (!profile?.level) missing.push('level')
  if (!Array.isArray(profile?.interests) || profile.interests.length === 0) missing.push('interests')
  if (!Array.isArray(profile?.goals) || profile.goals.length === 0) missing.push('goals')
  return missing
}
