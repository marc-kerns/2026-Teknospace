/**
 * [TSA:FICHIER] agent.ts
 * RÔLE      : Point d'entrée HTTP POST /api/agent : valide la requête et les réglages, applique le rate-limit et appelle l'orchestrateur.
 * MODIFIER SI : « je veux ajuster la limite de débit, la taille max des messages ou le format de réponse HTTP » → éditer les constantes [TSA:EDIT-HERE].
 * DÉPEND DE : zod, ../config/settings.schema.ts, ../agent/orchestrator.ts, ../agent/llm.ts
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import { resolveSettings } from '../config/settings.schema.ts'
import { getAgentRuntimeStatus, resolveLlmProvider } from '../agent/llm.ts'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { runAgentOrchestrator } from '../agent/orchestrator.ts'
import type { PromptPageContext, SanitizedStudentProfile } from '../agent/prompt.ts'

// [TSA:EDIT-HERE] Taille maximale (caractères) du message envoyé par l'élève.
export const MAX_AGENT_MESSAGE_CHARS = 1200

// [TSA:EDIT-HERE] Plafond de requêtes par IP et par fenêtre de temps (rate-limit borné en RAM).
export const AGENT_RATE_LIMIT = {
  maxRequests: 30,
  windowMs: 10 * 60 * 1000,
  maxBuckets: 2000,
} as const

// [TSA:GUARD] Cache de limitation de débit borné en taille et durée de vie (zéro fuite mémoire).
const rateLimitBuckets = new Map<string, { start: number; count: number }>()

const RequestBodySchema = z.object({
  message: z.string().trim().min(1, 'Le message est vide.').max(MAX_AGENT_MESSAGE_CHARS, 'Message trop long.'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant', 'model']),
        content: z.string().max(12_000),
      }),
    )
    .max(30)
    .optional(),
  settings: z.unknown().optional(),
  profile: z.unknown().optional(),
  pageContext: z
    .object({
      page: z.string().trim().max(60).optional(),
      establishmentId: z.string().trim().max(80).optional(),
    })
    .optional(),
  sessionMessageCount: z.number().int().min(0).max(500).optional(),
})

interface ExpressLikeRequest extends IncomingMessage {
  body?: unknown
  socket: IncomingMessage['socket']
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

function extractClientIp(req: ExpressLikeRequest): string {
  const realIp = req.headers['x-real-ip']
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim()
  const vercelIp = req.headers['x-vercel-forwarded-for']
  if (typeof vercelIp === 'string' && vercelIp.trim()) return vercelIp.split(',')[0].trim()
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const parts = forwarded
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (parts.length > 0) return parts[parts.length - 1]
  }
  return req.socket?.remoteAddress || 'local'
}

function isSameOrigin(req: ExpressLikeRequest): boolean {
  const origin = req.headers.origin
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host
  if (!origin || !hostHeader) return true
  try {
    const originHost = new URL(String(origin)).host.toLowerCase()
    const expectedHost = String(hostHeader).split(',')[0].trim().toLowerCase()
    return originHost === expectedHost
  } catch {
    return false
  }
}

// [TSA:GUARD] Contrôle le débit par IP tout en bornant strictement la taille de la table en RAM.
function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = rateLimitBuckets.get(ip)
  if (!entry || now - entry.start > AGENT_RATE_LIMIT.windowMs) {
    if (rateLimitBuckets.size >= AGENT_RATE_LIMIT.maxBuckets) {
      for (const [key, value] of rateLimitBuckets) {
        if (now - value.start > AGENT_RATE_LIMIT.windowMs) {
          rateLimitBuckets.delete(key)
        }
      }
      if (rateLimitBuckets.size >= AGENT_RATE_LIMIT.maxBuckets) {
        const firstKey = rateLimitBuckets.keys().next().value
        if (firstKey) rateLimitBuckets.delete(firstKey)
      }
    }
    rateLimitBuckets.set(ip, { start: now, count: 1 })
    return false
  }
  entry.count += 1
  return entry.count > AGENT_RATE_LIMIT.maxRequests
}

// [TSA:GUARD] Nettoie le profil élève reçu : ne garde jamais nom complet, email, téléphone ou adresse civile.
// Seul le PRÉNOM (premier mot uniquement) est conservé pour personnaliser le ton du conseiller.
export function sanitizeProfile(raw: unknown): SanitizedStudentProfile | null {
  if (!raw || typeof raw !== 'object') return null
  const input = raw as Record<string, unknown>
  const cleanText = (v: unknown, max: number) =>
    String(v || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max)
  const cleanList = (v: unknown) =>
    Array.isArray(v) ? v.slice(0, 8).map((item) => cleanText(item, 60)).filter(Boolean) : []
  // Garde uniquement le premier mot du prénom (jamais le nom complet).
  const cleanFirstName = (v: unknown) => cleanText(v, 40).split(/\s+/)[0] || ''

  const sanitized: SanitizedStudentProfile = {
    firstName: cleanFirstName(input.firstName),
    situation: cleanText(input.situation, 40),
    level: cleanText(input.level, 30),
    department: cleanText(input.department, 50),
    commune: cleanText(input.commune, 60),
    interests: cleanList(input.interests),
    goals: cleanList(input.goals),
    constraints: cleanList(input.constraints),
  }

  const hasContent = Object.values(sanitized).some((val) => (Array.isArray(val) ? val.length > 0 : Boolean(val)))
  return hasContent ? sanitized : null
}

// Handler HTTP sans état pour POST /api/agent (et GET pour vérifier la configuration publique sans secret).
export default async function agentHandler(req: ExpressLikeRequest, res: ExpressLikeResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    const runtimeStatus = await getAgentRuntimeStatus()
    sendJson(res, 200, {
      ...runtimeStatus,
      localFallback: true,
      maxMessageChars: MAX_AGENT_MESSAGE_CHARS,
      rateLimit: {
        maxRequests: AGENT_RATE_LIMIT.maxRequests,
        windowMinutes: AGENT_RATE_LIMIT.windowMs / 60_000,
      },
    })
    return
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Méthode non autorisée. Utilise POST.', code: 'METHOD_NOT_ALLOWED' })
    return
  }

  if (!isSameOrigin(req)) {
    sendJson(res, 403, { error: 'Origine de requête non autorisée.', code: 'ORIGIN_INVALID' })
    return
  }

  const ip = extractClientIp(req)
  if (isRateLimited(ip)) {
    sendJson(res, 429, { error: 'Trop de messages envoyés. Réessaie dans quelques minutes.', code: 'RATE_LIMIT' })
    return
  }

  const parsed = RequestBodySchema.safeParse(req.body || {})
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    const isMessageTooLong =
      firstIssue?.path?.[0] === 'message' && firstIssue?.code === 'too_big'
    const msg = isMessageTooLong
      ? `Message trop long (${MAX_AGENT_MESSAGE_CHARS} caractères maximum).`
      : firstIssue?.path?.[0] === 'message'
        ? firstIssue.message || 'Le message est invalide.'
        : 'Format de requête ou d’historique invalide. Réessaie ou lance une nouvelle discussion.'
    sendJson(res, 400, { error: msg, code: 'BAD_REQUEST' })
    return
  }

  const settings = resolveSettings(parsed.data.settings)
  const sessionCount = parsed.data.sessionMessageCount ?? 0
  if (sessionCount >= settings.limites.messagesMaxParSession) {
    sendJson(res, 200, {
      texte:
        settings.ton.langue === 'kr'
          ? `Ou rive nan limit ${settings.limites.messagesMaxParSession} mesaj pou sesyon sa a. Kòmanse yon nouvo konvèsasyon oswa ajiste limit la nan paramèt ajan an.`
          : `Tu as atteint le plafond de ${settings.limites.messagesMaxParSession} messages pour cette session. Lance une nouvelle conversation ou ajuste cette limite dans les réglages de l'agent.`,
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [],
        reglagesActifs: settings,
        refus: true,
      },
    })
    return
  }

  const sanitizedProfile = sanitizeProfile(parsed.data.profile)
  const pageContext = parsed.data.pageContext as PromptPageContext | undefined

  if (resolveLlmProvider(settings.limites.modele) === 'none') {
    const localResult = runLocalFallbackAgent({
      message: parsed.data.message,
      history: parsed.data.history,
      settings,
      profile: sanitizedProfile,
      pageContext,
    })
    sendJson(res, 200, localResult)
    return
  }

  try {
    const result = await runAgentOrchestrator({
      message: parsed.data.message,
      history: parsed.data.history,
      settings,
      profile: sanitizedProfile,
      pageContext,
    })
    sendJson(res, 200, result)
  } catch (error) {
    const rawName = error instanceof Error ? error.name : ''
    const rawMsg = error instanceof Error ? error.message : 'Erreur interne'
    const errStatus =
      typeof (error as { status?: unknown })?.status === 'number' ? (error as { status: number }).status : 0
    const canFallbackLocal =
      rawName === 'AbortError' ||
      rawName === 'TimeoutError' ||
      [400, 401, 403, 404, 429, 500, 502, 503, 504].includes(errStatus) ||
      /API_KEY_INVALID|PERMISSION_DENIED|UNAVAILABLE|INVALID_ARGUMENT|401|403|429|500|502|503|504|NO_LLM_CONFIGURED|NO_LOCAL_LLM_CONFIGURED|RESOURCE_EXHAUSTED|MODEL_NOT_FOUND|NOT_FOUND|fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|AbortError|aborted|timeout/i.test(
        rawMsg,
      )

    if (canFallbackLocal) {
      // [TSA:GUARD] Repli silencieux et déterministe sur EduMaps + TS-o1 (aucune invention, aucun bruit d'erreur).
      const localResult = runLocalFallbackAgent({
        message: parsed.data.message,
        history: parsed.data.history,
        settings,
        profile: sanitizedProfile,
        pageContext,
      })
      sendJson(res, 200, localResult)
      return
    }

    console.warn('[TSA:GUARD] Incident /api/agent:', rawMsg.slice(0, 120))
    sendJson(res, 502, {
      error: 'TS-Agent 01 est momentanément indisponible. Réessaie dans un instant.',
      code: 'AGENT_UNAVAILABLE',
    })
  }
}
