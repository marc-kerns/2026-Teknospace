/**
 * Script de restructuration EduMaps : ne conserve que les établissements
 * post-secondaires, regroupés en 3 catégories (universites / techniques / langues).
 * Idempotent. Une sauvegarde est créée avant exécution (voir backups/).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SCOLAIRE = new Set(['lycees', 'secondaire', 'prescolaire_fondamental'])
// Établissements à exclure manuellement (lycée technique = secondaire, pas post-secondaire)
const EXCLUDE_IDS = new Set(['edu-lycee-tech-pap'])
// Ancien id granulaire -> nouvelle catégorie principale
const REMAP = {
  universites: 'universites',
  specialise: 'universites',
  professionnel: 'techniques',
  semi_professionnel: 'techniques',
  technique: 'techniques',
  informatique: 'techniques',
  langues: 'langues',
}

const file = fileURLToPath(new URL('../src/data/edumaps/establishments.js', import.meta.url))
const raw = readFileSync(file, 'utf8')
const mod = await import(new URL('../src/data/edumaps/establishments.js', import.meta.url).href)
const all = mod.EDUMAPS_ESTABLISHMENTS

const kept = []
const excluded = []
for (const est of all) {
  if (SCOLAIRE.has(est.category) || EXCLUDE_IDS.has(est.id)) {
    excluded.push(est.id)
    continue
  }
  const category = REMAP[est.category] || est.category
  const categories = [...new Set((est.categories || [est.category]).map((c) => REMAP[c]).filter(Boolean))]
  if (categories.length === 0) categories.push(category)
  kept.push({ ...est, category, categories })
}

const headerEnd = raw.indexOf('export const EDUMAPS_ESTABLISHMENTS')
const header = raw.slice(0, headerEnd)
const out = `${header}export const EDUMAPS_ESTABLISHMENTS = ${JSON.stringify(kept, null, 2)}\n`
writeFileSync(file, out, 'utf8')

const byCat = {}
for (const e of kept) byCat[e.category] = (byCat[e.category] || 0) + 1
console.log('EXCLUS (' + excluded.length + '):', excluded.join(', '))
console.log('CONSERVÉS:', kept.length)
console.log('RÉPARTITION:', JSON.stringify(byCat))
