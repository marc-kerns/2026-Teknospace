/* ==========================================================================
   Assistant.jsx — Mode classique connecté à l’historique & aux retours élèves.
   Utilise MarkdownLite, le streaming /api/chat (via streamChat) et partage
   la même direction visuelle Constellation que Chat.jsx et Dashboard.jsx.
   ========================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleStop,
  Copy,
  Flag,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  UserRound,
} from 'lucide-react'
import Breadcrumbs from '../components/Breadcrumbs'
import DisclaimerBanner from '../components/DisclaimerBanner'
import HeroConstellationCanvas from '../components/HeroConstellationCanvas'
import Logo from '../components/Logo'
import Modal from '../components/Modal'
import MarkdownLite from '../components/chat/MarkdownLite'
import { useApp } from '../context/AppContext'
import { fr } from '../i18n/fr'
import { api } from '../lib/api'
import { streamChat } from '../lib/chatClient'
import { toDateLabel } from '../lib/search'
import { safeHttpUrl } from '../lib/url'

function buildWelcome() {
  return {
    id: 'welcome',
    role: 'assistant',
    content: `${fr.assistant.welcomeTitle}\n\n${fr.assistant.welcome}`,
    sources: [],
    messageId: null,
  }
}

function isRealEdupathSource(source) {
  if (!source) return false
  if (source.resourceId) return true
  const url = String(source.url || '').trim()
  if (/^https?:\/\//i.test(url)) return true
  if (/\.(pdf|md|txt|docx?)$/i.test(url)) return true
  if (url.startsWith('/ressources/') || url.startsWith('/filieres/series/')) return true
  return false
}

function AssistantMessage({ message, onReport, onFeedback, onCopy, copied, feedback, user }) {
  const realSources = Array.isArray(message.sources) ? message.sources.filter(isRealEdupathSource) : []
  return (
    <div className="flex items-start gap-2.5 animate-fade-up">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-gradient text-on-primary shadow-soft">
        <Sparkles size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="chat-bubble rounded-2xl rounded-tl-md border border-line bg-surface shadow-soft">
          {message.simplified && (
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-semibold text-[var(--color-warning)]">
              <Sparkles size={12} aria-hidden="true" /> {fr.assistant.simplifiedMode}
            </p>
          )}
          <MarkdownLite text={message.content} />
          {realSources.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                <ShieldCheck size={12} className="text-success" aria-hidden="true" /> {fr.assistant.sources}
              </p>
              <div className="mt-2 space-y-2">
                {realSources.map((source, index) => (
                  <div key={`${source.title}-${index}`} className="rounded-xl border border-line bg-surface-2 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold leading-snug text-text">{source.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {source.kind}{source.verifiedAt ? ` · ${fr.assistant.sourceDate} ${toDateLabel(source.verifiedAt)}` : ''}
                        </p>
                      </div>
                      {safeHttpUrl(source.url) && (
                        <a
                          href={safeHttpUrl(source.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-primary hover:bg-surface sm:h-8 sm:w-8"
                          aria-label={`${fr.common.external} — ${source.title}`}
                        >
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {source.resourceId && user && (
                      <Link to={`/ressources/${source.resourceId}`} className="mt-1 inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-primary sm:min-h-0 sm:text-xs">
                        {fr.common.see} <ArrowUpRight size={12} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-[6px] pl-1">
          {message.content && (
            <button
              type="button"
              onClick={() => onCopy(message)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-text lg:min-h-0 lg:px-2 lg:py-1"
            >
              {copied ? <Check size={13} className="text-success" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {copied ? 'Copié' : 'Copier'}
            </button>
          )}
          {message.messageId && (
            <>
              <button
                type="button"
                onClick={() => onFeedback(message.messageId, 'up')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium hover:bg-surface-2 lg:min-h-0 lg:px-2 lg:py-1 ${feedback === 'up' ? 'text-success' : 'text-muted'}`}
                aria-pressed={feedback === 'up'}
              >
                <ThumbsUp size={13} aria-hidden="true" /> {fr.assistant.helpful}
              </button>
              <button
                type="button"
                onClick={() => onFeedback(message.messageId, 'down')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium hover:bg-surface-2 lg:min-h-0 lg:px-2 lg:py-1 ${feedback === 'down' ? 'text-danger' : 'text-muted'}`}
                aria-pressed={feedback === 'down'}
              >
                <ThumbsDown size={13} aria-hidden="true" /> {fr.assistant.notHelpful}
              </button>
              <button
                type="button"
                onClick={() => onReport(message.messageId)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-danger lg:min-h-0 lg:px-2 lg:py-1"
              >
                <Flag size={13} aria-hidden="true" /> {fr.assistant.report}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Assistant() {
  const { user, profile, language, authLoading, addToast, generateId, refreshMyResources, serverConfig } = useApp()
  const welcome = useMemo(() => buildWelcome(), [])
  const [messages, setMessages] = useState(() => [welcome])
  const [input, setInput] = useState('')
  const [role, setRole] = useState('orientation')
  const [typing, setTyping] = useState(false)
  const [feedback, setFeedback] = useState({})
  const [copiedId, setCopiedId] = useState(null)
  const [reportMessageId, setReportMessageId] = useState(null)
  const [reportText, setReportText] = useState('')
  const [reportSent, setReportSent] = useState(false)
  const [reportBusy, setReportBusy] = useState(false)
  const [chatError, setChatError] = useState('')
  const [lastQuestion, setLastQuestion] = useState('')
  const [simplified, setSimplified] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => {
    if (!user) return
    api.get('/chat/history')
      .then((data) => {
        const history = (data.messages || []).map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          sources: message.sources || [],
          messageId: message.role === 'assistant' ? message.id : null,
        }))
        if (history.length > 0) setMessages([welcome, ...history])
      })
      .catch(() => {})
  }, [user, welcome])

  useEffect(() => {
    if (messages.length > 1 || typing) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [messages, typing])

  const stop = () => {
    abortRef.current?.abort()
  }

  const send = async (rawText) => {
    const text = (rawText ?? input).trim()
    if (!text || typing || authLoading) return
    setChatError('')
    setLastQuestion(text)
    const userMessage = { id: generateId('msg'), role: 'user', content: text }
    setMessages((current) => [...current, userMessage])
    setInput('')
    setTyping(true)
    setSimplified(false)
    let currentStreamingId = null
    const controller = new AbortController()
    abortRef.current = controller

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && Boolean(m.content?.trim()))
      .slice(-8)
      .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }))

    const anonymizedProfile = profile
      ? {
          level: typeof profile.level === 'string' ? profile.level : '',
          department: typeof profile.department === 'string' ? profile.department : '',
          commune: typeof profile.commune === 'string' ? profile.commune : '',
          interests: Array.isArray(profile.interests) ? profile.interests : [],
          goals: Array.isArray(profile.goals) ? profile.goals : [],
          constraints: Array.isArray(profile.constraints) ? profile.constraints : [],
        }
      : null

    try {
      await streamChat(
        text,
        {
          onMeta: (meta) => {
            const id = generateId('assistant')
            currentStreamingId = id
            setSimplified(Boolean(meta.simplified))
            setMessages((current) => [
              ...current,
              { id, role: 'assistant', content: '', sources: [], messageId: meta.messageId ?? null, simplified: Boolean(meta.simplified) },
            ])
          },
          onDelta: (delta) => {
            if (!currentStreamingId) return
            setMessages((current) =>
              current.map((message) =>
                message.id === currentStreamingId ? { ...message, content: message.content + delta } : message,
              ),
            )
          },
          onSources: (sources) => {
            if (!currentStreamingId) return
            setMessages((current) =>
              current.map((message) =>
                message.id === currentStreamingId ? { ...message, sources: sources || [] } : message,
              ),
            )
          },
          onDone: (done) => {
            setMessages((current) =>
              current.map((message) =>
                (done.messageId ? message.messageId === done.messageId : message.id === currentStreamingId)
                  ? { ...message, sources: done.sources ?? message.sources ?? [], simplified: Boolean(done.simplified) }
                  : message,
              ),
            )
            setTyping(false)
            if (user) refreshMyResources()
            if (done.warning) addToast(fr.assistant.simplifiedFallback, 'info')
          },
          onError: (error) => {
            setTyping(false)
            setChatError(error.message || fr.assistant.error)
          },
        },
        controller.signal,
        {
          history: historyPayload,
          profile: anonymizedProfile,
          langue: language === 'ht' ? 'ht' : 'fr',
          role,
          model: 'auto',
        },
      )
    } catch (error) {
      setTyping(false)
      if (error?.name === 'AbortError') {
        addToast(fr.chatAgent.stopped, 'info')
      } else {
        setChatError(error?.status && error?.message ? error.message : fr.assistant.offlineError)
      }
    } finally {
      abortRef.current = null
      window.setTimeout(() => inputRef.current?.focus(), 50)
    }
  }

  const handleCopy = async (message) => {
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
      addToast('Copie impossible sur ce navigateur.', 'warning')
      return
    }
    setCopiedId(message.id)
    addToast('Réponse copiée.', 'info')
    window.setTimeout(() => setCopiedId((cur) => (cur === message.id ? null : cur)), 2000)
  }

  const handleFeedback = async (messageId, rating) => {
    try {
      await api.post('/chat/feedback', { messageId, rating, note: '' })
      setFeedback((current) => ({ ...current, [messageId]: rating }))
      addToast(fr.assistant.feedbackThanks)
      if (rating === 'down') setReportMessageId(messageId)
    } catch (error) {
      addToast(error.message, 'danger')
    }
  }

  const closeReportModal = () => {
    if (reportBusy) return
    setReportMessageId(null)
    setReportSent(false)
    setReportText('')
  }

  const submitReport = async () => {
    if (reportBusy || !reportText.trim() || !reportMessageId) return
    setReportBusy(true)
    try {
      await api.post('/chat/feedback', { messageId: reportMessageId, rating: 'down', note: reportText.trim() })
      setReportSent(true)
      setReportText('')
      addToast(fr.assistant.reportThanks)
    } catch (error) {
      addToast(error.message, 'danger')
    } finally {
      setReportBusy(false)
    }
  }

  const clearChat = async () => {
    try {
      await api.delete('/chat/history')
      setMessages([welcome])
      setFeedback({})
      setChatError('')
      addToast(fr.assistant.cleared, 'info')
    } catch (error) {
      addToast(error.message, 'danger')
    }
  }

  const retry = () => {
    if (!lastQuestion) return
    setChatError('')
    setMessages((current) => {
      const copy = [...current]
      if (copy.length > 1 && copy[copy.length - 1].role === 'assistant' && !copy[copy.length - 1].content) copy.pop()
      if (copy.length > 1 && copy[copy.length - 1].role === 'user') copy.pop()
      return copy
    })
    send(lastQuestion)
  }

  const levelLabel = fr.onboarding.levels.find((item) => item.id === profile?.level)?.label

  return (
    <div className="page-container chat-page py-5 md:py-9">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-[10px]">
        <Breadcrumbs className="!mb-0" />
        <Link to="/chat" className="inline-flex min-h-[36px] items-center text-sm font-semibold text-primary hover:underline sm:min-h-0">
          Ouvrir le studio complet (/chat)
        </Link>
      </div>

      {/* Hero banner harmonisé */}
      <section className="hero-canvas relative mb-6 overflow-hidden rounded-[20px] p-[16px] text-white shadow-lift sm:rounded-[24px] sm:p-5 md:p-7">
        <HeroConstellationCanvas variant="stars" />
        <div className="relative z-10 flex flex-col gap-[16px] lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex flex-wrap items-center gap-[8px] text-xs font-semibold uppercase tracking-wider text-accent">
              <span>{fr.assistant.eyebrow}</span>
              <span aria-hidden="true">·</span>
              <span>{simplified ? fr.assistant.simplifiedMode : fr.assistant.connectedBadge}</span>
            </p>
            <h1 className="mt-1.5 font-title text-2xl font-bold leading-tight tracking-[-0.03em] !text-white min-[380px]:text-3xl sm:text-4xl lg:text-5xl">
              {fr.assistant.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">{fr.assistant.copy}</p>
          </div>

          <div className="flex flex-wrap items-center gap-[10px]">
            <Link
              to="/chat"
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-[14px] text-center font-title text-sm font-semibold text-primary-deep shadow-soft transition-transform hover:-translate-y-0.5 hover:bg-accent-soft min-[420px]:w-auto sm:px-4"
            >
              <Sparkles size={15} aria-hidden="true" /> Ouvrir le studio TS-Agent 01 <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={clearChat}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/[0.08] px-[14px] text-center font-title text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/45 hover:bg-white/[0.16] min-[420px]:w-auto sm:px-4"
            >
              <RotateCcw size={14} aria-hidden="true" /> {fr.assistant.clear}
            </button>
          </div>
        </div>
      </section>

      <div className="space-y-[16px]">
        <section className="card chat-panel" aria-label={fr.assistant.eyebrow}>
          <div className="flex flex-wrap items-center justify-between gap-[10px] border-b border-line bg-surface-2 px-[14px] py-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Logo compact link={false} />
              <div className="min-w-0">
                <p className="truncate font-title text-sm font-semibold text-text sm:text-base">{fr.common.assistantName}</p>
                <p className="flex items-center gap-1.5 text-xs text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" /> {fr.assistant.liveBadge}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-[8px]">
              <label className="sr-only" htmlFor="assistant-role-select">Rôle de l’assistant</label>
              <select
                id="assistant-role-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={typing}
                className="input !min-h-[40px] !w-auto !py-1 text-xs lg:!min-h-[34px]"
                title="Choisir la posture de l’assistant"
              >
                <option value="orientation">Mode : Orientation</option>
                <option value="tuteur">Mode : Tuteur</option>
                <option value="revision">Mode : Révision Bac</option>
                <option value="direct">Mode : Direct rapide</option>
              </select>
              <span className="hidden items-center gap-1 text-xs font-medium text-muted xl:flex">
                <ShieldCheck size={12} className="text-success" aria-hidden="true" /> {fr.assistant.localNote}
              </span>
              <button
                type="button"
                onClick={clearChat}
                className="btn btn-ghost btn-sm !h-[44px] !min-h-[44px] !w-[44px] !p-0 md:hidden"
                aria-label={fr.assistant.clear}
                title={fr.assistant.clear}
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="chat-messages scrollbar-thin space-y-5 px-[12px] py-[16px] sm:px-5 md:px-6" aria-live="polite" aria-relevant="additions">
            {messages.map((message) =>
              message.role === 'assistant' ? (
                <AssistantMessage
                  key={message.id}
                  message={message}
                  feedback={feedback[message.messageId]}
                  copied={copiedId === message.id}
                  onCopy={handleCopy}
                  onFeedback={handleFeedback}
                  onReport={setReportMessageId}
                  user={user}
                />
              ) : (
                <div key={message.id} className="flex items-start justify-end gap-2.5 animate-fade-up">
                  <div className="chat-bubble break-words rounded-2xl rounded-tr-md bg-primary text-sm leading-relaxed text-on-primary shadow-soft sm:text-base">
                    <p className="whitespace-pre-line">{message.content}</p>
                  </div>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted">
                    <UserRound size={15} aria-hidden="true" />
                  </span>
                </div>
              ),
            )}

            {messages.length === 1 && (
              <div className="ml-0 rounded-xl border border-dashed border-[var(--color-border-strong)] bg-surface-2 p-[14px] sm:ml-10">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">{fr.assistant.examplesLabel}</p>
                <div className="mt-[8px] grid gap-[8px] sm:grid-cols-2">
                  {fr.assistant.examples.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => send(example)}
                      className="min-h-[44px] rounded-xl border border-line bg-surface px-[12px] py-[8px] text-left text-sm font-medium text-text-soft transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {typing && (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-gradient text-on-primary">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3">
                  <span className="text-sm text-muted">{fr.assistant.typing}</span>
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary"
                        style={{ animationDelay: `${dot * 160}ms` }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            )}

            {chatError && (
              <div className="rounded-xl border border-[var(--color-danger)] bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
                <p>{chatError}</p>
                {lastQuestion && (
                  <button type="button" onClick={retry} className="btn btn-secondary btn-sm mt-2">
                    <RotateCcw size={13} aria-hidden="true" /> {fr.assistant.retry}
                  </button>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="no-scrollbar flex gap-[8px] overflow-x-auto border-t border-line bg-surface px-[12px] py-[10px] sm:px-5">
            {fr.assistant.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => send(suggestion)}
                disabled={typing}
                className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border border-line bg-surface-2 px-[12px] py-1.5 text-sm font-medium text-text-soft transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary lg:min-h-0"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="chat-composer border-t border-line bg-surface px-[12px] pt-[12px] sm:px-5">
            <div className="flex items-end gap-[8px]">
              <label htmlFor="assistant-input" className="sr-only">{fr.assistant.inputLabel}</label>
              <textarea
                id="assistant-input"
                ref={inputRef}
                rows={1}
                maxLength={serverConfig.maxMessageChars || 800}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onFocus={(event) => {
                  window.setTimeout(() => event.target.scrollIntoView({ block: 'nearest' }), 150)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    send()
                  }
                }}
                placeholder={fr.assistant.inputPlaceholder}
                className="textarea max-h-40 min-h-[52px] resize-none !py-3.5 !text-base sm:!text-sm"
                aria-describedby="assistant-help"
                disabled={typing}
              />
              {typing ? (
                <button
                  type="button"
                  onClick={stop}
                  className="btn btn-secondary !h-[52px] !w-[52px] shrink-0 !rounded-2xl !p-0"
                  aria-label={fr.chatAgent.stop}
                  title={fr.chatAgent.stop}
                >
                  <CircleStop size={20} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => send()}
                  disabled={!input.trim()}
                  className="btn btn-primary !h-[52px] !w-[52px] shrink-0 !rounded-2xl !p-0"
                  aria-label={fr.assistant.send}
                >
                  <Send size={20} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-[8px] px-1 pb-1">
              <p id="assistant-help" className="min-w-0 text-xs text-muted">{fr.assistant.disclaimer}</p>
              <span className="shrink-0 text-xs text-muted tabular-nums">
                {input.length}/{serverConfig.maxMessageChars || 800}
              </span>
            </div>
          </div>
        </section>

        <aside className="grid gap-[16px] md:grid-cols-3">
          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <MessageCircle size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.assistant.contextTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.assistant.contextCopy}</p>
            <div className="mt-3 space-y-2 rounded-xl bg-surface-2 p-[12px] text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted">{fr.common.name}</span>
                <span className="font-semibold text-text">{profile?.firstName || fr.profile.guestShort}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted">{fr.common.level}</span>
                <span className="font-semibold text-text">{levelLabel || fr.common.allLevels}</span>
              </div>
              {(profile?.interests || []).length > 0 && (
                <div className="pt-1 text-xs text-text-soft">
                  {(profile.interests || []).slice(0, 3).join(' · ')}
                </div>
              )}
            </div>
            <Link to="/mon-parcours" className="btn btn-secondary btn-sm mt-3 w-full">
              {fr.privacy.modify}
            </Link>
          </section>

          <section className="card border-[var(--color-primary-muted)] bg-primary-soft p-[16px] sm:p-5">
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck size={16} className="shrink-0" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold sm:text-lg">{fr.assistant.privacyTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-text-soft">{fr.assistant.privacyServerCopy}</p>
          </section>

          <div className="space-y-[16px]">
            <DisclaimerBanner tone="warning">{fr.assistant.disclaimer}</DisclaimerBanner>
            <section className="card p-[16px] sm:p-5">
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.assistant.rulesTitle}</h2>
              <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
                {fr.assistant.rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-1.5">
                    <CheckCircle2 size={12} className="mt-1 shrink-0 text-success" aria-hidden="true" /> {rule}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      </div>

      <Modal
        open={Boolean(reportMessageId)}
        onClose={closeReportModal}
        title={fr.assistant.reportTitle}
        description={fr.assistant.reportCopy}
        size="md"
        footer={
          reportSent ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={closeReportModal}
            >
              {fr.common.close}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={closeReportModal}
                disabled={reportBusy}
              >
                {fr.common.cancel}
              </button>
              <button type="button" className="btn btn-primary" onClick={submitReport} disabled={reportBusy || !reportText.trim()}>
                {reportBusy ? fr.common.loading : fr.assistant.reportSubmit}
              </button>
            </>
          )
        }
      >
        {reportSent ? (
          <div className="py-5 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 size={24} aria-hidden="true" />
            </span>
            <p className="mt-3 text-base text-text-soft">{fr.assistant.reportThanks}</p>
          </div>
        ) : (
          <div>
            <label htmlFor="report-text" className="label">{fr.assistant.reportTitle}</label>
            <textarea
              id="report-text"
              rows={4}
              className="textarea"
              value={reportText}
              onChange={(event) => setReportText(event.target.value)}
              placeholder={fr.assistant.reportPlaceholder}
              disabled={reportBusy}
            />
            <p className="mt-2 text-xs text-muted sm:text-sm">{fr.assistant.reportCopy}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
