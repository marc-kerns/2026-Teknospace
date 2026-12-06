/**
 * [TSA:FICHIER] searchResources.ts
 * RÔLE      : Point d'entrée HTTP POST /api/agent/search : recherche de ressources
 *             pédagogiques réelles sur Internet (Tavily) pour la section « Être en avance »
 *             d'Explorer. La clé API reste côté serveur (jamais exposée au frontend).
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

// [TSA:GUARD] Contrôle simple de même origine (les requêtes cross-origin sont refusées).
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

const MAX_QUERY_CHARS = 200

export default async function searchResourcesHandler(req: ExpressLikeRequest, res: ExpressLikeResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Méthode non autorisée. Utilise POST.', code: 'METHOD_NOT_ALLOWED' })
    return
  }

  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origine de requête non autorisée.', code: 'ORIGIN_INVALID' })
    return
  }

  const body = (req.body || {}) as { query?: string; maxResults?: number }
  const query = String(body.query || '').trim().slice(0, MAX_QUERY_CHARS)
  if (!query) {
    sendJson(res, 400, { error: 'Requête de recherche vide.', code: 'EMPTY_QUERY' })
    return
  }

  const maxResults = Math.min(Math.max(1, Number(body.maxResults) || 6), 8)
  const result = await searchWeb(query, maxResults)

  sendJson(res, 200, {
    ok: result.ok,
    results: result.results,
    error: result.error || undefined,
    query,
  })
}
