/**
 * [TSA:FICHIER] llm.ts
 * RÔLE      : Architecture unifiée des fournisseurs LLM de TS-Agent 01 : Runtime local réel (Ollama / llama.cpp / OpenAI-compatible local), API distante compatible OpenAI, et Gemini (@google/genai), avec sondage honnête et séparation stricte du mode sans LLM.
 * MODIFIER SI : « je veux ajouter un fournisseur LLM, configurer Ollama/llama.cpp ou ajuster le sondage runtime » → éditer ce fichier.
 * DÉPEND DE : @google/genai, ../../server/gemini.js
 */
import type { Content, FunctionDeclaration, Part } from '@google/genai'
import {
  createGeminiClient,
  FAST_GEMINI_MODEL,
  isGeminiConfigured,
  loadGenAiSdk,
  resolveGeminiModel,
  resolveThinkingLevel,
} from '../../server/gemini.js'

// [TSA:EDIT-HERE] Délai maximal (ms) d'un appel LLM avant interruption propre.
const LLM_TIMEOUT_MS = 28_000
const LOCAL_PROBE_TIMEOUT_MS = 1_200

export type LlmProviderKind = 'local' | 'openai' | 'gemini' | 'none'

export interface ToolDefinitionSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface LlmToolCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export type LlmMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: LlmToolCall[]; rawParts?: unknown[]; reasoningContent?: string }
  | { role: 'tool'; toolCallId: string; name: string; content: string }

export interface LlmTurnInput {
  systemPrompt: string
  messages: LlmMessage[]
  tools: ToolDefinitionSpec[]
  model: string
  maxTokens: number
  signal?: AbortSignal
}

export interface LlmTurnOutput {
  text: string
  toolCalls: LlmToolCall[]
  rawParts?: unknown[]
  reasoningContent?: string
  provider: string
  modelUsed: string
}

export type LlmAdapter = (input: LlmTurnInput) => Promise<LlmTurnOutput>

export interface LocalRuntimeProbe {
  configured: boolean
  available: boolean
  status: 'connected' | 'unreachable' | 'unconfigured' | 'disabled_serverless'
  protocol: 'ollama' | 'openai' | 'none'
  model: string | null
  latencyMs: number | null
  contextLength: number | null
  toolCallingSupported: boolean | null
  memoryNote: string
}

export interface AgentRuntimeStatus {
  configured: boolean
  provider: LlmProviderKind
  simplifiedMode: boolean
  modelConfigured: string | null
  localRuntime: LocalRuntimeProbe
}

function isLocalhostEndpoint(url: string): boolean {
  return /^https?:\/\/(?:127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i.test(url)
}

function getLocalLlmConfig(): {
  configured: boolean
  disabledOnServerless: boolean
  baseUrl: string
  model: string
  protocol: 'auto' | 'ollama' | 'openai'
  apiKey: string
} {
  const baseUrl = String(process.env.LOCAL_LLM_BASE_URL || '').trim().replace(/\/+$/, '')
  const model = String(process.env.LOCAL_LLM_MODEL || '').trim()
  const protocolRaw = String(process.env.LOCAL_LLM_PROTOCOL || 'auto').trim().toLowerCase()
  const protocol: 'auto' | 'ollama' | 'openai' =
    protocolRaw === 'ollama' || protocolRaw === 'openai' ? protocolRaw : 'auto'
  const apiKey = String(process.env.LOCAL_LLM_API_KEY || '').trim()

  const isVercel = Boolean(process.env.VERCEL)
  const disabledOnServerless = isVercel && (!baseUrl || isLocalhostEndpoint(baseUrl))
  const configured = Boolean(baseUrl) && !disabledOnServerless

  return { configured, disabledOnServerless, baseUrl, model, protocol, apiKey }
}

function detectLocalProtocol(baseUrl: string, configuredProtocol: 'auto' | 'ollama' | 'openai'): 'ollama' | 'openai' {
  if (configuredProtocol !== 'auto') return configuredProtocol
  if (/\/v1$/i.test(baseUrl)) return 'openai'
  if (/:11434(?:$|\/)/.test(baseUrl)) return 'ollama'
  return 'openai'
}

// [TSA:EDIT-HERE] Clé DeepSeek dédiée (DeepSeek = API compatible OpenAI, base https://api.deepseek.com).
function getDeepSeekApiKey(): string {
  return String(process.env.DEEPSEEK_API_KEY || '').trim()
}

function isDeepSeekConfigured(): boolean {
  return Boolean(getDeepSeekApiKey()) || /deepseek/i.test(String(process.env.LLM_BASE_URL || ''))
}

// [TSA:EDIT-HERE] Base URL OpenAI-compatible : DeepSeek par défaut si une clé DeepSeek est présente.
function resolveOpenAiBaseUrl(): string {
  const explicit = String(process.env.LLM_BASE_URL || process.env.DEEPSEEK_BASE_URL || '').trim()
  if (explicit) return explicit.replace(/\/+$/, '')
  return isDeepSeekConfigured() ? 'https://api.deepseek.com' : 'https://api.openai.com/v1'
}

// [TSA:EDIT-HERE] Résout le modèle OpenAI-compatible. Ignore 'auto', 'local-llm' et les noms Gemini (réservés aux autres fournisseurs).
function resolveOpenAiModel(requestedModel: string): string {
  const explicit = String(process.env.LLM_MODEL || process.env.DEEPSEEK_MODEL || '').trim()
  if (explicit) return explicit
  if (!requestedModel || requestedModel === 'auto' || requestedModel === 'local-llm' || /^gemini-/i.test(requestedModel)) {
    return 'deepseek-chat'
  }
  return requestedModel
}

// Détermine quel fournisseur est actif uniquement à partir des variables d'environnement serveur (et du modèle demandé si compatible).
export function resolveLlmProvider(requestedModel?: string): LlmProviderKind {
  const forced = String(process.env.LLM_PROVIDER || 'auto').trim().toLowerCase()
  const localCfg = getLocalLlmConfig()
  const hasOpenAi = Boolean(String(process.env.LLM_API_KEY || '').trim())
  const hasDeepSeek = Boolean(getDeepSeekApiKey())
  const hasGemini = isGeminiConfigured()

  if (requestedModel === 'local-llm') {
    if (localCfg.configured) return 'local'
    if (forced === 'local') return 'none'
  }

  if (forced === 'none') return 'none'
  if (forced === 'local') return localCfg.configured ? 'local' : 'none'
  if ((forced === 'openai' || forced === 'deepseek') && (hasOpenAi || hasDeepSeek)) return 'openai'
  if (forced === 'gemini' && hasGemini) return 'gemini'

  if (localCfg.configured) return 'local'
  if (hasDeepSeek || hasOpenAi) return 'openai'
  if (hasGemini) return 'gemini'
  return 'none'
}

// Sonde de manière honnête et rapide le runtime LLM local configuré (Ollama / llama.cpp / serveur OpenAI-compatible).
export async function probeLocalRuntime(): Promise<LocalRuntimeProbe> {
  const cfg = getLocalLlmConfig()
  if (cfg.disabledOnServerless) {
    return {
      configured: false,
      available: false,
      status: 'disabled_serverless',
      protocol: 'none',
      model: null,
      latencyMs: null,
      contextLength: null,
      toolCallingSupported: null,
      memoryNote:
        'Exécution serverless (Vercel) : aucun modèle local hébergé dans la fonction, bascule automatique sur fournisseur distant ou mode simplifié.',
    }
  }

  if (!cfg.configured) {
    return {
      configured: false,
      available: false,
      status: 'unconfigured',
      protocol: 'none',
      model: null,
      latencyMs: null,
      contextLength: null,
      toolCallingSupported: null,
      memoryNote: 'Définir LOCAL_LLM_BASE_URL et LOCAL_LLM_MODEL pour connecter un runtime local (Ollama / llama.cpp).',
    }
  }

  const protocol = detectLocalProtocol(cfg.baseUrl, cfg.protocol)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LOCAL_PROBE_TIMEOUT_MS)
  const startedAt = performance.now()

  try {
    if (protocol === 'ollama') {
      const rootUrl = cfg.baseUrl.replace(/\/v1$/i, '')
      const tagsRes = await fetch(`${rootUrl}/api/tags`, { method: 'GET', signal: controller.signal })
      const latencyMs = Math.round(performance.now() - startedAt)
      if (!tagsRes.ok) {
        return {
          configured: true,
          available: false,
          status: 'unreachable',
          protocol: 'ollama',
          model: cfg.model || null,
          latencyMs,
          contextLength: null,
          toolCallingSupported: null,
          memoryNote: `Runtime Ollama joignable mais réponse HTTP ${tagsRes.status}.`,
        }
      }
      const data = (await tagsRes.json().catch(() => null)) as {
        models?: Array<{ name?: string; details?: { parameter_size?: string; quantization_level?: string } }>
      } | null
      const models = Array.isArray(data?.models) ? data.models : []
      const activeModelObj =
        (cfg.model ? models.find((m) => m.name === cfg.model || m.name?.startsWith(cfg.model)) : models[0]) || null
      const modelName = activeModelObj?.name || cfg.model || null

      let contextLength: number | null = null
      let toolCallingSupported: boolean | null = modelName ? true : null
      if (modelName) {
        try {
          const showRes = await fetch(`${rootUrl}/api/show`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: modelName }),
            signal: controller.signal,
          })
          if (showRes.ok) {
            const showJson = (await showRes.json().catch(() => null)) as {
              model_info?: Record<string, unknown>
              capabilities?: string[]
            } | null
            if (Array.isArray(showJson?.capabilities)) {
              toolCallingSupported = showJson.capabilities.includes('tools')
            }
            const info = showJson?.model_info || {}
            for (const [k, v] of Object.entries(info)) {
              if (k.endsWith('.context_length') && typeof v === 'number') {
                contextLength = v
                break
              }
            }
          }
        } catch {
          /* /api/show optionnel */
        }
      }

      const detailParts = [
        activeModelObj?.details?.parameter_size ? `taille ${activeModelObj.details.parameter_size}` : null,
        activeModelObj?.details?.quantization_level ? `quant ${activeModelObj.details.quantization_level}` : null,
      ].filter(Boolean)

      return {
        configured: true,
        available: Boolean(modelName),
        status: modelName ? 'connected' : 'unreachable',
        protocol: 'ollama',
        model: modelName,
        latencyMs,
        contextLength,
        toolCallingSupported,
        memoryNote: detailParts.length > 0 ? `Modèle Ollama (${detailParts.join(', ')})` : 'Runtime Ollama actif.',
      }
    }

    const v1Base = /\/v1$/i.test(cfg.baseUrl) ? cfg.baseUrl : `${cfg.baseUrl}/v1`
    const headers: Record<string, string> = {}
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    const modelsRes = await fetch(`${v1Base}/models`, { method: 'GET', headers, signal: controller.signal })
    const latencyMs = Math.round(performance.now() - startedAt)
    if (!modelsRes.ok) {
      return {
        configured: true,
        available: false,
        status: 'unreachable',
        protocol: 'openai',
        model: cfg.model || null,
        latencyMs,
        contextLength: null,
        toolCallingSupported: null,
        memoryNote: `Serveur local OpenAI-compatible HTTP ${modelsRes.status}.`,
      }
    }
    const payload = (await modelsRes.json().catch(() => null)) as { data?: Array<{ id?: string; max_model_len?: number }> } | null
    const first = payload?.data?.[0]
    return {
      configured: true,
      available: true,
      status: 'connected',
      protocol: 'openai',
      model: cfg.model || first?.id || null,
      latencyMs,
      contextLength: typeof first?.max_model_len === 'number' ? first.max_model_len : null,
      toolCallingSupported: true,
      memoryNote: 'Serveur local compatible OpenAI (llama.cpp / vLLM / LM Studio) actif.',
    }
  } catch {
    return {
      configured: true,
      available: false,
      status: 'unreachable',
      protocol,
      model: cfg.model || null,
      latencyMs: null,
      contextLength: null,
      toolCallingSupported: null,
      memoryNote: 'Endpoint local configuré mais injoignable : repli automatique disponible.',
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function getAgentRuntimeStatus(): Promise<AgentRuntimeStatus> {
  const localRuntime = await probeLocalRuntime()
  const provider = resolveLlmProvider()
  let effectiveProvider: LlmProviderKind = provider
  if (provider === 'local' && !localRuntime.available) {
    if (String(process.env.LLM_API_KEY || '').trim()) effectiveProvider = 'openai'
    else if (isGeminiConfigured()) effectiveProvider = 'gemini'
    else effectiveProvider = 'none'
  }

  let modelConfigured: string | null = null
  if (effectiveProvider === 'local') modelConfigured = localRuntime.model
  else if (effectiveProvider === 'openai') modelConfigured = resolveOpenAiModel('auto')
  else if (effectiveProvider === 'gemini') modelConfigured = String(process.env.GEMINI_MODEL || FAST_GEMINI_MODEL)

  return {
    configured: effectiveProvider !== 'none',
    provider: effectiveProvider,
    simplifiedMode: effectiveProvider === 'none',
    modelConfigured,
    localRuntime,
  }
}

function toOpenAiMessages(input: LlmTurnInput): Array<Record<string, unknown>> {
  const messagesPayload: Array<Record<string, unknown>> = [{ role: 'system', content: input.systemPrompt }]
  for (const msg of input.messages) {
    if (msg.role === 'user') {
      messagesPayload.push({ role: 'user', content: msg.content })
    } else if (msg.role === 'assistant') {
      const base: Record<string, unknown> = { role: 'assistant', content: msg.content || '' }
      if (typeof msg.reasoningContent === 'string') {
        base.reasoning_content = msg.reasoningContent
      }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        base.tool_calls = msg.toolCalls.map((call) => ({
          id: call.id,
          type: 'function',
          function: {
            name: call.name,
            arguments: JSON.stringify(call.args || {}),
          },
        }))
      }
      messagesPayload.push(base)
    } else if (msg.role === 'tool') {
      messagesPayload.push({
        role: 'tool',
        tool_call_id: msg.toolCallId,
        content: msg.content,
      })
    }
  }
  return messagesPayload
}

// Exécute un tour auprès d'une API compatible OpenAI (distante ou locale).
async function callOpenAiEndpoint(
  input: LlmTurnInput,
  config: { baseUrl: string; apiKey?: string; model: string; providerLabel: string },
): Promise<LlmTurnOutput> {
  const messagesPayload = toOpenAiMessages(input)
  const toolsPayload = input.tools.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS)
  const onParentAbort = () => controller.abort()
  input.signal?.addEventListener('abort', onParentAbort, { once: true })

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`

    const effectiveMaxTokens = /deepseek|reasoner|thinking/i.test(config.model)
      ? Math.max(input.maxTokens, 1600)
      : input.maxTokens

    const response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages: messagesPayload,
        tools: toolsPayload.length > 0 ? toolsPayload : undefined,
        tool_choice: toolsPayload.length > 0 ? 'auto' : undefined,
        max_tokens: effectiveMaxTokens,
        temperature: 0.45,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new Error(`Erreur fournisseur LLM (${response.status}) : ${errText.slice(0, 160)}`)
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null
          reasoning_content?: string | null
          tool_calls?: Array<{
            id?: string
            function?: { name?: string; arguments?: string | Record<string, unknown> }
          }>
        }
      }>
    }

    const choiceMsg = data.choices?.[0]?.message
    const toolCalls: LlmToolCall[] = []
    for (const call of choiceMsg?.tool_calls || []) {
      const name = call.function?.name || ''
      if (!name) continue
      let parsedArgs: Record<string, unknown> = {}
      const rawArgs = call.function?.arguments
      if (rawArgs && typeof rawArgs === 'object') {
        parsedArgs = rawArgs
      } else if (typeof rawArgs === 'string') {
        try {
          parsedArgs = JSON.parse(rawArgs) as Record<string, unknown>
        } catch {
          parsedArgs = {}
        }
      }
      toolCalls.push({
        id: call.id || `tc_${toolCalls.length + 1}`,
        name,
        args: parsedArgs,
      })
    }

    return {
      text: String(choiceMsg?.content || '').trim(),
      toolCalls,
      ...(typeof choiceMsg?.reasoning_content === 'string'
        ? { reasoningContent: choiceMsg.reasoning_content }
        : {}),
      provider: config.providerLabel,
      modelUsed: config.model,
    }
  } finally {
    clearTimeout(timer)
    input.signal?.removeEventListener('abort', onParentAbort)
  }
}

async function callOllamaNative(input: LlmTurnInput, rootUrl: string, model: string): Promise<LlmTurnOutput> {
  const ollamaMessages: Array<Record<string, unknown>> = [{ role: 'system', content: input.systemPrompt }]
  for (const msg of input.messages) {
    if (msg.role === 'user') {
      ollamaMessages.push({ role: 'user', content: msg.content })
    } else if (msg.role === 'assistant') {
      const base: Record<string, unknown> = { role: 'assistant', content: msg.content || '' }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        base.tool_calls = msg.toolCalls.map((call) => ({
          function: { name: call.name, arguments: call.args || {} },
        }))
      }
      ollamaMessages.push(base)
    } else if (msg.role === 'tool') {
      ollamaMessages.push({
        role: 'tool',
        content: msg.content,
      })
    }
  }

  const toolsPayload = input.tools.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS)
  const onParentAbort = () => controller.abort()
  input.signal?.addEventListener('abort', onParentAbort, { once: true })

  try {
    const response = await fetch(`${rootUrl.replace(/\/+$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: ollamaMessages,
        tools: toolsPayload.length > 0 ? toolsPayload : undefined,
        stream: false,
        options: {
          num_predict: input.maxTokens,
          temperature: 0.45,
        },
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new Error(`Erreur Ollama (${response.status}) : ${errText.slice(0, 160)}`)
    }

    const data = (await response.json()) as {
      message?: {
        content?: string
        tool_calls?: Array<{ function?: { name?: string; arguments?: Record<string, unknown> } }>
      }
    }

    const toolCalls: LlmToolCall[] = []
    for (const call of data.message?.tool_calls || []) {
      const name = call.function?.name || ''
      if (!name) continue
      toolCalls.push({
        id: `ol_${toolCalls.length + 1}`,
        name,
        args: call.function?.arguments || {},
      })
    }

    return {
      text: String(data.message?.content || '').trim(),
      toolCalls,
      provider: 'local-ollama',
      modelUsed: model,
    }
  } finally {
    clearTimeout(timer)
    input.signal?.removeEventListener('abort', onParentAbort)
  }
}

async function callLocalRuntime(input: LlmTurnInput): Promise<LlmTurnOutput> {
  const cfg = getLocalLlmConfig()
  if (!cfg.configured) throw new Error('NO_LOCAL_LLM_CONFIGURED')

  const model = cfg.model || 'llama3.2:3b'
  const protocol = detectLocalProtocol(cfg.baseUrl, cfg.protocol)
  if (protocol === 'ollama') {
    const rootUrl = cfg.baseUrl.replace(/\/v1$/i, '')
    return callOllamaNative(input, rootUrl, model)
  }

  const v1Base = /\/v1$/i.test(cfg.baseUrl) ? cfg.baseUrl : `${cfg.baseUrl}/v1`
  return callOpenAiEndpoint(input, {
    baseUrl: v1Base,
    apiKey: cfg.apiKey,
    model,
    providerLabel: 'local-openai-compatible',
  })
}

// Exécute un tour via le SDK @google/genai (chargé paresseusement pour économiser ~21 Mo de RAM hors appels Gemini).
async function callGeminiSdk(input: LlmTurnInput): Promise<LlmTurnOutput> {
  const [{ ThinkingLevel }, ai] = await Promise.all([loadGenAiSdk(), createGeminiClient()])
  const primaryModel = resolveGeminiModel(input.model === 'local-llm' ? 'auto' : input.model)

  const contents: Content[] = []
  for (const msg of input.messages) {
    if (msg.role === 'user') {
      contents.push({ role: 'user', parts: [{ text: msg.content }] })
    } else if (msg.role === 'assistant') {
      if (Array.isArray(msg.rawParts) && msg.rawParts.length > 0) {
        contents.push({ role: 'model', parts: msg.rawParts as Part[] })
      } else {
        const parts: Part[] = []
        if (msg.content) parts.push({ text: msg.content })
        if (msg.toolCalls) {
          for (const call of msg.toolCalls) {
            parts.push({ functionCall: { name: call.name, args: call.args } })
          }
        }
        if (parts.length > 0) contents.push({ role: 'model', parts })
      }
    } else if (msg.role === 'tool') {
      let parsedResponse: Record<string, unknown> = { data: msg.content }
      try {
        parsedResponse = JSON.parse(msg.content) as Record<string, unknown>
      } catch {
        parsedResponse = { data: msg.content }
      }
      const part: Part = {
        functionResponse: {
          name: msg.name,
          response: parsedResponse,
        },
      }
      const last = contents[contents.length - 1]
      if (last && last.role === 'user' && last.parts?.every((p) => Boolean((p as Part).functionResponse))) {
        last.parts.push(part)
      } else {
        contents.push({ role: 'user', parts: [part] })
      }
    }
  }

  const functionDeclarations: FunctionDeclaration[] = input.tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parametersJsonSchema: tool.parameters,
  }))

  const runOnce = async (targetModel: string, timeoutMs: number): Promise<LlmTurnOutput> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const onParentAbort = () => controller.abort()
    input.signal?.addEventListener('abort', onParentAbort, { once: true })

    const thinkingLevel = resolveThinkingLevel(targetModel, ThinkingLevel)

    try {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents,
        config: {
          systemInstruction: input.systemPrompt,
          maxOutputTokens: input.maxTokens,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          abortSignal: controller.signal,
          ...(functionDeclarations.length > 0 ? { tools: [{ functionDeclarations }] } : {}),
        },
      })

      const parts = response.candidates?.[0]?.content?.parts || []
      const toolCalls: LlmToolCall[] = (response.functionCalls || []).map((call, idx) => ({
        id: call.id || `gem_${idx + 1}`,
        name: String(call.name || ''),
        args: (call.args as Record<string, unknown>) || {},
      }))

      const textFromParts = parts
        .map((p) => (typeof (p as { text?: string }).text === 'string' ? (p as { text: string }).text : ''))
        .join('')
        .trim()

      return {
        text: textFromParts || String(response.text || '').trim(),
        toolCalls: toolCalls.filter((c) => Boolean(c.name)),
        ...(parts.length > 0 ? { rawParts: parts } : {}),
        provider: 'gemini',
        modelUsed: targetModel,
      }
    } finally {
      clearTimeout(timer)
      input.signal?.removeEventListener('abort', onParentAbort)
    }
  }

  try {
    const primaryTimeout = primaryModel === FAST_GEMINI_MODEL ? LLM_TIMEOUT_MS : 12_000
    return await runOnce(primaryModel, primaryTimeout)
  } catch (err) {
    if (input.signal?.aborted || primaryModel === FAST_GEMINI_MODEL) {
      throw err
    }
    const status = Number((err as { status?: unknown })?.status || 0)
    const msg = err instanceof Error ? err.message : ''
    const isTransient =
      (err instanceof Error && err.name === 'AbortError') ||
      status === 503 ||
      status === 429 ||
      /UNAVAILABLE|RESOURCE_EXHAUSTED|503|429|aborted|timeout|high demand/i.test(msg)
    if (!isTransient) {
      throw err
    }
    return runOnce(FAST_GEMINI_MODEL, LLM_TIMEOUT_MS)
  }
}

// Point d'entrée unique d'appel au modèle côté serveur.
export async function callLlmTurn(input: LlmTurnInput, customAdapter?: LlmAdapter): Promise<LlmTurnOutput> {
  if (customAdapter) {
    return customAdapter(input)
  }
  const provider = resolveLlmProvider(input.model)
  if (provider === 'local') {
    return callLocalRuntime(input)
  }
  if (provider === 'openai') {
    return callOpenAiEndpoint(input, {
      baseUrl: resolveOpenAiBaseUrl(),
      apiKey: getDeepSeekApiKey() || String(process.env.LLM_API_KEY || '').trim(),
      model: resolveOpenAiModel(input.model),
      providerLabel: 'openai-compatible',
    })
  }
  if (provider === 'gemini') {
    return callGeminiSdk(input)
  }
  throw new Error('NO_LLM_CONFIGURED')
}
