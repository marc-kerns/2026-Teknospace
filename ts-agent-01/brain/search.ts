/**
 * [TSA:FICHIER] search.ts
 * RÔLE      : Recherche hybride dans la base SQLite FTS5 brain.db (TS-o1) : FTS5 exact (AND) + expansion créole/Knowledge Graph (OR/hybride) + métadonnées de qualité.
 * MODIFIER SI : « je veux changer le chemin de brain.db, les mots vides ou le calcul du score hybride » → éditer les constantes marquées [TSA:EDIT-HERE].
 * DÉPEND DE : node:fs, node:path, node:sqlite, ../config/settings.defaults.ts, ../language/creoleNlu.ts, ./knowledgeGraph.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'
import { normalizeCreoleInput } from '../language/creoleNlu.ts'
import { expandQueryWithKnowledgeGraph } from './knowledgeGraph.ts'

// [TSA:EDIT-HERE] Chemin par défaut vers la base documentaire SQLite FTS5 TS-o1 (modifiable via TS_BRAIN_DB_PATH).
export const DEFAULT_BRAIN_DB_PATH = path.join(process.cwd(), 'ts-agent-01', 'brain', 'brain.db')

// [TSA:EDIT-HERE] Liste des mots vides français/créoles ignorés lors de la construction des requêtes FTS5.
export const FRENCH_STOP_WORDS = new Set([
  'a', 'ai', 'ainsi', 'alors', 'apres', 'assez', 'au', 'aucun', 'aucune', 'aujourd', 'aussi',
  'autre', 'autres', 'aux', 'avaient', 'avais', 'avait', 'avant', 'avec', 'avoir', 'bon',
  'car', 'ce', 'ceci', 'cela', 'celle', 'celles', 'celui', 'cependant', 'certain', 'certains',
  'ces', 'cet', 'cette', 'ceux', 'chaque', 'chez', 'comme', 'comment', 'contre', 'd', 'dans',
  'de', 'dedans', 'dehors', 'dela', 'depuis', 'des', 'desquelles', 'desquels', 'dessous',
  'dessus', 'deux', 'devant', 'devoir', 'doit', 'donc', 'dont', 'du', 'duquel', 'elle',
  'elles', 'en', 'encore', 'entre', 'envers', 'est', 'et', 'etaient', 'etais', 'etait',
  'etant', 'ete', 'etre', 'eu', 'eurent', 'eus', 'eut', 'eux', 'faire', 'fait', 'faite',
  'faites', 'faits', 'faut', 'fois', 'font', 'grand', 'grande', 'grandes', 'grands', 'hors',
  'ici', 'il', 'ils', 'je', 'jusqu', 'jusque', 'l', 'la', 'laquelle', 'le', 'lequel', 'les',
  'lesquelles', 'lesquels', 'leur', 'leurs', 'lors', 'lorsque', 'lui', 'ma', 'mais', 'malgre',
  'me', 'meme', 'memes', 'mes', 'mien', 'mienne', 'miennes', 'miens', 'moins', 'mon', 'moyen',
  'ne', 'ni', 'nomme', 'nommee', 'non', 'nos', 'notre', 'nous', 'nouveau', 'nouveaux', 'on',
  'ont', 'ou', 'oui', 'par', 'parce', 'parmi', 'pas', 'peu', 'peut', 'peuvent', 'peux',
  'plus', 'plusieurs', 'plutot', 'pour', 'pourquoi', 'pres', 'puis', 'puisque', 'qu', 'quand',
  'quant', 'que', 'quel', 'quelle', 'quelles', 'quels', 'qui', 'quoi', 'quoique', 'sa',
  'sans', 'se', 'selon', 'sera', 'serai', 'seraient', 'serais', 'serait', 'seras', 'serez',
  'seriez', 'serions', 'serons', 'seront', 'ses', 'si', 'sien', 'sienne', 'siennes', 'siens',
  'sinon', 'soi', 'soient', 'sois', 'soit', 'sommes', 'son', 'sont', 'sous', 'soyez', 'soyons',
  'suis', 'sur', 'ta', 'tandis', 'tant', 'te', 'tel', 'telle', 'telles', 'tels', 'tes',
  'tien', 'tienne', 'tiennes', 'tiens', 'toi', 'ton', 'toujours', 'tous', 'tout', 'toute',
  'aide', 'aider', 'aimerais', 'alentour', 'alentours', 'antre', 'autour', 'besoin', 'bon', 'bonne', 'bonnes', 'bons',
  'cherche', 'chercher', 'choisir', 'chwazi', 'combien', 'commune', 'compare', 'comparer', 'complexe', 'complique', 'compliquee',
  'connais', 'connaitre', 'conseil', 'conseils', 'coute', 'coutent', 'detail', 'detaille', 'detaillee', 'details', 'deux', 'diferans', 'difference',
  'dites', 'donne', 'donner', 'dwe', 'educatif', 'elles', 'ensuite', 'environs', 'epi', 'eske', 'etape', 'etapes', 'exact', 'exacte', 'exactement',
  'existe', 'existent', 'explique', 'expliquer', 'fais', 'fait', 'fok', 'fonctionne', 'gen', 'genyen', 'habite', 'hesite', 'indique', 'indiquer',
  'jamais', 'jwenn', 'ka', 'kapab', 'ki', 'kijan', 'koman', 'komprann', 'konprann', 'kote', 'liste', 'lister', 'marche', 'meilleur',
  'meilleure', 'meilleures', 'meilleurs', 'merci', 'moi', 'ont', 'parle', 'parler', 'plusieurs', 'pou', 'pouki', 'pouvez', 'pouvons',
  'precis', 'precise', 'precisement', 'proche', 'proches', 'propose', 'proposer', 'puis', 'quatre', 'quelque', 'quelques',
  'rete', 'savoir', 'secteur', 'seulement', 'souhaite', 'stp', 'svp', 'systeme', 'trois', 'trouve', 'trouver', 'uniquement', 'veux', 'ville',
  'vle', 'voisin', 'voisines', 'voudrais', 'zone',
  'toutes', 'tres', 'trop', 'tu', 'un', 'une', 'unes', 'uns', 'vers', 'via', 'voici', 'voila',
  'vos', 'votre', 'vous', 'vont', 'y',
  // Mots fonctionnels créoles supplémentaires
  'mwen', 'ban', 'banm', 'ap', 'wap', 'kap', 'nap', 'yap', 'map', 'yo', 'sa', 'nan', 'ak', 'sou', 'ye', 'la', 'li',
  'kisa', 'poum', 'pouw', 'silvouple', 'souple', 'anpil', 'mesi', 'peyi', 'moun', 'zafe', 'disponib', 'egziste', 'kouman',
  'komye', 'fe', 'ale', 'vin', 'vini', 'pote', 'di', 'kreyol', 'ayiti', 'ayisyen',
])

// [TSA:EDIT-HERE] Taille du cache SQLite en KiB (négatif = valeur en KiB, 512 KiB pour rester sobre en RAM).
const SQLITE_CACHE_KIB = -512

export interface BrainPassage {
  documentId: string | number
  docCode?: string
  titre: string
  chemin: string
  categorie?: string
  source?: string
  url?: string
  organisme?: string
  datePublication?: string
  extrait: string
  score: number
  dateVerification?: string
  niveauFiabilite?: 'officiel' | 'moyen' | 'a_verifier'
  statutValidation?: 'confirmed' | 'partial' | 'to_verify'
  matchType?: 'exact' | 'hybrid' | 'semantic'
}

export interface BrainSearchResult {
  available: boolean
  mode: 'AND' | 'OR' | 'HYBRID' | 'NONE'
  passages: BrainPassage[]
  totalRetained: number
  knowledgeGraphNodes?: string[]
  message?: string
}

interface DbSchemaInfo {
  docTitleCol: string | null
  docPathCol: string | null
  docVerifiedCol: string | null
  docCodeCol: string | null
  docCategoryCol: string | null
  docSourceCol: string | null
  docUrlCol: string | null
  docOrganismCol: string | null
  docPublishedCol: string | null
  docReliabilityCol: string | null
  docValidationCol: string | null
  chunkDocCol: string | null
  chunkContentCol: string
  ftsContentCol: string
  hasDocumentsTable: boolean
}

interface CachedConnection {
  dbPath: string
  db: DatabaseSync
  schema: DbSchemaInfo
}

// [TSA:DATA] Connexion SQLite unique par chemin, réutilisée entre les requêtes pour éviter d'ouvrir/fermer à chaque appel.
let cachedConn: CachedConnection | null = null

export function normalizeBrainPath(rawPath: string): string {
  return String(rawPath || '')
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .trim()
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

const TOKEN_ALIASES: Record<string, string> = {
  maths: 'mathématiques',
  math: 'mathématiques',
  mathematique: 'mathématiques',
  physiques: 'physique',
  fizik: 'physique',
  chimiques: 'chimie',
  chimi: 'chimie',
  medecine: 'médecine',
  medsin: 'médecine',
  ingenierie: 'ingénierie',
  enjenye: 'ingénieur',
  universites: 'université',
  inivesite: 'université',
  ecoles: 'école',
  lekol: 'école',
  bourses: 'bourse',
  bous: 'bourse',
  detid: 'études',
  diplomes: 'diplôme',
  series: 'série',
  seri: 'série',
  filieres: 'filière',
  lycees: 'lycée',
  pwofesyonel: 'professionnel',
  professionnelles: 'professionnelle',
  fomasyon: 'formation',
  segonde: 'secondaire',
  nouvo: 'nouveau',
  ansyen: 'ancien',
  teknolojik: 'technologiques',
  enformatik: 'informatique',
  enfomatik: 'informatique',
  enfirmye: 'infirmières',
  enfimye: 'infirmières',
  gratuite: 'gratuit',
  gratis: 'gratuit',
  publiques: 'publique',
  privees: 'privée',
  leta: 'publique',
  metye: 'métier',
  egzamen: 'examen',
  bak: 'baccalauréat',
  bakaloreya: 'baccalauréat',
  konkou: 'concours',
  etid: 'études',
  echoue: 'échec',
  echwe: 'échec',
  pitago: 'pythagore',
  teyorem: 'théorème',
  lwa: 'loi',
  coefficients: 'baccalauréat',
  coefficient: 'baccalauréat',
  dosye: 'dossier',
  enskripsyon: 'inscription',
  entenet: 'ligne',
  anglet: 'anglais',
  angle: 'anglais',
  franse: 'français',
  lang: 'langues',
  kou: 'cours',
  otomatikman: 'automatiquement',
  bous_otomatik: 'bourse',
  kouran: 'électricité',
  agwonomi: 'agronomie',
  agrikilti: 'agriculture',
  otelri: 'hôtellerie',
  touris: 'tourisme',
  kwizin: 'cuisine',
  kouti: 'couture',
  biwotik: 'bureautique',
  kontablite: 'comptabilité',
  ekonomi: 'économie',
  jesyon: 'gestion',
}

// Extrait les mots-clés significatifs en supprimant ponctuation et mots vides français/créoles.
export function extractKeywords(query: string): string[] {
  const cleaned = String(query || '')
    .replace(/['’`-]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .toLowerCase()
    .trim()

  const tokens = cleaned
    .split(/\s+/)
    .map((token) => {
      const noAccent = stripAccents(token)
      return TOKEN_ALIASES[noAccent] || token
    })
    .filter((token) => token.length >= 2 && !FRENCH_STOP_WORDS.has(stripAccents(token)))

  return [...new Set(tokens)].slice(0, 14)
}

export function buildFtsQuery(keywords: string[], operator: 'AND' | 'OR'): string {
  if (keywords.length === 0) return ''
  const quoted = keywords.map((word) => `"${word.replace(/"/g, '')}"`)
  return quoted.join(` ${operator} `)
}

function listColumns(db: DatabaseSync, tableName: string): Set<string> {
  try {
    const rows = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>
    return new Set(rows.map((row) => String(row.name)))
  } catch {
    return new Set()
  }
}

function detectSchema(db: DatabaseSync): DbSchemaInfo {
  const docCols = listColumns(db, 'documents')
  const chunkCols = listColumns(db, 'chunks')
  const ftsCols = listColumns(db, 'chunks_fts')

  const pick = (cols: Set<string>, candidates: string[]): string | null =>
    candidates.find((name) => cols.has(name)) || null

  return {
    hasDocumentsTable: docCols.size > 0,
    docTitleCol: pick(docCols, ['title', 'titre', 'name', 'filename']),
    docPathCol: pick(docCols, ['path', 'file_path', 'filepath', 'source_path']),
    docVerifiedCol: pick(docCols, ['verified_at', 'date_verification', 'updated_at', 'created_at']),
    docCodeCol: pick(docCols, ['doc_code']),
    docCategoryCol: pick(docCols, ['category', 'categorie']),
    docSourceCol: pick(docCols, ['source']),
    docUrlCol: pick(docCols, ['url']),
    docOrganismCol: pick(docCols, ['organism', 'organisme']),
    docPublishedCol: pick(docCols, ['published_at']),
    docReliabilityCol: pick(docCols, ['reliability']),
    docValidationCol: pick(docCols, ['validation_status']),
    chunkDocCol: pick(chunkCols, ['document_id', 'doc_id']),
    chunkContentCol: pick(chunkCols, ['content', 'text', 'body', 'chunk_text']) || 'content',
    ftsContentCol: pick(ftsCols, ['content', 'text', 'body', 'chunk_text']) || 'content',
  }
}

// [TSA:DATA] Ouvre brain.db en lecture seule avec mmap_size=0 et cache minimal pour respecter le budget mémoire.
function openBrainConnection(dbPath: string): CachedConnection | null {
  const resolved = path.resolve(dbPath)
  if (cachedConn && cachedConn.dbPath === resolved) {
    return cachedConn
  }
  if (!fs.existsSync(resolved)) {
    return null
  }
  if (cachedConn) {
    try {
      cachedConn.db.close()
    } catch {
      /* ignore */
    }
    cachedConn = null
  }

  const db = new DatabaseSync(resolved, { readOnly: true })
  db.exec(`PRAGMA cache_size = ${SQLITE_CACHE_KIB};`)
  db.exec('PRAGMA mmap_size = 0;')
  const schema = detectSchema(db)
  cachedConn = { dbPath: resolved, db, schema }
  return cachedConn
}

export function closeBrainDb(): void {
  if (cachedConn) {
    try {
      cachedConn.db.close()
    } catch {
      /* ignore */
    }
    cachedConn = null
  }
}

function truncateExcerpt(text: string, maxChars: number): string {
  const compact = String(text || '').replace(/\s+/g, ' ').trim()
  if (compact.length <= maxChars) return compact
  return `${compact.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`
}

function runFtsPass(
  conn: CachedConnection,
  matchExpr: string,
  limitRows: number,
  minScore: number,
  maxChars: number,
  matchType: 'exact' | 'hybrid' | 'semantic',
): BrainPassage[] {
  const { db, schema } = conn
  const canJoinDocs = schema.hasDocumentsTable && Boolean(schema.chunkDocCol)
  const col = (name: string | null, alias: string) =>
    canJoinDocs && name ? `d.${name} AS ${alias}` : `NULL AS ${alias}`

  const selectDocId = canJoinDocs ? `c.${schema.chunkDocCol} AS documentId` : `c.rowid AS documentId`
  const selectTitle = canJoinDocs && schema.docTitleCol ? `d.${schema.docTitleCol} AS title` : `'' AS title`
  const selectPath = canJoinDocs && schema.docPathCol ? `d.${schema.docPathCol} AS docPath` : `'' AS docPath`
  const joinClause = canJoinDocs ? `LEFT JOIN documents d ON d.id = c.${schema.chunkDocCol}` : ''

  const sql = `
    SELECT
      ${selectDocId},
      ${selectTitle},
      ${selectPath},
      ${col(schema.docVerifiedCol, 'verifiedAt')},
      ${col(schema.docCodeCol, 'docCode')},
      ${col(schema.docCategoryCol, 'category')},
      ${col(schema.docSourceCol, 'source')},
      ${col(schema.docUrlCol, 'url')},
      ${col(schema.docOrganismCol, 'organism')},
      ${col(schema.docPublishedCol, 'publishedAt')},
      ${col(schema.docReliabilityCol, 'reliability')},
      ${col(schema.docValidationCol, 'validationStatus')},
      c.${schema.chunkContentCol} AS content,
      bm25(chunks_fts) AS rawBm25
    FROM chunks_fts
    JOIN chunks c ON c.rowid = chunks_fts.rowid
    ${joinClause}
    WHERE chunks_fts MATCH ?
    ORDER BY bm25(chunks_fts) ASC
    LIMIT ?
  `

  const rows = db.prepare(sql).all(matchExpr, limitRows) as Array<{
    documentId: string | number
    title: string | null
    docPath: string | null
    verifiedAt: string | null
    docCode: string | null
    category: string | null
    source: string | null
    url: string | null
    organism: string | null
    publishedAt: string | null
    reliability: string | null
    validationStatus: string | null
    content: string | null
    rawBm25: number
  }>

  const passages: BrainPassage[] = []
  for (const row of rows) {
    const raw = Number(row.rawBm25)
    const positiveScore = Number.isFinite(raw) ? Number((-raw).toFixed(4)) : 0
    if (positiveScore < minScore) continue

    const normalizedPath = normalizeBrainPath(row.docPath || '')
    const fallbackTitle = normalizedPath ? path.posix.basename(normalizedPath) : `Document #${row.documentId}`
    const reliability =
      row.reliability === 'officiel' || row.reliability === 'moyen' || row.reliability === 'a_verifier'
        ? row.reliability
        : undefined
    const validationStatus =
      row.validationStatus === 'confirmed' ||
      row.validationStatus === 'partial' ||
      row.validationStatus === 'to_verify'
        ? row.validationStatus
        : undefined

    passages.push({
      documentId: row.documentId,
      ...(row.docCode ? { docCode: String(row.docCode) } : {}),
      titre: String(row.title || '').trim() || fallbackTitle,
      chemin: normalizedPath || fallbackTitle,
      ...(row.category ? { categorie: String(row.category) } : {}),
      ...(row.source ? { source: String(row.source) } : {}),
      ...(row.url ? { url: String(row.url) } : {}),
      ...(row.organism ? { organisme: String(row.organism) } : {}),
      ...(row.publishedAt ? { datePublication: String(row.publishedAt) } : {}),
      extrait: truncateExcerpt(row.content || '', maxChars),
      score: positiveScore,
      ...(row.verifiedAt ? { dateVerification: String(row.verifiedAt) } : {}),
      ...(reliability ? { niveauFiabilite: reliability } : {}),
      ...(validationStatus ? { statutValidation: validationStatus } : {}),
      matchType,
    })
  }
  return passages
}

function normalizeForCoverage(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function countMatchedKeywords(text: string, keywords: string[]): number {
  const norm = normalizeForCoverage(text)
  let hits = 0
  for (const kw of keywords) {
    const clean = normalizeForCoverage(kw)
    if (clean && norm.includes(clean)) hits += 1
  }
  return hits
}

function qualityBonus(p: BrainPassage): number {
  let bonus = 0
  if (p.niveauFiabilite === 'officiel') bonus += 0.4
  if (p.statutValidation === 'confirmed') bonus += 0.3
  return bonus
}

// [TSA:DATA] [TSA:SETTINGS] Interroge brain.db en mode hybride (AND exact -> OR + normalisation créole + graphe de connaissances).
export function searchBrain(
  query: string,
  settings: AgentSettings = DEFAULT_SETTINGS,
  options: { dbPath?: string } = {},
): BrainSearchResult {
  const dbPath = options.dbPath || process.env.TS_BRAIN_DB_PATH || DEFAULT_BRAIN_DB_PATH
  const conn = openBrainConnection(dbPath)
  if (!conn) {
    return {
      available: false,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: `Base documentaire brain.db absente (${normalizeBrainPath(dbPath)}).`,
    }
  }

  const nlu = normalizeCreoleInput(query)
  const kg = expandQueryWithKnowledgeGraph(nlu)

  const rawKeywords = extractKeywords(query)
  const expandedKeywords = extractKeywords(nlu.expandedText)
  const primaryKeywords = [...new Set([...expandedKeywords, ...rawKeywords])].slice(0, 14)

  if (primaryKeywords.length === 0 && kg.ftsExpansionTerms.length === 0) {
    return {
      available: true,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: 'Aucun mot-clé exploitable dans la requête.',
    }
  }

  const minScore = settings.fiabilite.scoreMinRecherche
  const maxPassages = settings.limites.maxPassages
  const maxChars = settings.limites.maxCaracteresPassage
  const fetchLimit = Math.min(maxPassages * 3, 30)

  // Détection d'entités imaginaires / prix futurs inconnus pour bloquer toute dérive OR hors-sujet.
  const hasUnknownEntitySignal = /\b(atlantis|imaginaire|imajine|ficti(?:f|ve)|2027|2028|2029)\b/i.test(nlu.asciiLower)

  try {
    // 1. Passe exacte AND sur mots-clés bruts puis normalisés
    for (const kwSet of [rawKeywords, primaryKeywords]) {
      if (kwSet.length === 0) continue
      const andExpr = buildFtsQuery(kwSet, 'AND')
      const andPassages = andExpr
        ? runFtsPass(conn, andExpr, fetchLimit, minScore, maxChars, 'exact').slice(0, maxPassages)
        : []
      if (andPassages.length > 0) {
        return {
          available: true,
          mode: 'AND',
          passages: andPassages,
          totalRetained: andPassages.length,
          knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
        }
      }
    }

    if (hasUnknownEntitySignal) {
      return {
        available: true,
        mode: 'NONE',
        passages: [],
        totalRetained: 0,
      }
    }

    const subClauses = String(nlu.expandedText || query)
      .split(/[,;?]+|\b(?:et\s+aussi|ainsi\s+que|par\s+ailleurs|puis|et|ou|oswa|epi|ak)\b/i)
      .map((part) => extractKeywords(part))
      .filter((kwList) => kwList.length >= 2)

    // 2. Passe OR pondérée sur mots-clés principaux (sans dilution excessive)
    let orPassages: BrainPassage[] = []
    if (primaryKeywords.length > 1) {
      const orExpr = buildFtsQuery(primaryKeywords, 'OR')
      const minRequiredHits = Math.max(2, Math.ceil(primaryKeywords.length * 0.5))
      const rawOr = orExpr ? runFtsPass(conn, orExpr, Math.max(fetchLimit, 15), minScore, maxChars, 'hybrid') : []
      orPassages = rawOr
        .map((p) => ({
          p,
          hits: countMatchedKeywords(`${p.titre} ${p.extrait}`, primaryKeywords),
        }))
        .filter((item) => item.hits >= minRequiredHits)
        .sort((a, b) => b.hits - a.hits || b.p.score + qualityBonus(b.p) - (a.p.score + qualityBonus(a.p)))
        .slice(0, maxPassages)
        .map((item) => item.p)

      if (
        orPassages.length > 0 &&
        (subClauses.length < 2 || orPassages.length >= Math.min(subClauses.length, maxPassages))
      ) {
        return {
          available: true,
          mode: 'OR',
          passages: orPassages,
          totalRetained: orPassages.length,
          knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
        }
      }
    }

    // 3. Décomposition en sous-requêtes pour les questions multi-volets
    if (subClauses.length >= 2) {
      const merged: BrainPassage[] = [...orPassages]
      const seen = new Set<string>(merged.map((p) => `${p.documentId}:${p.extrait.slice(0, 48)}`))

      for (const subKw of subClauses.slice(0, 3)) {
        const subAnd = buildFtsQuery(subKw, 'AND')
        let found = subAnd ? runFtsPass(conn, subAnd, 4, minScore, maxChars, 'hybrid') : []
        if (found.length === 0) {
          const subOr = buildFtsQuery(subKw, 'OR')
          const minHits = Math.max(2, Math.ceil(subKw.length * 0.6))
          const rawSub = subOr ? runFtsPass(conn, subOr, 8, minScore, maxChars, 'hybrid') : []
          found = rawSub
            .map((p) => ({ p, hits: countMatchedKeywords(`${p.titre} ${p.extrait}`, subKw) }))
            .filter((item) => item.hits >= minHits)
            .sort((a, b) => b.hits - a.hits || b.p.score - a.p.score)
            .map((item) => item.p)
        }
        for (const p of found) {
          const key = `${p.documentId}:${p.extrait.slice(0, 48)}`
          if (!seen.has(key)) {
            seen.add(key)
            merged.push(p)
          }
          if (merged.length >= maxPassages) break
        }
        if (merged.length >= maxPassages) break
      }

      if (merged.length > 0) {
        return {
          available: true,
          mode: 'OR',
          passages: merged.slice(0, maxPassages),
          totalRetained: merged.length,
          knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
        }
      }
    }

    if (orPassages.length > 0) {
      return {
        available: true,
        mode: 'OR',
        passages: orPassages,
        totalRetained: orPassages.length,
        knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
      }
    }

    // 4. Passe hybride sémantique via Graphe de Connaissances (ex. expression créole idiomatique "relasyon ant peyi", "swanye moun", "kou gratis").
    const allowSemanticOnly =
      rawKeywords.length >= 2 ||
      /\b(?:relasyon|swanye|kode|kouran|plante|kou|dosye|bous|9yem|echwe|diplomasi|enfomatik|medsin)\b/i.test(
        nlu.asciiLower,
      )
    if (kg.ftsExpansionTerms.length > 0 && allowSemanticOnly) {
      const hybridTerms = [...new Set([...primaryKeywords, ...kg.ftsExpansionTerms])].slice(0, 14)
      const hybridExpr = buildFtsQuery(hybridTerms, 'OR')
      const rawHybrid = hybridExpr
        ? runFtsPass(conn, hybridExpr, Math.max(fetchLimit, 15), minScore, maxChars, 'semantic')
        : []
      const minSemanticHits = kg.matchedNodes.length > 0 ? 2 : 3
      const rankedHybrid = rawHybrid
        .map((p) => {
          const docText = `${p.titre} ${p.extrait}`
          const primaryHits = countMatchedKeywords(docText, primaryKeywords)
          const kgHits = countMatchedKeywords(docText, kg.ftsExpansionTerms)
          return { p, primaryHits, kgHits, totalScore: primaryHits * 2 + kgHits + qualityBonus(p) }
        })
        .filter((item) => item.kgHits >= minSemanticHits && (item.primaryHits >= 1 || item.kgHits >= 3))
        .sort((a, b) => b.totalScore - a.totalScore || b.p.score - a.p.score)
        .slice(0, maxPassages)
        .map((item) => item.p)

      if (rankedHybrid.length > 0) {
        return {
          available: true,
          mode: 'HYBRID',
          passages: rankedHybrid,
          totalRetained: rankedHybrid.length,
          knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
        }
      }
    }

    return {
      available: true,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      knowledgeGraphNodes: kg.matchedNodes.map((n) => n.label),
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    return {
      available: false,
      mode: 'NONE',
      passages: [],
      totalRetained: 0,
      message: `Erreur lors de la lecture de brain.db : ${msg}`,
    }
  }
}
