/* ==========================================================================
   geocoding.js — Recherche intelligente (établissements, communes, Nominatim)
   et découverte d'écoles OpenStreetMap via Overpass (marquées « À vérifier »).
   ========================================================================== */
import { HAITI_CITIES, HAITI_DEPARTMENTS } from '../../data/edumaps/departments'

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function searchLocalLocations(query, establishments = []) {
  const q = normalize(query)
  if (!q) return { establishments: [], places: [] }

  const matchedEstablishments = establishments
    .filter((item) => {
      const hay = normalize(
        `${item.name} ${item.shortName} ${item.commune} ${item.department} ${item.neighborhood} ${item.address} ${(item.programs || []).join(' ')} ${item.category}`,
      )
      return hay.includes(q)
    })
    .slice(0, 8)

  const matchedDepartments = HAITI_DEPARTMENTS.filter((dept) =>
    normalize(`${dept.name} ${dept.capital}`).includes(q),
  ).map((dept) => ({
    id: `dept-${dept.id}`,
    kind: 'department',
    name: `Département : ${dept.name}`,
    subtitle: `Chef-lieu : ${dept.capital}`,
    coordinates: dept.center,
    zoom: dept.zoom,
  }))

  const matchedCities = HAITI_CITIES.filter((city) =>
    normalize(`${city.name} ${city.department}`).includes(q),
  ).map((city) => ({
    id: `city-${city.name}`,
    kind: 'city',
    name: city.name,
    subtitle: `Commune · ${city.department}`,
    coordinates: city.coordinates,
    zoom: city.zoom,
  }))

  return {
    establishments: matchedEstablishments,
    places: [...matchedDepartments, ...matchedCities].slice(0, 6),
  }
}

export async function searchNominatimHaiti(query, signal) {
  const clean = String(query || '').trim()
  if (clean.length < 3) return []

  const params = new URLSearchParams({
    q: clean,
    format: 'jsonv2',
    countrycodes: 'ht',
    viewbox: '-74.65,20.18,-71.45,17.90',
    bounded: '1',
    addressdetails: '1',
    limit: '6',
    'accept-language': 'fr',
  })

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return []
    const items = await response.json()
    if (!Array.isArray(items)) return []

    return items.map((item) => ({
      id: `nom-${item.place_id}`,
      kind: 'osm_place',
      name: item.name || item.display_name?.split(',')[0] || clean,
      subtitle: item.display_name || 'Haïti',
      coordinates: [Number(item.lon), Number(item.lat)],
      zoom: 15,
    }))
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    return []
  }
}

function mapOsmAmenityToCategory(tags = {}) {
  const amenity = tags.amenity || ''
  const name = normalize(tags.name || '')
  if (amenity === 'university') return 'universites'
  if (amenity === 'language_school') return 'langues'
  if (amenity === 'college' || /technique|professionnel|metier|formation|informatique|code|tech/i.test(name)) return 'techniques'
  // Les niveaux scolaires (school, kindergarten, lycée) sont exclus d'EduMaps.
  return null
}

/* Charge de vrais établissements cartographiés dans OpenStreetMap dans la zone visible.
   Chaque élément est explicitement étiqueté « À vérifier » (source OpenStreetMap). */
export async function fetchOsmSchoolsInBounds(bounds, signal) {
  const south = Math.max(17.95, bounds.getSouth())
  const west = Math.max(-74.55, bounds.getWest())
  const north = Math.min(20.15, bounds.getNorth())
  const east = Math.min(-71.55, bounds.getEast())

  // Limite la taille de la requête Overpass pour rester rapide et respectueuse.
  if (north - south > 0.45 || east - west > 0.55) {
    throw new Error('ZOOM_REQUIRED')
  }

  const bbox = `${south.toFixed(4)},${west.toFixed(4)},${north.toFixed(4)},${east.toFixed(4)}`
  const query = `[out:json][timeout:12];(nwr["amenity"~"^(university|college|language_school)$"](${bbox}););out center 80;`

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: new URLSearchParams({ data: query }).toString(),
  })

  if (!response.ok) throw new Error(`OVERPASS_${response.status}`)
  const data = await response.json()
  const elements = Array.isArray(data?.elements) ? data.elements : []

  const results = []
  for (const el of elements) {
    const tags = el.tags || {}
    const name = tags.name || tags['name:fr'] || tags['name:ht']
    if (!name) continue
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue

    const category = mapOsmAmenityToCategory(tags)
    if (!category) continue
    const city = tags['addr:city'] || tags['addr:suburb'] || 'Zone affichée'
    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ')

    results.push({
      id: `osm-${el.type}-${el.id}`,
      isOsmLive: true,
      name,
      shortName: name.slice(0, 18),
      category,
      categories: [category],
      department: tags['addr:state'] || 'Haïti (OpenStreetMap)',
      commune: city,
      neighborhood: tags['addr:suburb'] || tags['addr:neighbourhood'] || '',
      address: street ? `${street}, ${city}` : `${city} (coordonnées OpenStreetMap)`,
      coordinates: [lon, lat],
      coordPrecision: 'campus',
      verificationStatus: 'to_verify',
      verificationSource: 'OpenStreetMap (Overpass) — fiche non vérifiée par Edupath AI',
      verifiedAt: new Date().toISOString().slice(0, 10),
      recognitionLevel: 'À vérifier auprès du MENFP / INFP',
      referenceBody: 'MENFP / À vérifier',
      website: tags.website || tags['contact:website'] || null,
      phone: tags.phone || tags['contact:phone'] || null,
      programs: [
        tags.amenity === 'university'
          ? 'Enseignement supérieur (programmes à confirmer)'
          : tags.amenity === 'kindergarten'
            ? 'Préscolaire / Petite enfance (à confirmer)'
            : 'Établissement scolaire répertorié sur OpenStreetMap (niveaux à confirmer)',
      ],
      admissionConditions: 'À confirmer directement auprès de l’établissement.',
      duration: 'À confirmer',
      tuition: null,
      summary: 'Établissement issu des données contributives OpenStreetMap. Vérifiez les informations sur place ou par voie officielle.',
      logoBg: '#64748B',
    })
  }

  return results
}
