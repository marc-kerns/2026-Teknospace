/**
 * [TSA:FICHIER] uiAction.ts
 * RÔLE      : Outil TS-Agent 01 qui permet de proposer une action d'interface validée (carte EduMaps, ressources, navigation, préférences).
 * MODIFIER SI : « je veux ajuster la description de ui_action ou les garde-fous de carte » → éditer UI_ACTION_TOOL_DEFINITION ou runUiActionTool.
 * DÉPEND DE : ../actions/actionSchema.ts, ../config/settings.defaults.ts
 */
import { type AgentAction, isMapAction, validateAgentAction } from '../actions/actionSchema.ts'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'

// [TSA:TOOL] [TSA:ACTION] Définition JSON Schema de l'outil ui_action exposé au modèle.
export const UI_ACTION_TOOL_DEFINITION = {
  name: 'ui_action',
  description:
    'Demande une action sur l’interface Edupath AI / TeknoSpace : filtrer ou cadrer EduMaps, ouvrir une fiche d’établissement, comparer des établissements, ouvrir les ressources filtrées, changer le thème/langue, naviguer vers une page interne du site (ui.navigate) ou ouvrir une page web externe vérifiée dans le navigateur intégré du site (ui.openWebPage).',
  parameters: {
    type: 'object',
    properties: {
      type: {
        type: 'string',
        enum: [
          'map.setFilter',
          'map.fitBounds',
          'map.openCard',
          'map.compare',
          'map.route',
          'ui.showResources',
          'ui.setPreference',
          'ui.navigate',
          'ui.openWebPage',
        ],
        description: 'Type exact d’action dans la liste blanche.',
      },
      payload: {
        type: 'object',
        description:
          'Paramètres de l’action selon le type (ex. to pour ui.navigate, url/title pour ui.openWebPage, establishmentId pour map.openCard, destinationId/destinationQuery/originLabel pour map.route, query/department/categories pour map.setFilter, establishmentIds pour map.compare).',
        properties: {
          query: { type: 'string', description: 'Mot-clé de filtre.' },
          categories: { type: 'array', items: { type: 'string' }, description: 'Catégories EduMaps.' },
          department: { type: 'string', description: 'Département ciblé.' },
          verificationFilter: { type: 'string', enum: ['all', 'confirmed', 'partial_verify'] },
          center: { type: 'array', items: { type: 'number' }, description: 'Coordonnées [lng, lat].' },
          zoom: { type: 'number', description: 'Niveau de zoom carte.' },
          establishmentId: { type: 'string', description: 'Identifiant exact EduMaps.' },
          establishmentIds: { type: 'array', items: { type: 'string' }, description: 'Liste de 1 à 4 identifiants à comparer.' },
          destinationId: { type: 'string', description: 'Identifiant EduMaps exact de la destination pour map.route.' },
          destinationQuery: { type: 'string', description: 'Nom ou sigle de l’établissement destination pour map.route (ex. UNASMOH, ESIH).' },
          originLabel: { type: 'string', description: 'Ville ou commune de départ pour map.route (ex. Delmas, Port-au-Prince, Les Cayes).' },
          travelMode: { type: 'string', enum: ['driving', 'walking', 'cycling'], description: 'Mode de déplacement pour map.route.' },
          category: { type: 'string', description: 'Catégorie de ressource.' },
          tag: { type: 'string', description: 'Mot-clé ressource.' },
          tab: { type: 'string', enum: ['all', 'saved', 'cited'] },
          theme: { type: 'string', enum: ['light', 'dark', 'system'] },
          langue: { type: 'string', enum: ['fr', 'ht'] },
          to: {
            type: 'string',
            description:
              'Route interne autorisée commençant par / (ex. /, /avant-de-commencer, /tableau-de-bord, /mon-parcours, /mes-pistes, /edumaps, /ressources, /ressources/res-001, /evaluation, /progression, /filieres, /filieres/choisir, /filieres/comparateur, /filieres/technologiques, /filieres/pedagogique, /filieres/guide, /filieres/guide/resume, /filieres/ancien-nouveau, /filieres/sources, /filieres/series/svt, /mes-documents, /profil, /aide, /confidentialite).',
          },
          url: {
            type: 'string',
            description: 'URL web publique (https:// ou http://) à ouvrir dans la visionneuse intégrée au site (ui.openWebPage).',
          },
          title: {
            type: 'string',
            description: 'Titre court affiché dans la barre de la visionneuse web intégrée.',
          },
        },
      },
    },
    required: ['type', 'payload'],
  },
}

export interface UiActionToolResult {
  accepted: boolean
  action?: AgentAction
  requiresConfirmation?: boolean
  reason?: string
}

// [TSA:TOOL] [TSA:GUARD] [TSA:ACTION] Valide l'action demandée et bloque les actions carte si pouvoirs.peutModifierCarte est false.
export function runUiActionTool(
  args: { type?: string; payload?: Record<string, unknown> },
  settings: AgentSettings = DEFAULT_SETTINGS,
): UiActionToolResult {
  if (args?.type === 'profile.update') {
    return {
      accepted: false,
      reason: 'Utilise l’outil dédié propose_profile_update pour modifier le profil de l’élève.',
    }
  }

  const checked = validateAgentAction({
    type: args?.type,
    payload: args?.payload || {},
  })

  if (!checked.ok) {
    return {
      accepted: false,
      reason: `Action refusée : ${checked.reason}`,
    }
  }

  if (
    checked.action.type === 'map.route' &&
    !checked.action.payload.destinationId &&
    !checked.action.payload.destinationQuery
  ) {
    return {
      accepted: false,
      reason: 'Action refusée : destinationId ou destinationQuery requis pour tracer un itinéraire EduMaps.',
    }
  }

  if (isMapAction(checked.action) && !settings.pouvoirs.peutModifierCarte) {
    return {
      accepted: false,
      reason: 'Modification de la carte désactivée dans les réglages (pouvoirs.peutModifierCarte = false).',
    }
  }

  return {
    accepted: true,
    action: checked.action,
    requiresConfirmation: settings.pouvoirs.confirmerAvantAction,
  }
}
