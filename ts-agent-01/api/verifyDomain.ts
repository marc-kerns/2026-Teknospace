/**
 * [TSA:FICHIER] verifyDomain.ts
 * RÔLE      : Point d'entrée HTTP POST /api/agent/verify-domain : vérifie qu'un
 *             domaine proposé par l'étudiant correspond à un vrai champ d'études
 *             ou d'activité professionnelle, en s'appuyant sur une recherche Web
 *             réelle (Tavily). La clé API reste côté serveur.
 * DÉPEND DE : ../tools/searchWeb.ts
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { searchWeb } from '../tools/searchWeb.ts'

interface ExpressLikeRequest extends IncomingMessage {
  body?: unknown
}

interface ExpressLikeResponse extends ServerResponse {
  status?: (code: number) => ExpressLikeResponse
  json?: (payload: unknown) => ExpressLikeResponse
}

function sendJson(res: ExpressLikeResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode)
    res.json(payload)
    return
  }
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function isSameOrigin(req: ExpressLikeRequest): boolean {
  const origin = req.headers.origin
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host
  if (!origin || !hostHeader) return true
  try {
    return new URL(String(origin)).host.toLowerCase() === String(hostHeader).split(',')[0].trim().toLowerCase()
  } catch {
    return false
  }
}

function normalize(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

const MAX_DOMAIN_CHARS = 60

export default async function verifyDomainHandler(req: ExpressLikeRequest, res: ExpressLikeResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Méthode non autorisée. Utilise POST.', code: 'METHOD_NOT_ALLOWED' })
    return
  }
  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origine de requête non autorisée.', code: 'ORIGIN_INVALID' })
    return
  }

  const body = (req.body || {}) as { domain?: string }
  const domain = normalize(String(body.domain || '')).slice(0, MAX_DOMAIN_CHARS)
  if (!domain || domain.length < 2) {
    sendJson(res, 400, { error: 'Nom de domaine vide ou trop court.', code: 'EMPTY_DOMAIN' })
    return
  }

  // Recherche Web réelle : le domaine doit apparaître comme un champ identifiable.
  const search = await searchWeb(`« ${domain} » domaine d’études formation débouchés`, 5)
  const results = search.ok ? search.results : []
  const found = results.some((r) => normalize(`${r.title} ${r.content}`).includes(domain))

  sendJson(res, 200, {
    ok: true,
    domain,
    found,
    results,
    note: search.ok ? undefined : search.error,
  })
}
