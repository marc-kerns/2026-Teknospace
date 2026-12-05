import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AttributionControl, LngLat, LngLatBounds, Map as MapLibreMap, Popup, setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { buildEduMapsStyle } from '../../lib/edumaps/mapStyle'
import { CATEGORY_MAP } from '../../data/edumaps/categories'
import {
  HAITI_BOUNDS,
  HAITI_CENTER,
  HAITI_DEPARTMENTS,
  HAITI_MAX_BOUNDS,
  HAITI_TRUNK_CORRIDORS_GEOJSON,
} from '../../data/edumaps/departments'

if (typeof window !== 'undefined' && maplibreWorkerUrl) {
  try {
    setWorkerUrl(maplibreWorkerUrl)
  } catch {
    /* ignore worker config issues in restricted contexts */
  }
}

function isValidCoord(coord) {
  return (
    Array.isArray(coord) &&
    coord.length >= 2 &&
    Number.isFinite(Number(coord[0])) &&
    Number.isFinite(Number(coord[1]))
  )
}

function clampToHaiti([lng, lat]) {
  const safeLng = Number.isFinite(Number(lng)) ? Number(lng) : HAITI_CENTER[0]
  const safeLat = Number.isFinite(Number(lat)) ? Number(lat) : HAITI_CENTER[1]
  return [
    Math.min(HAITI_MAX_BOUNDS[1][0], Math.max(HAITI_MAX_BOUNDS[0][0], safeLng)),
    Math.min(HAITI_MAX_BOUNDS[1][1], Math.max(HAITI_MAX_BOUNDS[0][1], safeLat)),
  ]
}

function getHaitiMinZoom() {
  if (typeof window === 'undefined') return 7.2
  return window.innerWidth >= 1024 ? 7.2 : 6.2
}

function supportsWebGL2() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      depth: true,
      stencil: true,
      premultipliedAlpha: true,
      failIfMajorPerformanceCaveat: false,
    })
    if (!gl) return false
    const loseExt = gl.getExtension?.('WEBGL_lose_context')
    loseExt?.loseContext?.()
    return true
  } catch {
    return false
  }
}

function buildEstablishmentsGeoJSON(establishments = [], selectedId) {
  return {
    type: 'FeatureCollection',
    features: establishments
      .filter((item) => item && isValidCoord(item.coordinates))
      .map((item) => {
        const cat = CATEGORY_MAP[item.category] || { color: '#5141DF', shortLabel: 'École' }
        return {
          type: 'Feature',
          id: item.id,
          properties: {
            id: item.id,
            name: item.name,
            shortName: item.shortName || item.name,
            category: item.category,
            categoryLabel: cat.shortLabel,
            color: cat.color,
            commune: item.commune,
            department: item.department,
            verificationStatus: item.verificationStatus,
            selected: item.id === selectedId ? 1 : 0,
          },
          geometry: {
            type: 'Point',
            coordinates: [Number(item.coordinates[0]), Number(item.coordinates[1])],
          },
        }
      }),
  }
}

function buildRoutesGeoJSON(routes = [], activeRouteIndex = 0) {
  return {
    type: 'FeatureCollection',
    features: routes
      .filter((r) => Array.isArray(r?.geometry?.coordinates) && r.geometry.coordinates.length >= 2)
      .map((route, idx) => ({
        type: 'Feature',
        properties: {
          idx,
          isActive: idx === activeRouteIndex ? 1 : 0,
          isFallback: route.isFallback ? 1 : 0,
        },
        geometry: route.geometry,
      })),
  }
}

function buildRouteEndpointsGeoJSON(origin, destination) {
  const features = []
  if (isValidCoord(origin)) {
    features.push({
      type: 'Feature',
      properties: { kind: 'origin', label: 'Départ' },
      geometry: { type: 'Point', coordinates: [Number(origin[0]), Number(origin[1])] },
    })
  }
  if (isValidCoord(destination)) {
    features.push({
      type: 'Feature',
      properties: { kind: 'destination', label: 'Arrivée' },
      geometry: { type: 'Point', coordinates: [Number(destination[0]), Number(destination[1])] },
    })
  }
  return { type: 'FeatureCollection', features }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/* ==========================================================================
   Repli carte 2D SVG interactif (si WebGL2 est bloqué ou indisponible)
   Permet d'utiliser tout EduMaps sans jamais déclencher l'écran d'erreur.
   ========================================================================== */
const SVG_W = 1000
const SVG_H = 680
const MIN_LNG = HAITI_MAX_BOUNDS[0][0]
const MAX_LNG = HAITI_MAX_BOUNDS[1][0]
const MIN_LAT = HAITI_MAX_BOUNDS[0][1]
const MAX_LAT = HAITI_MAX_BOUNDS[1][1]

function projectToSvg([lng, lat]) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_W
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * SVG_H
  return [x, y]
}

function svgToLngLat(x, y) {
  const lng = MIN_LNG + (x / SVG_W) * (MAX_LNG - MIN_LNG)
  const lat = MAX_LAT - (y / SVG_H) * (MAX_LAT - MIN_LAT)
  return clampToHaiti([lng, lat])
}

function zoomToScale(zoom) {
  return Math.max(1, Math.min(12, Math.pow(1.45, (zoom ?? 7.8) - 7.5)))
}

function FallbackHaitiMap({
  establishments,
  selectedEstablishment,
  onSelectEstablishment,
  dark,
  trafficEnabled,
  routes,
  activeRouteIndex,
  routeOrigin,
  routeDestination,
  userLocation,
  pickingOriginOnMap,
  onPickOriginCoord,
  activeNavStep,
  fallbackView,
  onFallbackViewChange,
}) {
  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  const scale = zoomToScale(fallbackView.zoom)
  const [cx, cy] = projectToSvg(fallbackView.center)
  const vbW = SVG_W / scale
  const vbH = SVG_H / scale
  const vbX = Math.max(-80, Math.min(SVG_W - vbW + 80, cx - vbW / 2))
  const vbY = Math.max(-80, Math.min(SVG_H - vbH + 80, cy - vbH / 2))

  const deptPolygons = useMemo(
    () =>
      HAITI_DEPARTMENTS.map((dept) => {
        const pts = dept.polygon.map((c) => projectToSvg(c).map((n) => n.toFixed(1)).join(',')).join(' ')
        const [lx, ly] = projectToSvg(dept.center)
        return { ...dept, points: pts, lx, ly }
      }),
    [],
  )

  const corridorPaths = useMemo(
    () =>
      HAITI_TRUNK_CORRIDORS_GEOJSON.features.map((f) => ({
        ref: f.properties.ref,
        points: f.geometry.coordinates.map((c) => projectToSvg(c).map((n) => n.toFixed(1)).join(',')).join(' '),
      })),
    [],
  )

  const handlePointerDown = (e) => {
    if (pickingOriginOnMap) return
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      center: fallbackView.center,
    }
  }

  const handlePointerMove = (e) => {
    if (!dragRef.current || !svgRef.current) return
    const dx = e.clientX - dragRef.current.x
    const dy = e.clientY - dragRef.current.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true
    }
    if (!dragRef.current.moved) return
    const rect = svgRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const dLng = -(dx / rect.width) * ((MAX_LNG - MIN_LNG) / scale)
    const dLat = (dy / rect.height) * ((MAX_LAT - MIN_LAT) / scale)
    onFallbackViewChange((prev) => ({
      ...prev,
      center: clampToHaiti([dragRef.current.center[0] + dLng, dragRef.current.center[1] + dLat]),
    }))
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  const handleSvgClick = (e) => {
    if (dragRef.current?.moved) return
    if (!pickingOriginOnMap || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const relX = (e.clientX - rect.left) / rect.width
    const relY = (e.clientY - rect.top) / rect.height
    const svgX = vbX + relX * vbW
    const svgY = vbY + relY * vbH
    onPickOriginCoord?.(svgToLngLat(svgX, svgY))
  }

  const bgFill = dark ? '#0E0B26' : '#E9E6FC'
  const landFill = dark ? '#1A1544' : '#FFFFFF'
  const landStroke = dark ? '#4E44A8' : '#7C70E6'
  const labelFill = dark ? '#DCD8FB' : '#21165F'

  const validEstablishments = useMemo(
    () => establishments.filter((item) => item && isValidCoord(item.coordinates)),
    [establishments],
  )

  return (
    <div className="relative h-full w-full overflow-hidden select-none" style={{ backgroundColor: bgFill }}>
      <svg
        ref={svgRef}
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid meet"
        className={`h-full w-full touch-none ${pickingOriginOnMap ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        aria-label="Carte 2D interactive d’Haïti EduMaps"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onClick={handleSvgClick}
      >
        <rect x={vbX - 200} y={vbY - 200} width={vbW + 400} height={vbH + 400} fill={bgFill} />

        {/* Polygones des 10 départements */}
        {deptPolygons.map((dept) => (
          <g key={dept.id}>
            <polygon
              points={dept.points}
              fill={landFill}
              stroke={landStroke}
              strokeWidth={1.6 / Math.sqrt(scale)}
              strokeDasharray={`${5 / Math.sqrt(scale)} ${3 / Math.sqrt(scale)}`}
            />
            <text
              x={dept.lx}
              y={dept.ly}
              textAnchor="middle"
              fill={labelFill}
              fontSize={12 / Math.sqrt(scale)}
              fontWeight="700"
              opacity={0.78}
              style={{ pointerEvents: 'none', letterSpacing: '0.06em' }}
            >
              {dept.name.toUpperCase()}
            </text>
          </g>
        ))}

        {/* Axes routiers nationaux */}
        {trafficEnabled &&
          corridorPaths.map((c) => (
            <polyline
              key={c.ref}
              points={c.points}
              fill="none"
              stroke="#F6C945"
              strokeWidth={3.5 / Math.sqrt(scale)}
              strokeDasharray={`${6 / Math.sqrt(scale)} ${4 / Math.sqrt(scale)}`}
              strokeLinecap="round"
            />
          ))}

        {/* Itinéraires calculés */}
        {(routes || [])
          .filter((r) => Array.isArray(r?.geometry?.coordinates) && r.geometry.coordinates.length >= 2)
          .map((route, idx) => {
            const pts = route.geometry.coordinates
              .filter(isValidCoord)
              .map((c) => projectToSvg(c).map((n) => n.toFixed(1)).join(','))
              .join(' ')
            const active = idx === activeRouteIndex
            return (
              <polyline
                key={route.id || idx}
                points={pts}
                fill="none"
                stroke={active ? '#5141DF' : '#5F5B7D'}
                strokeWidth={(active ? 5 : 3) / Math.sqrt(scale)}
                strokeOpacity={active ? 0.95 : 0.45}
                strokeDasharray={active ? undefined : `${5 / Math.sqrt(scale)} ${3 / Math.sqrt(scale)}`}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )
          })}

        {/* Extrémités départ / arrivée */}
        {isValidCoord(routeOrigin) && (() => {
          const [ox, oy] = projectToSvg(routeOrigin)
          return (
            <circle
              cx={ox}
              cy={oy}
              r={7 / Math.sqrt(scale)}
              fill="#F6C945"
              stroke="#FFFFFF"
              strokeWidth={2 / Math.sqrt(scale)}
            />
          )
        })()}
        {isValidCoord(routeDestination) && (() => {
          const [dx, dy] = projectToSvg(routeDestination)
          return (
            <circle
              cx={dx}
              cy={dy}
              r={7.5 / Math.sqrt(scale)}
              fill="#D14343"
              stroke="#FFFFFF"
              strokeWidth={2 / Math.sqrt(scale)}
            />
          )
        })()}

        {/* Étape active de guidage */}
        {isValidCoord(activeNavStep?.location) && (() => {
          const [sx, sy] = projectToSvg(activeNavStep.location)
          return (
            <circle
              cx={sx}
              cy={sy}
              r={10 / Math.sqrt(scale)}
              fill="#F6C945"
              fillOpacity={0.5}
              stroke="#21165F"
              strokeWidth={2 / Math.sqrt(scale)}
            />
          )
        })()}

        {/* Position GPS utilisateur */}
        {userLocation && Number.isFinite(userLocation.lng) && Number.isFinite(userLocation.lat) && (() => {
          const [ux, uy] = projectToSvg([userLocation.lng, userLocation.lat])
          return (
            <g>
              <circle cx={ux} cy={uy} r={14 / Math.sqrt(scale)} fill="#5141DF" fillOpacity={0.22} />
              <circle
                cx={ux}
                cy={uy}
                r={6.5 / Math.sqrt(scale)}
                fill="#5141DF"
                stroke="#FFFFFF"
                strokeWidth={2.5 / Math.sqrt(scale)}
              />
            </g>
          )
        })()}

        {/* Établissements éducatifs */}
        {validEstablishments.map((item) => {
          const [px, py] = projectToSvg(item.coordinates)
          const cat = CATEGORY_MAP[item.category] || { color: '#5141DF', shortLabel: 'École' }
          const selected = selectedEstablishment?.id === item.id
          const radius = (selected ? 9 : 6) / Math.sqrt(scale)
          return (
            <g
              key={item.id}
              className="cursor-pointer"
              onClick={(event) => {
                event.stopPropagation()
                if (pickingOriginOnMap) {
                  onPickOriginCoord?.(item.coordinates)
                } else {
                  onSelectEstablishment?.(item)
                }
              }}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered((curr) => (curr?.id === item.id ? null : curr))}
            >
              {selected && (
                <circle
                  cx={px}
                  cy={py}
                  r={15 / Math.sqrt(scale)}
                  fill="#F6C945"
                  fillOpacity={0.42}
                  stroke="#D9A71C"
                  strokeWidth={1.6 / Math.sqrt(scale)}
                />
              )}
              <circle
                cx={px}
                cy={py}
                r={radius}
                fill={cat.color}
                stroke={selected ? '#F6C945' : '#FFFFFF'}
                strokeWidth={(selected ? 2.8 : 2) / Math.sqrt(scale)}
              />
            </g>
          )
        })}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 rounded-xl border border-line bg-surface/95 px-3 py-1.5 text-xs shadow-lift backdrop-blur-sm">
          <p className="font-bold text-text">{hovered.name}</p>
          <p className="text-muted">
            {CATEGORY_MAP[hovered.category]?.shortLabel || 'Établissement'} · {hovered.commune}
          </p>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-lg border border-line bg-surface/90 px-3 py-1 text-center text-[11px] font-medium text-muted shadow-soft backdrop-blur-sm">
        Mode carte 2D allégé (accélération WebGL2 indisponible sur ce navigateur)
      </div>
    </div>
  )
}

const EduMapsCanvas = forwardRef(function EduMapsCanvas(
  {
    establishments,
    selectedEstablishment,
    onSelectEstablishment,
    basemap,
    dark,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    routes,
    activeRouteIndex,
    onSelectRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    pickingOriginOnMap,
    onPickOriginCoord,
    onCameraChange,
    activeNavStep,
  },
  ref,
) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const popupRef = useRef(null)
  const styleSignatureRef = useRef('')
  const styleReadyRef = useRef(false)
  const [fallback2D, setFallback2D] = useState(false)
  const [fallbackView, setFallbackView] = useState({ center: HAITI_CENTER, zoom: 7.8 })

  const latestPropsRef = useRef({
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    pickingOriginOnMap,
    onSelectEstablishment,
    onSelectRouteIndex,
    onPickOriginCoord,
    basemap,
    dark,
  })
  latestPropsRef.current = {
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
    viewMode,
    reliefEnabled,
    trafficEnabled,
    pickingOriginOnMap,
    onSelectEstablishment,
    onSelectRouteIndex,
    onPickOriginCoord,
    basemap,
    dark,
  }

  const syncDynamicLayers = useCallback((map, force = false) => {
    if (!map || !map.style || (!force && !styleReadyRef.current)) return
    const p = latestPropsRef.current
    try {
      // 1. Routes (alternatives + principale)
      const routesData = buildRoutesGeoJSON(p.routes, p.activeRouteIndex)
      if (!map.getSource('edumaps-routes')) {
        map.addSource('edumaps-routes', { type: 'geojson', data: routesData })
        map.addLayer({
          id: 'edumaps-routes-alt',
          type: 'line',
          source: 'edumaps-routes',
          filter: ['==', ['get', 'isActive'], 0],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#5F5B7D',
            'line-width': 5,
            'line-opacity': 0.55,
            'line-dasharray': [2, 1],
          },
        })
        map.addLayer({
          id: 'edumaps-routes-casing',
          type: 'line',
          source: 'edumaps-routes',
          filter: ['==', ['get', 'isActive'], 1],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#21165F',
            'line-width': 10,
            'line-opacity': 0.92,
          },
        })
        map.addLayer({
          id: 'edumaps-routes-active',
          type: 'line',
          source: 'edumaps-routes',
          filter: ['==', ['get', 'isActive'], 1],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#5141DF',
            'line-width': 6,
            'line-opacity': 1,
          },
        })
      } else {
        map.getSource('edumaps-routes')?.setData(routesData)
      }

      // 2. Extrémités d'itinéraire
      const endpointsData = buildRouteEndpointsGeoJSON(p.routeOrigin, p.routeDestination)
      if (!map.getSource('edumaps-endpoints')) {
        map.addSource('edumaps-endpoints', { type: 'geojson', data: endpointsData })
        map.addLayer({
          id: 'edumaps-endpoints-layer',
          type: 'circle',
          source: 'edumaps-endpoints',
          paint: {
            'circle-radius': 8,
            'circle-color': ['match', ['get', 'kind'], 'origin', '#F6C945', '#D14343'],
            'circle-stroke-width': 3,
            'circle-stroke-color': '#FFFFFF',
          },
        })
      } else {
        map.getSource('edumaps-endpoints')?.setData(endpointsData)
      }

      // 3. Étape active de navigation
      const stepData = {
        type: 'FeatureCollection',
        features: isValidCoord(p.activeNavStep?.location)
          ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p.activeNavStep.location } }]
          : [],
      }
      if (!map.getSource('edumaps-nav-step')) {
        map.addSource('edumaps-nav-step', { type: 'geojson', data: stepData })
        map.addLayer({
          id: 'edumaps-nav-step-halo',
          type: 'circle',
          source: 'edumaps-nav-step',
          paint: {
            'circle-radius': 18,
            'circle-color': '#F6C945',
            'circle-opacity': 0.38,
          },
        })
        map.addLayer({
          id: 'edumaps-nav-step-dot',
          type: 'circle',
          source: 'edumaps-nav-step',
          paint: {
            'circle-radius': 7,
            'circle-color': '#F6C945',
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#21165F',
          },
        })
      } else {
        map.getSource('edumaps-nav-step')?.setData(stepData)
      }

      // 4. Position utilisateur GPS (halo violet pulsé)
      const userData = {
        type: 'FeatureCollection',
        features:
          p.userLocation && Number.isFinite(p.userLocation.lng) && Number.isFinite(p.userLocation.lat)
            ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.userLocation.lng, p.userLocation.lat] } }]
            : [],
      }
      if (!map.getSource('edumaps-user-loc')) {
        map.addSource('edumaps-user-loc', { type: 'geojson', data: userData })
        map.addLayer({
          id: 'edumaps-user-halo',
          type: 'circle',
          source: 'edumaps-user-loc',
          paint: {
            'circle-radius': 20,
            'circle-color': '#5141DF',
            'circle-opacity': 0.24,
          },
        })
        map.addLayer({
          id: 'edumaps-user-dot',
          type: 'circle',
          source: 'edumaps-user-loc',
          paint: {
            'circle-radius': 7.5,
            'circle-color': '#5141DF',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#FFFFFF',
          },
        })
      } else {
        map.getSource('edumaps-user-loc')?.setData(userData)
      }

      // 5. Établissements éducatifs + halo sélectionné
      const estData = buildEstablishmentsGeoJSON(p.establishments, p.selectedEstablishment?.id)
      if (!map.getSource('edumaps-schools')) {
        map.addSource('edumaps-schools', {
          type: 'geojson',
          data: estData,
          cluster: true,
          clusterMaxZoom: 12,
          clusterRadius: 42,
        })

        map.addLayer({
          id: 'edumaps-clusters',
          type: 'circle',
          source: 'edumaps-schools',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': '#5141DF',
            'circle-radius': ['step', ['get', 'point_count'], 17, 8, 21, 20, 25],
            'circle-stroke-width': 3,
            'circle-stroke-color': '#F6C945',
          },
        })

        map.addLayer({
          id: 'edumaps-cluster-count',
          type: 'symbol',
          source: 'edumaps-schools',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 12,
          },
          paint: { 'text-color': '#FFFFFF' },
        })

        map.addLayer({
          id: 'edumaps-school-selected-halo',
          type: 'circle',
          source: 'edumaps-schools',
          filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'selected'], 1]],
          paint: {
            'circle-radius': 20,
            'circle-color': '#F6C945',
            'circle-opacity': 0.44,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#D9A71C',
          },
        })

        map.addLayer({
          id: 'edumaps-school-points',
          type: 'circle',
          source: 'edumaps-schools',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-radius': ['case', ['==', ['get', 'selected'], 1], 11, 8],
            'circle-color': ['get', 'color'],
            'circle-stroke-width': ['case', ['==', ['get', 'selected'], 1], 3.5, 2.5],
            'circle-stroke-color': ['case', ['==', ['get', 'selected'], 1], '#F6C945', '#FFFFFF'],
          },
        })

        map.addLayer({
          id: 'edumaps-school-labels',
          type: 'symbol',
          source: 'edumaps-schools',
          minzoom: 10.5,
          filter: ['!', ['has', 'point_count']],
          layout: {
            'text-field': ['get', 'shortName'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
            'text-offset': [0, 1.35],
            'text-anchor': 'top',
            'text-optional': true,
          },
          paint: {
            'text-color': '#141033',
            'text-halo-color': '#FFFFFF',
            'text-halo-width': 2,
          },
        })
      } else {
        map.getSource('edumaps-schools')?.setData(estData)
      }
    } catch (error) {
      console.warn('[EduMaps syncDynamicLayers]', error)
    }
  }, [])

  // Initialisation unique du moteur MapLibre avec repli automatique sans WebGL2
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined

    if (!supportsWebGL2()) {
      setFallback2D(true)
      return undefined
    }

    let map = null
    let popup = null
    try {
      const p0 = latestPropsRef.current
      const initialStyle = buildEduMapsStyle({
        basemap: p0.basemap,
        dark: p0.dark,
        show3D: p0.viewMode === '3d',
        showRelief: p0.reliefEnabled,
        showTraffic: p0.trafficEnabled,
      })
      styleSignatureRef.current = `${p0.basemap}-${p0.dark}`

      map = new MapLibreMap({
        container: containerRef.current,
        style: initialStyle,
        center: HAITI_CENTER,
        zoom: 7.8,
        minZoom: getHaitiMinZoom(),
        maxZoom: 18.5,
        renderWorldCopies: false,
        transformConstrain: (lngLat, zoom) => {
          const minZ = getHaitiMinZoom()
          const rawLng = Number.isFinite(lngLat?.lng) ? lngLat.lng : HAITI_CENTER[0]
          const rawLat = Number.isFinite(lngLat?.lat) ? lngLat.lat : HAITI_CENTER[1]
          const [lng, lat] = clampToHaiti([rawLng, rawLat])
          return {
            center: new LngLat(lng, lat),
            zoom: Math.max(minZ, Math.min(18.5, Number.isFinite(zoom) ? zoom : 7.8)),
          }
        },
        pitch: p0.viewMode === '3d' ? 56 : 0,
        bearing: p0.viewMode === '3d' ? -15 : 0,
        maxPitch: 75,
        attributionControl: false,
      })

      map.addControl(new AttributionControl({ compact: true }), 'bottom-right')
      mapRef.current = map

      popup = new Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 14,
        className: 'edumaps-popup',
      })
      popupRef.current = popup

      const handleStyleLoad = () => {
        try {
          styleReadyRef.current = true
          syncDynamicLayers(map, true)
          const p = latestPropsRef.current
          const enableTerrain = p.viewMode === '3d' || p.reliefEnabled
          if (enableTerrain && map.getSource('terrain-dem')) {
            map.setTerrain({ source: 'terrain-dem', exaggeration: 1.45 })
          }
          if (map.getLayer('terrain-hillshade')) {
            map.setLayoutProperty('terrain-hillshade', 'visibility', enableTerrain ? 'visible' : 'none')
          }
          if (map.getLayer('buildings-3d')) {
            map.setLayoutProperty('buildings-3d', 'visibility', p.viewMode === '3d' ? 'visible' : 'none')
          }
          if (map.getLayer('buildings-2d')) {
            map.setLayoutProperty('buildings-2d', 'visibility', p.viewMode === '3d' ? 'none' : 'visible')
          }
          if (map.getLayer('haiti-trunk-corridors')) {
            map.setLayoutProperty('haiti-trunk-corridors', 'visibility', p.trafficEnabled ? 'visible' : 'none')
          }
        } catch (err) {
          console.warn('[EduMaps style.load]', err)
        }
      }

      map.on('style.load', handleStyleLoad)
      map.on('error', (event) => {
        const msg = String(event?.error?.message || '')
        if (msg.includes('Failed to fetch') || msg.includes('AJAXError')) return
        if (event?.error?.name === 'GPUInitializationError' || /WebGL/i.test(msg)) {
          setFallback2D(true)
          return
        }
        console.warn('[EduMaps]', event?.error || event)
      })

      map.on('click', (event) => {
        const p = latestPropsRef.current
        if (p.pickingOriginOnMap) {
          p.onPickOriginCoord?.([event.lngLat.lng, event.lngLat.lat])
          return
        }

        const schoolFeatures = map.getLayer('edumaps-school-points')
          ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-school-points'] })
          : []
        if (schoolFeatures.length > 0) {
          const id = schoolFeatures[0]?.properties?.id
          const found = p.establishments.find((item) => item.id === id)
          if (found) {
            p.onSelectEstablishment?.(found)
            return
          }
        }

        const clusterFeatures = map.getLayer('edumaps-clusters')
          ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-clusters'] })
          : []
        if (clusterFeatures.length > 0) {
          const coords = clusterFeatures[0].geometry.coordinates
          map.easeTo({ center: coords, zoom: map.getZoom() + 2.2, duration: 500 })
          return
        }

        const altRouteFeatures = map.getLayer('edumaps-routes-alt')
          ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-routes-alt'] })
          : []
        if (altRouteFeatures.length > 0) {
          const idx = Number(altRouteFeatures[0]?.properties?.idx)
          if (Number.isFinite(idx)) p.onSelectRouteIndex?.(idx)
        }
      })

      map.on('mousemove', (event) => {
        const p = latestPropsRef.current
        if (p.pickingOriginOnMap) {
          map.getCanvas().style.cursor = 'crosshair'
          popup.remove()
          return
        }

        const features = map.getLayer('edumaps-school-points')
          ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-school-points'] })
          : []
        if (features.length > 0) {
          map.getCanvas().style.cursor = 'pointer'
          const props = features[0].properties || {}
          const coords = features[0].geometry.coordinates
          const statusText =
            props.verificationStatus === 'confirmed'
              ? 'Confirmé'
              : props.verificationStatus === 'partial'
                ? 'Partiel'
                : 'À vérifier'
          popup
            .setLngLat(coords)
            .setHTML(
              `<div style="font-family:Inter,sans-serif;padding:2px 4px;max-width:230px;">
                <div style="font-weight:700;font-size:12px;color:#141033;line-height:1.3;">${escapeHtml(props.name)}</div>
                <div style="font-size:12px;color:#5F5B7D;margin-top:2px;">${escapeHtml(props.categoryLabel)} · ${escapeHtml(props.commune)} · ${statusText}</div>
              </div>`,
            )
            .addTo(map)
        } else {
          const clusters = map.getLayer('edumaps-clusters')
            ? map.queryRenderedFeatures(event.point, { layers: ['edumaps-clusters'] })
            : []
          map.getCanvas().style.cursor = clusters.length > 0 ? 'pointer' : ''
          popup.remove()
        }
      })

      const emitCamera = () => {
        onCameraChange?.({
          zoom: map.getZoom(),
          pitch: map.getPitch(),
          bearing: map.getBearing(),
        })
      }

      const handleResize = () => {
        try {
          map.setMinZoom(getHaitiMinZoom())
        } catch {
          /* ignore */
        }
      }

      map.on('resize', handleResize)
      map.on('moveend', emitCamera)
      map.on('rotate', emitCamera)
      map.on('pitch', emitCamera)
    } catch (error) {
      console.warn('[EduMaps init fallback]', error?.message || error)
      try {
        popup?.remove()
      } catch {
        /* ignore */
      }
      try {
        map?.remove()
      } catch {
        /* ignore */
      }
      mapRef.current = null
      setFallback2D(true)
      return undefined
    }

    return () => {
      styleReadyRef.current = false
      try {
        popup?.remove()
      } catch {
        /* ignore */
      }
      try {
        map?.remove()
      } catch {
        /* ignore */
      }
      mapRef.current = null
    }
  }, [syncDynamicLayers]) // eslint-disable-line react-hooks/exhaustive-deps

  // Changement de fond de carte (Plan / Satellite) ou thème sans recharger la page
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const sig = `${basemap}-${dark}`
    if (styleSignatureRef.current === sig) return
    styleSignatureRef.current = sig
    styleReadyRef.current = false
    try {
      const p = latestPropsRef.current
      const nextStyle = buildEduMapsStyle({
        basemap,
        dark,
        show3D: p.viewMode === '3d',
        showRelief: p.reliefEnabled,
        showTraffic: p.trafficEnabled,
      })
      map.setStyle(nextStyle)
    } catch (error) {
      console.warn('[EduMaps setStyle]', error)
    }
  }, [basemap, dark])

  // Bascule fluide 2D <-> 3D, Relief DEM & Trafic
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const is3D = viewMode === '3d'
    const enableTerrain = is3D || reliefEnabled

    try {
      map.easeTo({
        pitch: is3D ? 58 : 0,
        bearing: is3D ? (Math.abs(map.getBearing()) < 2 ? -18 : map.getBearing()) : 0,
        duration: 700,
      })

      if (styleReadyRef.current && map.style) {
        if (map.getSource('terrain-dem')) {
          map.setTerrain(enableTerrain ? { source: 'terrain-dem', exaggeration: 1.45 } : null)
        }
        if (map.getLayer('terrain-hillshade')) {
          map.setLayoutProperty('terrain-hillshade', 'visibility', enableTerrain ? 'visible' : 'none')
        }
        if (map.getLayer('buildings-3d')) {
          map.setLayoutProperty('buildings-3d', 'visibility', is3D ? 'visible' : 'none')
        }
        if (map.getLayer('buildings-2d')) {
          map.setLayoutProperty('buildings-2d', 'visibility', is3D ? 'none' : 'visible')
        }
        if (map.getLayer('haiti-trunk-corridors')) {
          map.setLayoutProperty('haiti-trunk-corridors', 'visibility', trafficEnabled ? 'visible' : 'none')
        }
      }
    } catch (error) {
      console.warn('[EduMaps viewMode]', error)
    }
  }, [viewMode, reliefEnabled, trafficEnabled])

  // Mise à jour des données dynamiques (marqueurs, sélection, itinéraire, position GPS)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    syncDynamicLayers(map)
  }, [
    establishments,
    selectedEstablishment,
    routes,
    activeRouteIndex,
    routeOrigin,
    routeDestination,
    userLocation,
    activeNavStep,
    syncDynamicLayers,
  ])

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      if (fallback2D) {
        setFallbackView((v) => ({ ...v, zoom: Math.min(16, v.zoom + 1) }))
        return
      }
      try {
        mapRef.current?.zoomIn({ duration: 280 })
      } catch {
        /* ignore */
      }
    },
    zoomOut: () => {
      if (fallback2D) {
        setFallbackView((v) => ({ ...v, zoom: Math.max(7.2, v.zoom - 1) }))
        return
      }
      try {
        mapRef.current?.zoomOut({ duration: 280 })
      } catch {
        /* ignore */
      }
    },
    resetNorth: () => {
      try {
        mapRef.current?.easeTo({ bearing: 0, duration: 400 })
      } catch {
        /* ignore */
      }
    },
    setTilt: (pitch) => {
      try {
        mapRef.current?.easeTo({ pitch, duration: 450 })
      } catch {
        /* ignore */
      }
    },
    rotateBy: (delta) => {
      try {
        mapRef.current?.easeTo({ bearing: (mapRef.current?.getBearing() || 0) + delta, duration: 350 })
      } catch {
        /* ignore */
      }
    },
    resetHaiti: () => {
      if (fallback2D) {
        setFallbackView({ center: HAITI_CENTER, zoom: 7.8 })
        return
      }
      try {
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
        mapRef.current?.fitBounds(HAITI_BOUNDS, {
          padding: isDesktop ? { top: 64, bottom: 40, left: 380, right: 48 } : 32,
          pitch: viewMode === '3d' ? 40 : 0,
          duration: 700,
        })
      } catch {
        /* ignore */
      }
    },
    flyTo: (coords, zoom = 14, options = {}) => {
      if (!isValidCoord(coords)) return
      if (fallback2D) {
        setFallbackView({ center: clampToHaiti(coords), zoom: Math.max(7.2, Math.min(16, zoom)) })
        return
      }
      try {
        mapRef.current?.flyTo({
          center: clampToHaiti(coords),
          zoom: Math.max(getHaitiMinZoom(), Math.min(18.5, zoom)),
          pitch: options.pitch ?? (viewMode === '3d' ? 58 : 0),
          bearing: options.bearing ?? mapRef.current?.getBearing() ?? 0,
          duration: 850,
        })
      } catch {
        /* ignore */
      }
    },
    fitRouteBounds: (coordinates) => {
      const valid = Array.isArray(coordinates) ? coordinates.filter(isValidCoord) : []
      if (!valid.length) return
      if (fallback2D) {
        const lngs = valid.map((c) => Number(c[0]))
        const lats = valid.map((c) => Number(c[1]))
        const mid = [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2]
        const span = Math.max(Math.max(...lngs) - Math.min(...lngs), Math.max(...lats) - Math.min(...lats))
        const zoom = span > 1.5 ? 8.2 : span > 0.5 ? 9.5 : span > 0.15 ? 11.2 : 12.8
        setFallbackView({ center: clampToHaiti(mid), zoom })
        return
      }
      const map = mapRef.current
      if (!map) return
      try {
        const bounds = valid.reduce(
          (b, coord) => b.extend(coord),
          new LngLatBounds(valid[0], valid[0]),
        )
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
        map.fitBounds(bounds, {
          padding: isDesktop
            ? { top: 100, bottom: 100, left: 390, right: 90 }
            : { top: 90, bottom: 260, left: 36, right: 36 },
          maxZoom: 15.5,
          duration: 750,
        })
      } catch {
        /* ignore */
      }
    },
    getBounds: () => {
      if (fallback2D) {
        const scale = zoomToScale(fallbackView.zoom)
        const halfLng = (MAX_LNG - MIN_LNG) / (2 * scale)
        const halfLat = (MAX_LAT - MIN_LAT) / (2 * scale)
        const [lng, lat] = fallbackView.center
        return new LngLatBounds(
          clampToHaiti([lng - halfLng, lat - halfLat]),
          clampToHaiti([lng + halfLng, lat + halfLat]),
        )
      }
      try {
        return mapRef.current?.getBounds() || null
      } catch {
        return null
      }
    },
  }))

  return (
    <div className="relative h-full w-full">
      {fallback2D ? (
        <FallbackHaitiMap
          establishments={establishments}
          selectedEstablishment={selectedEstablishment}
          onSelectEstablishment={onSelectEstablishment}
          dark={dark}
          trafficEnabled={trafficEnabled}
          routes={routes}
          activeRouteIndex={activeRouteIndex}
          routeOrigin={routeOrigin}
          routeDestination={routeDestination}
          userLocation={userLocation}
          pickingOriginOnMap={pickingOriginOnMap}
          onPickOriginCoord={onPickOriginCoord}
          activeNavStep={activeNavStep}
          fallbackView={fallbackView}
          onFallbackViewChange={setFallbackView}
        />
      ) : (
        <div ref={containerRef} className="h-full w-full" aria-label="Carte interactive d’Haïti EduMaps" />
      )}
      {pickingOriginOnMap && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-accent bg-accent-soft px-4 py-2 text-xs font-semibold text-on-accent shadow-lift">
          Clique sur la carte pour définir ton point de départ
        </div>
      )}
    </div>
  )
})

export default EduMapsCanvas
