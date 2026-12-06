/* Écran « Avant de commencer » : cadre d’utilisation et transparence.
   MODIFIER ICI : les textes se trouvent dans fr.beforeStart. */
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  HeartHandshake,
  LockKeyhole,
  MessageCircleQuestion,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import { fr } from '../i18n/fr'

const CARD_ICONS = [UserCheck, Sparkles, HeartHandshake]
const DATA_ICONS = [UserCheck, Database, Sparkles, Eye]

export default function BeforeStart() {
  return (
    <div className="page-container py-6 md:py-10">
      <PageHeader
        eyebrow={fr.beforeStart.eyebrow}
        title={fr.beforeStart.title}
        copy={fr.beforeStart.copy}
        actions={
          <>
            <Link to="/bienvenue" className="btn btn-primary w-full min-[420px]:w-auto">
              {fr.beforeStart.cta} <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/explorer" className="btn btn-secondary w-full min-[420px]:w-auto">
              {fr.beforeStart.ctaGuest}
            </Link>
          </>
        }
      />

      <div className="grid gap-[16px] md:grid-cols-3">
        {fr.beforeStart.cards.map((card, index) => {
          const Icon = CARD_ICONS[index]
          return (
            <article key={card.title} className="card relative overflow-hidden p-[16px] sm:p-5 animate-fade-up" style={{ animationDelay: `${index * 80}ms` }}>
              <div className={`absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-8 rounded-full ${index === 0 ? 'bg-primary-soft' : index === 1 ? 'bg-accent-soft' : 'bg-success-soft'}`} aria-hidden="true" />
              <span className={`relative icon-box ${index === 1 ? '!bg-accent-soft !text-[var(--color-warning)]' : index === 2 ? '!bg-success-soft !text-success' : ''}`}>
                <Icon size={21} aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-title text-base font-semibold leading-snug text-text sm:text-lg">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{card.text}</p>
            </article>
          )
        })}
      </div>

      <div className="mt-[24px] grid gap-[20px] sm:mt-8 md:gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-[16px] sm:p-5 md:p-7">
          <div className="flex items-start gap-2.5 sm:items-center">
            <span className="icon-box !h-10 !w-10">
              <LockKeyhole size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.beforeStart.dataTitle}</h2>
              <p className="text-sm text-muted">{fr.privacy.localCopy}</p>
            </div>
          </div>
          <div className="mt-5 divide-y divide-line">
            {fr.beforeStart.data.map((item, index) => {
              const Icon = DATA_ICONS[index]
              return (
                <div key={item.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text">{item.label}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.why}</p>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-sm text-success">
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" /> {fr.profile.notStored}
          </p>
        </section>

        <div className="space-y-[16px]">
          <section className="card overflow-hidden">
            <div className="bg-primary-soft px-[16px] py-[14px] sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <MessageCircleQuestion size={18} className="shrink-0 text-primary" aria-hidden="true" />
                <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.beforeStart.notTitle}</h2>
              </div>
            </div>
            <div className="p-[16px] sm:p-5">
              <p className="text-sm leading-relaxed text-muted">{fr.beforeStart.notText}</p>
              <Badge tone="success" icon="verified" className="mt-4">
                {fr.home.heroCard.footnote}
              </Badge>
            </div>
          </section>

          <DisclaimerBanner tone="warning">
            <strong>{fr.filieres.overview.disclaimerTitle} :</strong> {fr.filieres.banner}
          </DisclaimerBanner>

          <div className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck size={18} className="shrink-0" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold sm:text-lg">{fr.privacy.controlTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.privacy.controlCopy}</p>
            <div className="mt-3 flex flex-wrap gap-[8px]">
              <Link to="/profil" className="btn btn-secondary btn-sm w-full min-[400px]:w-auto">{fr.privacy.modify}</Link>
              <Link to="/confidentialite" className="btn btn-ghost btn-sm w-full min-[400px]:w-auto">{fr.beforeStart.privacyCta}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
