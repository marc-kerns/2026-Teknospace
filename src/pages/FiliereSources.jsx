/* Liste des sources du module Filières, avec date de consultation.
   MODIFIER ICI : les liens viennent de filieres.sources. */
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, FileText, Info, ShieldCheck } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import FilieresSubnav from '../components/FilieresSubnav'
import Badge from '../components/Badge'
import DisclaimerBanner from '../components/DisclaimerBanner'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { toDateLabel } from '../lib/search'
import { safeHttpUrl } from '../lib/url'

export default function FiliereSources() {
  const { filieresData } = useApp()
  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.sources.eyebrow}
        title={fr.filieres.sources.title}
        copy={fr.filieres.sources.copy}
        actions={<Badge tone="success" icon="verified">{fr.filieres.statusVerified}</Badge>}
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-5">{fr.filieres.banner}</DisclaimerBanner>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          {filieresData.sources.map((source, index) => (
            <article key={`${source.titre}-${index}`} className="card flex items-start gap-3 p-[16px] md:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <FileText size={17} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-title text-base font-semibold text-text sm:text-lg">{source.titre}</h2>
                  <Badge tone={source.url ? 'primary' : 'neutral'}>{source.type}</Badge>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{source.note}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span className="flex items-center gap-1"><ShieldCheck size={11} className="text-success" aria-hidden="true" /> {fr.filieres.sources.consulted}</span>
                  <span>{toDateLabel(source.consultedAt)}</span>
                </div>
                {safeHttpUrl(source.url) && (
                  <a href={safeHttpUrl(source.url)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    {fr.filieres.sources.open} <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        <aside className="space-y-4">
          <section className="card p-[16px] sm:p-5">
            <div className="flex items-center gap-2">
              <Info size={16} className="text-info" aria-hidden="true" />
              <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.sources.howTitle}</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{fr.filieres.sources.note}</p>
            <div className="mt-3 rounded-lg bg-warning-soft p-[12px] text-xs leading-relaxed text-[var(--color-warning)]">
              {fr.filieres.sources.howCopy}
            </div>
          </section>

          <section className="card p-[16px] sm:p-5">
            <h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.filieres.sources.noCounselorTitle}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {fr.filieres.sources.noCounselorCopy}
            </p>
            <Link to="/filieres/guide/resume" className="btn btn-secondary btn-sm !min-h-[44px] mt-3 w-full">{fr.filieres.guide.summaryCta}</Link>
          </section>

          <Link to="/explorer" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-primary">
            <ArrowLeft size={13} aria-hidden="true" /> {fr.filieres.sources.back}
          </Link>
        </aside>
      </div>
    </div>
  )
}
