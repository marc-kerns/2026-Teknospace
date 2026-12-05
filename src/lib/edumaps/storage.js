const KEY_FAVORITES = 'teknospace.edumaps.favorites'
const KEY_COMPARE = 'teknospace.edumaps.compare'
const KEY_UNIT = 'teknospace.edumaps.unit'
const KEY_RECENTS = 'teknospace.edumaps.recents'

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore storage quota errors */
  }
}

function cleanStringList(raw, limit) {
  if (!Array.isArray(raw)) return []
  const cleaned = raw.filter((item) => typeof item === 'string' && item.trim().length > 0)
  return typeof limit === 'number' ? cleaned.slice(0, limit) : cleaned
}

export const getEduMapsFavorites = () => cleanStringList(readJson(KEY_FAVORITES, []))

export const saveEduMapsFavorites = (ids) => {
  writeJson(KEY_FAVORITES, [...new Set(cleanStringList(ids))])
}

export const getEduMapsCompare = () => cleanStringList(readJson(KEY_COMPARE, []), 4)

export const saveEduMapsCompare = (ids) => {
  writeJson(KEY_COMPARE, [...new Set(cleanStringList(ids))].slice(0, 4))
}

export const getDistanceUnit = () => {
  const unit = readJson(KEY_UNIT, 'km')
  return unit === 'mi' ? 'mi' : 'km'
}

export const saveDistanceUnit = (unit) => {
  writeJson(KEY_UNIT, unit === 'mi' ? 'mi' : 'km')
}

export const getRecentSearches = () => cleanStringList(readJson(KEY_RECENTS, []), 6)

export const pushRecentSearch = (term) => {
  const clean = String(term || '').trim()
  if (!clean) return getRecentSearches()
  const next = [clean, ...getRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
  writeJson(KEY_RECENTS, next)
  return next
}
