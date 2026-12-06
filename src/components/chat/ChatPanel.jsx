/**
 * [TSA:FICHIER] ChatPanel.jsx
 * RÔLE      : Interface conversationnelle unifiée de TS-Agent 01 (page /chat plein écran avec barre latérale des discussions + widget flottant).
 * MODIFIER SI : « je veux ajuster la disposition de l'écran de discussion, les suggestions d'accueil ou les options rapides » → éditer ChatPanel ci-dessous.
 * DÉPEND DE : react, react-router-dom, lucide-react, ../../context/AppContext, ../../agent-client/useAgent.ts, ../../agent-client/SettingsPanel.tsx, ../../agent-client/WhyPanel.tsx, ../../agent-client/ActionDispatcher.ts
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  ExternalLink,
  Globe2,
  GraduationCap,
  Map as MapIcon,
  Menu,
  Mic,
  MicOff,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Trash2,
  UserRound,
  Volume2,
  X,
} from 'lucide-react'
import { fr } from '../../i18n/fr'
import { useApp } from '../../context/AppContext'
import { useAgent } from '../../agent-client/useAgent.ts'
import SettingsPanel from '../../agent-client/SettingsPanel.tsx'
import WhyPanel from '../../agent-client/WhyPanel.tsx'
import { describeActionLabel } from '../../agent-client/ActionDispatcher.ts'
import { openInAppWebPage } from '../../lib/webViewer'
import MarkdownLite from './MarkdownLite'

const SIDEBAR_STORAGE_KEY = 'ts-agent-01.sidebar.v1'
const SPEECH_STORAGE_KEY = 'ts-agent-01.speech.v1'

const STARTER_PROMPTS = {
  fr: [
    {
      label: 'NS4 à Pétion-Ville : devenir diplomate',
      prompt: 'Je suis en NS4 à Pétion-Ville, je veux devenir diplomate avec un petit budget.',
    },
    {
      label: 'Programmation sans université',
      prompt: 'Je veux apprendre la programmation sans aller à l’université.',
    },
    {
      label: 'Différence entre SMP, SVT et SES ?',
      prompt: 'Quelle est la différence concrète entre les séries SMP, SVT et SES au Nouveau Secondaire ?',
    },
    {
      label: 'Options à petit budget ou bourses',
      prompt: 'J’ai un budget très limité après le Bac : quelles options publiques, bourses ou formations courtes explorer ?',
    },
    {
      label: 'Ki jan mwen ka jwenn yon bous detid ?',
      prompt: 'Ki jan mwen ka jwenn yon bous detid ?',
      langue: 'kr',
    },
  ],
  kr: [
    {
      label: 'Ki jan mwen ka jwenn yon bous detid ?',
      prompt: 'Ki jan mwen ka jwenn yon bous detid ?',
    },
    {
      label: 'Fòmasyon kout nan enfòmatik',
      prompt: 'Ki fòmasyon kout oswa sant teknik INFP ki ka ede m jwenn yon metye nan enfòmatik ?',
    },
    {
      label: 'Diferans ant SVT, SMP ak SES',
      prompt: 'Mwen nan segondè an Ayiti, ki diferans ki genyen ant seri SVT, SMP, SES ak LLA ?',
    },
    {
      label: 'Opsyon etid ak ti bidjè',
      prompt: 'Mwen pa gen gwo mwayen ekonomik : ki opsyon etid ak bous detid mwen ka verifye an Ayiti ?',
    },
    {
      label: 'NS4 Pétion-Ville : diplomasi',
      prompt: 'Mwen nan NS4 Pétion-Ville, mwen ta renmen etidye diplomasi ak yon ti bidjè.',
    },
  ],
}

function formatRelativeTime(timestamp) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Number(timestamp || Date.now())) / 1000))
  if (diffSec < 60) return 'à l’instant'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `il y a ${diffMin} min`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `il y a ${diffHour} h`
  const diffDay = Math.floor(diffHour / 24)
  return `il y a ${diffDay} j`
}

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

// [TSA:UI] Panneau principal du chat TS-Agent 01 (page /chat plein écran et widget flottant).
export default function ChatPanel({
  variant = 'page',
  onClose = null,
  externalPrompt = null,
  onExternalPromptHandled = null,
  onConfigChange = null,
  pageContext = undefined,
}) {
  const isWidget = variant === 'widget'
  const navigate = useNavigate()
  const { themeMode, setTheme } = useApp()
  const {
    settings,
    updateSettings,
    resetSettings,
    threads,
    activeThread,
    activeThreadId,
    createThread,
    selectThread,
    renameThread,
    deleteThread,
    messages,
    loading: streaming,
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
  } = useAgent({ pageContext })

  const [input, setInput] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [editingThreadId, setEditingThreadId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (isWidget || typeof window === 'undefined') return false
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)
      if (saved !== null) return saved === '1'
    } catch {
      /* ignore */
    }
    return false
  })

  const [speechEnabled, setSpeechEnabled] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return window.localStorage.getItem(SPEECH_STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })

  const listRef = useRef(null)
  const inputRef = useRef(null)
  const recognitionRef = useRef(null)
  const lastExternalIdRef = useRef(null)
  const messagesRef = useRef(messages)
  const streamingRef = useRef(streaming)
  const speechEnabledRef = useRef(speechEnabled)

  messagesRef.current = messages
  streamingRef.current = streaming
  speechEnabledRef.current = speechEnabled

  const langue = settings.ton.langue
  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches)

  const setLangue = useCallback(
    (code) => {
      const normalized = code === 'ht' || code === 'kr' ? 'kr' : 'fr'
      updateSettings({
        ...settings,
        ton: { ...settings.ton, langue: normalized },
      })
    },
    [settings, updateSettings],
  )

  const handleBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/')
  }, [navigate])

  useEffect(() => {
    if (isWidget || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarOpen ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [isWidget, sidebarOpen])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(SPEECH_STORAGE_KEY, speechEnabled ? '1' : '0')
    } catch {
      /* ignore */
    }
    if (!speechEnabled && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
  }, [speechEnabled])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.()
      if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    onConfigChange?.({
      configured: serverStatus.configured,
      model: settings.limites.modele,
      provider: serverStatus.provider,
      mode: settings.ton.mode,
    })
  }, [onConfigChange, serverStatus.configured, serverStatus.provider, settings.limites.modele, settings.ton.mode])

  useEffect(() => {
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages.length, streaming, pendingActions.length])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [input])

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel()
    }
    setSpeaking(false)
  }, [])

  const speakText = useCallback((rawText, langCode) => {
    if (typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') return
    const clean = String(rawText || '')
      .replace(/[*_`#>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!clean) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(clean)
    utter.lang = langCode === 'kr' ? 'fr-HT' : 'fr-FR'
    utter.onstart = () => setSpeaking(true)
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utter)
  }, [])

  const send = useCallback(
    async (raw = null, overrideLangue = null, sendOptions = undefined) => {
      const text = String(raw ?? input).trim()
      if (!text || streamingRef.current) return
      const mappedLang =
        overrideLangue === 'ht' || overrideLangue === 'kr' ? 'kr' : overrideLangue === 'fr' ? 'fr' : null
      setConfirmClear(false)
      if (raw === null) setInput('')
      const result = await sendMessage(text, mappedLang, sendOptions)
      if (result && typeof result === 'object' && result.ok && result.texte && speechEnabledRef.current) {
        speakText(result.texte, mappedLang || settings.ton.langue)
      }
    },
    [input, sendMessage, settings.ton.langue, speakText],
  )

  const externalId = externalPrompt?.id ?? null
  useEffect(() => {
    if (!externalId || externalId === lastExternalIdRef.current) return
    lastExternalIdRef.current = externalId
    if (externalPrompt?.text) {
      send(externalPrompt.text, externalPrompt.langue || null, {
        forceNewThread: Boolean(externalPrompt.forceNewThread),
      })
    }
    onExternalPromptHandled?.()
  }, [externalId, externalPrompt?.text, externalPrompt?.langue, externalPrompt?.forceNewThread, onExternalPromptHandled, send])

  const retryLastUser = useCallback(() => {
    if (streamingRef.current) return
    const lastUser = [...messagesRef.current].reverse().find((m) => m.role === 'user' && m.content?.trim())
    if (lastUser) send(lastUser.content)
  }, [send])

  const copyMessage = useCallback(
    async (message) => {
      if (!message?.content) return
      let copied = false
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(message.content)
          copied = true
        } catch {
          copied = false
        }
      }
      if (!copied) {
        try {
          const area = document.createElement('textarea')
          area.value = message.content
          area.setAttribute('readonly', '')
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          copied = document.execCommand('copy')
          area.remove()
        } catch {
          copied = false
        }
      }
      if (!copied) {
        addToast?.('Copie impossible sur ce navigateur.', 'warning')
        return
      }
      setCopiedId(message.id)
      addToast?.('Réponse copiée dans le presse-papiers.', 'info')
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === message.id ? null : cur))
      }, 2000)
    },
    [addToast],
  )

  const toggleVoiceInput = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      addToast?.('La dictée vocale n’est pas prise en charge par ce navigateur.', 'info')
      return
    }
    try {
      const recognition = new Ctor()
      recognition.lang = langue === 'kr' ? 'fr-HT' : 'fr-FR'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (event) => {
        const transcript = String(event?.results?.[0]?.[0]?.transcript || '').trim()
        if (transcript) {
          setInput((prev) => (prev ? `${prev.trimEnd()} ${transcript}` : transcript))
        }
      }
      recognition.onerror = (event) => {
        setListening(false)
        const code = event?.error || ''
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          addToast?.('Autorisation du micro refusée par le navigateur.', 'warning')
        } else if (code === 'audio-capture') {
          addToast?.('Aucun microphone détecté sur cet appareil.', 'warning')
        } else if (code !== 'aborted' && code !== 'no-speech') {
          addToast?.('La dictée vocale a été interrompue.', 'warning')
        }
      }
      recognition.onend = () => setListening(false)
      recognitionRef.current = recognition
      setListening(true)
      recognition.start()
    } catch {
      setListening(false)
      addToast?.('Impossible de démarrer la dictée vocale.', 'warning')
    }
  }, [addToast, langue, listening])

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const startRename = (thread) => {
    setEditingThreadId(thread.id)
    setEditingTitle(thread.title)
  }

  const commitRename = (threadId) => {
    if (editingTitle.trim()) {
      renameThread(threadId, editingTitle)
    }
    setEditingThreadId(null)
    setEditingTitle('')
  }

  const handleCreateThread = () => {
    createThread()
    setConfirmClear(false)
    setInput('')
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
    window.setTimeout(() => inputRef.current?.focus(), 40)
  }

  const handleSelectThread = (id) => {
    selectThread(id)
    setConfirmClear(false)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }

  const starterPrompts = useMemo(() => STARTER_PROMPTS[langue] || STARTER_PROMPTS.fr, [langue])
  const empty = messages.length === 0
  const maxChars = serverStatus.maxMessageChars || 1200

  // === MODE WIDGET COMPACT (bulle flottante sur les autres pages) ===
  if (isWidget) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-surface">
        <div className="flex items-center justify-between gap-[8px] border-b border-line bg-surface-2/80 px-[12px] py-[8px]">
          <div className="flex min-w-0 items-center gap-[8px]">
            <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[10px] bg-primary-gradient text-on-primary shadow-soft">
              <Sparkles size={14} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-title text-[13px] font-bold leading-tight text-text">TS-Agent 01</p>
              <p className="truncate text-[11px] leading-tight text-muted">EduMaps & TS-o1</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[4px]">
            <div role="group" aria-label={fr.chatAgent.language} className="inline-flex rounded-[8px] border border-line bg-surface p-[2px]">
              <button
                type="button"
                onClick={() => setLangue('fr')}
                aria-pressed={langue === 'fr'}
                className={`min-h-[30px] rounded-[6px] px-[8px] py-[2px] text-[11px] font-semibold whitespace-nowrap shrink-0 sm:min-h-0 sm:px-[7px] ${
                  langue === 'fr' ? 'bg-primary text-on-primary' : 'text-muted hover:text-text'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLangue('kr')}
                aria-pressed={langue === 'kr'}
                className={`min-h-[30px] rounded-[6px] px-[8px] py-[2px] text-[11px] font-semibold whitespace-nowrap shrink-0 sm:min-h-0 sm:px-[7px] ${
                  langue === 'kr' ? 'bg-primary text-on-primary' : 'text-muted hover:text-text'
                }`}
              >
                KR
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
              className={`flex h-[36px] w-[36px] items-center justify-center rounded-[8px] transition-colors sm:h-[30px] sm:w-[30px] ${
                settingsOpen ? 'bg-primary text-on-primary' : 'text-muted hover:bg-surface-2 hover:text-text'
              }`}
              title="Réglages de l'agent"
              aria-label="Réglages de l'agent"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleCreateThread}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-[8px] text-muted hover:bg-surface-2 hover:text-text sm:h-[30px] sm:w-[30px]"
              aria-label={fr.chatAgent.newConversation}
              title={fr.chatAgent.newConversation}
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-[8px] text-muted hover:bg-surface-2 hover:text-text sm:h-[30px] sm:w-[30px]"
              aria-label={fr.chatAgent.close}
              title={fr.chatAgent.close}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {settingsOpen && (
          <div className="max-h-[65%] overflow-y-auto border-b border-line bg-surface-2 p-[12px]">
            <SettingsPanel settings={settings} onChange={updateSettings} onReset={resetSettings} compact />
          </div>
        )}

        {pendingActions.length > 0 && (
          <div className="space-y-[6px] border-b border-line bg-primary-soft/60 px-[12px] py-[8px] text-[12px]">
            <p className="font-semibold text-primary">Action proposée sur Edupath :</p>
            {pendingActions.map((act, idx) => (
              <div key={`${act.type}-${idx}`} className="flex flex-wrap items-center justify-between gap-[8px] rounded-[10px] border border-line bg-surface px-[10px] py-[6px]">
                <span className="min-w-0 flex-1 break-words font-medium text-text">{describeActionLabel(act)}</span>
                <div className="flex shrink-0 items-center gap-[4px]">
                  <button type="button" onClick={() => dismissPendingAction(idx)} className="btn btn-ghost btn-sm !min-h-[34px] !px-[8px] text-[11px] sm:!min-h-[28px]">
                    Ignorer
                  </button>
                  <button type="button" onClick={() => confirmPendingAction(idx)} className="btn btn-primary btn-sm !min-h-[34px] !px-[8px] text-[11px] sm:!min-h-[28px]">
                    Appliquer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-[12px] py-[12px]" aria-live="polite">
          {empty ? (
            <div className="space-y-[12px] py-[4px]">
              <div className="flex items-start gap-[10px]">
                <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-title text-[15px] font-bold text-text">
                    {langue === 'kr' ? 'Bonjou, mwen se TS-Agent 01' : 'Bonjour, je suis TS-Agent 01'}
                  </p>
                  <p className="mt-[4px] text-[13px] leading-[1.45] text-muted">
                    {langue === 'kr'
                      ? 'Poze m yon kesyon sou seri NS, EduMaps oswa Bak.'
                      : 'Pose-moi une question sur les séries NS, EduMaps ou tes cours.'}
                  </p>
                </div>
              </div>
              <div className="space-y-[6px]">
                {starterPrompts.slice(0, 4).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => send(item.prompt, item.langue || null)}
                    className="w-full rounded-[10px] border border-line bg-surface-2 px-[12px] py-[8px] text-left text-[13px] font-medium text-text-soft transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-[12px]">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  copied={copiedId === message.id}
                  onCopy={() => copyMessage(message)}
                  onSpeak={() => speakText(message.content, langue)}
                  onRetry={message.failed || message.interrupted ? retryLastUser : null}
                  onExecuteAction={executeAction}
                  onOpenWebPage={(url, title) => openInAppWebPage({ url, title })}
                  streaming={streaming}
                />
              ))}
            </div>
          )}

          {error && (
            <div className="mt-[10px] flex flex-wrap items-center justify-between gap-[8px] rounded-[10px] border border-danger bg-danger-soft px-[10px] py-[8px] text-[12px] text-danger" role="alert">
              <span className="min-w-0 flex-1 break-words">{error}</span>
              {messages.some((m) => m.role === 'user') && !streaming && (
                <button type="button" onClick={retryLastUser} className="btn btn-secondary btn-sm !min-h-[34px] text-[12px] sm:!min-h-[28px]">
                  Réessayer
                </button>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-line bg-surface px-[12px] py-[8px]">
          <div className="flex items-end gap-[6px] rounded-[16px] border border-line-strong bg-surface-2 py-[5px] pl-[12px] pr-[6px] focus-within:border-primary">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={maxChars}
              placeholder={langue === 'kr' ? 'Ekri TS-Agent 01…' : 'Écris à TS-Agent 01…'}
              className="max-h-[112px] flex-1 resize-none bg-transparent py-[4px] text-[16px] leading-[1.4] text-text placeholder:text-muted focus:outline-none sm:text-[13px]"
            />
            {streaming ? (
              <button type="button" onClick={stop} className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-surface-3 text-text sm:h-[32px] sm:w-[32px]" aria-label={fr.chatAgent.stop}>
                <Square size={14} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={() => send()} disabled={!input.trim()} className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-primary text-on-primary disabled:opacity-40 sm:h-[32px] sm:w-[32px]" aria-label={fr.chatAgent.send}>
                <Send size={15} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="mt-[6px] flex items-center justify-between text-[11px] text-muted">
            <Link to="/chat" onClick={onClose} className="inline-flex min-h-[32px] items-center font-semibold text-primary hover:underline sm:min-h-0">
              Ouvrir en plein écran
            </Link>
            <span className="tabular-nums">{input.length}/{maxChars}</span>
          </div>
        </div>
      </div>
    )
  }

  // === MODE PAGE PLEIN ÉCRAN (sans header global, proportions fidèles aux maquettes Image 1 & 2) ===
  return (
    <div className="relative flex h-full w-full overflow-hidden bg-bg text-text">
      {/* Voile mobile quand la barre des discussions est ouverte */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fermer le panneau des discussions"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* === BARRE LATÉRALE DES DISCUSSIONS === */}
      {sidebarOpen && (
        <aside
          aria-label="Historique des discussions"
          className="fixed inset-y-0 left-0 z-40 flex w-[min(85vw,296px)] shrink-0 flex-col border-r border-line bg-surface lg:static lg:z-auto lg:w-[272px]"
        >
          {/* En-tête de la barre latérale */}
          <div className="flex items-center justify-between gap-[8px] px-[14px] py-[12px]">
            <div className="flex min-w-0 items-center gap-[10px]">
              <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full border border-primary-muted bg-primary-soft text-primary">
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-title text-[13.5px] font-bold leading-tight text-text">TS-Agent 01</p>
                <p className="truncate text-[11px] leading-tight text-muted">Assistant Edupath AI</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-surface-2 hover:text-text lg:h-[32px] lg:w-[32px] lg:rounded-[8px]"
              aria-label="Masquer les discussions"
              title="Masquer les discussions"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Bouton + Nouvelle discussion */}
          <div className="px-[12px] pb-[10px]">
            <button
              type="button"
              onClick={handleCreateThread}
              className="flex min-h-[44px] w-full items-center justify-center gap-[6px] rounded-full border border-line-strong bg-surface-2 px-[14px] font-title text-[13px] font-semibold text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary lg:min-h-[38px]"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Nouvelle discussion</span>
            </button>
          </div>

          {/* Titre de section + compteur sobre */}
          <div className="flex items-center justify-between px-[14px] pb-[6px] pt-[2px] text-[11px] font-semibold uppercase tracking-wider text-muted">
            <span>Discussions</span>
            <span className="tabular-nums">{threads.length}</span>
          </div>

          {/* Liste des discussions */}
          <div className="min-h-0 flex-1 space-y-[6px] overflow-y-auto px-[10px] pb-[10px]">
            {threads.map((thread) => {
              const isActive = thread.id === activeThreadId
              const isEditing = editingThreadId === thread.id
              const lastMsg = [...thread.messages].reverse().find((m) => m.content?.trim())
              const preview = lastMsg ? lastMsg.content.replace(/[*_`#>\n]+/g, ' ').trim() : 'Aucun message pour l’instant.'
              const msgCount = thread.messages.filter((m) => !m.pending).length

              return (
                <div
                  key={thread.id}
                  className={`group rounded-[12px] border p-[10px] transition-colors ${
                    isActive
                      ? 'border-primary-muted bg-primary-soft/65'
                      : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2'
                  }`}
                >
                  <div className="flex items-start justify-between gap-[6px]">
                    {isEditing ? (
                      <form
                        className="flex flex-1 items-center gap-[4px]"
                        onSubmit={(e) => {
                          e.preventDefault()
                          commitRename(thread.id)
                        }}
                      >
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingThreadId(null)
                              setEditingTitle('')
                            }
                          }}
                          autoFocus
                          maxLength={60}
                          className="min-w-0 flex-1 rounded-[8px] border border-primary bg-surface px-[8px] py-[6px] text-[16px] font-semibold text-text focus:outline-none lg:py-[4px] lg:text-[12px]"
                        />
                        <button
                          type="submit"
                          className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[8px] text-primary hover:bg-primary-soft lg:h-[28px] lg:w-[28px]"
                          aria-label="Valider le titre"
                        >
                          <Check size={14} aria-hidden="true" />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSelectThread(thread.id)}
                        className="min-w-0 flex-1 py-[2px] text-left"
                      >
                        <p className="truncate font-title text-[13px] font-semibold leading-snug text-text">{thread.title}</p>
                        <p className="mt-[2px] line-clamp-1 text-[11.5px] leading-snug text-muted">{preview}</p>
                        <p className="mt-[4px] text-[11px] text-muted tabular-nums">
                          {msgCount} message{msgCount > 1 ? 's' : ''} · {formatRelativeTime(thread.updatedAt)}
                        </p>
                      </button>
                    )}

                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-[2px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            startRename(thread)
                          }}
                          className="flex h-[36px] w-[36px] items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-surface hover:text-text lg:h-[28px] lg:w-[28px] lg:rounded-[6px]"
                          aria-label={`Renommer ${thread.title}`}
                          title="Renommer"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteThread(thread.id)
                          }}
                          className="flex h-[36px] w-[36px] items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-danger-soft hover:text-danger lg:h-[28px] lg:w-[28px] lg:rounded-[6px]"
                          aria-label={`Supprimer ${thread.title}`}
                          title="Supprimer"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Encadré discret de bas de barre latérale */}
          <div className="p-[10px]">
            <div className="rounded-[12px] border border-primary-muted/70 bg-primary-soft/50 p-[10px] text-[11.5px] leading-[1.45] text-text-soft">
              {isAuthenticated ? (
                <>
                  Discussions sauvegardées sur ce navigateur.{' '}
                  <Link to="/mon-parcours" className="font-semibold text-primary underline">
                    Mon parcours
                  </Link>
                  {profile?.level ? ` (${String(profile.level).toUpperCase()})` : ''} est pris en compte.
                </>
              ) : (
                <>
                  Tes discussions sont sauvegardées sur ce navigateur.{' '}
                  <Link to="/connexion" className="font-semibold text-primary underline">
                    Connecte-toi
                  </Link>{' '}
                  pour synchroniser tes prochaines discussions.
                </>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* === ESPACE PRINCIPAL PLEIN ÉCRAN === */}
      <div className="flex min-w-0 flex-1 flex-col bg-bg">
        {/* Barre supérieure compacte intégrée à la conversation (sans header global du site) */}
        <div className="flex items-center justify-between gap-[8px] px-[10px] py-[8px] sm:gap-[10px] sm:px-[14px] sm:py-[10px] md:px-[20px]">
          <div className="flex min-w-0 items-center gap-[6px] sm:gap-[10px]">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Masquer les discussions' : 'Afficher les discussions'}
              title={sidebarOpen ? 'Masquer les discussions' : 'Afficher les discussions'}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] text-text-soft transition-colors hover:bg-surface-2 hover:text-text lg:h-[34px] lg:w-[34px]"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-[8px] sm:gap-[9px]">
              <span className="hidden h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full border border-primary-muted bg-primary-soft text-primary min-[420px]:flex">
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-title text-[13.5px] font-bold leading-tight text-text sm:text-[14px]">TS-Agent 01</p>
                <p className="truncate text-[11px] leading-tight text-muted">{activeThread?.title || 'Nouvelle discussion'}</p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[4px] sm:gap-[6px]">
            {/* Sélecteur rapide FR / Kreyòl */}
            <div
              role="group"
              aria-label={fr.chatAgent.language}
              className="inline-flex rounded-full border border-line bg-surface p-[2px]"
            >
              <button
                type="button"
                onClick={() => setLangue('fr')}
                aria-pressed={langue === 'fr'}
                className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full px-[8px] py-[3px] text-[11.5px] font-semibold transition-colors sm:px-[9px] lg:min-h-0 ${
                  langue === 'fr' ? 'bg-primary text-on-primary' : 'text-muted hover:text-text'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLangue('kr')}
                aria-pressed={langue === 'kr'}
                className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-full px-[8px] py-[3px] text-[11.5px] font-semibold transition-colors sm:px-[9px] lg:min-h-0 ${
                  langue === 'kr' ? 'bg-primary text-on-primary' : 'text-muted hover:text-text'
                }`}
              >
                <span className="sm:hidden">KR</span>
                <span className="hidden sm:inline">Kreyòl</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? fr.profile.themeLight : fr.profile.themeDark}
              title={isDark ? fr.profile.themeLight : fr.profile.themeDark}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-line bg-surface text-text-soft transition-colors hover:border-line-strong hover:text-text lg:h-[32px] lg:w-[32px]"
            >
              {isDark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Réglages de l'agent"
              title="Réglages de l'agent"
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center gap-[5px] whitespace-nowrap rounded-full border border-line bg-surface text-[12px] font-semibold text-text-soft transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary md:w-auto md:px-[11px] lg:h-[32px]"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span className="hidden md:inline">Réglages</span>
            </button>

            <Link
              to="/edumaps"
              className="hidden h-[38px] shrink-0 items-center gap-[5px] whitespace-nowrap rounded-full border border-line bg-surface px-[12px] text-[12px] font-semibold text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary sm:inline-flex lg:h-[32px]"
            >
              <MapIcon size={13} aria-hidden="true" />
              <span>EduMaps</span>
            </Link>

            <button
              type="button"
              onClick={handleBack}
              aria-label="Retour"
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center gap-[5px] whitespace-nowrap rounded-full border border-line-strong bg-surface text-[12px] font-semibold text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary min-[420px]:w-auto min-[420px]:px-[11px] lg:h-[32px]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden min-[420px]:inline">Retour</span>
            </button>
          </div>
        </div>

        {/* Confirmation en ligne d'actions proposées par l'agent */}
        {pendingActions.length > 0 && (
          <div
            className="border-y border-line bg-primary-soft/65 px-[12px] py-[8px] text-[12px] sm:px-[16px]"
            role="region"
            aria-label="Confirmation d'actions proposées"
          >
            <div className="mx-auto flex max-w-[740px] flex-col gap-[6px]">
              <p className="font-bold text-primary">TS-Agent 01 propose une action sur l’interface :</p>
              {pendingActions.map((act, idx) => (
                <div
                  key={`${act.type}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-[8px] rounded-[10px] border border-line bg-surface px-[10px] py-[6px]"
                >
                  <span className="min-w-0 flex-1 break-words font-medium text-text">{describeActionLabel(act)}</span>
                  <div className="flex items-center gap-[6px]">
                    <button
                      type="button"
                      onClick={() => dismissPendingAction(idx)}
                      className="btn btn-ghost btn-sm !min-h-[36px] !px-[10px] !py-[2px] text-[12px] lg:!min-h-[28px]"
                    >
                      Ignorer
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmPendingAction(idx)}
                      className="btn btn-primary btn-sm !min-h-[36px] !px-[10px] !py-[2px] text-[12px] lg:!min-h-[28px]"
                    >
                      Appliquer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Confirmation pour effacer la discussion active */}
        {confirmClear && (
          <div className="border-y border-line bg-danger-soft px-[12px] py-[8px] text-[12px] text-danger sm:px-[16px]" role="alert">
            <div className="mx-auto flex max-w-[740px] flex-wrap items-center justify-between gap-[8px]">
              <span className="font-medium">Effacer tous les messages de cette discussion ?</span>
              <div className="flex items-center gap-[8px]">
                <button type="button" onClick={() => setConfirmClear(false)} className="btn btn-secondary btn-sm !min-h-[36px] !px-[10px] text-[12px] lg:!min-h-[28px]">
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearConversation()
                    setConfirmClear(false)
                  }}
                  className="btn btn-danger btn-sm !min-h-[36px] !px-[10px] text-[12px] lg:!min-h-[28px]"
                >
                  Confirmer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Zone centrale défilante */}
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-[12px] sm:px-[16px] md:px-[24px]" aria-live="polite" aria-relevant="additions text">
          {empty ? (
            <div className="mx-auto flex min-h-full max-w-[660px] flex-col justify-center py-[20px] sm:py-[24px]">
              <div className="flex h-[40px] w-[40px] items-center justify-center rounded-full border border-primary-muted bg-primary-soft text-primary">
                <GraduationCap size={19} aria-hidden="true" />
              </div>

              <h1 className="mt-[14px] font-title text-[24px] font-bold leading-[1.15] tracking-tight text-text min-[380px]:text-[26px] sm:text-[30px] text-balance">
                {langue === 'kr' ? 'Bonjou, mwen se TS-Agent 01' : 'Bonjour ! Je suis ton conseiller d’orientation en Haïti'}
              </h1>

              <p className="mt-[8px] max-w-[560px] text-[14px] leading-[1.55] text-muted">
                {langue === 'kr'
                  ? 'Poze m yon kesyon sou seri NS3/NS4, inivèsite ak sant teknik sou EduMaps, debouche prive oswa leta, oswa revizyon Bak ou.'
                  : 'Du NS3/NS4 au post-secondaire : pose-moi tes questions sur les filières, spécialisations, débouchés (privé et public), écoles sur EduMaps ou révisions du Bac.'}
              </p>

              <div className="mt-[18px] flex flex-wrap gap-[8px]">
                {starterPrompts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => send(item.prompt, item.langue || null)}
                    className="min-h-[44px] rounded-[14px] border border-line-strong bg-surface px-[14px] py-[8px] text-left text-[13px] font-medium text-text-soft transition-colors duration-150 hover:border-primary hover:bg-primary-soft hover:text-primary"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[740px] space-y-[14px] py-[16px]">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  copied={copiedId === message.id}
                  onCopy={() => copyMessage(message)}
                  onSpeak={() => speakText(message.content, langue)}
                  onRetry={message.failed || message.interrupted ? retryLastUser : null}
                  onExecuteAction={executeAction}
                  onOpenWebPage={(url, title) => openInAppWebPage({ url, title })}
                  streaming={streaming}
                />
              ))}

              {error && (
                <div className="flex flex-wrap items-center justify-between gap-[8px] rounded-[12px] border border-danger bg-danger-soft px-[12px] py-[10px] text-[13px] text-danger" role="alert">
                  <span>{error}</span>
                  {messages.some((m) => m.role === 'user') && !streaming && (
                    <button type="button" onClick={retryLastUser} className="btn btn-secondary btn-sm !min-h-[28px] text-[12px]">
                      <RotateCcw size={13} aria-hidden="true" /> Réessayer
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zone de saisie compacte + cases rapides + mentions */}
        <div className="bg-bg px-[12px] pb-[12px] pt-[6px] sm:px-[16px] md:px-[24px]">
          <div className="mx-auto max-w-[740px]">
            <div className="flex items-end gap-[6px] rounded-[24px] border border-line-strong bg-surface py-[5px] pl-[14px] pr-[6px] shadow-soft transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 sm:pl-[16px]">
              <label htmlFor="ts-agent-composer" className="sr-only">
                {fr.chatAgent.inputLabel}
              </label>
              <textarea
                id="ts-agent-composer"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={maxChars}
                placeholder={langue === 'kr' ? 'Ekri TS-Agent 01…' : 'Écris à TS-Agent 01…'}
                className="max-h-[128px] flex-1 resize-none bg-transparent py-[6px] text-[16px] leading-[1.45] text-text placeholder:text-muted focus:outline-none sm:text-[14px]"
              />

              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full transition-colors lg:h-[34px] lg:w-[34px] ${
                  listening
                    ? 'bg-danger-soft text-danger'
                    : 'text-muted hover:bg-surface-2 hover:text-text'
                }`}
                aria-label={listening ? 'Arrêter la dictée vocale' : 'Dicter un message'}
                title={listening ? 'Arrêter la dictée vocale' : 'Dicter un message'}
              >
                {listening ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
              </button>

              {streaming ? (
                <button
                  type="button"
                  onClick={stop}
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-surface-3 text-text transition-colors hover:bg-danger-soft hover:text-danger lg:h-[34px] lg:w-[34px]"
                  aria-label={fr.chatAgent.stop}
                  title={fr.chatAgent.stop}
                >
                  <Square size={15} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={!input.trim()}
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-colors hover:bg-primary-strong disabled:opacity-40 lg:h-[34px] lg:w-[34px]"
                  aria-label={fr.chatAgent.send}
                  title={fr.chatAgent.send}
                >
                  <Send size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Cases d'options rapides */}
            <div className="mt-[8px] flex flex-wrap items-center gap-x-[14px] gap-y-[6px] text-[12px] text-text-soft">
              <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-[8px] lg:min-h-0 lg:gap-[6px]">
                <input
                  type="checkbox"
                  checked={speechEnabled}
                  onChange={(e) => setSpeechEnabled(e.target.checked)}
                  className="h-[16px] w-[16px] rounded accent-primary lg:h-[13px] lg:w-[13px]"
                />
                <span>Lire les réponses à voix haute</span>
              </label>

              <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-[8px] lg:min-h-0 lg:gap-[6px]">
                <input
                  type="checkbox"
                  checked={settings.pouvoirs.peutModifierCarte}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      pouvoirs: { ...settings.pouvoirs, peutModifierCarte: e.target.checked },
                    })
                  }
                  className="h-[16px] w-[16px] rounded accent-primary lg:h-[13px] lg:w-[13px]"
                />
                <span>Piloter la carte EduMaps</span>
              </label>

              <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-[8px] lg:min-h-0 lg:gap-[6px]">
                <input
                  type="checkbox"
                  checked={settings.fiabilite.sourcesObligatoires}
                  onChange={(e) =>
                    updateSettings({
                      ...settings,
                      fiabilite: { ...settings.fiabilite, sourcesObligatoires: e.target.checked },
                    })
                  }
                  className="h-[16px] w-[16px] rounded accent-primary lg:h-[13px] lg:w-[13px]"
                />
                <span>Exiger des sources vérifiées</span>
              </label>

              {speaking && (
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="min-h-[34px] px-[4px] font-semibold text-primary hover:underline lg:min-h-0"
                >
                  Arrêter la voix
                </button>
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClear((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-[4px] px-[4px] text-muted hover:text-danger lg:min-h-0"
                >
                  <Eraser size={13} aria-hidden="true" /> Effacer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modale complète des réglages TS-Agent 01 */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-[16px] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Réglages complets de TS-Agent 01"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSettingsOpen(false)
          }}
        >
          <div className="relative max-h-[88dvh] w-full max-w-[680px] overflow-y-auto rounded-[18px] border border-line bg-surface p-[10px] shadow-lift">
            <div className="flex justify-end px-[6px] pt-[4px]">
              <button
                type="button"
                autoFocus
                onClick={() => setSettingsOpen(false)}
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-[8px] text-muted hover:bg-surface-2 hover:text-text"
                aria-label="Fermer les réglages"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="px-[8px] pb-[8px]">
              <SettingsPanel settings={settings} onChange={updateSettings} onReset={resetSettings} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function isEdupathResourceSource(source) {
  if (!source) return false
  if (source.kind === 'page' || source.kind === 'math_engine') return false
  if (source.id) return true
  if (source.url && /^https?:\/\//i.test(String(source.url).trim())) return true
  const path = String(source.chemin || '').trim()
  if (!path) return false
  if (path === '/assistant' || /Moteur de calcul et logique/i.test(String(source.titre || ''))) return false
  if (/\.(pdf|md|txt|docx?)$/i.test(path)) return true
  if (path.startsWith('/ressources/') || path.startsWith('/filieres/series/')) return true
  if (/^(education-haiti|bac|cours|documents|ressources)\//i.test(path)) return true
  if (source.kind && ['pdf', 'document', 'resource', 'edumaps', 'filiere'].includes(source.kind)) return true
  return false
}

function ChatMessage({ message, copied, onCopy, onSpeak, onRetry, onExecuteAction, onOpenWebPage, streaming }) {
  const isUser = message.role === 'user'
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const verifiedResourceSources = useMemo(
    () => (Array.isArray(message.sources) ? message.sources.filter(isEdupathResourceSource) : []),
    [message.sources],
  )
  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-[8px] animate-fade-up">
        <div className="max-w-[88%] break-words rounded-[18px] rounded-br-[4px] bg-primary px-[14px] py-[10px] text-[14px] leading-[1.5] text-on-primary shadow-soft sm:max-w-[82%]">
          {message.content}
        </div>
        <span className="mt-[2px] flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[10px] bg-surface-2 text-muted" aria-hidden="true">
          <UserRound size={14} />
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-[8px] animate-fade-up">
      <span className="mt-[2px] flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
        <Sparkles size={14} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="min-w-0 break-words rounded-[18px] rounded-tl-[4px] border border-line bg-surface p-[12px] shadow-soft sm:p-[14px]">
          {message.content ? (
            <MarkdownLite text={message.content} size="sm" onOpenUrl={onOpenWebPage} />
          ) : (
            <p className="text-[13.5px] text-muted">
              {message.pending ? 'TS-Agent 01 consulte TS-o1 et EduMaps…' : ''}
            </p>
          )}
          {message.interrupted && <p className="mt-[8px] text-[12px] italic text-muted">{fr.chatAgent.interrupted}</p>}
          {message.failed && <p className="mt-[8px] text-[12px] text-danger">{fr.chatAgent.errorGeneric}</p>}

          {message.actions?.length > 0 && (
            <div className="mt-[10px] flex flex-wrap gap-[6px] border-t border-line pt-[10px]">
              {message.actions.map((act, idx) => (
                <button
                  key={`${act.type}-${idx}`}
                  type="button"
                  onClick={() => onExecuteAction?.(act)}
                  className="inline-flex min-h-[38px] items-center gap-[5px] rounded-[10px] border border-primary-muted bg-primary-soft px-[10px] py-[5px] text-left text-[12px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary lg:min-h-[30px]"
                >
                  {act.type === 'ui.openWebPage' ? (
                    <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={13} className="shrink-0" aria-hidden="true" />
                  )}
                  <span className="break-words">{describeActionLabel(act)}</span>
                </button>
              ))}
            </div>
          )}

          {verifiedResourceSources.length > 0 && (
            <div className="mt-[10px] border-t border-line pt-[10px]">
              <button
                type="button"
                onClick={() => setSourcesOpen((prev) => !prev)}
                aria-expanded={sourcesOpen}
                className="inline-flex min-h-[38px] items-center gap-[6px] rounded-[8px] border border-line bg-surface-2 px-[10px] py-[5px] text-[12px] font-semibold text-text-soft transition-colors hover:border-primary hover:text-primary lg:min-h-0 lg:px-[8px] lg:py-[4px]"
              >
                <Globe2 size={12} className="text-success" aria-hidden="true" />
                <span>Voir les sources ({verifiedResourceSources.length})</span>
                {sourcesOpen ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
              </button>
              {sourcesOpen && (
                <ul className="mt-[6px] space-y-[6px] text-[12px]">
                  {verifiedResourceSources.map((source, idx) => (
                    <li key={`${source.id || source.chemin || source.url || source.titre}-${idx}`} className="flex flex-wrap items-center gap-x-[6px] gap-y-[4px] break-words text-text-soft">
                      {source.id ? (
                        <Link to={`/edumaps?school=${encodeURIComponent(source.id)}`} className="font-semibold text-primary underline">
                          {source.titre}
                        </Link>
                      ) : source.chemin && source.chemin.startsWith('/') ? (
                        <Link to={source.chemin} className="font-semibold text-primary underline">
                          {source.titre}
                        </Link>
                      ) : (
                        <span className="font-semibold text-text">{source.titre}</span>
                      )}
                      {source.chemin ? <span className="break-all font-mono text-[11px] text-muted">({source.chemin})</span> : null}
                      {source.url ? (
                        <button
                          type="button"
                          onClick={() => onOpenWebPage?.(source.url, source.titre)}
                          className="inline-flex min-h-[32px] items-center gap-[3px] rounded-[6px] border border-primary-muted bg-primary-soft px-[8px] py-[2px] text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-on-primary lg:min-h-0 lg:px-[6px] lg:py-[1px]"
                        >
                          <ExternalLink size={10} aria-hidden="true" /> Ouvrir dans le site
                        </button>
                      ) : null}
                      {source.dateVerification ? <span className="text-muted">· vérifié le {source.dateVerification}</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!message.pending && <WhyPanel meta={message.meta} sources={verifiedResourceSources} />}
        </div>

        {!message.pending && (message.content || onRetry) && (
          <div className="mt-[6px] flex flex-wrap items-center gap-[6px] pl-[4px]">
            {message.content && (
              <>
                <button
                  type="button"
                  onClick={onCopy}
                  className="inline-flex min-h-[36px] items-center gap-[4px] rounded-[8px] px-[10px] py-[2px] text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text lg:min-h-0 lg:px-[8px]"
                >
                  {copied ? <Check size={12} className="text-success" aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                  {copied ? 'Copié' : 'Copier'}
                </button>
                <button
                  type="button"
                  onClick={onSpeak}
                  className="inline-flex min-h-[36px] items-center gap-[4px] rounded-[8px] px-[10px] py-[2px] text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text lg:min-h-0 lg:px-[8px]"
                >
                  <Volume2 size={12} aria-hidden="true" /> Écouter
                </button>
              </>
            )}
            {onRetry && !streaming && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-[36px] items-center gap-[4px] rounded-[8px] px-[10px] py-[2px] text-[12px] font-medium text-primary transition-colors hover:bg-primary-soft lg:min-h-0 lg:px-[8px]"
              >
                <RotateCcw size={12} aria-hidden="true" /> Réessayer
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
