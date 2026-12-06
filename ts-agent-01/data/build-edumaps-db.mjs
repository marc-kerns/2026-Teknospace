/**
 * [TSA:FICHIER] build-edumaps-db.mjs
 * RÔLE      : Construit la base SQLite sur disque ts-agent-01/data/edumaps.db à partir des données réelles d'EduMaps et des ressources.
 * MODIFIER SI : « je veux régénérer edumaps.db après modification de src/data/edumaps/establishments.js » → exécuter `node ts-agent-01/data/build-edumaps-db.mjs`.
 * DÉPEND DE : node:fs, node:path, node:sqlite, ../../src/data/edumaps/establishments.js, ../../src/data/edumaps/departments.js, ../../src/data/demo/resources.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { EDUMAPS_ESTABLISHMENTS } from '../../src/data/edumaps/establishments.js'
import { HAITI_CITIES, HAITI_DEPARTMENTS } from '../../src/data/edumaps/departments.js'

const OUTPUT_PATH = path.join(process.cwd(), 'ts-agent-01', 'data', 'edumaps.db')
const RESOURCES_PATH = path.join(process.cwd(), 'src', 'data', 'demo', 'resources.json')

// Normalise une chaîne pour faciliter la recherche SQL sans accents (INSENSIBLE).
function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// Extrait un montant HTG uniquement s'il est écrit explicitement dans le texte (jamais d'estimation inventée).
function extractExplicitHtg(tuition) {
  if (!tuition) return null
  const match = String(tuition).match(/(\d[\d\s\u00A0]*)\s*HTG/i)
  if (!match) return null
  const digits = match[1].replace(/[^\d]/g, '')
  const val = Number(digits)
  return Number.isFinite(val) ? val : null
}

// Extrait la durée minimale en mois uniquement lorsqu'un chiffre explicite apparaît.
function extractMinDurationMonths(durationText) {
  if (!durationText) return null
  const text = String(durationText).toLowerCase()
  const monthsMatch = text.match(/(\d+)\s*(?:à\s*\d+\s*)?mois/)
  if (monthsMatch) return Number(monthsMatch[1])
  const yearsMatch = text.match(/(\d+)\s*(?:à\s*\d+\s*)?an(?:s)?/)
  if (yearsMatch) return Number(yearsMatch[1]) * 12
  return null
}

const resourcesRaw = JSON.parse(fs.readFileSync(RESOURCES_PATH, 'utf8'))
const resourceMap = new Map((resourcesRaw.resources || []).map((r) => [r.id, r]))

if (fs.existsSync(OUTPUT_PATH)) {
  fs.unlinkSync(OUTPUT_PATH)
}

const db = new DatabaseSync(OUTPUT_PATH)
db.exec(`
  CREATE TABLE establishments (
    id TEXT PRIMARY KEY,
    resource_id TEXT,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    category TEXT NOT NULL,
    categories_json TEXT NOT NULL,
    department TEXT NOT NULL,
    commune TEXT NOT NULL,
    neighborhood TEXT,
    address TEXT,
    lng REAL NOT NULL,
    lat REAL NOT NULL,
    coord_precision TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    verification_source TEXT NOT NULL,
    verified_at TEXT NOT NULL,
    recognition_level TEXT,
    reference_body TEXT,
    website TEXT,
    phone TEXT,
    programs_json TEXT NOT NULL,
    admission_conditions TEXT,
    duration TEXT,
    duration_months_min INTEGER,
    tuition TEXT,
    tuition_htg_est INTEGER,
    has_scholarship_info INTEGER NOT NULL DEFAULT 0,
    summary TEXT,
    search_text TEXT NOT NULL
  );

  CREATE INDEX idx_est_dept ON establishments(department);
  CREATE INDEX idx_est_cat ON establishments(category);
  CREATE INDEX idx_est_status ON establishments(verification_status);
  CREATE INDEX idx_est_coords ON establishments(lat, lng);

  CREATE TABLE cities (
    name TEXT PRIMARY KEY,
    name_norm TEXT NOT NULL,
    department TEXT NOT NULL,
    lng REAL NOT NULL,
    lat REAL NOT NULL
  );
  CREATE INDEX idx_cities_norm ON cities(name_norm);
`)

const insertEst = db.prepare(`
  INSERT INTO establishments (
    id, resource_id, name, short_name, category, categories_json,
    department, commune, neighborhood, address, lng, lat, coord_precision,
    verification_status, verification_source, verified_at, recognition_level,
    reference_body, website, phone, programs_json, admission_conditions,
    duration, duration_months_min, tuition, tuition_htg_est,
    has_scholarship_info, summary, search_text
  ) VALUES (
    ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?
  )
`)

for (const est of EDUMAPS_ESTABLISHMENTS) {
  const linked = est.resourceId ? resourceMap.get(est.resourceId) : null
  const cats = new Set([est.category, ...(est.categories || [])])
  const voieKeywords = []
  if (cats.has('universites')) {
    voieKeywords.push('universite enseignement superieur faculte licence concours')
  }
  if (cats.has('techniques')) {
    voieKeywords.push('ecole technique professionnelle formation professionnelle infp cfp metiers informatique semi-professionnel formation courte atelier certificat')
  }
  if (cats.has('langues')) {
    voieKeywords.push('ecole de langues anglais francais espagnol creole institut linguistique')
  }

  const combinedText = [
    est.name,
    est.shortName,
    est.category,
    ...(est.categories || []),
    ...voieKeywords,
    est.department,
    est.commune,
    est.neighborhood,
    est.address,
    ...(est.programs || []),
    est.recognitionLevel,
    est.referenceBody,
    est.summary,
    est.tuition || '',
    linked?.details || '',
  ].join(' ')

  const isExplicitlyPrivate = /priv[eé]|confessionnel|congr[eé]ganiste|catholique/i.test(est.recognitionLevel || '')
  const hasScholarship =
    /bourse|gratuit/i.test(`${est.recognitionLevel || ''} ${est.tuition || ''} ${est.summary || ''} ${linked?.tags?.join(' ') || ''}`) ||
    (!isExplicitlyPrivate &&
      /publi(?:c|que)|nationale?|efacap|[eé]tat|\bupr\b|\bueh\b|\benip\b|\bfamv\b|\bedsec\b|\bedseg\b|\bedsej\b|\bchcl\b/i.test(
        `${est.name} ${est.recognitionLevel || ''} ${est.referenceBody || ''} ${est.tuition || ''} ${est.summary || ''}`,
      ))
      ? 1
      : 0

  insertEst.run(
    est.id,
    est.resourceId || null,
    est.name,
    est.shortName,
    est.category,
    JSON.stringify(est.categories || [est.category]),
    est.department,
    est.commune,
    est.neighborhood || null,
    est.address || null,
    est.coordinates[0],
    est.coordinates[1],
    est.coordPrecision,
    est.verificationStatus,
    est.verificationSource,
    est.verifiedAt,
    est.recognitionLevel || null,
    est.referenceBody || null,
    est.website || null,
    est.phone || null,
    JSON.stringify(est.programs || []),
    est.admissionConditions || null,
    est.duration || null,
    extractMinDurationMonths(est.duration),
    est.tuition || null,
    extractExplicitHtg(est.tuition),
    hasScholarship,
    est.summary || null,
    normalizeSearch(combinedText),
  )
}

const insertCity = db.prepare(`
  INSERT OR REPLACE INTO cities (name, name_norm, department, lng, lat)
  VALUES (?, ?, ?, ?, ?)
`)

for (const city of HAITI_CITIES) {
  insertCity.run(city.name, normalizeSearch(city.name), city.department, city.coordinates[0], city.coordinates[1])
}
for (const dept of HAITI_DEPARTMENTS) {
  insertCity.run(dept.name, normalizeSearch(dept.name), dept.name, dept.center[0], dept.center[1])
}

db.close()
console.log(`edumaps.db généré avec succès (${EDUMAPS_ESTABLISHMENTS.length} établissements, ${HAITI_CITIES.length} villes).`)
