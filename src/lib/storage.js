/* ==========================================================================
   storage.js — LA COUCHE D’ACCÈS AUX DONNÉES LOCALES
   --------------------------------------------------------------------------
   Ce fichier est le seul endroit qui parle directement au localStorage.
   Pour brancher une vraie API (FastAPI, PostgreSQL…), remplacez les fonctions
   exportées ici par des appels fetch : les pages n’auront pas à changer.
   Aucune donnée n’est envoyée sur le réseau dans cette version.
   ========================================================================== */

const PREFIX = 'teknospace.v1.'

export const STORAGE_KEYS = {
  profile: 'profile',
  theme: 'theme',
  savedResources: 'saved-resources',
  comparedResources: 'compared-resources',
  savedSeries: 'saved-series',
  comparedSeries: 'compared-series',
  assessment: 'assessment',
  guideChecklist: 'guide-checklist',
  roadmap: 'roadmap',
  notifications: 'notifications',
  resourceAdmin: 'resource-admin',
  categories: 'categories',
  seriesAdmin: 'series-admin',
  activity: 'activity',
  assistantReports: 'assistant-reports',
  resourceViews: 'resource-views',
}

function fullKey(key) {
  return `${PREFIX}${key}`
}

export function loadValue(key, fallback) {
  try {
    const raw = window.localStorage.getItem(fullKey(key))
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch (error) {
    console.warn(`[TeknoSpace] Lecture impossible pour ${key}`, error)
    return fallback
  }
}

export function saveValue(key, value) {
  try {
    window.localStorage.setItem(fullKey(key), JSON.stringify(value))
    return true
  } catch (error) {
    console.warn(`[TeknoSpace] Écriture impossible pour ${key}`, error)
    return false
  }
}

export function removeValue(key) {
  try {
    window.localStorage.removeItem(fullKey(key))
  } catch (error) {
    console.warn(`[TeknoSpace] Suppression impossible pour ${key}`, error)
  }
}

/* === PROFIL === */
export const getProfile = () => loadValue(STORAGE_KEYS.profile, null)
export const saveProfile = (profile) => saveValue(STORAGE_KEYS.profile, profile)

/* === PRÉFÉRENCES === */
export const getStoredTheme = () => loadValue(STORAGE_KEYS.theme, 'light')

export function getEffectiveTheme(mode) {
  if (mode === 'system') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return mode === 'dark' ? 'dark' : 'light'
}

export function applyTheme(mode) {
  const effective = getEffectiveTheme(mode)
  document.documentElement.dataset.theme = effective
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', effective === 'dark' ? '#0E0B26' : '#5141DF')
  return effective
}

export function setStoredTheme(mode) {
  saveValue(STORAGE_KEYS.theme, mode)
  return applyTheme(mode)
}

/* === SAUVEGARDES ET COMPARAISONS === */
export const getSavedResources = () => loadValue(STORAGE_KEYS.savedResources, [])
export const setSavedResources = (ids) => saveValue(STORAGE_KEYS.savedResources, ids)
export const getComparedResources = () => loadValue(STORAGE_KEYS.comparedResources, [])
export const setComparedResources = (ids) => saveValue(STORAGE_KEYS.comparedResources, ids)
export const getSavedSeries = () => loadValue(STORAGE_KEYS.savedSeries, [])
export const setSavedSeries = (ids) => saveValue(STORAGE_KEYS.savedSeries, ids)
export const getComparedSeries = () => loadValue(STORAGE_KEYS.comparedSeries, [])
export const setComparedSeries = (ids) => saveValue(STORAGE_KEYS.comparedSeries, ids)

/* === QUESTIONNAIRE === */
export const getAssessment = () => loadValue(STORAGE_KEYS.assessment, null)
export const setAssessment = (assessment) => saveValue(STORAGE_KEYS.assessment, assessment)

export const getRoadmap = () => loadValue(STORAGE_KEYS.roadmap, null)
export const setRoadmap = (roadmap) => saveValue(STORAGE_KEYS.roadmap, roadmap)

/* === GUIDE DE CHOIX === */
export const getGuideChecklist = () => loadValue(STORAGE_KEYS.guideChecklist, [])
export const setGuideChecklist = (ids) => saveValue(STORAGE_KEYS.guideChecklist, ids)

/* === NOTIFICATIONS (préférences, pas de push serveur) === */
export const getNotifications = () =>
  loadValue(STORAGE_KEYS.notifications, { weekly: true, resources: false, updates: false })
export const setNotifications = (prefs) => saveValue(STORAGE_KEYS.notifications, prefs)

/* === ADMINISTRATION DES RESSOURCES ===
   customResources : ressources ajoutées localement
   overrides : modifications de ressources d’origine, par identifiant
   deletedIds : ressources d’origine masquées
*/
export const getResourceAdmin = () =>
  loadValue(STORAGE_KEYS.resourceAdmin, { customResources: [], overrides: {}, deletedIds: [] })
export const setResourceAdmin = (state) => saveValue(STORAGE_KEYS.resourceAdmin, state)

/* === ADMINISTRATION DES CATÉGORIES === */
export const getStoredCategories = () => loadValue(STORAGE_KEYS.categories, null)
export const setStoredCategories = (categories) => saveValue(STORAGE_KEYS.categories, categories)

/* === ADMINISTRATION DES SÉRIES ===
   customSeries : fiches ajoutées localement
   overrides : modifications de fiches d’origine, par identifiant
   deletedIds : fiches d’origine masquées
*/
export const getSeriesAdmin = () =>
  loadValue(STORAGE_KEYS.seriesAdmin, { customSeries: [], overrides: {}, deletedIds: [] })
export const setSeriesAdmin = (state) => saveValue(STORAGE_KEYS.seriesAdmin, state)

/* === ACTIVITÉ ET SIGNALEMENTS === */
export const getActivity = () => loadValue(STORAGE_KEYS.activity, [])
export const recordActivity = (type, detail = '') => {
  const current = getActivity()
  const next = [...current, { type, detail, at: new Date().toISOString() }].slice(-60)
  saveValue(STORAGE_KEYS.activity, next)
  return next
}

export const getAssistantReports = () => loadValue(STORAGE_KEYS.assistantReports, [])
export const addAssistantReport = (report) => {
  const next = [...getAssistantReports(), { ...report, at: new Date().toISOString() }].slice(-30)
  saveValue(STORAGE_KEYS.assistantReports, next)
  return next
}

export const getResourceViews = () => loadValue(STORAGE_KEYS.resourceViews, [])
export const recordResourceView = (id) => {
  const current = getResourceViews().filter((item) => item !== id)
  const next = [id, ...current].slice(0, 30)
  saveValue(STORAGE_KEYS.resourceViews, next)
  return next
}

/* === EXPORT / IMPORT / SUPPRESSION === */
export function getAllRawData() {
  const data = {}
  Object.values(STORAGE_KEYS).forEach((key) => {
    data[key] = loadValue(key, null)
  })
  return data
}

export function exportAllData() {
  return {
    app: 'Edupath AI',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: getAllRawData(),
  }
}

/**
 * Importe un export JSON d’Edupath AI (ou historique TeknoSpace). On n’écrit que les clés connues.
 * @returns {{ok: boolean, error?: string}}
 */
export function importAllData(payload) {
  try {
    const data = payload?.data
    if (!data || typeof data !== 'object' || (payload?.app !== 'Edupath AI' && payload?.app !== 'TeknoSpace')) {
      return { ok: false, error: 'invalid' }
    }
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(data, key) && data[key] !== null) {
        saveValue(key, data[key])
      }
    })
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error.message }
  }
}

export function clearAllData() {
  try {
    const keys = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key?.startsWith(PREFIX)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))
    return true
  } catch (error) {
    console.warn('[TeknoSpace] Impossible de supprimer les données', error)
    return false
  }
}

/* === TÉLÉCHARGEMENT D’UN FICHIER (export JSON, CSV, résumé) === */
export function downloadFile(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const MAX_COMPARE_RESOURCES = 3
export const MAX_COMPARE_SERIES = 4
