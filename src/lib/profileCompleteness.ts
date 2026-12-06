/* ==========================================================================
   profileCompleteness.ts — Vérification centralisée de la complétion du profil.
   --------------------------------------------------------------------------
   Un profil est « complet » pour une personnalisation quand on dispose de :
   • la situation académique (qui distingue déjà NS3 / NS4),
   • au moins un centre d'intérêt,
   • au moins un objectif.
   Le « niveau » (NS1-NS4) n'est plus exigé : il faisait double emploi avec la
   situation académique et n'est plus demandé dans l'interface. Le champ reste
   conservé dans les données pour les profils existants.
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
  return true
}

export type MissingProfileField = 'situation' | 'interests' | 'goals'

export function missingProfileFields(profile: ProfileLike | null | undefined): MissingProfileField[] {
  const missing: MissingProfileField[] = []
  if (!profile?.situation) missing.push('situation')
  if (!Array.isArray(profile?.interests) || profile.interests.length === 0) missing.push('interests')
  if (!Array.isArray(profile?.goals) || profile.goals.length === 0) missing.push('goals')
  return missing
}
