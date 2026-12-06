/**
 * [TSA:FICHIER] haiti-education-brain.test.ts
 * RÔLE      : Valide la couverture complète de l'Éducation nationale d'Haïti (MENFP), des 4 types d'écoles
 *             (classique, professionnel, semi-professionnel, universités) et des 10 départements dans TS-o1 et EduMaps.
 * MODIFIER SI : « je veux ajouter un cas de test départemental ou par type d'école » → compléter les assertions ci-dessous.
 * DÉPEND DE : node:assert/strict, ../agent/localFallback.ts, ../brain/search.ts, ../config/settings.schema.ts, ../tools/queryEdumaps.ts
 */
import assert from 'node:assert/strict'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { closeBrainDb, searchBrain } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeEdumapsDb, queryEdumaps } from '../tools/queryEdumaps.ts'

const ALL_TEN_DEPARTMENTS = [
  'Ouest',
  'Nord',
  'Nord-Est',
  'Nord-Ouest',
  'Artibonite',
  'Centre',
  'Sud',
  'Sud-Est',
  "Grand'Anse",
  'Nippes',
] as const

const ALL_THREE_CATEGORIES = ['universites', 'techniques', 'langues'] as const
const SCOLAIRE_CATEGORIES = new Set(['lycees', 'secondaire', 'prescolaire_fondamental'])

const settings = resolveSettings({
  ton: { mode: 'orientation', longueur: 'detaillee' },
  contraintesEleve: { distanceMaxKm: null, boursesSeulement: false, verifieSeulement: false },
})

try {
  // 1. Vérifier TS-o1 (brain.db) sur l'architecture MENFP, les 4 types d'écoles et les 10 départements.
  const brainQueries = [
    { label: 'MENFP / 9e AF / BUNEXE', query: 'MENFP DDE BUNEXE 9e année fondamentale baccalauréat' },
    { label: 'Écoles classiques', query: 'école classique préscolaire fondamental EFACAP lycée NS1 NS4' },
    { label: 'Écoles professionnelles', query: 'école professionnelle INFP CFP CAP DT BT ENI' },
    { label: 'Écoles semi-professionnelles', query: 'école semi-professionnelle bureautique couture cuisine formation courte' },
    { label: 'Universités publiques & privées', query: 'université Haïti UEH UPR LMD UNDH' },
  ]

  for (const item of brainQueries) {
    const res = searchBrain(item.query, settings)
    assert.equal(res.available, true, `brain.db doit être disponible pour "${item.label}"`)
    assert.ok(res.passages.length > 0, `TS-o1 doit retourner des passages pour "${item.label}"`)
  }

  for (const dept of ALL_TEN_DEPARTMENTS) {
    const res = searchBrain(`éducation nationale écoles universités département ${dept}`, settings)
    assert.equal(res.available, true)
    assert.ok(res.passages.length > 0, `TS-o1 doit connaître le panorama éducatif du département "${dept}"`)
  }
  console.log('1/3 TS-o1 (brain.db) OK : MENFP, 4 types d’écoles et 10 départements couverts.')

  // 2. Vérifier EduMaps (edumaps.db) : 3 catégories post-secondaires présentes, chaque département couvert, aucun scolaire.
  // a) Chaque catégorie post-secondaire a au moins un établissement.
  for (const category of ALL_THREE_CATEGORIES) {
    const res = queryEdumaps({ typeEtablissement: category, distanceMaxKm: null, verifieSeulement: false }, settings)
    assert.equal(res.available, true)
    assert.ok(res.etablissements.length > 0, `EduMaps doit contenir au moins un établissement "${category}"`)
  }

  // b) Chaque département a au moins un établissement post-secondaire, et aucun scolaire.
  const allowedCategories = new Set<string>(ALL_THREE_CATEGORIES)
  for (const dept of ALL_TEN_DEPARTMENTS) {
    const res = queryEdumaps({ departement: dept, distanceMaxKm: null, verifieSeulement: false }, settings)
    assert.ok(
      res.etablissements.length > 0,
      `EduMaps doit contenir au moins un établissement post-secondaire dans "${dept}"`,
    )
    for (const est of res.etablissements) {
      assert.ok(!SCOLAIRE_CATEGORIES.has(est.categorie as string), `Établissement scolaire interdit : "${est.categorie}"`)
      assert.ok(allowedCategories.has(est.categorie as string), `Catégorie EduMaps inattendue : "${est.categorie}"`)
    }
  }

  // Normalisation de variante orthographique Grand-Anse -> Grand'Anse
  const grandAnseVariant = queryEdumaps(
    { departement: 'Grand-Anse', typeEtablissement: 'universite', distanceMaxKm: null, verifieSeulement: false },
    settings,
  )
  assert.ok(grandAnseVariant.etablissements.length > 0, 'Doit normaliser "Grand-Anse" vers "Grand\'Anse"')
  console.log('2/3 EduMaps (edumaps.db) OK : 3 catégories post-secondaires + couverture départementale + exclusion des scolaires.')

  // 3. Vérifier runLocalFallbackAgent sur des questions naturelles complètes.
  const nationalOverview = runLocalFallbackAgent({
    message:
      "Explique l'éducation nationale d'Haïti, les écoles classiques, professionnelles, semi-professionnelles et les universités sur les 10 départements du pays.",
    settings,
  })
  assert.equal(nationalOverview.meta.refus, false, 'La synthèse nationale ne doit pas refuser')
  assert.ok(nationalOverview.meta.outilsAppeles.includes('search_brain'), 'Doit consulter TS-o1')
  assert.ok(nationalOverview.meta.outilsAppeles.includes('query_edumaps'), 'Doit consulter EduMaps')
  assert.ok(nationalOverview.sources.length >= 2, 'Doit citer des sources vérifiées TS-o1 + EduMaps')

  const nippesSemiPro = runLocalFallbackAgent({
    message: 'Quelles écoles semi-professionnelles existent dans les Nippes ?',
    settings,
  })
  assert.equal(nippesSemiPro.meta.refus, false)
  assert.ok(nippesSemiPro.sources.length > 0, 'Doit trouver des formations semi-pro dans les Nippes')
  assert.ok(/Nippes|Miragoâne/i.test(nippesSemiPro.texte), 'La réponse doit citer les Nippes ou Miragoâne')

  const artiboniteTechnique = runLocalFallbackAgent({
    message: "Quelles écoles techniques existent dans l'Artibonite ?",
    settings,
  })
  assert.equal(artiboniteTechnique.meta.refus, false)
  assert.ok(artiboniteTechnique.sources.length > 0, "Doit trouver des écoles techniques dans l'Artibonite")
  assert.ok(/Artibonite|Gonaïves|Saint-Marc/i.test(artiboniteTechnique.texte))

  const grandAnseUniPro = runLocalFallbackAgent({
    message: "Quelles universités et écoles professionnelles y a-t-il dans la Grand'Anse ?",
    settings,
  })
  assert.equal(grandAnseUniPro.meta.refus, false)
  assert.ok(grandAnseUniPro.sources.length > 0, "Doit trouver universités et pro en Grand'Anse")
  assert.ok(/Jérémie|Grand'Anse|UPGA/i.test(grandAnseUniPro.texte))

  console.log('3/3 LocalFallback OK : réponses nationales et départementales validées.')
} finally {
  closeBrainDb()
  closeEdumapsDb()
}
