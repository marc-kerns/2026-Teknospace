import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Columns3,
  Compass,
  GraduationCap,
  GitCompareArrows,
  Layers,
  Plus,
  Sparkles,
  UserRound,
  Wrench,
  X,
} from 'lucide-react'
import Badge from '../components/Badge'
import CollapsibleSection from '../components/CollapsibleSection'
import DisclaimerBanner from '../components/DisclaimerBanner'
import EmptyState from '../components/EmptyState'
import ExpandableItems from '../components/ExpandableItems'
import ExpandableText from '../components/ExpandableText'
import FilieresSubnav from '../components/FilieresSubnav'
import PageHeader from '../components/PageHeader'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { seriesStatusLabel, seriesStyle, seriesTypeLabel } from '../lib/display'

const ROWS = [
  { key: 'type', label: fr.filieres.comparator.rows.type, icon: Layers, get: (item) => `${seriesTypeLabel(item)} · ${seriesStatusLabel(item)}` },
  { key: 'signification', label: fr.filieres.comparator.rows.signification, icon: BookOpen, get: (item) => item.signification || item.description },
  { key: 'dominantes', label: fr.filieres.comparator.rows.dominantes, icon: GraduationCap, get: (item) => item.matieres_dominantes },
  { key: 'competences', label: fr.filieres.comparator.rows.competences, icon: Sparkles, get: (item) => item.competences },
  { key: 'debouches', label: fr.filieres.comparator.rows.debouches, icon: Compass, get: (item) => item.debouches },
  { key: 'profil', label: fr.filieres.comparator.rows.profil, icon: UserRound, get: (item) => item.profil },
  { key: 'vigilance', label: fr.filieres.comparator.rows.vigilance, icon: AlertTriangle, get: (item) => item.vigilance },
]

const IMPORTANT_ROWS = new Set(['debouches', 'profil'])
const DIFFERENCE_ROWS = new Set(['dominantes', 'competences', 'debouches', 'profil'])

function normalizeValue(value) {
  return String(value ?? '').trim().toLocaleLowerCase('fr')
}

function comparableValue(value) {
  return Array.isArray(value)
    ? value.map(normalizeValue).sort().join('|')
    : normalizeValue(value)
}

function joinFrenchList(values) {
  if (values.length < 2) return values[0] || ''
  if (values.length === 2) return `${values[0]} et ${values[1]}`
  return `${values.slice(0, -1).join(', ')} et ${values[values.length - 1]}`
}

function sharedValuesFor(row, items) {
  const counts = new Map()
  items.forEach((item) => {
    const value = row.get(item)
    if (!Array.isArray(value)) return
    new Set(value.map(normalizeValue)).forEach((entry) => {
      counts.set(entry, (counts.get(entry) || 0) + 1)
    })
  })
  return new Set([...counts].filter(([, count]) => count > 1).map(([entry]) => entry))
}

function Value({ value, sharedValues = new Set(), item }) {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className="text-sm text-muted">{fr.filieres.comparator.noData}</p>
    }

    return (
      <ExpandableItems
        items={value}
        className="flex flex-wrap gap-2"
        renderItem={(entry) => {
          const shared = sharedValues.has(normalizeValue(entry))
          return (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium leading-snug ${
                shared ? 'border-line bg-surface-2 text-text-soft' : 'border-transparent'
              }`}
              style={shared ? undefined : { backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}
              title={shared ? fr.filieres.comparator.sharedLabel : undefined}
              aria-label={shared ? `${entry} — ${fr.filieres.comparator.sharedLabel}` : undefined}
            >
              {shared && <Check size={13} aria-hidden="true" />}
              {entry}
              {shared && <span className="text-[11px] font-medium">{fr.filieres.comparator.sharedLabel}</span>}
            </span>
          )
        }}
      />
    )
  }

  if (!value) return <p className="text-sm text-muted">{fr.filieres.comparator.noData}</p>
  if (item) {
    return <ExpandableText text={value} className="text-sm leading-relaxed text-text-soft" />
  }
  return <p className="text-sm leading-relaxed text-text-soft">{value}</p>
}

function SummaryCard({ item, sharedValues }) {
  const Icon = item.type === 'technologique' ? Wrench : BookOpen
  const keywords = (item.matieres_dominantes || []).slice(0, 3)

  return (
    <article
      className="card w-[min(86vw,340px)] shrink-0 snap-start overflow-hidden border-l-4 p-[16px] sm:p-5 lg:w-auto"
      style={{ ...seriesStyle(item), borderLeftColor: 'var(--series-color)' }}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}>
          <Icon size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-title text-sm font-bold" style={{ color: 'var(--series-color)' }}>{item.sigle}</p>
          <h3 className="font-title text-base font-semibold leading-snug text-text sm:text-lg">{item.nom}</h3>
        </div>
      </div>
      <ExpandableText
        text={item.phrase || item.signification || item.description}
        className="mt-3 text-sm font-medium leading-relaxed text-text"
        threshold={80}
      />
      {keywords.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{fr.filieres.comparator.rows.dominantes}</p>
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((keyword) => (
              <span
                key={keyword}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  sharedValues.has(normalizeValue(keyword)) ? 'border border-line bg-surface-2 text-text-soft' : ''
                }`}
                style={sharedValues.has(normalizeValue(keyword)) ? undefined : { backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}
                aria-label={sharedValues.has(normalizeValue(keyword)) ? `${keyword} — ${fr.filieres.comparator.sharedLabel}` : undefined}
                title={sharedValues.has(normalizeValue(keyword)) ? fr.filieres.comparator.sharedLabel : undefined}
              >
                {sharedValues.has(normalizeValue(keyword)) && <Check size={13} aria-hidden="true" />}
                {keyword}
                {sharedValues.has(normalizeValue(keyword)) && <span className="text-[11px]">{fr.filieres.comparator.sharedLabel}</span>}
              </span>
            ))}
          </div>
        </div>
      )}
      <Link to={`/filieres/series/${item.id}`} className="mt-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold" style={{ color: 'var(--series-color)' }}>
        {fr.filieres.comparator.openFiche} <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </article>
  )
}

function SeriesColumnHeading({ item }) {
  return (
    <div className="rounded-xl border-l-4 bg-surface p-[12px] shadow-soft" style={{ ...seriesStyle(item), borderLeftColor: 'var(--series-color)' }}>
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl font-title text-sm font-bold" style={{ backgroundColor: 'var(--series-soft)', color: 'var(--series-color)' }}>
          {item.sigle}
        </span>
        <button
          type="button"
          onClick={item.onRemove}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          aria-label={`${fr.filieres.comparator.clear} ${item.sigle}`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 font-title text-base font-semibold leading-snug text-text">{item.nom}</p>
      <p className="mt-1 text-xs text-muted">{seriesStatusLabel(item)}</p>
      <Link to={`/filieres/series/${item.id}`} className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold" style={{ color: 'var(--series-color)' }}>
        {fr.filieres.comparator.openFiche} <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}

function ComparisonActions() {
  return (
    <section className="mt-6 rounded-card border border-primary-muted bg-primary-soft p-[16px] md:p-5">
      <p className="mb-3 text-sm leading-relaxed text-text-soft">{fr.filieres.comparator.fixedNote}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link to="/evaluation" className="btn btn-primary !min-h-[44px] !whitespace-normal text-left">
          {fr.filieres.comparator.tryQuestions}
        </Link>
        <Link to="/filieres/choisir" className="btn btn-secondary !min-h-[44px] !whitespace-normal">
          {fr.filieres.comparator.anotherSeries}
        </Link>
        <Link to="/edumaps" className="btn btn-secondary !min-h-[44px] !whitespace-normal">
          {fr.filieres.comparator.schools}
        </Link>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted sm:text-sm">{fr.filieres.banner}</p>
    </section>
  )
}

export default function FiliereComparator() {
  const { series, comparedSeriesIds, toggleComparedSeries, setComparedSeriesSelection, addToast, profile } = useApp()
  const comparable = series.filter((item) => item.type === 'generale' || item.type === 'technologique')
  const selected = comparedSeriesIds
    .map((id) => comparable.find((item) => item.id === id))
    .filter(Boolean)
  const general = comparable.filter((item) => item.type === 'generale')
  const tech = comparable.filter((item) => item.type === 'technologique')
  const selectedKey = selected.map((item) => item.id).join('|')
  const [activeMobileId, setActiveMobileId] = useState(selected[0]?.id || '')
  const [openRows, setOpenRows] = useState({ debouches: true, profil: true })
  const activeMobileItem = selected.find((item) => item.id === activeMobileId) || selected[0]

  useEffect(() => {
    if (!selected.some((item) => item.id === activeMobileId)) {
      setActiveMobileId(selected[0]?.id || '')
    }
  }, [selectedKey, activeMobileId])

  const addSeries = (item) => {
    const allowed = toggleComparedSeries(item.id)
    if (!allowed) addToast(fr.filieres.comparator.max, 'info')
  }

  const toggleRow = (key) => {
    setOpenRows((current) => ({ ...current, [key]: !(current[key] ?? IMPORTANT_ROWS.has(key)) }))
  }

  const sharedByRow = Object.fromEntries(ROWS.map((row) => [row.key, sharedValuesFor(row, selected)]))
  const differenceLabels = ROWS
    .filter((row) => DIFFERENCE_ROWS.has(row.key))
    .filter((row) => new Set(selected.map((item) => comparableValue(row.get(item)))).size > 1)
    .map((row) => fr.filieres.comparator.differenceFields[row.key])
  const differenceSentence = differenceLabels.length > 0
    ? `${fr.filieres.comparator.differenceLabel} ${joinFrenchList(differenceLabels)}.`
    : fr.filieres.comparator.differenceNoData

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.filieres.comparator.eyebrow}
        title={fr.filieres.comparator.title}
        copy={fr.filieres.comparator.copy}
        actions={
          <>
            <Badge tone="primary"><GitCompareArrows size={14} aria-hidden="true" /> {selected.length}/3</Badge>
            {selected.length > 0 && (
              <button type="button" onClick={() => setComparedSeriesSelection([])} className="btn btn-ghost !min-h-[44px]">
                <X size={16} aria-hidden="true" /> {fr.filieres.comparator.clear}
              </button>
            )}
          </>
        }
      />
      <FilieresSubnav />
      <DisclaimerBanner tone="warning" className="mb-4">{fr.filieres.banner}</DisclaimerBanner>

      {profile?.situation && profile.situation !== 'ns3' && profile.situation !== 'ns4' && (
        <div className="mb-4 rounded-card border border-primary-muted bg-primary-soft p-4">
          <p className="font-title text-sm font-semibold text-text">
            {fr.profile.situations.find((s) => s.id === profile.situation)?.label || ''}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-text-soft">
            Pour comparer des établissements, formations ou domaines correspondant à ta situation, utilise la carte EduMaps (comparaison d'établissements) ou le conseiller IA. Le comparateur ci-dessous concerne les quatre filières du secondaire.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/edumaps" className="btn btn-primary btn-sm">Comparer sur EduMaps</Link>
            <Link to="/chat" className="btn btn-secondary btn-sm">Demander au conseiller</Link>
          </div>
        </div>
      )}

      <section className="card p-[16px] md:p-5" aria-labelledby="series-select-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="series-select-title" className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.comparator.addTitle}</h2>
            <p className="mt-1 text-sm text-muted">{fr.filieres.comparator.addHint}</p>
          </div>
          {selected.length >= 3 && <Badge tone="accent">{fr.filieres.comparator.max}</Badge>}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {[general, tech].map((group, groupIndex) => (
            <div key={groupIndex}>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                {groupIndex === 0 ? fr.filieres.chooser.generalLabel : fr.filieres.chooser.techLabel}
              </p>
              <div className="flex flex-wrap gap-[8px]">
                {group.map((item) => {
                  const active = comparedSeriesIds.includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addSeries(item)}
                      disabled={!active && comparedSeriesIds.length >= 3}
                      aria-pressed={active}
                      className={`chip min-h-[44px] !px-[14px] !text-sm ${active ? 'chip-active' : 'hover:border-primary-muted'}`}
                    >
                      {active ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
                      {item.sigle}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {selected.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={Columns3}
            title={fr.filieres.comparator.emptyTitle}
            copy={fr.filieres.comparator.emptyCopy}
            action={<Link to="/filieres/choisir" className="btn btn-primary">{fr.filieres.comparator.emptyCta}</Link>}
          />
        </div>
      ) : (
        <section className="mt-6" aria-labelledby="brief-title">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <h2 id="brief-title" className="font-title text-xl font-bold text-text">{fr.filieres.comparator.summaryTitle}</h2>
          </div>
          <div className="no-scrollbar -mx-[16px] flex snap-x gap-[12px] overflow-x-auto px-[16px] pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
            {selected.map((item) => <SummaryCard key={item.id} item={item} sharedValues={sharedByRow.dominantes} />)}
          </div>

          <section className="mt-4 rounded-card border border-line bg-surface p-[16px] md:p-5" aria-labelledby="difference-title">
            <h2 id="difference-title" className="font-title text-lg font-semibold text-text sm:text-xl">{fr.filieres.comparator.differenceTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-soft">
              {selected.length < 2 ? fr.filieres.comparator.addSecondSeries : differenceSentence}
            </p>
          </section>

          <div className="mt-6 hidden lg:block">
            <div
              className="sticky top-[var(--topbar-height)] z-30 grid gap-[8px] rounded-card border border-line bg-surface/95 p-[8px] shadow-soft backdrop-blur"
              style={{ gridTemplateColumns: `minmax(140px, 0.65fr) repeat(${selected.length}, minmax(0, 1fr))` }}
            >
              <div className="flex items-center px-3 font-title text-sm font-semibold text-muted">{fr.filieres.comparator.sectionTabsLabel}</div>
              {selected.map((item) => (
                <SeriesColumnHeading key={item.id} item={{ ...item, onRemove: () => toggleComparedSeries(item.id) }} />
              ))}
            </div>
            <div className="mt-3 space-y-3">
              {ROWS.map((row) => {
                const Icon = row.icon
                const open = openRows[row.key] ?? IMPORTANT_ROWS.has(row.key)
                return (
                  <CollapsibleSection
                    key={row.key}
                    id={`comparison-desktop-${row.key}`}
                    title={row.label}
                    icon={<Icon size={17} aria-hidden="true" />}
                    open={open}
                    onToggle={() => toggleRow(row.key)}
                  >
                    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${selected.length}, minmax(0, 1fr))` }}>
                      {selected.map((item) => (
                        <div key={item.id} className="rounded-xl border-l-2 bg-surface p-[14px]" style={{ ...seriesStyle(item), borderLeftColor: 'var(--series-color)' }}>
                          <Value value={row.get(item)} item={item} sharedValues={sharedByRow[row.key]} />
                        </div>
                      ))}
                    </div>
                  </CollapsibleSection>
                )
              })}
            </div>
          </div>

          <div className="mt-6 lg:hidden">
            <div className="tabs-scroll -mx-[16px] flex gap-[8px] px-[16px] pb-2 sm:mx-0 sm:px-0" role="tablist" aria-label={fr.filieres.comparator.seriesTabsLabel}>
              {selected.map((item) => (
                <button
                  key={item.id}
                  id={`comparison-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeMobileItem?.id === item.id}
                  aria-controls="comparison-mobile-panel"
                  onClick={() => setActiveMobileId(item.id)}
                  className="chip min-h-[44px] shrink-0 !px-[16px] !text-sm"
                  style={{
                    ...seriesStyle(item),
                    borderColor: 'var(--series-color)',
                    backgroundColor: activeMobileItem?.id === item.id ? 'var(--series-soft)' : 'var(--color-surface)',
                    color: 'var(--series-color)',
                  }}
                >
                  {item.sigle}
                </button>
              ))}
            </div>
            {activeMobileItem && (
              <div id="comparison-mobile-panel" role="tabpanel" aria-labelledby={`comparison-tab-${activeMobileItem.id}`}>
                <div className="sticky top-[var(--topbar-height)] z-20 mt-2 rounded-card border-l-4 bg-surface p-[14px] shadow-soft sm:p-[16px]" style={{ ...seriesStyle(activeMobileItem), borderLeftColor: 'var(--series-color)' }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-title text-sm font-bold" style={{ color: 'var(--series-color)' }}>{activeMobileItem.sigle}</p>
                      <p className="font-title text-base font-semibold text-text">{activeMobileItem.nom}</p>
                      <p className="mt-0.5 text-xs text-muted">{seriesTypeLabel(activeMobileItem)} · {seriesStatusLabel(activeMobileItem)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleComparedSeries(activeMobileItem.id)}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-danger"
                      aria-label={`${fr.filieres.comparator.clear} ${activeMobileItem.sigle}`}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <Link to={`/filieres/series/${activeMobileItem.id}`} className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold" style={{ color: 'var(--series-color)' }}>
                    {fr.filieres.comparator.openFiche} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-3 space-y-3">
                  {ROWS.map((row) => {
                    const Icon = row.icon
                    const open = openRows[row.key] ?? IMPORTANT_ROWS.has(row.key)
                    return (
                      <CollapsibleSection
                        key={row.key}
                        id={`comparison-mobile-${row.key}`}
                        title={row.label}
                        icon={<Icon size={17} aria-hidden="true" />}
                        open={open}
                        onToggle={() => toggleRow(row.key)}
                      >
                        <div className="rounded-xl border-l-2 bg-surface p-[14px]" style={{ ...seriesStyle(activeMobileItem), borderLeftColor: 'var(--series-color)' }}>
                          <Value value={row.get(activeMobileItem)} item={activeMobileItem} sharedValues={sharedByRow[row.key]} />
                        </div>
                      </CollapsibleSection>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <ComparisonActions />
    </div>
  )
}
