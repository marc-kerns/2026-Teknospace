/**
 * [TSA:FICHIER] useAgent.ts
 * RÔLE      : Hook React principal de TS-Agent 01 : gère les réglages, les discussions multiples bornées en RAM, l'appel POST /api/agent et la file de confirmation des actions.
 * MODIFIER SI : « je veux changer le stockage local, la limite de messages/discussions ou l'URL de l'API » → modifier les constantes [TSA:EDIT-HERE].
 * DÉPEND DE : react, react-router-dom, ../../ts-agent-01/config/settings.defaults.ts, ../../ts-agent-01/config/settings.schema.ts, ./ActionDispatcher.ts
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { type AgentAction } from '../../ts-agent-01/actions/actionSchema.ts'
import {
  type AgentSettings,
  cloneDefaultSettings,
} from '../../ts-agent-01/config/settings.defaults.ts'
import { resolveSettings } from '../../ts-agent-01/config/settings.schema.ts'
import { useApp } from '../context/AppContext'
import {
  executeAgentAction,
  filterClientActions,
} from './ActionDispatcher.ts'
import { buildStudyPath } from '../lib/roadmapBuilder.ts'
import type { MatchableEstablishment } from '../lib/establishmentMatching.ts'
import { STUDY_DOMAINS } from '../data/domains'
import { EDUMAPS_ESTABLISHMENTS } from '../data/edumaps/establishments'
import { findCareerByText } from '../data/careers'

// [TSA:EDIT-HERE] Clés localStorage utilisées pour persister réglages et discussions sur l'appareil de l'élève.
const SETTINGS_STORAGE_KEY = 'ts-agent-01.settings.v1'
const LEGACY_MESSAGES_STORAGE_KEY = 'ts-agent-01.messages.v1'
const THREADS_STORAGE_KEY = 'ts-agent-01.threads.v1'
const ACTIVE_THREAD_STORAGE_KEY = 'ts-agent-01.activeThread.v1'

// [TSA:EDIT-HERE] Plafonds mémoire navigateur : 25 discussions max, 50 messages max par discussion.
const MAX_THREADS = 25
const MAX_STORED_MESSAGES = 50

// [TSA:EDIT-HERE] Point d'entrée API de TS-Agent 01.
const AGENT_API_ENDPOINT = '/api/agent'

export interface AgentSourceItem {
  titre: string
  chemin?: string
  id?: string
  url?: string
  dateVerification?: string
  kind?: 'document' | 'pdf' | 'resource' | 'edumaps' | 'filiere' | 'page'
  extrait?: string
}

export interface AgentReasoningSummary {
  langueDetectee: string
  langueReponse: 'fr' | 'kr'
  langueMixte: boolean
  intention: string
  complexite: 'simple' | 'moderee' | 'multi_criteres'
  etapesPlan: string[]
  noeudsGraphe: string[]
  contexteSession: {
    domaine: string | null
    niveau: string | null
    localisation: string | null
    departement: string | null
    contraintes: string[]
    heriteDeHistorique: boolean
  }
  verifications: string[]
}

export interface AgentMetaPayload {
  outilsAppeles: string[]
  reglagesActifs: AgentSettings
  refus: boolean
  modeLocal?: boolean
  modeSimplifie?: boolean
  fournisseur?: string
  modeleUtilise?: string
  raisonnement?: AgentReasoningSummary
}

export interface AgentChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources: AgentSourceItem[]
  actions?: AgentAction[]
  meta?: AgentMetaPayload
  pending?: boolean
  failed?: boolean
  interrupted?: boolean
  createdAt: number
}

export interface AgentThread {
  id: string
  title: string
  customTitle?: boolean
  messages: AgentChatMessage[]
  createdAt: number
  updatedAt: number
}

export interface AgentPageContext {
  page?: string
  establishmentId?: string
}

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function safeWriteStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Navigation privée ou quota atteint : on garde l'état en mémoire sans erreur */
  }
}

function makeMessageId(): string {
  return `tsa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function makeThreadId(): string {
  return `thr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function createEmptyThread(title = 'Nouvelle discussion'): AgentThread {
  const now = Date.now()
  return {
    id: makeThreadId(),
    title,
    customTitle: false,
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}

function deriveThreadTitle(firstUserText: string): string {
  const compact = String(firstUserText || '').replace(/\s+/g, ' ').trim()
  if (!compact) return 'Nouvelle discussion'
  if (compact.length <= 44) return compact
  return `${compact.slice(0, 41).trimEnd()}…`
}

function loadInitialThreads(): { threads: AgentThread[]; activeId: string } {
  const storedThreads = safeReadStorage<AgentThread[]>(THREADS_STORAGE_KEY, [])
  if (Array.isArray(storedThreads) && storedThreads.length > 0) {
    const normalized = storedThreads
      .filter((t) => t && typeof t.id === 'string' && Array.isArray(t.messages))
      .slice(0, MAX_THREADS)
      .map((t) => ({
        ...t,
        title: String(t.title || 'Nouvelle discussion').slice(0, 80),
        messages: t.messages.filter((m) => !m.pending).slice(-MAX_STORED_MESSAGES),
      }))
    if (normalized.length > 0) {
      const storedActive = safeReadStorage<string>(ACTIVE_THREAD_STORAGE_KEY, '')
      const activeExists = normalized.some((t) => t.id === storedActive)
      return {
        threads: normalized,
        activeId: activeExists ? storedActive : normalized[0].id,
      }
    }
  }

  // Migration douce depuis l'ancien stockage plat v1 si présent.
  const legacyMessages = safeReadStorage<AgentChatMessage[]>(LEGACY_MESSAGES_STORAGE_KEY, [])
  if (Array.isArray(legacyMessages) && legacyMessages.length > 0) {
    const firstUser = legacyMessages.find((m) => m.role === 'user' && m.content?.trim())
    const migrated: AgentThread = {
      id: makeThreadId(),
      title: firstUser ? deriveThreadTitle(firstUser.content) : 'Discussion précédente',
      customTitle: false,
      messages: legacyMessages.filter((m) => !m.pending).slice(-MAX_STORED_MESSAGES),
      createdAt: legacyMessages[0]?.createdAt || Date.now(),
      updatedAt: legacyMessages[legacyMessages.length - 1]?.createdAt || Date.now(),
    }
    return { threads: [migrated], activeId: migrated.id }
  }

  const fresh = createEmptyThread()
  return { threads: [fresh], activeId: fresh.id }
}

// Nettoie le profil avant envoi pour n'exposer ni nom civil, ni email, ni téléphone.
// Seul le prénom est transmis (premier mot uniquement) pour personnaliser le conseiller.
function buildAnonymizedProfile(profile: Record<string, unknown> | null) {
  if (!profile) return null
  const payload = {
    firstName:
      typeof profile.firstName === 'string' ? String(profile.firstName).trim().split(/\s+/)[0] || '' : '',
    situation: typeof profile.situation === 'string' ? profile.situation : '',
    level: typeof profile.level === 'string' ? profile.level : '',
    department: typeof profile.department === 'string' ? profile.department : '',
    commune: typeof profile.commune === 'string' ? profile.commune : '',
    interests: Array.isArray(profile.interests) ? profile.interests : [],
    goals: Array.isArray(profile.goals) ? profile.goals : [],
    constraints: Array.isArray(profile.constraints) ? profile.constraints : [],
  }
  const hasAny = Object.values(payload).some((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v)))
  return hasAny ? payload : null
}

interface AppContextAgentBridge {
  profile: Record<string, unknown> | null
  isAuthenticated?: boolean
  updateProfile: (patch: Record<string, unknown>) => Promise<unknown>
  addRoadmapItem?: (item: { objective?: string; step?: string }) => void
  setRoadmapPreview?: (preview: unknown) => void
  setTheme: (mode: 'light' | 'dark' | 'system') => void
  setLanguage: (lang: 'fr' | 'ht') => Promise<boolean>
  addToast?: (message: string, tone?: 'success' | 'info' | 'warning' | 'danger') => void
}

// [TSA:UI] [TSA:SETTINGS] Hook partagé entre le chat principal, le widget et les autres pages Edupath AI.
export function useAgent(options: { pageContext?: AgentPageContext } = {}) {
  const navigate = useNavigate()
  const { profile, isAuthenticated = false, updateProfile, addRoadmapItem, setRoadmapPreview, setTheme, setLanguage, addToast } =
    useApp() as unknown as AppContextAgentBridge

  const [settings, setSettingsState] = useState<AgentSettings>(() => {
    const stored = safeReadStorage<unknown>(SETTINGS_STORAGE_KEY, null)
    return resolveSettings(stored)
  })

  const initialState = useMemo(() => loadInitialThreads(), [])
  const [threads, setThreads] = useState<AgentThread[]>(initialState.threads)
  const [activeThreadId, setActiveThreadId] = useState<string>(initialState.activeId)

  const [pendingActions, setPendingActions] = useState<AgentAction[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverStatus, setServerStatus] = useState<{
    configured: boolean
    provider: string
    simplifiedMode?: boolean
    modelConfigured?: string | null
    localFallback: boolean
    maxMessageChars: number
    localRuntime?: {
      configured: boolean
      available: boolean
      status: string
      protocol: string
      model: string | null
      latencyMs: number | null
      memoryNote: string
    } | null
  }>({
    configured: true,
    provider: 'gemini',
    simplifiedMode: false,
    modelConfigured: null,
    localFallback: true,
    maxMessageChars: 1200,
    localRuntime: null,
  })

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0],
    [threads, activeThreadId],
  )
  const messages = activeThread?.messages || []

  const abortRef = useRef<AbortController | null>(null)
  const settingsRef = useRef(settings)
  const threadsRef = useRef(threads)
  const activeThreadIdRef = useRef(activeThreadId)
  const profileRef = useRef(profile)
  const loadingRef = useRef(loading)

  settingsRef.current = settings
  threadsRef.current = threads
  activeThreadIdRef.current = activeThread?.id || activeThreadId
  profileRef.current = profile
  loadingRef.current = loading

  useEffect(() => {
    let alive = true
    fetch(AGENT_API_ENDPOINT, { method: 'GET' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data) {
          setServerStatus({
            configured: Boolean(data.configured),
            provider: String(data.provider || 'none'),
            simplifiedMode: Boolean(data.simplifiedMode),
            modelConfigured: typeof data.modelConfigured === 'string' ? data.modelConfigured : null,
            localFallback: data.localFallback !== false,
            maxMessageChars: Number(data.maxMessageChars) || 1200,
            localRuntime: data.localRuntime || null,
          })
        }
      })
      .catch(() => {
        /* Hors-ligne : on garde le dernier statut connu */
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    safeWriteStorage(SETTINGS_STORAGE_KEY, settings)
  }, [settings])

  useEffect(() => {
    const compact = threads.slice(0, MAX_THREADS).map((t) => ({
      ...t,
      messages: t.messages.filter((m) => !m.pending).slice(-MAX_STORED_MESSAGES),
    }))
    safeWriteStorage(THREADS_STORAGE_KEY, compact)
    safeWriteStorage(ACTIVE_THREAD_STORAGE_KEY, activeThreadId)
  }, [threads, activeThreadId])

  const updateSettings = useCallback((nextOrUpdater: AgentSettings | ((prev: AgentSettings) => AgentSettings)) => {
    setSettingsState((prev) => {
      const candidate =
        typeof nextOrUpdater === 'function'
          ? (nextOrUpdater as (current: AgentSettings) => AgentSettings)(prev)
          : nextOrUpdater
      return resolveSettings(candidate)
    })
  }, [])

  const resetSettings = useCallback(() => {
    const defaults = cloneDefaultSettings()
    setSettingsState(defaults)
    addToast?.('Réglages de TS-Agent 01 réinitialisés.', 'info')
  }, [addToast])

  const previewRoadmap = useCallback(
    (payload: { objective: string }) => {
      const objective = String(payload?.objective || '').trim()
      if (!objective) return
      const career = findCareerByText(objective)
      const proposal = buildStudyPath(profileRef.current as Record<string, unknown>, career, STUDY_DOMAINS, EDUMAPS_ESTABLISHMENTS as unknown as MatchableEstablishment[])
      proposal.objective = objective
      setRoadmapPreview?.(proposal)
      navigate('/feuille-de-route')
      addToast?.('Parcours préparé. Confirme-le pour l’enregistrer.', 'info')
    },
    [navigate, setRoadmapPreview, addToast],
  )

  const dispatcherContext = useCallback(
    () => ({
      settings: settingsRef.current,
      navigate,
      updateProfile,
      addRoadmapItem,
      previewRoadmap,
      setTheme,
      setLanguage,
      addToast,
    }),
    [navigate, updateProfile, addRoadmapItem, previewRoadmap, setTheme, setLanguage, addToast],
  )

  const confirmPendingAction = useCallback(
    async (index: number) => {
      const target = pendingActions[index]
      if (!target) return false
      try {
        const ok = await executeAgentAction(target, dispatcherContext())
        if (ok === false) {
          addToast?.('Impossible d’exécuter cette action.', 'danger')
          return false
        }
        setPendingActions((prev) => prev.filter((_, idx) => idx !== index))
        return true
      } catch {
        addToast?.('Impossible d’exécuter cette action.', 'danger')
        return false
      }
    },
    [pendingActions, dispatcherContext, addToast],
  )

  const dismissPendingAction = useCallback((index: number) => {
    setPendingActions((prev) => prev.filter((_, idx) => idx !== index))
  }, [])

  const executeAction = useCallback(
    async (action: AgentAction) => {
      return executeAgentAction(action, dispatcherContext())
    },
    [dispatcherContext],
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const createThread = useCallback(() => {
    abortRef.current?.abort()
    setError(null)
    setPendingActions([])
    const existingEmpty = threadsRef.current.find((t) => t.messages.length === 0)
    if (existingEmpty) {
      setActiveThreadId(existingEmpty.id)
      return existingEmpty.id
    }
    const fresh = createEmptyThread()
    setThreads((prev) => [fresh, ...prev].slice(0, MAX_THREADS))
    setActiveThreadId(fresh.id)
    return fresh.id
  }, [])

  const selectThread = useCallback((threadId: string) => {
    if (threadId === activeThreadIdRef.current) return
    abortRef.current?.abort()
    setError(null)
    setPendingActions([])
    setActiveThreadId(threadId)
  }, [])

  const renameThread = useCallback((threadId: string, nextTitle: string) => {
    const cleaned = String(nextTitle || '').replace(/\s+/g, ' ').trim().slice(0, 60)
    if (!cleaned) return
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, title: cleaned, customTitle: true, updatedAt: Date.now() }
          : t,
      ),
    )
  }, [])

  const deleteThread = useCallback((threadId: string) => {
    if (threadId === activeThreadIdRef.current) {
      abortRef.current?.abort()
      setError(null)
      setPendingActions([])
    }
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId)
      if (remaining.length === 0) {
        const fresh = createEmptyThread()
        setActiveThreadId(fresh.id)
        return [fresh]
      }
      if (threadId === activeThreadIdRef.current) {
        setActiveThreadId(remaining[0].id)
      }
      return remaining
    })
  }, [])

  const clearConversation = useCallback(() => {
    abortRef.current?.abort()
    setPendingActions([])
    setError(null)
    const targetId = activeThreadIdRef.current
    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? { ...t, title: 'Nouvelle discussion', customTitle: false, messages: [], updatedAt: Date.now() }
          : t,
      ),
    )
  }, [])

  const sendMessage = useCallback(
    async (
      rawText: string,
      overrideLangue?: 'fr' | 'kr' | null,
      sendOptions?: { forceNewThread?: boolean },
    ) => {
      const text = String(rawText || '').trim()
      if (!text || loadingRef.current) return false

      const currentSettings =
        overrideLangue && overrideLangue !== settingsRef.current.ton.langue
          ? resolveSettings({
              ...settingsRef.current,
              ton: { ...settingsRef.current.ton, langue: overrideLangue },
            })
          : settingsRef.current

      if (overrideLangue && overrideLangue !== settingsRef.current.ton.langue) {
        setSettingsState(currentSettings)
      }

      if (text.length > serverStatus.maxMessageChars) {
        setError(`Message trop long (${serverStatus.maxMessageChars} caractères maximum).`)
        return false
      }

      setError(null)

      let targetThreadId = activeThreadIdRef.current
      let currentThread = threadsRef.current.find((t) => t.id === targetThreadId) || threadsRef.current[0]

      if (sendOptions?.forceNewThread && currentThread && currentThread.messages.length > 0) {
        const fresh = createEmptyThread()
        targetThreadId = fresh.id
        currentThread = fresh
        setThreads((prev) => [fresh, ...prev].slice(0, MAX_THREADS))
        setActiveThreadId(fresh.id)
      }

      const existingMessages = currentThread?.messages || []
      const userMsg: AgentChatMessage = {
        id: makeMessageId(),
        role: 'user',
        content: text,
        sources: [],
        createdAt: Date.now(),
      }
      const assistantId = makeMessageId()
      const placeholderMsg: AgentChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        sources: [],
        pending: true,
        createdAt: Date.now(),
      }

      const historyPayload = existingMessages
        .filter((m) => Boolean(m.content?.trim()) && !m.failed && !m.pending)
        .slice(-currentSettings.limites.maxMessagesHistorique)
        .map((m) => ({
          role: m.role,
          content: String(m.content || '').trim().slice(0, 2000),
        }))

      const userTurnCount = existingMessages.filter((m) => m.role === 'user').length
      const nextAutoTitle = deriveThreadTitle(text)

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                title: t.customTitle || t.messages.length > 0 ? t.title : nextAutoTitle,
                messages: [...t.messages, userMsg, placeholderMsg].slice(-MAX_STORED_MESSAGES),
                updatedAt: Date.now(),
              }
            : t,
        ),
      )
      setLoading(true)

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const response = await fetch(AGENT_API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: historyPayload,
            settings: currentSettings,
            profile: buildAnonymizedProfile(profileRef.current as Record<string, unknown> | null),
            pageContext: options.pageContext,
            sessionMessageCount: userTurnCount,
          }),
          signal: controller.signal,
        })

        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload || typeof payload.texte !== 'string') {
          const msg = payload?.error || 'Impossible de joindre TS-Agent 01 pour le moment.'
          throw new Error(msg)
        }

        const validActions = filterClientActions(payload.actions || [], currentSettings)

        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages
                    .map((m) =>
                      m.id === assistantId
                        ? {
                            ...m,
                            content: payload.texte,
                            sources: Array.isArray(payload.sources) ? payload.sources : [],
                            actions: validActions,
                            meta: payload.meta,
                            pending: false,
                          }
                        : m,
                    )
                    .slice(-MAX_STORED_MESSAGES),
                  updatedAt: Date.now(),
                }
              : t,
          ),
        )

        if (validActions.length > 0) {
          const normUserPrompt = text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
          const userAskedMapOrRoute =
            /\b(edumaps|carte|kat|pakou|parcours|itineraire|trajet|wout|pou\s+m?\s*al|comment\s+aller)\b/.test(
              normUserPrompt,
            ) ||
            (/\b(ouvre|ouvrir|ouve|ouvri|louvri|affiche|afiche|montre|va\s+sur|ale\s+sou)\b/.test(normUserPrompt) &&
              validActions.some((a) => a.type.startsWith('map.')))

          const hasMapAction = validActions.some((a) => a.type.startsWith('map.'))
          const normalizedActions = hasMapAction
            ? validActions.filter(
                (a) => !(a.type === 'ui.navigate' && (a.payload.to === '/edumaps' || a.payload.to === '/carte')),
              )
            : validActions

          const isImmediateAction = (a: AgentAction) =>
            a.type === 'ui.navigate' ||
            a.type === 'ui.showResources' ||
            a.type === 'ui.openWebPage' ||
            (a.type.startsWith('map.') &&
              currentSettings.pouvoirs.peutModifierCarte &&
              (!currentSettings.pouvoirs.confirmerAvantAction || userAskedMapOrRoute))

          const immediateActions = normalizedActions.filter(isImmediateAction)
          const confirmableActions = normalizedActions.filter((a) => !isImmediateAction(a))

          for (const action of immediateActions) {
            await executeAgentAction(action, dispatcherContext())
          }

          if (confirmableActions.length > 0) {
            if (currentSettings.pouvoirs.confirmerAvantAction) {
              setPendingActions((prev) => [...prev, ...confirmableActions].slice(-6))
            } else {
              for (const action of confirmableActions) {
                await executeAgentAction(action, dispatcherContext())
              }
            }
          }
        }
        return { ok: true, texte: payload.texte as string }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantId ? { ...m, pending: false, interrupted: true } : m,
                    ),
                  }
                : t,
            ),
          )
          return { ok: false, texte: '' }
        }
        const message = err instanceof Error && err.message ? err.message : 'Erreur réseau ou serveur.'
        setError(message)
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId ? { ...m, pending: false, failed: true } : m,
                  ),
                }
              : t,
          ),
        )
        return { ok: false, texte: '' }
      } finally {
        setLoading(false)
        abortRef.current = null
      }
    },
    [dispatcherContext, options.pageContext, serverStatus.maxMessageChars],
  )

  return {
    settings,
    updateSettings,
    resetSettings,
    threads,
    activeThread,
    activeThreadId: activeThread?.id || activeThreadId,
    createThread,
    selectThread,
    renameThread,
    deleteThread,
    messages,
    loading,
    error,
    serverStatus,
    pendingActions,
    confirmPendingAction,
    dismissPendingAction,
    executeAction,
    sendMessage,
    stop,
    clearConversation,
    profile,
    isAuthenticated,
    addToast,
  }
}
