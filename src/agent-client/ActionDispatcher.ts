/**
 * [TSA:FICHIER] ActionDispatcher.ts
 * RÔLE      : Valide côté client (liste blanche) et exécute les actions d'interface renvoyées par TS-Agent 01.
 * MODIFIER SI : « je veux changer comment la carte EduMaps, le profil ou les ressources réagissent à une action » → éditer executeSingleAction.
 * DÉPEND DE : ../../ts-agent-01/actions/actionSchema.ts, ../../ts-agent-01/config/settings.defaults.ts
 */
import {
  type AgentAction,
  isMapAction,
  validateAgentAction,
} from '../../ts-agent-01/actions/actionSchema.ts'
import { type AgentSettings } from '../../ts-agent-01/config/settings.defaults.ts'
import { openInAppWebPage } from '../lib/webViewer.js'

export interface MapControllerHandlers {
  setFilter?: (payload: {
    query?: string
    categories?: string[]
    department?: string
    verificationFilter?: 'all' | 'confirmed' | 'partial_verify'
  }) => void
  fitBounds?: (payload: {
    bounds?: [number, number, number, number]
    center?: [number, number]
    zoom?: number
    department?: string
  }) => void
  openCard?: (payload: { establishmentId: string }) => void
  compare?: (payload: { establishmentIds: string[] }) => void
  route?: (payload: {
    destinationId?: string
    destinationQuery?: string
    originLabel?: string
    originCoords?: [number, number]
    travelMode?: 'driving' | 'walking' | 'cycling'
  }) => void
}

export interface DispatcherContext {
  settings: AgentSettings
  navigate?: (to: string) => void
  openWebPage?: (payload: { url: string; title?: string }) => boolean | void
  updateProfile?: (patch: Record<string, unknown>) => Promise<unknown>
  addRoadmapItem?: (item: { objective?: string; step?: string }) => void
  previewRoadmap?: (payload: { objective: string }) => void
  setTheme?: (mode: 'light' | 'dark' | 'system') => void
  setLanguage?: (lang: 'fr' | 'ht') => Promise<boolean> | void
  addToast?: (message: string, tone?: 'success' | 'info' | 'warning' | 'danger') => void
}

// [TSA:EDIT-HERE] Plafond de file d'attente pour les actions carte en attente de navigation vers /edumaps.
const MAX_PENDING_MAP_ACTIONS = 8

let activeMapController: MapControllerHandlers | null = null
const pendingMapQueue: AgentAction[] = []

// [TSA:ACTION] Enregistre les contrôleurs vivants de la page EduMaps et rejoue la file en attente s'il y en a.
export function registerMapController(handlers: MapControllerHandlers | null): () => void {
  activeMapController = handlers
  if (handlers && pendingMapQueue.length > 0) {
    const queued = pendingMapQueue.splice(0, pendingMapQueue.length)
    for (const action of queued) {
      try {
        applyMapAction(action, handlers)
      } catch (err) {
        console.warn('[TSA:ACTION] Erreur ignorée lors du rejeu EduMaps :', err)
      }
    }
  }
  return () => {
    if (activeMapController === handlers) {
      activeMapController = null
    }
  }
}

function applyMapAction(action: AgentAction, controller: MapControllerHandlers): boolean {
  if (action.type === 'map.setFilter' && controller.setFilter) {
    controller.setFilter(action.payload)
    return true
  }
  if (action.type === 'map.fitBounds' && controller.fitBounds) {
    controller.fitBounds(action.payload)
    return true
  }
  if (action.type === 'map.openCard' && controller.openCard) {
    controller.openCard(action.payload)
    return true
  }
  if (action.type === 'map.compare' && controller.compare) {
    controller.compare(action.payload)
    return true
  }
  if (action.type === 'map.route' && controller.route) {
    controller.route(action.payload)
    return true
  }
  return false
}

// [TSA:ACTION] Produit un libellé français clair pour le bandeau de confirmation élève (confirmerAvantAction).
export function describeActionLabel(action: AgentAction): string {
  switch (action.type) {
    case 'map.setFilter': {
      const parts = [action.payload.department, action.payload.query, ...(action.payload.categories || [])].filter(Boolean)
      return `Filtrer EduMaps${parts.length ? ` (${parts.join(', ')})` : ''}`
    }
    case 'map.fitBounds':
      return `Recentrer la carte EduMaps${action.payload.department ? ` sur ${action.payload.department}` : ''}`
    case 'map.openCard':
      return `Ouvrir la fiche EduMaps (${action.payload.establishmentId})`
    case 'map.compare':
      return `Comparer ${action.payload.establishmentIds.length} établissement(s) sur EduMaps`
    case 'map.route': {
      const dest = action.payload.destinationQuery || action.payload.destinationId || 'établissement'
      const orig = action.payload.originLabel
      return orig ? `Itinéraire EduMaps : ${orig} → ${dest}` : `Itinéraire EduMaps vers ${dest}`
    }
    case 'profile.update':
      return `Mettre à jour ton profil (${Object.keys(action.payload).join(', ')})`
    case 'roadmap.add':
      return `Ajouter à ma feuille de route${action.payload.step ? ` : ${action.payload.step}` : ''}`
    case 'roadmap.preview':
      return `Préparer un parcours d'études : ${action.payload.objective}`
    case 'ui.showResources':
      return `Afficher les ressources${action.payload.query ? ` « ${action.payload.query} »` : ''}`
    case 'ui.setPreference':
      return `Appliquer ta préférence d'affichage`
    case 'ui.navigate':
      return `Ouvrir la page ${action.payload.to}`
    case 'ui.openWebPage':
      return `Ouvrir dans le site : ${action.payload.title || action.payload.url}`
  }
}

// [TSA:ACTION] [TSA:GUARD] Valide une liste d'actions brutes avec actionSchema et retourne uniquement celles autorisées.
export function filterClientActions(rawActions: unknown[], settings: AgentSettings): AgentAction[] {
  if (!Array.isArray(rawActions)) return []
  const valid: AgentAction[] = []

  for (const candidate of rawActions) {
    const check = validateAgentAction(candidate)
    if (!check.ok) {
      console.warn('[TSA:ACTION] Action inconnue ou invalide ignorée côté client :', check.reason)
      continue
    }
    if (isMapAction(check.action) && !settings.pouvoirs.peutModifierCarte) {
      console.warn('[TSA:ACTION] Action carte ignorée (pouvoirs.peutModifierCarte = false) :', check.action.type)
      continue
    }
    if (check.action.type === 'profile.update' && !settings.pouvoirs.peutModifierProfil) {
      console.warn('[TSA:ACTION] Action profil ignorée (pouvoirs.peutModifierProfil = false)')
      continue
    }
    valid.push(check.action)
  }

  return valid
}

// [TSA:ACTION] [TSA:GUARD] Exécute une action déjà validée ou la rejette si un pouvoir vient d'être désactivé.
export async function executeAgentAction(candidate: unknown, ctx: DispatcherContext): Promise<boolean> {
  const checked = validateAgentAction(candidate)
  if (!checked.ok) {
    console.warn('[TSA:ACTION] Action rejetée à l exécution :', checked.reason)
    return false
  }

  const action = checked.action
  if (isMapAction(action)) {
    if (!ctx.settings.pouvoirs.peutModifierCarte) {
      console.warn('[TSA:GUARD] Exécution carte bloquée (peutModifierCarte = false)')
      return false
    }
    if (activeMapController) {
      return applyMapAction(action, activeMapController)
    }
    if (pendingMapQueue.length >= MAX_PENDING_MAP_ACTIONS) {
      pendingMapQueue.shift()
    }
    pendingMapQueue.push(action)
    if (ctx.navigate) {
      ctx.navigate('/edumaps')
    }
    return true
  }

  if (action.type === 'profile.update') {
    if (!ctx.settings.pouvoirs.peutModifierProfil) {
      console.warn('[TSA:GUARD] Exécution profil bloquée (peutModifierProfil = false)')
      return false
    }
    if (ctx.updateProfile) {
      try {
        await ctx.updateProfile(action.payload)
        ctx.addToast?.('Profil mis à jour par Edupath AI.', 'success')
        return true
      } catch {
        ctx.addToast?.('Impossible de mettre à jour le profil.', 'danger')
        return false
      }
    }
    return false
  }

  if (action.type === 'roadmap.add') {
    if (ctx.addRoadmapItem) {
      try {
        ctx.addRoadmapItem(action.payload)
        ctx.addToast?.('Ajouté à ta feuille de route.', 'success')
        return true
      } catch {
        ctx.addToast?.("Impossible d'ajouter à la feuille de route.", 'danger')
        return false
      }
    }
    return false
  }

  if (action.type === 'roadmap.preview') {
    if (ctx.previewRoadmap) {
      try {
        ctx.previewRoadmap(action.payload)
        return true
      } catch {
        ctx.addToast?.('Impossible de préparer ce parcours.', 'danger')
        return false
      }
    }
    return false
  }

  if (action.type === 'ui.showResources') {
    if (ctx.navigate) {
      const params = new URLSearchParams()
      if (action.payload.query) params.set('q', action.payload.query)
      if (action.payload.category) params.set('category', action.payload.category)
      if (action.payload.tag) params.set('tag', action.payload.tag)
      if (action.payload.tab) params.set('tab', action.payload.tab)
      const qs = params.toString()
      ctx.navigate(qs ? `/ressources?${qs}` : '/ressources')
      ctx.addToast?.('Ouverture du catalogue des ressources.', 'info')
      return true
    }
    return false
  }

  if (action.type === 'ui.setPreference') {
    if (action.payload.theme && ctx.setTheme) {
      ctx.setTheme(action.payload.theme)
    }
    if (action.payload.langue && ctx.setLanguage) {
      const ok = await ctx.setLanguage(action.payload.langue)
      if (ok === false) return false
    }
    ctx.addToast?.('Préférence mise à jour.', 'info')
    return true
  }

  if (action.type === 'ui.navigate') {
    if (ctx.navigate) {
      ctx.navigate(action.payload.to)
      ctx.addToast?.(`Ouverture de ${action.payload.to}`, 'info')
      return true
    }
    return false
  }

  if (action.type === 'ui.openWebPage') {
    const opener = ctx.openWebPage || openInAppWebPage
    const ok = opener({ url: action.payload.url, title: action.payload.title })
    return ok !== false
  }

  return false
}
