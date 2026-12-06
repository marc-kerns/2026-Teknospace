/**
 * [TSA:FICHIER] establishment-matching.test.ts
 * RÔLE      : Valide le moteur de correspondance profil ↔ établissements
 *             (pertinence académique prioritaire sur la proximité) et la distance.
 */
import assert from 'node:assert/strict'
import {
  distanceKm,
  distanceLabel,
  establishmentStrengths,
  findCityCoordinates,
  haversineKm,
  matchEstablishment,
  normalizeText,
  proximityLevel,
  rankEstablishments,
} from '../../src/lib/establishmentMatching.ts'

const MEDICAL = {
  id: 'med',
  name: 'Faculté de Médecine',
  category: 'universites',
  programs: ['Médecine', 'Pharmacie', 'Biologie médicale'],
  department: 'Nord',
  commune: 'Cap-Haïtien',
  verificationStatus: 'confirmed',
  referenceBody: 'UEH / MSPP',
  website: 'https://exemple.edu',
}

const IT = {
  id: 'it',
  name: 'École d’Informatique',
  category: 'techniques',
  programs: ['Informatique', 'Programmation web'],
  department: 'Ouest',
  commune: 'Port-au-Prince',
  verificationStatus: 'confirmed',
  referenceBody: 'INFP',
  website: 'https://exemple.tech',
}

// 1. Normalisation (accents ignorés).
assert.equal(normalizeText('Médecine'), 'medecine')
assert.equal(normalizeText('Sciences et santé'), 'sciences et sante')

// 2. Un profil « sciences médicales » doit matcher l'établissement de médecine.
{
  const r = matchEstablishment(MEDICAL, { interests: ['Sciences et santé'], goals: ['Continuer à l’université'] })
  assert.ok(r.matchedInterests.includes('Sciences et santé'), 'intérêt médical détecté')
  assert.ok(r.matchedPrograms.some((p) => p.includes('Médecine')), 'programme médical reconnu')
}

// 3. Un profil « informatique » ne doit PAS matcher l'établissement de médecine.
{
  const r = matchEstablishment(MEDICAL, { interests: ['Informatique et technologie'], goals: [] })
  assert.equal(r.matchedInterests.length, 0, 'aucun intérêt informatique dans une fac de médecine')
}

// 4. La pertinence académique prime sur la proximité : un établissement médical
//    éloigné doit passer devant un établissement informatique proche.
{
  const profile = {
    interests: ['Sciences et santé'],
    goals: ['Continuer à l’université'],
    commune: 'Port-au-Prince',
    department: 'Ouest',
  }
  const ranked = rankEstablishments([IT, MEDICAL], profile)
  assert.equal(ranked[0].est.id, 'med', 'la faculté de médecine doit être première malgré la distance')
  assert.ok(ranked[0].score > ranked[1].score, 'pertinence académique > proximité')
}

// 5. Niveau de proximité.
assert.equal(proximityLevel(MEDICAL, { commune: 'Cap-Haïtien', department: 'Nord' }), 'proche')
assert.equal(proximityLevel(MEDICAL, { commune: '', department: 'Nord' }), 'modere')
assert.equal(proximityLevel(MEDICAL, { commune: 'Port-au-Prince', department: 'Ouest' }), 'eloigne')
assert.equal(proximityLevel(MEDICAL, { commune: '', department: '' }), 'inconnu')

// 6. Distance Haversine (Port-au-Prince → Cap-Haïtien ≈ 130 km à vol d'oiseau).
{
  const pap: [number, number] = [-72.3381, 18.5387]
  const cap: [number, number] = [-72.2046, 19.7594]
  const km = haversineKm(pap, cap)
  assert.ok(km > 110 && km < 150, `distance plausible (~${Math.round(km)} km)`)
}

// 7. Points forts dérivés uniquement des données (jamais inventés).
{
  const r = matchEstablishment(MEDICAL, { interests: ['Sciences et santé'], goals: [] })
  const strengths = establishmentStrengths(MEDICAL, r)
  assert.ok(strengths.some((s) => s.includes('formation correspondant')), 'point fort : formation pertinente')
  assert.ok(strengths.some((s) => s.includes('vérifiées')), 'point fort : statut vérifié')
  assert.ok(strengths.some((s) => s.includes('Reconnu par UEH')), 'point fort : organisme de référence')
}

console.log('Tests establishment-matching OK : pertinence académique, proximité et distance validées.')

// 8. Recherche de coordonnées de commune (source HAITI_CITIES).
{
  const cities = [
    { name: 'Port-au-Prince', coordinates: [-72.3388, 18.5465] as [number, number] },
    { name: 'Cap-Haïtien', coordinates: [-72.2015, 19.758] as [number, number] },
  ]
  assert.deepEqual(findCityCoordinates('Port-au-Prince', cities), [-72.3388, 18.5465])
  assert.deepEqual(findCityCoordinates('CAP-HAITIEN', cities), [-72.2015, 19.758])
  assert.equal(findCityCoordinates('Inconnue', cities), null)
}

// 9. distanceKm : null si coordonnée manquante, sinon valeur réelle.
assert.equal(distanceKm(null, [-72, 18]), null)
assert.equal(distanceKm([-72, 18], null), null)
{
  const km = distanceKm([-72.3388, 18.5465], [-72.2015, 19.758]) // Pap → Cap
  assert.ok(km !== null && km > 110 && km < 150, `distance Pap→Cap ~${km} km`)
}

// 10. Libellé de distance (seuils).
assert.equal(distanceLabel(0.5), 'same')
assert.equal(distanceLabel(10), 'near')
assert.equal(distanceLabel(50), 'moderate')
assert.equal(distanceLabel(150), 'far')
assert.equal(distanceLabel(null), 'far')
