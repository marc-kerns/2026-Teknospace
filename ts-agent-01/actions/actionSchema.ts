/**
 * [TSA:FICHIER] actionSchema.ts
 * RÔLE      : Définit et valide la liste blanche stricte des actions d'interface autorisées (côté serveur et côté client).
 * MODIFIER SI : « je veux autoriser une nouvelle route interne ou ajuster les champs d'une action » → éditer ALLOWED_INTERNAL_ROUTES ou les schémas ci-dessous.
 * DÉPEND DE : zod
 */
import { z } from 'zod'

// [TSA:ACTION] [TSA:GUARD] Liste blanche unique des types d'actions d'interface autorisés.
export const ALLOWED_ACTION_TYPES = [
  'map.setFilter',
  'map.fitBounds',
  'map.openCard',
  'map.compare',
  'map.route',
  'profile.update',
  'roadmap.add',
  'roadmap.preview',
  'ui.showResources',
  'ui.setPreference',
  'ui.navigate',
  'ui.openWebPage',
] as const

// [TSA:EDIT-HERE] Routes internes autorisées pour l'action ui.navigate (aucune URL externe tolérée).
export const ALLOWED_INTERNAL_ROUTES = [
  '/',
  '/avant-de-commencer',
  '/tableau-de-bord',
  '/mon-parcours',
  '/mes-pistes',
  '/edumaps',
  '/carte',
  '/ressources',
  '/evaluation',
  '/progression',
  '/assistant',
  '/chat',
  '/profil',
  '/mes-documents',
  '/aide',
  '/confidentialite',
  '/connexion',
  '/login',
  '/bienvenue',
  '/admin',
  '/explorer',
  '/filieres/choisir',
  '/filieres/technologiques',
  '/filieres/pedagogique',
  '/filieres/comparateur',
  '/filieres/guide',
  '/filieres/guide/resume',
  '/filieres/ancien-nouveau',
  '/filieres/sources',
] as const

// [TSA:GUARD] Vérifie qu'une URL externe est un lien web public sûr (http/https uniquement, sans hôte local ni IP privée).
export function isSafePublicWebUrl(rawUrl: string): boolean {
  const value = String(rawUrl || '').trim()
  if (!value || value.length > 500 || /\s/.test(value)) return false
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
  if (parsed.username || parsed.password) return false

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (!host || !host.includes('.')) return false
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return false
  }
  return true
}

// [TSA:EDIT-HERE] Limites territoriales d'Haïti utilisées pour borner map.fitBounds.
const HAITI_BOUNDS_LIMIT = {
  minLng: -75.0,
  maxLng: -71.0,
  minLat: 17.5,
  maxLat: 20.5,
} as const

const SafeShortText = z.string().trim().min(1).max(120)

const MapSetFilterSchema = z.object({
  type: z.literal('map.setFilter'),
  payload: z.object({
    query: z.string().trim().max(100).optional(),
    categories: z.array(SafeShortText).max(10).optional(),
    department: z.string().trim().max(50).optional(),
    verificationFilter: z.enum(['all', 'confirmed', 'partial_verify']).optional(),
  }),
})

const MapFitBoundsSchema = z.object({
  type: z.literal('map.fitBounds'),
  payload: z.object({
    bounds: z
      .tuple([
        z.number().min(HAITI_BOUNDS_LIMIT.minLng).max(HAITI_BOUNDS_LIMIT.maxLng),
        z.number().min(HAITI_BOUNDS_LIMIT.minLat).max(HAITI_BOUNDS_LIMIT.maxLat),
        z.number().min(HAITI_BOUNDS_LIMIT.minLng).max(HAITI_BOUNDS_LIMIT.maxLng),
        z.number().min(HAITI_BOUNDS_LIMIT.minLat).max(HAITI_BOUNDS_LIMIT.maxLat),
      ])
      .optional(),
    center: z
      .tuple([
        z.number().min(HAITI_BOUNDS_LIMIT.minLng).max(HAITI_BOUNDS_LIMIT.maxLng),
        z.number().min(HAITI_BOUNDS_LIMIT.minLat).max(HAITI_BOUNDS_LIMIT.maxLat),
      ])
      .optional(),
    zoom: z.number().min(5).max(18).optional(),
    department: z.string().trim().max(50).optional(),
  }),
})

const MapOpenCardSchema = z.object({
  type: z.literal('map.openCard'),
  payload: z.object({
    establishmentId: z.string().trim().min(2).max(80),
  }),
})

const MapCompareSchema = z.object({
  type: z.literal('map.compare'),
  payload: z.object({
    establishmentIds: z.array(z.string().trim().min(2).max(80)).min(1).max(4),
  }),
})

const MapRouteSchema = z.object({
  type: z.literal('map.route'),
  payload: z.object({
    destinationId: z.string().trim().min(2).max(80).optional(),
    destinationQuery: z.string().trim().min(2).max(120).optional(),
    originLabel: z.string().trim().min(2).max(100).optional(),
    originCoords: z
      .tuple([
        z.number().min(HAITI_BOUNDS_LIMIT.minLng).max(HAITI_BOUNDS_LIMIT.maxLng),
        z.number().min(HAITI_BOUNDS_LIMIT.minLat).max(HAITI_BOUNDS_LIMIT.maxLat),
      ])
      .optional(),
    travelMode: z.enum(['driving', 'walking', 'cycling']).optional(),
  }),
})

const ProfileUpdateSchema = z.object({
  type: z.literal('profile.update'),
  payload: z.object({
    level: z.string().trim().max(30).optional(),
    department: z.string().trim().max(50).optional(),
    commune: z.string().trim().max(80).optional(),
    interests: z.array(SafeShortText).max(10).optional(),
    goals: z.array(SafeShortText).max(10).optional(),
    constraints: z.array(SafeShortText).max(10).optional(),
    school: z.string().trim().max(100).optional(),
    academicNotes: z.string().trim().max(400).optional(),
  }),
})

const RoadmapAddSchema = z.object({
  type: z.literal('roadmap.add'),
  payload: z.object({
    objective: z.string().trim().min(1).max(200).optional(),
    step: z.string().trim().min(1).max(160).optional(),
  }),
})

// Propose une PRÉVISUALISATION de parcours (non enregistrée). L'objectif est
// libre (ex. « ingénieur biomédical ») ; le client construit le parcours
// déterministe à partir du profil, sans rien inventer.
const RoadmapPreviewSchema = z.object({
  type: z.literal('roadmap.preview'),
  payload: z.object({
    objective: z.string().trim().min(2).max(200),
  }),
})

const UiShowResourcesSchema = z.object({
  type: z.literal('ui.showResources'),
  payload: z.object({
    query: z.string().trim().max(100).optional(),
    category: z.string().trim().max(60).optional(),
    tag: z.string().trim().max(60).optional(),
    tab: z.enum(['all', 'saved', 'cited']).optional(),
  }),
})

const UiSetPreferenceSchema = z.object({
  type: z.literal('ui.setPreference'),
  payload: z.object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    langue: z.enum(['fr', 'ht']).optional(),
  }),
})

const ValidUiNavigateSchema = z.object({
  type: z.literal('ui.navigate'),
  payload: z.object({
    to: z
      .string()
      .trim()
      .refine(
        (route) =>
          (ALLOWED_INTERNAL_ROUTES as readonly string[]).includes(route) ||
          /^\/ressources\/[a-z0-9-]+$/i.test(route) ||
          /^\/filieres\/series\/[a-z0-9-]+$/i.test(route),
        { message: 'Route interne non autorisée.' },
      ),
  }),
})

const UiOpenWebPageSchema = z.object({
  type: z.literal('ui.openWebPage'),
  payload: z.object({
    url: z
      .string()
      .trim()
      .max(500)
      .refine(isSafePublicWebUrl, { message: 'URL web publique https:// ou http:// invalide ou interdite.' }),
    title: z.string().trim().min(1).max(120).optional(),
  }),
})

// [TSA:ACTION] Union discriminée stricte validant chaque action d'interface.
export const AgentActionSchema = z.discriminatedUnion('type', [
  MapSetFilterSchema,
  MapFitBoundsSchema,
  MapOpenCardSchema,
  MapCompareSchema,
  MapRouteSchema,
  ProfileUpdateSchema,
  RoadmapAddSchema,
  RoadmapPreviewSchema,
  UiShowResourcesSchema,
  UiSetPreferenceSchema,
  ValidUiNavigateSchema,
  UiOpenWebPageSchema,
])

export type AgentAction = z.infer<typeof AgentActionSchema>

export function isMapAction(action: { type?: string }): boolean {
  return typeof action?.type === 'string' && action.type.startsWith('map.')
}

// [TSA:GUARD] [TSA:ACTION] Valide une action candidate et retourne un résultat typé sans jamais lever d'exception non contrôlée.
export function validateAgentAction(
  candidate: unknown,
): { ok: true; action: AgentAction } | { ok: false; reason: string } {
  const parsed = AgentActionSchema.safeParse(candidate)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message || 'Action non conforme au schéma autorisé.'
    return { ok: false, reason: issue }
  }
  return { ok: true, action: parsed.data }
}
