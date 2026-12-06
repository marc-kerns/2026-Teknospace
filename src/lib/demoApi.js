/* Adaptateur « démo » de la couche api.js : aucune requête réseau.
   Il reproduit les routes utilisées par le site à partir des fichiers JSON
   embarqués, avec une surcouche locale pour les modifications admin.
   Les droits sont simulés dans le navigateur : ce n’est pas une sécurité. */
import resourcesDoc from '../data/demo/resources.json'
import filieresDoc from '../data/demo/filieres.json'
import {
  DEMO_KEYS,
  appendDemoAudit,
  emptyOverlay,
  readDemo,
  readOverlay,
  removeDemo,
  resetAllDemo,
  resetDemoContent,
  writeDemo,
} from './demoStore'
import {
  clearDemoDocuments,
  deleteDemoDocument,
  getDemoDocument,
  hasValidSignature,
  listDemoDocuments,
  saveDemoDocument,
} from './demoDocuments'
import { serializeResource } from './resourceShape'
import { findRelatedResourcesForSeries } from './search'

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024
const MAX_DOCUMENTS = 20
const MAX_MESSAGE_CHARS = 800

const now = () => new Date().toISOString()
const today = () => now().slice(0, 10)
const clone = (value) => JSON.parse(JSON.stringify(value))
const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

function demoError(message, status = 400, code) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}

/* === SESSION === */
function session() {
  return readDemo(DEMO_KEYS.session, null)
}

function setSession(role = 'eleve', langue = 'fr') {
  const next = { role: role === 'admin' ? 'admin' : 'eleve', langue, createdAt: now() }
  writeDemo(DEMO_KEYS.session, next)
  return next
}

function profileData() {
  return readDemo(DEMO_KEYS.profile, {})
}

export function getDemoUser() {
  let current = session()
  if (!current) {
    current = setSession('eleve')
  }
  const profile = profileData()
  return {
    id: 'demo-student',
    email: 'eleve@demo.local',
    username: current.role === 'admin' ? 'admin' : 'eleve_demo',
    role: current.role === 'admin' ? 'admin' : 'eleve',
    firstName: current.role === 'admin' ? 'Admin Démo' : profile.firstName || 'Élève',
    situation: profile.situation || '',
    level: profile.level || '',
    region: profile.region || 'port-au-prince',
    department: profile.department || '',
    commune: profile.commune || '',
    constraints: profile.constraints || [],
    interests: profile.interests || [],
    goals: profile.goals || [],
    school: profile.school || '',
    academicNotes: profile.academicNotes || '',
    langue: current.langue || profile.langue || 'fr',
    isTest: true,
    mustChangePassword: false,
    documentsConsentAt: readDemo(DEMO_KEYS.documentsConsent, null),
    createdAt: current.createdAt,
  }
}

export function getDemoConfig() {
  return {
    demoMode: false,
    testMode: false,
    studentCanBrowseAll: true,
    maxMessageChars: MAX_MESSAGE_CHARS,
    maxDocumentBytes: MAX_DOCUMENT_BYTES,
    maxDocumentsPerStudent: MAX_DOCUMENTS,
  }
}

/* === DONNÉES === */
function resourceOverlay() {
  return readOverlay(DEMO_KEYS.resourceOverlay)
}

function seriesOverlay() {
  return readOverlay(DEMO_KEYS.seriesOverlay)
}

function categoryOverlay() {
  return readOverlay(DEMO_KEYS.categoryOverlay)
}

export function getDemoResources() {
  const overlay = resourceOverlay()
  const deleted = new Set(overlay.deleted)
  const updated = overlay.updated || {}
  const base = resourcesDoc.resources
    .filter((resource) => !deleted.has(resource.id))
    .map((resource) => serializeResource({ ...resource, ...(updated[resource.id] || {}) }))
  const created = (overlay.created || [])
    .filter((resource) => !deleted.has(resource.id))
    .map((resource) => serializeResource({ ...resource, ...(updated[resource.id] || {}) }))
  return [...created, ...base].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
}

export function getDemoCategories() {
  const overlay = categoryOverlay()
  const deleted = new Set(overlay.deleted)
  const updated = overlay.updated || {}
  const base = (resourcesDoc.categories || [])
    .filter((category) => !deleted.has(category.id))
    .map((category) => ({ ...category, ...(updated[category.id] || {}) }))
  const created = (overlay.created || []).filter((category) => !deleted.has(category.id))
  return [...base, ...created]
}

function applySeriesOverlay(list) {
  const overlay = seriesOverlay()
  const deleted = new Set(overlay.deleted)
  const updated = overlay.updated || {}
  return list
    .filter((item) => !deleted.has(item.id))
    .map((item) => ({ ...item, ...(updated[item.id] || {}) }))
}

export function getDemoFilieres() {
  const data = clone(filieresDoc)
  data.series_generales = applySeriesOverlay(data.series_generales || [])
  data.series_technologiques = applySeriesOverlay(data.series_technologiques || [])
  if (data.filiere_pedagogique) {
    const overlay = seriesOverlay()
    if (overlay.deleted.includes(data.filiere_pedagogique.id)) data.filiere_pedagogique = null
    else if (overlay.updated[data.filiere_pedagogique.id]) {
      data.filiere_pedagogique = { ...data.filiere_pedagogique, ...overlay.updated[data.filiere_pedagogique.id] }
    }
  }
  const created = (seriesOverlay().created || []).filter(
    (item) => !seriesOverlay().deleted.includes(item.id),
  )
  for (const item of created) {
    if (item.type === 'technologique') data.series_technologiques.push(item)
    else if (item.type === 'pedagogique') data.filiere_pedagogique = item
    else data.series_generales.push(item)
  }
  return data
}

export function getDemoSeriesList() {
  const data = getDemoFilieres()
  return [
    ...(data.series_generales || []),
    ...(data.series_technologiques || []),
    ...(data.filiere_pedagogique ? [data.filiere_pedagogique] : []),
  ]
}

function savedIds() {
  const ids = readDemo(DEMO_KEYS.saved, [])
  return Array.isArray(ids) ? ids : []
}

function citedIds() {
  const ids = readDemo(DEMO_KEYS.cited, [])
  return Array.isArray(ids) ? ids : []
}

export function demoRecordCitation(resourceId) {
  const ids = citedIds()
  if (!ids.includes(resourceId)) writeDemo(DEMO_KEYS.cited, [resourceId, ...ids])
}

function recommendedResources() {
  const resources = getDemoResources()
  const interests = (profileData().interests || []).join(' ').toLowerCase()
  const rules = {
    santé: ['universites', 'bourses'],
    informatique: ['en-ligne', 'universites'],
    commerce: ['universites', 'en-ligne'],
    langues: ['langues', 'universites'],
    enseignement: ['universites', 'en-ligne'],
    arts: ['langues', 'en-ligne'],
    bâtiment: ['technique', 'universites'],
    agriculture: ['universites', 'technique'],
  }
  const categories = new Set()
  for (const [key, value] of Object.entries(rules)) if (interests.includes(key)) value.forEach((item) => categories.add(item))
  const prioritized = resources.filter((resource) => categories.has(resource.category))
  const rest = resources.filter((resource) => !categories.has(resource.category))
  return [...prioritized, ...rest].slice(0, 8)
}

function filterResources(resources, { query = '', category = 'all' } = {}) {
  let list = resources
  if (category && category !== 'all') list = list.filter((resource) => resource.category === category)
  const needle = String(query || '').trim().toLowerCase()
  if (needle) {
    list = list.filter((resource) =>
      `${resource.title} ${resource.summary} ${resource.details} ${resource.subcategory} ${(resource.tags || []).join(' ')}`
        .toLowerCase()
        .includes(needle),
    )
  }
  return list
}

/* === IMPORT / EXPORT === */
function parseCsv(text) {
  const lines = String(text || '').split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map((header) => header.trim().replace(/^"|"$/g, ''))
  return lines.slice(1).map((line) => {
    const values = []
    let current = ''
    let quoted = false
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index]
      if (char === '"') quoted = !quoted
      else if (char === ',' && !quoted) {
        values.push(current)
        current = ''
      } else current += char
    }
    values.push(current)
    const row = {}
    headers.forEach((header, index) => {
      row[header] = (values[index] || '').replace(/^"|"$/g, '').trim()
    })
    return row
  })
}

function parseImport(content, format) {
  try {
    if (format === 'csv') return parseCsv(content)
    const parsed = JSON.parse(content)
    if (Array.isArray(parsed)) return parsed
    return parsed.resources || parsed.series || parsed.items || []
  } catch {
    throw demoError('Le fichier importé n’est pas un JSON valide.')
  }
}

function exportBlob(path) {
  const url = new URL(path, 'https://demo.local')
  const kind = url.searchParams.get('kind') || 'resources'
  const format = url.searchParams.get('format') || 'json'
  if (kind === 'series') {
    return new Blob([JSON.stringify(getDemoSeriesList(), null, 2)], { type: 'application/json' })
  }
  const resources = getDemoResources()
  if (format === 'csv') {
    const headers = ['id', 'title', 'category', 'subcategory', 'url', 'summary', 'verifiedAt', 'source']
    const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const lines = [headers.join(',')]
    resources.forEach((resource) => lines.push(headers.map((header) => escape(resource[header])).join(',')))
    return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  }
  return new Blob([JSON.stringify(resources, null, 2)], { type: 'application/json' })
}

/* === ROUTEUR DÉMO === */
export async function demoRequest(path, { method = 'GET', body } = {}) {
  const upper = String(method || 'GET').toUpperCase()
  const [pathname, queryString = ''] = String(path).split('?')
  const params = new URLSearchParams(queryString)
  const user = getDemoUser()
  const isAdmin = user?.role === 'admin'

  const requireAdmin = () => {
    if (!isAdmin) throw demoError('Action réservée à l’administrateur de démonstration.', 403, 'DEMO_FORBIDDEN')
  }

  /* --- Auth et session --- */
  if (pathname === '/auth/me') {
    return { user, csrfToken: 'demo-csrf', config: getDemoConfig() }
  }
  if (pathname === '/test/session' || pathname === '/test/switch-role') {
    setSession('eleve', user?.langue || profileData().langue || 'fr')
    return { user: getDemoUser(), testMode: false, demoMode: false }
  }
  if (pathname === '/auth/login') {
    const role = /admin/i.test(String(body?.identifier || '')) ? 'admin' : 'eleve'
    setSession(role, profileData().langue || 'fr')
    return { user: getDemoUser(), mustChangePassword: false, csrfToken: 'demo-csrf' }
  }
  if (pathname === '/auth/register') {
    writeDemo(DEMO_KEYS.profile, {
      firstName: body?.firstName || '',
      situation: body?.situation || '',
      level: body?.level || '',
      department: body?.department || '',
      commune: body?.commune || '',
      constraints: body?.constraints || [],
      langue: body?.langue || 'fr',
      interests: body?.interests || [],
      goals: body?.goals || [],
    })
    setSession('eleve', body?.langue || 'fr')
    return { user: getDemoUser(), mustChangePassword: false }
  }
  if (pathname === '/auth/logout') {
    removeDemo(DEMO_KEYS.session)
    return { ok: true }
  }
  if (pathname === '/auth/change-password') return { ok: true, user }
  if (pathname === '/auth/profile' && upper === 'PUT') {
    const previous = profileData()
    const next = {
      ...previous,
      ...(body?.firstName !== undefined ? { firstName: body.firstName } : {}),
      ...(body?.situation !== undefined ? { situation: body.situation } : {}),
      ...(body?.level !== undefined ? { level: body.level } : {}),
      ...(body?.region !== undefined ? { region: body.region } : {}),
      ...(body?.department !== undefined ? { department: body.department } : {}),
      ...(body?.commune !== undefined ? { commune: body.commune } : {}),
      ...(body?.constraints !== undefined ? { constraints: body.constraints } : {}),
      ...(body?.interests !== undefined ? { interests: body.interests } : {}),
      ...(body?.goals !== undefined ? { goals: body.goals } : {}),
      ...(body?.school !== undefined ? { school: body.school } : {}),
      ...(body?.academicNotes !== undefined ? { academicNotes: body.academicNotes } : {}),
      ...(body?.langue !== undefined ? { langue: body.langue } : {}),
    }
    writeDemo(DEMO_KEYS.profile, next)
    const current = session()
    if (current && body?.langue) writeDemo(DEMO_KEYS.session, { ...current, langue: body.langue })
    return { user: getDemoUser() }
  }
  if (pathname === '/auth/export') {
    return {
      app: 'Edupath AI — démonstration',
      exportedAt: now(),
      profile: user,
      savedResources: savedIds(),
      citations: citedIds(),
      chatHistory: readDemo(DEMO_KEYS.chat, []),
      note: 'Version de démonstration : les documents IndexedDB ne sont pas inclus.',
    }
  }
  if (pathname === '/auth/account' && upper === 'DELETE') {
    resetAllDemo()
    try {
      await clearDemoDocuments()
    } catch {
      /* IndexedDB indisponible : on ignore */
    }
    return { ok: true }
  }

  /* --- Filières --- */
  if (pathname === '/filieres') {
    const relatedId = params.get('related')
    if (relatedId) {
      const needle = relatedId.trim().toLowerCase()
      const serie = getDemoSeriesList().find(
        (item) => String(item.id || '').toLowerCase() === needle || String(item.sigle || '').toLowerCase() === needle,
      )
      return { resources: serie ? findRelatedResourcesForSeries(serie, getDemoResources()) : [] }
    }
    return getDemoFilieres()
  }
  const filiereRelatedMatch = pathname.match(/^\/filieres\/([^/]+)\/related$/)
  if (filiereRelatedMatch) {
    const needle = decodeURIComponent(filiereRelatedMatch[1]).trim().toLowerCase()
    const serie = getDemoSeriesList().find(
      (item) => String(item.id || '').toLowerCase() === needle || String(item.sigle || '').toLowerCase() === needle,
    )
    return { resources: serie ? findRelatedResourcesForSeries(serie, getDemoResources()) : [] }
  }

  /* --- Ressources --- */
  if (pathname === '/resources/categories') return { categories: getDemoCategories() }
  if (pathname === '/resources/preview') {
    const resources = getDemoResources()
    const ids = ['res-003', 'res-019', 'res-050', 'res-031', 'res-023', 'res-053']
    const curated = ids.map((id) => resources.find((resource) => resource.id === id)).filter(Boolean)
    const rest = resources.filter((resource) => !curated.includes(resource))
    const limit = Math.min(Math.max(Number(params.get('limit') || 4), 1), 6)
    return { resources: [...curated, ...rest].slice(0, limit) }
  }
  if (pathname === '/resources/mine') {
    const resources = getDemoResources()
    const saved = savedIds().map((id) => resources.find((resource) => resource.id === id)).filter(Boolean)
    const cited = citedIds().map((id) => resources.find((resource) => resource.id === id)).filter(Boolean)
    return { recommended: recommendedResources(), saved, cited, browseAll: true }
  }
  if (pathname === '/resources') {
    return {
      resources: filterResources(getDemoResources(), {
        query: params.get('q') || '',
        category: params.get('category') || 'all',
      }),
    }
  }
  const resourceMatch = pathname.match(/^\/resources\/([^/]+)(\/save)?$/)
  if (resourceMatch) {
    const [, resourceId, saveAction] = resourceMatch
    const resource = getDemoResources().find((item) => item.id === resourceId)
    if (saveAction) {
      if (!user) throw demoError('Connecte-toi pour sauvegarder une ressource.', 401)
      const ids = savedIds()
      const next = upper === 'DELETE' ? ids.filter((id) => id !== resourceId) : [...new Set([resourceId, ...ids])]
      writeDemo(DEMO_KEYS.saved, next)
      return { ok: true }
    }
    if (!resource) throw demoError('Ressource introuvable.', 404)
    return { resource }
  }

  /* --- Documents (IndexedDB) --- */
  if (pathname === '/documents' && upper === 'GET') {
    if (!user) throw demoError('Connecte-toi pour voir tes documents.', 401)
    const documents = await listDemoDocuments()
    return {
      documents,
      consentAt: readDemo(DEMO_KEYS.documentsConsent, null),
      limits: { maxBytes: MAX_DOCUMENT_BYTES, maxDocuments: MAX_DOCUMENTS },
    }
  }
  if (pathname === '/documents' && upper === 'POST') {
    if (!user) throw demoError('Connecte-toi pour ajouter un document.', 401)
    if (!(body instanceof FormData)) throw demoError('Envoi de fichier invalide.')
    const file = body.get('file')
    const consent = body.get('consent') === 'true'
    if (!file || typeof file === 'string') throw demoError('Choisis un fichier.')
    if (!consent) throw demoError('Le consentement est obligatoire.')
    if (file.size > MAX_DOCUMENT_BYTES) throw demoError('Fichier trop volumineux (5 Mo maximum).')
    const existing = await listDemoDocuments()
    if (existing.length >= MAX_DOCUMENTS) throw demoError('Limite de 20 documents atteinte.')
    const mime = await hasValidSignature(file)
    if (!mime || !['application/pdf', 'image/jpeg', 'image/png'].includes(mime)) {
      throw demoError('Format refusé : PDF, JPG ou PNG uniquement.')
    }
    const id = newId('doc-demo')
    const record = {
      id,
      type: String(body.get('type') || 'autre'),
      displayName: String(body.get('displayName') || file.name || 'Document'),
      mime,
      size: file.size,
      createdAt: now(),
      blob: file,
    }
    await saveDemoDocument(record)
    writeDemo(DEMO_KEYS.documentsConsent, now())
    const { blob, ...meta } = record
    return { document: meta, consentAt: now() }
  }
  if (pathname === '/documents' && upper === 'DELETE') {
    if (!user) throw demoError('Connecte-toi pour supprimer tes documents.', 401)
    const documents = await listDemoDocuments()
    await clearDemoDocuments()
    return { ok: true, deleted: documents.length }
  }
  const documentMatch = pathname.match(/^\/documents\/([^/]+)$/)
  if (documentMatch) {
    if (!user) throw demoError('Connecte-toi pour gérer tes documents.', 401)
    await deleteDemoDocument(documentMatch[1])
    return { ok: true }
  }

  /* --- Chat (historique et retours) --- */
  if (pathname === '/chat/history' && upper === 'DELETE') {
    writeDemo(DEMO_KEYS.chat, [])
    return { ok: true }
  }
  if (pathname === '/chat/history') {
    if (!user) return { messages: [] }
    return { messages: readDemo(DEMO_KEYS.chat, []) }
  }
  if (pathname === '/chat/feedback' && upper === 'POST') {
    const feedback = readDemo(DEMO_KEYS.feedback, [])
    feedback.unshift({ id: newId('feedback'), ...body, user: user?.username || 'invité', createdAt: now() })
    writeDemo(DEMO_KEYS.feedback, feedback.slice(0, 100))
    return { ok: true }
  }

  /* --- Administration --- */
  if (pathname === '/admin/resources' && upper === 'GET') {
    requireAdmin()
    return { resources: getDemoResources(), categories: getDemoCategories() }
  }
  if (pathname === '/admin/resources' && upper === 'POST') {
    requireAdmin()
    const resource = { ...body, id: body?.id || newId('res-demo'), origin: 'demo', createdAt: now(), updatedAt: now() }
    const overlay = resourceOverlay()
    overlay.created.push(resource)
    writeDemo(DEMO_KEYS.resourceOverlay, overlay)
    appendDemoAudit({ action: 'create', entityType: 'resource', entityId: resource.id, details: { title: resource.title } })
    return { resource }
  }
  const adminResourceMatch = pathname.match(/^\/admin\/resources\/([^/]+)(\/verify)?$/)
  if (adminResourceMatch) {
    requireAdmin()
    const [, id, verify] = adminResourceMatch
    const overlay = resourceOverlay()
    if (verify) {
      overlay.updated[id] = { ...(overlay.updated[id] || {}), verifiedAt: today(), updatedAt: now() }
      writeDemo(DEMO_KEYS.resourceOverlay, overlay)
      appendDemoAudit({ action: 'verify', entityType: 'resource', entityId: id })
      return { ok: true }
    }
    if (upper === 'DELETE') {
      overlay.created = overlay.created.filter((item) => item.id !== id)
      delete overlay.updated[id]
      if (!overlay.deleted.includes(id)) overlay.deleted.push(id)
      writeDemo(DEMO_KEYS.resourceOverlay, overlay)
      appendDemoAudit({ action: 'delete', entityType: 'resource', entityId: id })
      return { ok: true }
    }
    if (upper === 'PUT') {
      overlay.updated[id] = { ...(overlay.updated[id] || {}), ...body, updatedAt: now() }
      writeDemo(DEMO_KEYS.resourceOverlay, overlay)
      appendDemoAudit({ action: 'update', entityType: 'resource', entityId: id, details: { title: body?.title } })
      return { resource: getDemoResources().find((item) => item.id === id) }
    }
  }

  if (pathname === '/admin/categories' && upper === 'POST') {
    requireAdmin()
    const category = { id: body?.id || newId('cat-demo'), label: body?.label || '' }
    const overlay = categoryOverlay()
    overlay.created.push(category)
    writeDemo(DEMO_KEYS.categoryOverlay, overlay)
    return { category }
  }
  const adminCategoryMatch = pathname.match(/^\/admin\/categories\/([^/]+)$/)
  if (adminCategoryMatch && upper === 'PUT') {
    requireAdmin()
    const overlay = categoryOverlay()
    overlay.updated[adminCategoryMatch[1]] = { label: body?.label || '' }
    writeDemo(DEMO_KEYS.categoryOverlay, overlay)
    return { category: { id: adminCategoryMatch[1], label: body?.label } }
  }

  if (pathname === '/admin/filieres' && upper === 'GET') {
    requireAdmin()
    return { filieres: getDemoFilieres(), series: getDemoSeriesList() }
  }
  if (pathname === '/admin/filieres' && upper === 'POST') {
    requireAdmin()
    const item = { ...body, id: body?.id || newId('serie-demo') }
    const overlay = seriesOverlay()
    overlay.created.push(item)
    writeDemo(DEMO_KEYS.seriesOverlay, overlay)
    appendDemoAudit({ action: 'create', entityType: 'series', entityId: item.id, details: { nom: item.nom } })
    return { series: item }
  }
  const adminSeriesMatch = pathname.match(/^\/admin\/filieres\/([^/]+)$/)
  if (adminSeriesMatch) {
    requireAdmin()
    const [, id] = adminSeriesMatch
    const overlay = seriesOverlay()
    if (upper === 'DELETE') {
      overlay.created = overlay.created.filter((item) => item.id !== id)
      delete overlay.updated[id]
      if (!overlay.deleted.includes(id)) overlay.deleted.push(id)
      writeDemo(DEMO_KEYS.seriesOverlay, overlay)
      appendDemoAudit({ action: 'delete', entityType: 'series', entityId: id })
      return { ok: true }
    }
    if (upper === 'PUT') {
      overlay.updated[id] = { ...(overlay.updated[id] || {}), ...body, id }
      writeDemo(DEMO_KEYS.seriesOverlay, overlay)
      appendDemoAudit({ action: 'update', entityType: 'series', entityId: id, details: { nom: body?.nom } })
      return { series: getDemoSeriesList().find((item) => item.id === id) }
    }
  }

  if (pathname === '/admin/stats') {
    requireAdmin()
    const documents = await listDemoDocuments()
    const resources = getDemoResources()
    return {
      counts: {
        resources: resources.length,
        series: getDemoSeriesList().length,
        students: 1,
        admins: 1 + readDemo(DEMO_KEYS.admins, []).length,
        chatMessages: readDemo(DEMO_KEYS.chat, []).length,
        documents: documents.length,
        studentsWithDocuments: documents.length > 0 ? 1 : 0,
      },
      monthlySpendUsd: 0,
      monthlyBudgetUsd: 5,
      recentUsage: [],
    }
  }
  if (pathname === '/admin/audit') {
    requireAdmin()
    return { audit: readDemo(DEMO_KEYS.audit, []) }
  }
  if (pathname === '/admin/feedback') {
    requireAdmin()
    return { feedback: readDemo(DEMO_KEYS.feedback, []) }
  }
  if (pathname === '/admin/users') {
    requireAdmin()
    if (upper === 'POST') {
      const admins = readDemo(DEMO_KEYS.admins, [])
      const admin = {
        id: newId('admin-demo'),
        email: body?.email || '',
        username: body?.username || '',
        firstName: body?.firstName || 'Admin',
        mustChangePassword: false,
        createdAt: now(),
      }
      writeDemo(DEMO_KEYS.admins, [...admins, admin])
      return { admin }
    }
    return {
      admins: [
        { id: 'demo-admin', email: 'admin@demo.local', username: 'admin_demo', firstName: 'Admin Démo', mustChangePassword: false, createdAt: session()?.createdAt || now() },
        ...readDemo(DEMO_KEYS.admins, []),
      ],
    }
  }

  if (pathname === '/admin/import' && upper === 'POST') {
    requireAdmin()
    const rows = parseImport(body?.content, body?.format)
    const isSeries = body?.kind === 'series'
    const existing = isSeries ? getDemoSeriesList() : getDemoResources()
    const prepared = rows.map((row) => {
      const duplicate = isSeries
        ? existing.some((item) => String(item.sigle).toLowerCase() === String(row.sigle || '').toLowerCase())
        : existing.some((item) => String(item.url || '').replace(/\/+$/, '') === String(row.url || '').replace(/\/+$/, ''))
      const valid = Boolean(row.title || row.nom) && !duplicate
      return { ...row, id: row.id || newId(isSeries ? 'serie-demo' : 'res-demo'), valid, duplicate }
    })
    const counts = {
      total: prepared.length,
      valid: prepared.filter((row) => row.valid).length,
      duplicates: prepared.filter((row) => row.duplicate).length,
      invalid: prepared.filter((row) => !row.valid && !row.duplicate).length,
    }
    if (body?.preview) return { counts, rows: prepared }
    if (isSeries) {
      const overlay = seriesOverlay()
      prepared.filter((row) => row.valid).forEach((row) => overlay.created.push(row))
      writeDemo(DEMO_KEYS.seriesOverlay, overlay)
    } else {
      const overlay = resourceOverlay()
      prepared.filter((row) => row.valid).forEach((row) => {
        overlay.created.push({
          ...row,
          category: row.category || 'universites',
          url: row.url || '#',
          summary: row.summary || '',
          details: row.details || '',
          verifiedAt: row.verifiedAt || today(),
          source: row.source || 'Import démo',
        })
      })
      writeDemo(DEMO_KEYS.resourceOverlay, overlay)
    }
    appendDemoAudit({ action: 'import', entityType: body?.kind || 'resources', details: { imported: counts.valid } })
    return { imported: counts.valid, counts }
  }

  if (pathname === '/admin/reset' && upper === 'POST') {
    requireAdmin()
    resetDemoContent()
    return { ok: true }
  }

  throw demoError(`Route de démonstration inconnue : ${pathname}`, 404, 'DEMO_NOT_FOUND')
}

export async function demoDownload(path) {
  const pathname = String(path).split('?')[0]
  const documentMatch = pathname.match(/^\/documents\/([^/]+)\/file$/)
  if (documentMatch) {
    const record = await getDemoDocument(documentMatch[1])
    if (!record) throw demoError('Document introuvable.', 404)
    return new Blob([record.blob], { type: record.mime })
  }
  if (pathname === '/admin/export') return exportBlob(path)
  throw demoError('Téléchargement indisponible en démonstration.', 404)
}

export { emptyOverlay }

export const demoMode = String(import.meta.env.VITE_DEMO_MODE || '').toLowerCase() === 'true'

export const demoApi = {
  get: (path) => demoRequest(path, { method: 'GET' }),
  post: (path, body) => demoRequest(path, { method: 'POST', body }),
  put: (path, body) => demoRequest(path, { method: 'PUT', body }),
  delete: (path, body) => demoRequest(path, { method: 'DELETE', body }),
  upload: (path, formData) => demoRequest(path, { method: 'POST', body: formData }),
  download: (path) => demoDownload(path),
}

// Petit point d’accès de diagnostic, uniquement en démonstration.
// Il permet de vérifier les droits simulés depuis la console du navigateur.
if (demoMode && typeof window !== 'undefined') {
  window.__TEKNOSPACE_DEMO__ = { api: demoApi, resetContent: resetDemoContent }
}
