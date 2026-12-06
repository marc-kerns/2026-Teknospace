import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpDown,
  Bike,
  Bookmark,
  Car,
  CheckCircle2,
  Compass,
  Crosshair,
  Footprints,
  GitCompare,
  HelpCircle,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Share2,
  Sliders,
  X,
} from 'lucide-react'
import { CATEGORY_MAP, EDUMAPS_CATEGORIES, VERIFICATION_STATUS } from '../../data/edumaps/categories'
import { HAITI_CITIES, HAITI_DEPARTMENTS } from '../../data/edumaps/departments'
import { TRAVEL_MODES, formatDistance, formatDuration, haversineKm } from '../../lib/edumaps/routing'
import Select from '../ui/Select'

function VerificationTag({ status }) {
  const info = VERIFICATION_STATUS[status] || VERIFICATION_STATUS.to_verify
  const Icon = status === 'confirmed' ? CheckCircle2 : status === 'partial' ? HelpCircle : AlertTriangle
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-semibold ${info.badgeClass}`}>
      <Icon size={11} aria-hidden="true" />
      {info.label}
    </span>
  )
}

function ModeIcon({ mode }) {
  if (mode === 'foot') return <Footprints size={15} aria-hidden="true" />
  if (mode === 'bike') return <Bike size={15} aria-hidden="true" />
  if (mode === 'moto') return <Compass size={15} aria-hidden="true" />
  return <Car size={15} aria-hidden="true" />
}

export default function EduMapsSidebar({
  activeTab,
  onTabChange,
  onClose,
  allEstablishments,
  filteredEstablishments,
  selectedCategories,
  onToggleCategory,
  onClearCategories,
  selectedDepartment,
  onSelectDepartment,
  verificationFilter,
  onVerificationFilterChange,
  selectedEstablishment,
  onSelectEstablishment,
  favorites,
  onToggleFavorite,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  userLocation,
  locatingUser,
  onLoadOsmSchools,
  loadingOsm,
  osmLoadedCount,
  // Directions props
  travelMode,
  onTravelModeChange,
  originLabel,
  originCoords,
  onUseMyLocationOrigin,
  onSelectOriginCoords,
  onStartPickOriginOnMap,
  pickingOriginOnMap,
  destinationEst,
  onSelectDestinationEst,
  onSwapEndpoints,
  distanceUnit,
  onDistanceUnitChange,
  avoidMotorways,
  onAvoidMotorwaysChange,
  avoidFerries,
  onAvoidFerriesChange,
  routes,
  activeRouteIndex,
  onSelectRouteIndex,
  routingLoading,
  routingError,
  onRecalculateRoute,
  onStartNavigation,
  onShareRoute,
  onFocusStep,
}) {
  const [showRouteOptions, setShowRouteOptions] = useState(false)
  const [visibleLimit, setVisibleLimit] = useState(24)

  useEffect(() => {
    setVisibleLimit(24)
  }, [filteredEstablishments])

  const categoryCounts = useMemo(
    () =>
      allEstablishments.reduce((acc, item) => {
        const cats = item.categories?.length ? item.categories : [item.category]
        for (const c of cats) acc[c] = (acc[c] || 0) + 1
        return acc
      }, {}),
    [allEstablishments],
  )

  const favoriteSchools = useMemo(
    () => allEstablishments.filter((e) => favorites.includes(e.id)),
    [allEstablishments, favorites],
  )
  const compareSchools = useMemo(
    () => allEstablishments.filter((e) => compareIds.includes(e.id)),
    [allEstablishments, compareIds],
  )
  const destinationOptions = useMemo(
    () => allEstablishments.map((item) => ({ value: item.id, label: `${item.name} — ${item.commune}` })),
    [allEstablishments],
  )
  const visibleEstablishments = useMemo(
    () => filteredEstablishments.slice(0, visibleLimit),
    [filteredEstablishments, visibleLimit],
  )
  const activeRoute = routes[activeRouteIndex] || null
  const hasValidOrigin =
    Array.isArray(originCoords) &&
    originCoords.length >= 2 &&
    Number.isFinite(Number(originCoords[0])) &&
    Number.isFinite(Number(originCoords[1]))
  const originCoordKey = hasValidOrigin
    ? `${Number(originCoords[0]).toFixed(4)},${Number(originCoords[1]).toFixed(4)}`
    : ''

  return (
    <aside
      className="flex h-full w-full flex-col overflow-hidden bg-surface text-text"
      aria-label="Panneau latéral EduMaps"
    >
      {/* En-tête & Onglets */}
      <div className="flex items-center justify-between gap-[8px] border-b border-line px-[12px] py-[10px]">
        <div role="tablist" aria-label="Onglets EduMaps" className="flex min-w-0 flex-1 items-center gap-[4px] rounded-lg bg-surface-2 p-[4px]">
          {[
            { id: 'explore', label: 'Explorer' },
            { id: 'directions', label: 'Itinéraire' },
            { id: 'saved', label: `Favoris (${favorites.length})` },
          ].map((tab) => {
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTabChange(tab.id)}
                className={`min-h-[40px] lg:min-h-[32px] min-w-0 flex-1 truncate rounded-md px-[6px] py-[6px] text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  selected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-text-soft hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 lg:h-8 lg:w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"
          aria-label="Réduire le panneau"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* === TAB 1 : EXPLORER & FILTRES === */}
      {activeTab === 'explore' && (
        <div className="scrollbar-thin flex-1 overflow-y-auto p-[14px] space-y-4">
          {/* Département */}
          <div>
            <label htmlFor="edumaps-dept" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
              Département d’Haïti
            </label>
            <Select
              id="edumaps-dept"
              value={selectedDepartment}
              onChange={onSelectDepartment}
              options={[
                { value: 'all', label: 'Tout Haïti (10 départements)' },
                ...HAITI_DEPARTMENTS.map((dept) => ({ value: dept.id, label: `${dept.name} — ${dept.capital}` })),
              ]}
              buttonClassName="!py-2 text-xs"
            />
          </div>

          {/* Statut de vérification */}
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">Fiabilité des fiches</p>
            <div className="grid grid-cols-3 gap-[4px] rounded-lg bg-surface-2 p-[4px]">
              {[
                { id: 'all', label: 'Tous' },
                { id: 'confirmed', label: 'Confirmés' },
                { id: 'partial_verify', label: 'À confirmer' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onVerificationFilterChange(opt.id)}
                  aria-pressed={verificationFilter === opt.id}
                  className={`min-h-[38px] lg:min-h-[30px] rounded-md px-[6px] py-[6px] text-xs font-semibold transition-colors truncate ${
                    verificationFilter === opt.id
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-muted hover:text-text'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Catégories post-secondaires (3 catégories) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Catégories de formation</p>
              {selectedCategories.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCategories}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Tout afficher
                </button>
              )}
            </div>
            <div className="space-y-1">
              {EDUMAPS_CATEGORIES.map((cat) => {
                const checked = selectedCategories.includes(cat.id)
                const count = categoryCounts[cat.id] || 0
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onToggleCategory(cat.id)}
                    aria-pressed={checked}
                    className={`flex min-h-[42px] lg:min-h-[36px] w-full items-center justify-between rounded-lg border px-[10px] py-[8px] text-left text-xs transition-colors sm:text-sm ${
                      checked
                        ? 'border-primary bg-primary-soft text-text'
                        : 'border-line bg-surface hover:bg-surface-2 text-text-soft'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{cat.label}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-xs text-muted tabular-nums">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Découverte OpenStreetMap en direct */}
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <p className="text-sm font-semibold text-text">Couverture OpenStreetMap en direct</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Charge les écoles et campus cartographiés sur OpenStreetMap dans la zone affichée (étiquetés « À vérifier »).
            </p>
            <button
              type="button"
              onClick={onLoadOsmSchools}
              disabled={loadingOsm}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-surface px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
            >
              {loadingOsm ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
              {loadingOsm ? 'Chargement OpenStreetMap…' : 'Charger les écoles OSM ici'}
            </button>
            {osmLoadedCount > 0 && (
              <p className="mt-1.5 text-xs text-muted tabular-nums">
                {osmLoadedCount} établissement(s) OSM ajoutés à la carte (à vérifier).
              </p>
            )}
          </div>

          {/* Liste des résultats */}
          <div className="border-t border-line pt-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-text tabular-nums">
                {filteredEstablishments.length} établissement{filteredEstablishments.length > 1 ? 's' : ''}
              </p>
              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-on-accent hover:bg-accent-strong"
                >
                  <GitCompare size={12} aria-hidden="true" /> Comparer ({compareIds.length})
                </button>
              )}
            </div>

            {filteredEstablishments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                Aucun établissement ne correspond à ces filtres.
              </p>
            ) : (
              <div className="space-y-2">
                {visibleEstablishments.map((item) => {
                  const cat = CATEGORY_MAP[item.category]
                  const isSelected = selectedEstablishment?.id === item.id
                  const isFav = favorites.includes(item.id)
                  const isCmp = compareIds.includes(item.id)
                  const distKm = userLocation
                    ? haversineKm([userLocation.lng, userLocation.lat], item.coordinates)
                    : null

                  return (
                    <article
                      key={item.id}
                      className={`rounded-xl border p-3 transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary-soft/80'
                          : 'border-line bg-surface hover:border-primary/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEstablishment(item)}
                        className="w-full text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold leading-snug text-text">{item.name}</h3>
                          <span
                            className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: cat?.color || '#5141DF' }}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {cat?.shortLabel} · {item.commune}, {item.department}
                          {distKm !== null ? ` · ${distKm.toFixed(1)} km` : ''}
                        </p>
                      </button>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-[6px]">
                        <VerificationTag status={item.verificationStatus} />
                        <div className="flex items-center gap-[4px]">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDestinationEst(item)
                              onTabChange('directions')
                            }}
                            className="inline-flex min-h-[38px] lg:min-h-[30px] items-center rounded-md px-[10px] py-[6px] text-xs font-semibold text-primary hover:bg-primary-soft"
                            title="Itinéraire"
                          >
                            Itinéraire
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(item.id)}
                            aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                            className={`inline-flex h-10 w-10 lg:h-8 lg:w-8 items-center justify-center rounded-md ${
                              isFav ? 'text-accent-strong' : 'text-muted hover:bg-surface-2 hover:text-text'
                            }`}
                          >
                            <Bookmark size={14} fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleCompare(item.id)}
                            aria-label={isCmp ? 'Retirer de la comparaison' : 'Comparer'}
                            className={`inline-flex h-10 w-10 lg:h-8 lg:w-8 items-center justify-center rounded-md ${
                              isCmp ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface-2 hover:text-text'
                            }`}
                          >
                            <GitCompare size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
                {visibleLimit < filteredEstablishments.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 24)}
                    className="btn btn-secondary btn-sm w-full !min-h-[40px]"
                  >
                    Afficher plus ({filteredEstablishments.length - visibleLimit} restants)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === TAB 2 : ITINÉRAIRE & NAVIGATION === */}
      {activeTab === 'directions' && (
        <div className="scrollbar-thin flex-1 overflow-y-auto p-[14px] space-y-3.5">
          {/* Modes de déplacement */}
          <div className="grid grid-cols-4 gap-[4px] rounded-xl bg-surface-2 p-[4px]" role="group" aria-label="Mode de déplacement">
            {TRAVEL_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onTravelModeChange(m.id)}
                aria-pressed={travelMode === m.id}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg px-[4px] py-[8px] text-xs font-semibold transition-colors ${
                  travelMode === m.id
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-text-soft hover:bg-surface hover:text-text'
                }`}
              >
                <ModeIcon mode={m.id} />
                <span className="max-w-full truncate">{m.label}</span>
              </button>
            ))}
          </div>

          {/* Origine / Destination */}
          <div className="space-y-2 rounded-xl border border-line bg-surface-2 p-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-muted">Point de départ</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onUseMyLocationOrigin}
                    disabled={locatingUser}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Crosshair size={11} aria-hidden="true" />
                    {locatingUser ? 'GPS…' : 'Ma position'}
                  </button>
                  <span className="text-muted">·</span>
                  <button
                    type="button"
                    onClick={onStartPickOriginOnMap}
                    aria-pressed={pickingOriginOnMap}
                    className={`text-xs font-semibold hover:underline ${
                      pickingOriginOnMap ? 'text-accent-strong' : 'text-text-soft'
                    }`}
                  >
                    Carte
                  </button>
                </div>
              </div>
              <Select
                value={originCoordKey}
                onChange={(val) => {
                  if (!val) return
                  const [lng, lat] = val.split(',').map(Number)
                  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return
                  const city = HAITI_CITIES.find(
                    (c) => c.coordinates[0].toFixed(4) === lng.toFixed(4) && c.coordinates[1].toFixed(4) === lat.toFixed(4),
                  )
                  onSelectOriginCoords([lng, lat], city ? `${city.name} (${city.department})` : originLabel)
                }}
                aria-label="Choisir le point de départ"
                placeholder="Choisir une ville de départ…"
                buttonClassName="!py-2 text-xs"
                options={[
                  ...(hasValidOrigin
                    ? [{
                        value: originCoordKey,
                        label: originLabel || 'Point de départ',
                      }]
                    : []),
                  ...HAITI_CITIES
                    .filter((city) => `${city.coordinates[0].toFixed(4)},${city.coordinates[1].toFixed(4)}` !== originCoordKey)
                    .map((city) => ({
                      value: `${city.coordinates[0].toFixed(4)},${city.coordinates[1].toFixed(4)}`,
                      label: `${city.name} (${city.department})`,
                    })),
                ]}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onSwapEndpoints}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-muted hover:bg-surface hover:text-text"
                title="Inverser départ et arrivée"
              >
                <ArrowUpDown size={12} aria-hidden="true" /> Inverser
              </button>
            </div>

            <div>
              <label htmlFor="edumaps-dest" className="block text-xs font-semibold text-muted mb-1">
                Établissement de destination
              </label>
              <Select
                id="edumaps-dest"
                value={destinationEst?.id || ''}
                onChange={(value) => {
                  const found = allEstablishments.find((item) => item.id === value)
                  if (found) onSelectDestinationEst(found)
                }}
                placeholder="Sélectionner un établissement…"
                options={destinationOptions}
                buttonClassName="!py-2 text-xs"
              />
            </div>

            {/* Options d'itinéraire */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowRouteOptions((s) => !s)}
                aria-expanded={showRouteOptions}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
              >
                <Sliders size={12} aria-hidden="true" />
                {showRouteOptions ? 'Masquer les options' : 'Options d’itinéraire'}
              </button>
              {showRouteOptions && (
                <div className="mt-2 space-y-2 border-t border-line pt-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Unité de distance</span>
                    <div className="flex rounded-md border border-line bg-surface p-0.5">
                      {['km', 'mi'].map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onDistanceUnitChange(u)}
                          aria-pressed={distanceUnit === u}
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            distanceUnit === u ? 'bg-primary text-on-primary' : 'text-muted'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-text-soft">
                    <input
                      type="checkbox"
                      checked={avoidMotorways}
                      onChange={(e) => onAvoidMotorwaysChange(e.target.checked)}
                    />
                    Éviter les grands axes rapides
                  </label>
                  <label className="flex items-center gap-2 text-xs text-text-soft">
                    <input
                      type="checkbox"
                      checked={avoidFerries}
                      onChange={(e) => onAvoidFerriesChange(e.target.checked)}
                    />
                    Éviter les traversées en bac
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Résultat du calcul */}
          {routingLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 p-3 text-xs text-muted">
              <Loader2 size={15} className="animate-spin text-primary" aria-hidden="true" />
              Calcul de l’itinéraire en cours…
            </div>
          )}

          {routingError && (
            <p className="alert alert-danger text-xs" role="alert">
              {routingError}
            </p>
          )}

          {!routingLoading && activeRoute && (
            <div className="space-y-3">
              {/* Choix parmi trajets alternatifs */}
              {routes.length > 1 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Trajets proposés</p>
                  {routes.map((route, idx) => (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => onSelectRouteIndex(idx)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                        idx === activeRouteIndex
                          ? 'border-primary bg-primary-soft/80'
                          : 'border-line bg-surface hover:bg-surface-2'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-semibold text-text">
                          {idx === 0 ? 'Meilleur trajet' : `Option ${idx + 1}`} · {route.summary}
                        </p>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <p className="font-bold text-primary">
                          {formatDuration(route.durationSeconds)}
                        </p>
                        <p className="text-xs text-muted">
                          {formatDistance(route.distanceMeters, distanceUnit)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Résumé actif */}
              <div className="rounded-xl border border-primary/25 bg-primary-soft/75 p-3.5">
                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-xl font-bold text-primary">
                    {formatDuration(activeRoute.durationSeconds)}
                  </span>
                  <span className="text-sm font-semibold text-text">
                    {formatDistance(activeRoute.distanceMeters, distanceUnit)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-soft">{activeRoute.notice}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onStartNavigation}
                    className="btn btn-primary btn-sm flex-1 whitespace-nowrap"
                  >
                    <Play size={13} aria-hidden="true" /> Démarrer guidage
                  </button>
                  <button
                    type="button"
                    onClick={onShareRoute}
                    className="btn btn-secondary btn-sm whitespace-nowrap"
                    title="Partager cet itinéraire"
                  >
                    <Share2 size={13} aria-hidden="true" /> Partager
                  </button>
                  <button
                    type="button"
                    onClick={onRecalculateRoute}
                    className="btn btn-secondary btn-sm whitespace-nowrap"
                  >
                    Actualiser
                  </button>
                </div>
              </div>

              {/* Instructions étape par étape */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  Instructions ({(activeRoute.steps || []).length})
                </p>
                <ol className="space-y-1.5">
                  {(activeRoute.steps || []).map((step, index) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => onFocusStep(step, index)}
                        className="flex w-full items-start gap-2.5 rounded-lg border border-line bg-surface px-2.5 py-2 text-left text-xs hover:bg-surface-2"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary-soft text-xs font-bold text-primary tabular-nums">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-text">{step.instruction}</span>
                          {step.distanceMeters > 0 && (
                            <span className="mt-0.5 block text-xs text-muted tabular-nums">
                              {formatDistance(step.distanceMeters, distanceUnit)} · {formatDuration(step.durationSeconds)}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {!routingLoading && !activeRoute && !routingError && (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
              Choisis un point de départ et un établissement pour calculer la distance et le temps estimé.
            </p>
          )}
        </div>
      )}

      {/* === TAB 3 : FAVORIS & COMPARATEUR === */}
      {activeTab === 'saved' && (
        <div className="scrollbar-thin flex-1 overflow-y-auto p-3.5 space-y-5">
          {/* File de comparaison */}
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-text tabular-nums">
                Comparateur ({compareSchools.length}/4)
              </p>
              {compareSchools.length >= 2 && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="btn btn-primary btn-sm whitespace-nowrap"
                >
                  Ouvrir le tableau
                </button>
              )}
            </div>
            {compareSchools.length === 0 ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Ajoute 2 à 4 établissements avec l’icône comparer pour confronter leurs formations, frais et conditions.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {compareSchools.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectEstablishment(s)}
                      className="min-w-0 truncate text-left font-medium text-text hover:text-primary"
                    >
                      {s.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(s.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-danger"
                      aria-label={`Retirer ${s.name}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Favoris */}
          <div>
            <p className="mb-2 text-sm font-bold text-text tabular-nums">
              Établissements enregistrés ({favoriteSchools.length})
            </p>
            {favoriteSchools.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                Aucun établissement enregistré pour l’instant.
              </p>
            ) : (
              <div className="space-y-2">
                {favoriteSchools.map((item) => {
                  const cat = CATEGORY_MAP[item.category]
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-line bg-surface p-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEstablishment(item)}
                        className="w-full text-left"
                      >
                        <p className="text-sm font-bold text-text">{item.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {cat?.shortLabel} · {item.commune}, {item.department}
                        </p>
                      </button>
                      <div className="mt-2 flex items-center justify-between">
                        <VerificationTag status={item.verificationStatus} />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDestinationEst(item)
                              onTabChange('directions')
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            <Navigation size={11} aria-hidden="true" /> Y aller
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(item.id)}
                            className="text-xs font-semibold text-muted hover:text-danger"
                          >
                            Retirer
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
