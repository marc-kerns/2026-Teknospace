/* Aide et support : actions rapides, FAQ accessible et messagerie vers l’équipe.
   MODIFIER ICI : les questions sont dans fr.help.faq. */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Compass,
  HeartHandshake,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import DisclaimerBanner from '../components/DisclaimerBanner'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { loadValue, saveValue } from '../lib/storage'
import {
  loadMySupportMessagesFromFirestore,
  submitSupportMessageToFirestore,
} from '../lib/firebase'

const QUICK_ICONS = [Compass, MessageCircle, HeartHandshake]

export default function Help() {
  const { addToast, firebaseUser, profile, verificationTick } = useApp()
  const [form, setForm] = useState({ subject: '', message: '' })
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sentMode, setSentMode] = useState('') // '' | 'cloud' | 'local'
  const [localMessages, setLocalMessages] = useState(() => {
    const saved = loadValue('help-messages', [])
    return Array.isArray(saved) ? saved : []
  })
  const [cloudMessages, setCloudMessages] = useState([])

  const canSendToTeam = Boolean(firebaseUser?.uid && firebaseUser?.emailVerified)

  const refreshCloudMessages = useCallback(async () => {
    if (!firebaseUser?.uid || !firebaseUser?.emailVerified) {
      setCloudMessages([])
      return
    }
    const items = await loadMySupportMessagesFromFirestore(firebaseUser)
    setCloudMessages(items)
  }, [firebaseUser])

  useEffect(() => {
    refreshCloudMessages()
  }, [refreshCloudMessages, verificationTick])

  const submit = async (event) => {
    event.preventDefault()
    const subject = form.subject.trim()
    const message = form.message.trim()
    if (!subject || !message) {
      setError(fr.help.formRequired)
      return
    }
    setError('')
    setSending(true)
    try {
      if (canSendToTeam) {
        const created = await submitSupportMessageToFirestore(firebaseUser, {
          subject,
          message,
          senderName: profile?.firstName || firebaseUser.displayName,
        })
        setCloudMessages((current) => [created, ...current])
        setForm({ subject: '', message: '' })
        setSentMode('cloud')
        addToast('Message envoyé à l’équipe TeknoSpace (Edupath AI).')
      } else {
        const next = [
          ...localMessages,
          { subject: subject.slice(0, 140), message: message.slice(0, 1500), createdAt: new Date().toISOString() },
        ].slice(-20)
        saveValue('help-messages', next)
        setLocalMessages(next)
        setForm({ subject: '', message: '' })
        setSentMode('local')
        addToast(fr.help.sent, 'info')
      }
    } catch (err) {
      setError(err?.message || 'Impossible d’envoyer ce message pour le moment.')
    } finally {
      setSending(false)
    }
  }

  const syncLocalDraftsToCloud = async () => {
    if (!canSendToTeam || localMessages.length === 0 || sending) return
    setSending(true)
    const createdList = []
    let remaining = [...localMessages]
    try {
      for (const item of localMessages) {
        if (!item?.subject || !item?.message) {
          remaining = remaining.filter((entry) => entry !== item)
          continue
        }
        const created = await submitSupportMessageToFirestore(firebaseUser, {
          subject: item.subject,
          message: item.message,
          senderName: profile?.firstName || firebaseUser.displayName,
        })
        createdList.push(created)
        remaining = remaining.filter((entry) => entry !== item)
      }
      saveValue('help-messages', remaining)
      setLocalMessages(remaining)
      if (createdList.length > 0) {
        setCloudMessages((current) => [...createdList.reverse(), ...current])
        addToast(`${createdList.length} message(s) local(aux) envoyé(s) à l’équipe.`)
      }
    } catch (err) {
      saveValue('help-messages', remaining)
      setLocalMessages(remaining)
      if (createdList.length > 0) {
        setCloudMessages((current) => [...createdList.reverse(), ...current])
        addToast(`${createdList.length} message(s) envoyé(s), mais un brouillon a échoué.`, 'warning')
      } else {
        addToast(err?.message || 'Envoi impossible pour le moment.', 'danger')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page-container py-6 md:py-9">
      <PageHeader
        eyebrow={fr.help.eyebrow}
        title={fr.help.title}
        copy={fr.help.copy}
        actions={
          <Link to="/chat" className="btn btn-primary w-full min-[420px]:w-auto">
            <MessageCircle size={16} aria-hidden="true" /> {fr.dashboard.helpCta}
          </Link>
        }
      />

      <div className="grid gap-[16px] md:grid-cols-3">
        {fr.help.quick.map((item, index) => {
          const Icon = QUICK_ICONS[index]
          return (
            <Link
              key={item.title}
              to={index === 0 ? '/explorer' : index === 1 ? '/chat' : '/filieres/guide/resume'}
              className="card card-hover flex items-start gap-[12px] p-[16px] sm:p-5"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${index === 0 ? 'bg-primary-soft text-primary' : index === 1 ? 'bg-accent-soft text-[var(--color-warning)]' : 'bg-success-soft text-success'}`}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-title text-base font-semibold text-text">{item.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">{item.cta} <ArrowRight size={11} aria-hidden="true" /></span>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="mt-6 grid gap-[20px] lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <div className="flex items-center gap-2">
            <span className="icon-box !h-9 !w-9 !rounded-xl"><CircleHelp size={17} aria-hidden="true" /></span>
            <h2 className="section-title">{fr.help.faqTitle}</h2>
          </div>
          <div className="mt-4 space-y-[10px]">
            {fr.help.faq.map((item, index) => (
              <details key={item.q} className="group card overflow-hidden" open={index === 0}>
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-[12px] px-[16px] py-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-5 sm:py-4">
                  <span className="font-title text-sm font-semibold leading-snug text-text sm:text-base">{item.q}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition-transform group-open:rotate-180">
                    <ChevronDown size={14} aria-hidden="true" />
                  </span>
                </summary>
                <div className="border-t border-line px-[16px] py-[14px] text-sm leading-relaxed text-muted sm:px-5 sm:py-4">{item.a}</div>
              </details>
            ))}
          </div>
        </section>

        <aside className="space-y-[16px]">
          <DisclaimerBanner tone="warning" icon={AlertTriangle}>
            <strong>{fr.help.humanTitle}</strong>
            <p className="mt-1.5">{fr.help.humanCopy}</p>
            <p className="mt-2 font-medium">{fr.help.emergency}</p>
          </DisclaimerBanner>

          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <HeartHandshake size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.help.counselorTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.help.counselorCopy}</p>
            <Link to="/filieres/guide/resume" className="btn btn-secondary btn-sm mt-3 w-full">{fr.help.counselorCta}</Link>
          </section>

          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <BookOpen size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.help.docsTitle}</h2>
            </div>
            <div className="mt-3 space-y-[8px]">
              {fr.help.docs.map((doc, index) => (
                <Link key={doc.title} to={index === 0 ? '/confidentialite' : '/avant-de-commencer'} className="flex items-start justify-between gap-[10px] rounded-xl bg-surface-2 p-[12px] transition-colors hover:bg-primary-soft">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text">{doc.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{doc.text}</p>
                  </div>
                  <ArrowRight size={13} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <Mail size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.help.contactTitle}</h2>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {canSendToTeam
                ? 'Ton compte est vérifié : ton message est transmis directement à l’équipe TeknoSpace (Edupath AI) et tu peux suivre son statut ici.'
                : 'Sans compte connecté et vérifié, le message reste enregistré localement sur cet appareil.'}
            </p>

            {!canSendToTeam && (
              <div className="mt-2.5 rounded-xl border border-line bg-surface-2 px-[12px] py-[10px] text-xs leading-relaxed text-muted">
                <Link to="/connexion" className="link-primary font-semibold">Connecte-toi (Google ou E-mail vérifié)</Link> pour transmettre ta demande à l’équipe.
              </div>
            )}

            {canSendToTeam && localMessages.length > 0 && (
              <div className="mt-2.5 flex flex-col items-start justify-between gap-[10px] rounded-xl border border-primary/30 bg-primary-soft px-[12px] py-[10px] text-xs text-text min-[420px]:flex-row min-[420px]:items-center">
                <span>{localMessages.length} brouillon(s) local(aux) prêt(s) à être envoyé(s).</span>
                <button type="button" onClick={syncLocalDraftsToCloud} disabled={sending} className="btn btn-primary btn-sm w-full min-[420px]:w-auto">
                  Envoyer maintenant
                </button>
              </div>
            )}

            {sentMode ? (
              <div className="mt-4 rounded-xl bg-success-soft p-[16px] text-center">
                <CheckCircle2 size={24} className="mx-auto text-success" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-success">
                  {sentMode === 'cloud' ? 'Message transmis à l’équipe TeknoSpace (Edupath AI) !' : fr.help.sent}
                </p>
                <button type="button" onClick={() => setSentMode('')} className="btn btn-ghost btn-sm mt-2">
                  Écrire un autre message
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-3 space-y-[10px]" noValidate>
                <div>
                  <label htmlFor="help-subject" className="label">{fr.help.subject} *</label>
                  <input
                    id="help-subject"
                    className="input"
                    value={form.subject}
                    onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))}
                    placeholder={fr.help.subject}
                    maxLength={140}
                  />
                </div>
                <div>
                  <label htmlFor="help-message" className="label">{fr.help.message} *</label>
                  <textarea
                    id="help-message"
                    rows={3}
                    className="textarea"
                    value={form.message}
                    onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                    placeholder={fr.help.message}
                    maxLength={1500}
                  />
                </div>
                {error && <p className="alert alert-danger" role="alert">{error}</p>}
                <button type="submit" disabled={sending} className="btn btn-secondary btn-sm w-full">
                  <Send size={14} aria-hidden="true" /> {sending ? 'Envoi…' : fr.help.send}
                </button>
              </form>
            )}

            {(cloudMessages.length > 0 || localMessages.length > 0) && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Tes messages récents</p>
                <div className="mt-2 space-y-[8px]">
                  {cloudMessages.slice(0, 4).map((item) => (
                    <div key={item.id || item.createdAt} className="rounded-xl border border-line bg-surface-2 p-[10px] text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-[6px]">
                        <span className="min-w-0 break-words font-semibold text-text">{item.subject}</span>
                        <span className={`chip !py-0.5 !text-[11px] ${item.status === 'resolved' ? 'text-success' : 'text-primary'}`}>
                          {item.status === 'resolved' ? 'Traité' : 'Envoyé'}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-muted">{item.message}</p>
                      {item.adminNote && (
                        <p className="mt-1.5 break-words rounded-lg bg-surface p-[8px] text-text-soft">
                          <strong>Réponse :</strong> {item.adminNote}
                        </p>
                      )}
                    </div>
                  ))}
                  {localMessages.slice(-2).reverse().map((item, idx) => (
                    <div key={`local-${idx}-${item.createdAt}`} className="rounded-xl border border-dashed border-line bg-surface p-[10px] text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-[6px]">
                        <span className="min-w-0 break-words font-semibold text-text">{item.subject}</span>
                        <span className="chip !py-0.5 !text-[11px]">Local</span>
                      </div>
                      <p className="mt-1 break-words text-muted">{item.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
              <ShieldCheck size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
              {canSendToTeam ? 'Enregistré sur ton compte pour le suivi avec l’équipe.' : fr.help.contactCopy}
            </p>
          </section>

          <div className="flex items-start gap-2 rounded-xl border border-line bg-surface p-[12px] text-xs leading-relaxed text-muted">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
            {fr.help.emergency}
          </div>
        </aside>
      </div>
    </div>
  )
}
