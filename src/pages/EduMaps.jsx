import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Box,
  Compass,
  Crosshair,
  GitCompare,
  Globe2,
  Layers,
  List,
  Map as MapIcon,
  Maximize2,
  Minus,
  Mountain,
  Navigation,
  Plus,
  RotateCw,
  Sparkles,
  TrafficCone,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { registerMapController } from '../agent-client/ActionDispatcher.ts'
import { EDUMAPS_ESTABLISHMENTS } from '../data/edumaps/establishments'
import { EDUMAPS_CATEGORIES } from '../data/edumaps/categories'
import { HAITI_CITIES, HAITI_DEPARTMENTS, isWithinHaitiBounds } from '../data/edumaps/departments'
import {
  getDistanceUnit,
  getEduMapsCompare,
  getEduMapsFavorites,
  saveDistanceUnit,
  saveEduMapsCompare,
} from '../lib/edumaps/storage'
import { calculateRoute } from '../lib/edumaps/routing'
import { fetchOsmSchoolsInBounds } from '../lib/edumaps/geocoding'
import EduMapsCanvas from '../components/edumaps/EduMapsCanvas'
import EduMapsSearch from '../components/edumaps/EduMapsSearch'
import EduMapsSidebar from '../components/edumaps/EduMapsSidebar'
import EstablishmentSheet from '../components/edumaps/EstablishmentSheet'

const CompareModal = lazy(() => import('../components/edumaps/CompareModal'))
const NavigationHud = lazy(() => import('../components/edumaps/NavigationHud'))

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

const CREOLE_CITY_ALIASES = {
  potoprens: 'Port-au-Prince',
  petyonvil: 'Pétion-Ville',
  'petion ville': 'Pétion-Ville',
  kafou: 'Carrefour',
  kwadebouke: 'Croix-des-Bouquets',
  leyogan: 'Léogâne',
  tigwav: 'Petit-Goâve',
  okap: 'Cap-Haïtien',
  'kap ayisyen': 'Cap-Haïtien',
  wanament: 'Ouanaminthe',
  podpe: 'Port-de-Paix',
  gonayiv: 'Gonaïves',
  senmak: 'Saint-Marc',
  ench: 'Hinche',
  mibalè: 'Mirebalais',
  mibale: 'Mirebalais',
  okay: 'Les Cayes',
  'o kay': 'Les Cayes',
  jakmel: 'Jacmel',
  jeremi: 'Jérémie',
  miragwan: 'Miragoâne',
}

function resolveOriginPlace(rawLabel, fallbackCoords, fallbackLabel) {
  const clean = String(rawLabel || '').trim()
  if (!clean) return { coordinates: fallbackCoords, label: fallbackLabel }
  const norm = normalize(clean).replace(/['’-]/g, ' ').replace(/\s+/g, ' ').trim()
  const alias = CREOLE_CITY_ALIASES[norm] || clean
  const normAlias = normalize(alias)

  const city =
    HAITI_CITIES.find((c) => normalize(c.name) === normAlias) ||
    HAITI_CITIES.find((c) => normalize(c.name).includes(normAlias) || normAlias.includes(normalize(c.name)))
  if (city) {
    return { coordinates: city.coordinates, label: `${city.name} (${city.department})` }
  }

  const dept = HAITI_DEPARTMENTS.find(
    (d) => normalize(d.name) === normAlias || normalize(d.capital) === normAlias,
  )
  if (dept) {
    return { coordinates: dept.center, label: `${dept.capital} (${dept.name})` }
  }

  return { coordinates: fallbackCoords, label: clean }
}

function resolveEstablishmentTarget(idOrQuery, list) {
  if (idOrQuery?.id) {
    const byId = list.find((item) => item.id === idOrQuery.id)
    if (byId) return byId
  }
  const q = normalize(idOrQuery?.query || '')
  if (!q) return null
  const exactShort = list.find((item) => normalize(item.shortName) === q)
  if (exactShort) return exactShort
  const partialName = list.find((item) => normalize(item.name).includes(q) || normalize(item.shortName).includes(q))
  if (partialName) return partialName
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3)
  if (tokens.length > 0) {
    return (
      list.find((item) => {
        const hay = normalize(`${item.name} ${item.shortName} ${item.commune} ${(item.programs || []).join(' ')}`)
        return tokens.every((t) => hay.includes(t))
      }) || null
    )
  }
  return null
}

function normalizeTravelMode(mode) {
  if (mode === 'walking' || mode === 'foot') return 'foot'
  if (mode === 'cycling' || mode === 'bike') return 'bike'
  if (mode === 'moto') return 'moto'
  return 'driving'
}

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.warn('[EduMaps canvas]', error?.message || error)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-bg px-6 text-center">
        <p className="font-title text-base font-bold text-text">
          La vue cartographique 3D n’a pas pu être initialisée sur ce navigateur.
        </p>
        <p className="mt-1 max-w-md text-xs text-muted">
          Tu peux continuer à rechercher les établissements, consulter les fiches, comparer les formations et calculer des itinéraires depuis le panneau latéral.
        </p>
      </div>
    )
  }
}

export default function EduMaps() {
  const { themeMode, addToast, syncEduMapsFavorites } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const mapRef = useRef(null)
  const routeAbortRef = useRef(null)

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches)

  // Mode cartographique 2D / 3D, fond, relief, circulation
  const [viewMode, setViewMode] = useState('2d')
  const [basemap, setBasemap] = useState('plan') // 'plan' | 'satellite'
  const [reliefEnabled, setReliefEnabled] = useState(false)
  const [trafficEnabled, setTrafficEnabled] = useState(false)
  const [layersOpen, setLayersOpen] = useState(false)
  const [camera, setCamera] = useState({ zoom: 7.7, pitch: 0, bearing: 0 })

  // Données & découverte OSM
  const [osmSchools, setOsmSchools] = useState([])
  const [loadingOsm, setLoadingOsm] = useState(false)

  // Recherche & Filtres
  const [query, setQuery] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedDepartment, setSelectedDepartment] = useState('all')
  const [verificationFilter, setVerificationFilter] = useState('all')

  // Panneaux (gauche, fiche droite, mobile bottom sheet)
  const [leftOpen, setLeftOpen] = useState(true)
  const [leftTab, setLeftTab] = useState('explore')
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)

  // Sélection, favoris, comparateur
  const [selectedEstablishment, setSelectedEstablishment] = useState(null)
  const [favorites, setFavorites] = useState(() => getEduMapsFavorites())
  const [compareIds, setCompareIds] = useState(() => getEduMapsCompare())
  const [compareModalOpen, setCompareModalOpen] = useState(false)

  // Géolocalisation utilisateur
  const [userLocation, setUserLocation] = useState(null)
  const [locatingUser, setLocatingUser] = useState(false)

  // Itinéraires & Navigation 3D
  const [travelMode, setTravelMode] = useState('driving')
  const [originCoords, setOriginCoords] = useState([-72.3388, 18.5465]) // Port-au-Prince par défaut
  const [originLabel, setOriginLabel] = useState('Port-au-Prince (Ouest)')
  const [destinationEst, setDestinationEst] = useState(null)
  const [pickingOriginOnMap, setPickingOriginOnMap] = useState(false)
  const [distanceUnit, setDistanceUnit] = useState(() => getDistanceUnit())
  const [avoidMotorways, setAvoidMotorways] = useState(false)
  const [avoidFerries, setAvoidFerries] = useState(false)
  const [routes, setRoutes] = useState([])
  const [activeRouteIndex, setActiveRouteIndex] = useState(0)
  const [routingLoading, setRoutingLoading] = useState(false)
  const [routingError, setRoutingError] = useState('')
  const [navigating, setNavigating] = useState(false)
  const [navStepIndex, setNavStepIndex] = useState(0)

  const allEstablishments = useMemo(
    () => [...EDUMAPS_ESTABLISHMENTS, ...osmSchools],
    [osmSchools],
  )

  const selectedIdRef = useRef(null)
  selectedIdRef.current = selectedEstablishment?.id || null

  // Restauration depuis un lien partagé (?school=..., ?dest=..., ?from=..., ?q=..., ?dept=...)
  useEffect(() => {
    const schoolId = searchParams.get('school')
    const destParam = searchParams.get('dest')
    const fromParam = searchParams.get('from')
    const queryParam = searchParams.get('q')
    const deptParam = searchParams.get('dept')
    const modeParam = searchParams.get('mode')

    if (queryParam !== null && queryParam !== query) {
      setQuery(queryParam)
      setLeftTab('explore')
      setLeftOpen(true)
    }

    if (deptParam) {
      const dept = HAITI_DEPARTMENTS.find((d) => normalize(d.id) === normalize(deptParam))
      if (dept) {
        setSelectedDepartment(dept.id)
        setTimeout(() => mapRef.current?.flyTo(dept.center, dept.zoom), 200)
      }
    }

    if (fromParam) {
      const resolvedOrigin = resolveOriginPlace(fromParam, [-72.3388, 18.5465], 'Port-au-Prince (Ouest)')
      setOriginCoords(resolvedOrigin.coordinates)
      setOriginLabel(resolvedOrigin.label)
    }

    if (modeParam && ['driving', 'walking', 'cycling', 'foot', 'bike', 'moto'].includes(modeParam)) {
      setTravelMode(normalizeTravelMode(modeParam))
    }

    if (destParam) {
      const destEst = resolveEstablishmentTarget({ id: destParam, query: destParam }, EDUMAPS_ESTABLISHMENTS)
      if (destEst) {
        setDestinationEst(destEst)
        setSelectedEstablishment(destEst)
        setLeftTab('directions')
        setLeftOpen(true)
        setMobileSheetOpen(true)
        return
      }
    }

    if (schoolId && selectedIdRef.current !== schoolId) {
      const found = EDUMAPS_ESTABLISHMENTS.find((item) => item.id === schoolId)
      if (found) {
        setSelectedEstablishment(found)
        setMobileSheetOpen(true)
        // Centrage uniquement si des coordonnées exploitables existent (jamais de panique sans coordonnées).
        if (Array.isArray(found.coordinates) && found.coordinates.length >= 2) {
          setTimeout(() => mapRef.current?.flyTo(found.coordinates, 15), 250)
        }
      }
    }
  }, [searchParams]) // eslint-disable-line react-hooks/exhaustive-deps

  // Enregistrement auprès du dispatcher TS-Agent 01 pour piloter la carte (map.*)
  useEffect(() => {
    return registerMapController({
      setFilter: (payload = {}) => {
        if (payload.query !== undefined) setQuery(String(payload.query || ''))
        if (payload.categories !== undefined) {
          setSelectedCategories(Array.isArray(payload.categories) ? payload.categories : [])
        }
        if (payload.department !== undefined) {
          const deptVal = String(payload.department || 'all')
          setSelectedDepartment(deptVal)
          const dept = HAITI_DEPARTMENTS.find((d) => d.id.toLowerCase() === deptVal.toLowerCase())
          if (dept) mapRef.current?.flyTo(dept.center, dept.zoom)
        }
        if (payload.verificationFilter !== undefined) {
          setVerificationFilter(payload.verificationFilter)
        }
        setLeftTab('explore')
        setLeftOpen(true)
      },
      fitBounds: (payload = {}) => {
        if (payload.department) {
          const dept = HAITI_DEPARTMENTS.find(
            (d) => d.id.toLowerCase() === String(payload.department).toLowerCase(),
          )
          if (dept) {
            mapRef.current?.flyTo(dept.center, payload.zoom || dept.zoom)
            return
          }
        }
        if (Array.isArray(payload.center) && payload.center.length >= 2) {
          mapRef.current?.flyTo(payload.center, payload.zoom || 13)
          return
        }
        if (Array.isArray(payload.bounds) && payload.bounds.length >= 4) {
          const [w, s, e, n] = payload.bounds
          mapRef.current?.fitRouteBounds([
            [w, s],
            [e, n],
          ])
        }
      },
      openCard: ({ establishmentId } = {}) => {
        const found = EDUMAPS_ESTABLISHMENTS.find((item) => item.id === establishmentId)
        if (found) {
          setSelectedEstablishment(found)
          setMobileSheetOpen(true)
          setTimeout(() => mapRef.current?.flyTo(found.coordinates, 15), 150)
        }
      },
      compare: ({ establishmentIds } = {}) => {
        const ids = Array.isArray(establishmentIds) ? establishmentIds : []
        const validIds = ids
          .filter((id) => EDUMAPS_ESTABLISHMENTS.some((item) => item.id === id))
          .slice(0, 4)
        if (validIds.length > 0) {
          setCompareIds(validIds)
          saveEduMapsCompare(validIds)
          setCompareModalOpen(true)
        }
      },
      route: (payload = {}) => {
        const target = resolveEstablishmentTarget(
          { id: payload.destinationId, query: payload.destinationQuery },
          EDUMAPS_ESTABLISHMENTS,
        )
        if (
          Array.isArray(payload.originCoords) &&
          payload.originCoords.length >= 2 &&
          Number.isFinite(payload.originCoords[0]) &&
          Number.isFinite(payload.originCoords[1])
        ) {
          setOriginCoords(payload.originCoords)
          setOriginLabel(payload.originLabel || 'Point de départ choisi')
        } else if (payload.originLabel) {
          const resolvedOrigin = resolveOriginPlace(
            payload.originLabel,
            [-72.3388, 18.5465],
            'Port-au-Prince (Ouest)',
          )
          setOriginCoords(resolvedOrigin.coordinates)
          setOriginLabel(resolvedOrigin.label)
        }
        if (payload.travelMode) {
          setTravelMode(normalizeTravelMode(payload.travelMode))
        }
        if (target) {
          setDestinationEst(target)
          setSelectedEstablishment(target)
          setLeftTab('directions')
          setLeftOpen(true)
          setMobileSheetOpen(true)
          setTimeout(() => mapRef.current?.flyTo(target.coordinates, 13.5), 180)
        } else if (payload.destinationQuery) {
          setQuery(String(payload.destinationQuery))
          setLeftTab('directions')
          setLeftOpen(true)
        }
      },
    })
  }, [])

  // Filtrage des établissements
  const filteredEstablishments = useMemo(() => {
    const q = normalize(query)
    return allEstablishments.filter((item) => {
      if (selectedDepartment !== 'all' && item.department !== selectedDepartment) return false
      if (verificationFilter === 'confirmed' && item.verificationStatus !== 'confirmed') return false
      if (verificationFilter === 'partial_verify' && item.verificationStatus === 'confirmed') return false
      if (selectedCategories.length > 0) {
        const cats = item.categories?.length ? item.categories : [item.category]
        if (!cats.some((c) => selectedCategories.includes(c))) return false
      }
      if (q) {
        const hay = normalize(
          `${item.name} ${item.shortName} ${item.commune} ${item.department} ${item.neighborhood} ${item.address} ${(item.programs || []).join(' ')}`,
        )
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [allEstablishments, query, selectedCategories, selectedDepartment, verificationFilter])

  const activeFilterCount =
    selectedCategories.length +
    (selectedDepartment !== 'all' ? 1 : 0) +
    (verificationFilter !== 'all' ? 1 : 0)

  const handleResetFilters = () => {
    setQuery('')
    setSelectedCategories([])
    setSelectedDepartment('all')
    setVerificationFilter('all')
    mapRef.current?.resetHaiti()
  }

  const handleToggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    )
  }

  const handleSelectDepartment = (deptId) => {
    setSelectedDepartment(deptId)
    if (deptId === 'all') {
      mapRef.current?.resetHaiti()
      return
    }
    const dept = HAITI_DEPARTMENTS.find((d) => d.id === deptId)
    if (dept) mapRef.current?.flyTo(dept.center, dept.zoom)
  }

  const handleSelectEstablishment = useCallback((est) => {
    setSelectedEstablishment(est)
    setMobileSheetOpen(true)
    mapRef.current?.flyTo(est.coordinates, Math.max(14.5, camera.zoom))
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('school', est.id)
      return next
    }, { replace: true })
  }, [camera.zoom, setSearchParams])

  const handleCloseSheet = useCallback(() => {
    setSelectedEstablishment(null)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('school')
      return next
    }, { replace: true })
  }, [setSearchParams])

  const handleSelectPlace = (place) => {
    mapRef.current?.flyTo(place.coordinates, place.zoom || 13)
  }

  const handleToggleFavorite = (id) => {
    setFavorites((prev) => {
      const exists = prev.includes(id)
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id]
      syncEduMapsFavorites(next)
      addToast?.(exists ? 'Retiré des favoris EduMaps.' : 'Établissement enregistré dans vos favoris.', 'info')
      return next
    })
  }

  const handleToggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id)
        saveEduMapsCompare(next)
        return next
      }
      if (prev.length >= 4) {
        addToast?.('Maximum 4 établissements dans le comparateur.', 'info')
        return prev
      }
      const next = [...prev, id]
      saveEduMapsCompare(next)
      addToast?.('Ajouté au comparateur EduMaps.', 'info')
      return next
    })
  }

  const handleLocateUser = useCallback((alsoSetOrigin = false) => {
    if (!navigator.geolocation) {
      addToast?.('La géolocalisation n’est pas disponible sur ce navigateur.', 'danger')
      return
    }
    setLocatingUser(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setLocatingUser(false)
        if (!isWithinHaitiBounds([loc.lng, loc.lat])) {
          addToast?.(
            'Position GPS détectée hors d’Haïti : la carte reste verrouillée sur le territoire haïtien.',
            'info',
          )
          return
        }
        setUserLocation(loc)
        if (alsoSetOrigin) {
          setOriginCoords([loc.lng, loc.lat])
          setOriginLabel('Ma position GPS actuelle')
        }
        mapRef.current?.flyTo([loc.lng, loc.lat], 14.5)
        addToast?.('Position GPS détectée en Haïti.', 'success')
      },
      (err) => {
        setLocatingUser(false)
        const msg =
          err.code === 1
            ? 'Autorisation de géolocalisation refusée.'
            : 'Impossible de déterminer ta position GPS.'
        addToast?.(msg, 'danger')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    )
  }, [addToast])

  const handleLoadOsmSchools = async () => {
    const bounds = mapRef.current?.getBounds()
    if (!bounds) return
    setLoadingOsm(true)
    try {
      const fetched = await fetchOsmSchoolsInBounds(bounds)
      setOsmSchools((prev) => {
        const map = new Map(prev.map((item) => [item.id, item]))
        for (const item of fetched) map.set(item.id, item)
        return [...map.values()]
      })
      addToast?.(`${fetched.length} établissement(s) OpenStreetMap chargés (marqués « À vérifier »).`, 'info')
    } catch (error) {
      if (error?.message === 'ZOOM_REQUIRED') {
        addToast?.('Zoome un peu plus sur une ville ou un quartier avant de charger les écoles OSM.', 'info')
      } else {
        addToast?.('Impossible de contacter OpenStreetMap Overpass pour le moment.', 'danger')
      }
    } finally {
      setLoadingOsm(false)
    }
  }

  // Calcul OSRM automatique dès que départ, arrivée, mode ou options changent
  const computeActiveRoute = useCallback(async () => {
    if (!originCoords || !destinationEst) {
      setRoutes([])
      return
    }
    routeAbortRef.current?.abort()
    const controller = new AbortController()
    routeAbortRef.current = controller
    setRoutingLoading(true)
    setRoutingError('')
    try {
      const result = await calculateRoute({
        origin: originCoords,
        destination: destinationEst.coordinates,
        mode: travelMode,
        avoidMotorways,
        avoidFerries,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      setRoutes(result.routes)
      setActiveRouteIndex(0)
      setNavStepIndex(0)
      const primary = result.routes[0]
      if (primary?.geometry?.coordinates?.length) {
        mapRef.current?.fitRouteBounds(primary.geometry.coordinates)
      }
    } catch (error) {
      if (error?.name !== 'AbortError' && !controller.signal.aborted) {
        setRoutingError('Impossible de calculer cet itinéraire pour le moment.')
      }
    } finally {
      if (!controller.signal.aborted) {
        setRoutingLoading(false)
      }
    }
  }, [originCoords, destinationEst, travelMode, avoidMotorways, avoidFerries])

  useEffect(() => {
    if (!destinationEst || !originCoords) {
      routeAbortRef.current?.abort()
      setRoutes([])
      return undefined
    }
    computeActiveRoute()
    return () => {
      routeAbortRef.current?.abort()
    }
  }, [computeActiveRoute, destinationEst, originCoords])

  const handleStartDirectionsTo = (est) => {
    setDestinationEst(est)
    setLeftTab('directions')
    setLeftOpen(true)
    setMobileSheetOpen(true)
    if (userLocation) {
      setOriginCoords([userLocation.lng, userLocation.lat])
      setOriginLabel('Ma position GPS actuelle')
    }
  }

  const handleSwapEndpoints = () => {
    if (!destinationEst || !originCoords) return
    const matchingOriginSchool = allEstablishments.find(
      (item) =>
        Math.abs(item.coordinates[0] - originCoords[0]) < 0.0002 &&
        Math.abs(item.coordinates[1] - originCoords[1]) < 0.0002,
    )
    const prevDest = destinationEst
    setOriginCoords(prevDest.coordinates)
    setOriginLabel(prevDest.name)
    if (matchingOriginSchool && matchingOriginSchool.id !== prevDest.id) {
      setDestinationEst(matchingOriginSchool)
    } else {
      setDestinationEst(null)
      setRoutes([])
      addToast?.('Départ placé sur cet établissement. Choisis maintenant la destination.', 'info')
    }
  }

  const handleShare = async (est) => {
    const url = new URL(window.location.href)
    if (est) url.searchParams.set('school', est.id)
    const shareUrl = url.toString()
    const shareData = {
      title: est ? `${est.name} — EduMaps Haïti` : 'EduMaps — Carte éducative d’Haïti',
      text: est
        ? `${est.name} (${est.commune}, ${est.department}) sur EduMaps`
        : 'Explore les écoles, lycées, universités et centres techniques d’Haïti sur EduMaps.',
      url: shareUrl,
    }
    const fallbackCopy = () => {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = shareUrl
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(textarea)
        return ok
      } catch {
        return false
      }
    }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
        return
      }
    } catch (error) {
      if (error?.name === 'AbortError') return
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        addToast?.('Lien copié dans le presse-papiers !', 'success')
        return
      }
    } catch {
      /* fallback below */
    }
    if (fallbackCopy()) {
      addToast?.('Lien copié dans le presse-papiers !', 'success')
    } else {
      addToast?.('Partage ou copie impossible sur ce navigateur.', 'warning')
    }
  }

  const handleStartNavigation = () => {
    const active = routes[activeRouteIndex]
    if (!active || !active.steps?.length) return
    setNavigating(true)
    setNavStepIndex(0)
    setViewMode('3d')
    setLeftOpen(false)
    setSelectedEstablishment(null)
    setMobileSheetOpen(false)
    const firstLoc = active.steps[0]?.location || originCoords
    mapRef.current?.flyTo(firstLoc, 16.2, { pitch: 62 })
  }

  const handleNavStepChange = (nextIdx) => {
    const active = routes[activeRouteIndex]
    if (!active) return
    const bounded = Math.max(0, Math.min(nextIdx, active.steps.length - 1))
    setNavStepIndex(bounded)
    const step = active.steps[bounded]
    if (step?.location) {
      mapRef.current?.flyTo(step.location, 16.2, { pitch: 62 })
    }
  }

  const activeRoute = routes[activeRouteIndex] || null
  const activeNavStep = navigating && activeRoute ? activeRoute.steps[navStepIndex] : null
  const compareSchools = allEstablishments.filter((item) => compareIds.includes(item.id))

  return (
    <div className="relative h-full w-full overflow-hidden bg-bg">
      {/* === CARTE MAPLIBRE PLEIN ÉCRAN === */}
      <CanvasErrorBoundary>
        <EduMapsCanvas
          ref={mapRef}
          establishments={filteredEstablishments}
          selectedEstablishment={selectedEstablishment}
          onSelectEstablishment={handleSelectEstablishment}
          basemap={basemap}
          dark={isDark}
          viewMode={viewMode}
          reliefEnabled={reliefEnabled}
          trafficEnabled={trafficEnabled}
          routes={routes}
          activeRouteIndex={activeRouteIndex}
          onSelectRouteIndex={(idx) => {
            setActiveRouteIndex(idx)
            const r = routes[idx]
            if (r?.geometry?.coordinates) mapRef.current?.fitRouteBounds(r.geometry.coordinates)
          }}
          routeOrigin={destinationEst ? originCoords : null}
          routeDestination={destinationEst ? destinationEst.coordinates : null}
          userLocation={userLocation}
          pickingOriginOnMap={pickingOriginOnMap}
          onPickOriginCoord={(coords) => {
            setOriginCoords(coords)
            setOriginLabel(`Point carte (${coords[1].toFixed(4)}, ${coords[0].toFixed(4)})`)
            setPickingOriginOnMap(false)
          }}
          onCameraChange={setCamera}
          activeNavStep={activeNavStep}
        />
      </CanvasErrorBoundary>

      {/* === MODE GUIDAGE ACTIF (HUD 3D) === */}
      {navigating && activeRoute && (
        <Suspense fallback={null}>
          <NavigationHud
            route={activeRoute}
            destinationName={destinationEst?.name || 'Destination'}
            stepIndex={navStepIndex}
            onStepChange={handleNavStepChange}
            distanceUnit={distanceUnit}
            onExit={() => {
              setNavigating(false)
              setLeftOpen(true)
            }}
          />
        </Suspense>
      )}

      {/* === BARRE DE RECHERCHE FLOTTANTE EN HAUT === */}
      {!navigating && (
        <div className="pointer-events-none absolute inset-x-[12px] top-[12px] z-30 flex items-center justify-between gap-[12px] lg:inset-x-[16px]">
          <EduMapsSearch
            establishments={allEstablishments}
            query={query}
            onQueryChange={setQuery}
            onSelectEstablishment={handleSelectEstablishment}
            onSelectPlace={handleSelectPlace}
            panelOpen={typeof window !== 'undefined' && window.innerWidth < 1024 ? mobileSheetOpen : leftOpen}
            onTogglePanel={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setMobileSheetOpen((v) => !v)
              } else {
                setLeftOpen((v) => !v)
              }
            }}
            activeFilterCount={activeFilterCount}
            onResetFilters={handleResetFilters}
          />

          {/* Raccourcis rapides Catégories + TS-Agent 01 sur grand écran */}
          <div className="pointer-events-auto hidden lg:flex min-w-0 max-w-full overflow-x-auto no-scrollbar shrink items-center gap-[4px] rounded-xl border border-line bg-surface/95 p-[6px] shadow-soft backdrop-blur-sm">
            {EDUMAPS_CATEGORIES.slice(0, 5).map((cat) => {
              const active = selectedCategories.includes(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleToggleCategory(cat.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-text-soft hover:bg-surface-2 hover:text-text'
                  }`}
                >
                  {cat.shortLabel}
                </button>
              )
            })}
            <Link
              to={`/chat?q=${encodeURIComponent(
                selectedEstablishment
                  ? `Parle-moi de ${selectedEstablishment.name} (${selectedEstablishment.commune}) et des pistes similaires sur EduMaps.`
                  : `Aide-moi à trouver une formation adaptée sur EduMaps${selectedDepartment !== 'all' ? ` dans le département ${selectedDepartment}` : ''}.`,
              )}`}
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-on-primary whitespace-nowrap"
            >
              <Sparkles size={13} aria-hidden="true" /> Demander à Edupath AI
            </Link>
          </div>
        </div>
      )}

      {/* === PANNEAU LATÉRAL GAUCHE (ORDINATEUR) === */}
      {leftOpen && !navigating && (
        <div className="pointer-events-auto absolute bottom-[16px] left-[16px] top-[72px] z-20 hidden w-[310px] xl:w-[348px] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift lg:block">
          <EduMapsSidebar
            activeTab={leftTab}
            onTabChange={setLeftTab}
            onClose={() => setLeftOpen(false)}
            allEstablishments={allEstablishments}
            filteredEstablishments={filteredEstablishments}
            selectedCategories={selectedCategories}
            onToggleCategory={handleToggleCategory}
            onClearCategories={() => setSelectedCategories([])}
            selectedDepartment={selectedDepartment}
            onSelectDepartment={handleSelectDepartment}
            verificationFilter={verificationFilter}
            onVerificationFilterChange={setVerificationFilter}
            selectedEstablishment={selectedEstablishment}
            onSelectEstablishment={handleSelectEstablishment}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => setCompareModalOpen(true)}
            userLocation={userLocation}
            locatingUser={locatingUser}
            onLoadOsmSchools={handleLoadOsmSchools}
            loadingOsm={loadingOsm}
            osmLoadedCount={osmSchools.length}
            travelMode={travelMode}
            onTravelModeChange={setTravelMode}
            originLabel={originLabel}
            originCoords={originCoords}
            onUseMyLocationOrigin={() => handleLocateUser(true)}
            onSelectOriginCoords={(coords, label) => {
              setOriginCoords(coords)
              setOriginLabel(label)
            }}
            onStartPickOriginOnMap={() => setPickingOriginOnMap((v) => !v)}
            pickingOriginOnMap={pickingOriginOnMap}
            destinationEst={destinationEst}
            onSelectDestinationEst={setDestinationEst}
            onSwapEndpoints={handleSwapEndpoints}
            distanceUnit={distanceUnit}
            onDistanceUnitChange={(u) => {
              setDistanceUnit(u)
              saveDistanceUnit(u)
            }}
            avoidMotorways={avoidMotorways}
            onAvoidMotorwaysChange={setAvoidMotorways}
            avoidFerries={avoidFerries}
            onAvoidFerriesChange={setAvoidFerries}
            routes={routes}
            activeRouteIndex={activeRouteIndex}
            onSelectRouteIndex={setActiveRouteIndex}
            routingLoading={routingLoading}
            routingError={routingError}
            onRecalculateRoute={computeActiveRoute}
            onStartNavigation={handleStartNavigation}
            onShareRoute={() => handleShare(destinationEst)}
            onFocusStep={(step) => {
              if (step?.location) mapRef.current?.flyTo(step.location, 15.5)
            }}
          />
        </div>
      )}

      {/* === FICHE D'ÉTABLISSEMENT À DROITE (ORDINATEUR) === */}
      {selectedEstablishment && !navigating && (
        <div className="pointer-events-auto absolute bottom-[16px] right-[64px] top-[72px] z-20 hidden w-[320px] xl:w-[372px] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift lg:block">
          <EstablishmentSheet
            establishment={selectedEstablishment}
            onClose={handleCloseSheet}
            isFavorite={favorites.includes(selectedEstablishment.id)}
            onToggleFavorite={handleToggleFavorite}
            isCompared={compareIds.includes(selectedEstablishment.id)}
            onToggleCompare={handleToggleCompare}
            onDirections={handleStartDirectionsTo}
            onShare={handleShare}
          />
        </div>
      )}

      {/* === SÉLECTEUR DE COUCHES EN BAS À GAUCHE === */}
      {!navigating && (
        <div
          className={`pointer-events-auto absolute bottom-[76px] z-20 transition-all lg:bottom-[16px] ${
            mobileSheetOpen ? 'hidden lg:block' : ''
          } ${
            leftOpen ? 'left-[12px] lg:left-[338px] xl:left-[376px]' : 'left-[12px] lg:left-[16px]'
          }`}
        >
          {layersOpen && (
            <div className="mb-2 w-[min(260px,calc(100vw-80px))] animate-fade-up rounded-2xl border border-line bg-surface p-3 shadow-lift">
              <p className="mb-2 text-sm font-bold text-text">Fonds & Couches d’Haïti</p>
              <div className="mb-2.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBasemap('plan')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                    basemap === 'plan'
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface-2 text-text-soft'
                  }`}
                >
                  <MapIcon size={14} aria-hidden="true" /> Plan
                </button>
                <button
                  type="button"
                  onClick={() => setBasemap('satellite')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                    basemap === 'satellite'
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface-2 text-text-soft'
                  }`}
                >
                  <Globe2 size={14} aria-hidden="true" /> Satellite
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setReliefEnabled((v) => !v)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-medium transition-colors ${
                    reliefEnabled || viewMode === '3d'
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface text-text-soft'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Mountain size={14} aria-hidden="true" /> Relief & Montagnes
                  </span>
                  <span className="text-xs font-bold">
                    {reliefEnabled || viewMode === '3d' ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTrafficEnabled((v) => !v)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-medium transition-colors ${
                    trafficEnabled
                      ? 'border-accent bg-accent-soft text-on-accent'
                      : 'border-line bg-surface text-text-soft'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <TrafficCone size={14} aria-hidden="true" /> Axes & Trafic
                  </span>
                  <span className="text-xs font-bold">{trafficEnabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {trafficEnabled && (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-accent/30 bg-accent-soft p-2 text-xs leading-snug text-on-accent">
                  <AlertCircle size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Aucune source publique fiable de trafic temps réel n’est disponible pour Haïti. Les grands axes nationaux (RN1–RN7) sont affichés à titre indicatif.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => setLayersOpen((v) => !v)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-[12px] py-[8px] text-xs sm:text-sm font-semibold text-text shadow-lift hover:bg-surface-2"
            >
              <Layers size={15} className="text-primary" aria-hidden="true" />
              <span>{basemap === 'satellite' ? 'Satellite' : 'Plan'}</span>
            </button>
            {compareIds.length >= 2 && (
              <button
                type="button"
                onClick={() => setCompareModalOpen(true)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-accent bg-accent px-[12px] py-[8px] text-xs sm:text-sm font-bold text-on-accent shadow-lift hover:bg-accent-strong tabular-nums"
              >
                <GitCompare size={14} aria-hidden="true" />
                <span>Comparer ({compareIds.length})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* === CONTRÔLES FLOTTANTS EN BAS À DROITE (2D/3D, BOUSSOLE, GPS, ZOOM) === */}
      <div className={`pointer-events-auto absolute bottom-[76px] right-[12px] z-20 flex flex-col items-end gap-[8px] lg:bottom-[16px] lg:right-[16px] ${mobileSheetOpen && !navigating ? 'hidden lg:flex' : ''}`}>
        {/* Bascule fluide 2D <-> 3D */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === '2d' ? '3d' : '2d'))}
            className={`flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center text-xs font-bold transition-colors ${
              viewMode === '3d'
                ? 'bg-primary text-on-primary'
                : 'bg-surface text-text hover:bg-surface-2'
            }`}
            aria-label={viewMode === '3d' ? 'Passer en mode 2D' : 'Passer en mode 3D'}
            title={viewMode === '3d' ? 'Mode 3D actif — revenir en 2D' : 'Explorer en 3D (relief & bâtiments)'}
          >
            {viewMode === '3d' ? '3D' : '2D'}
          </button>
          {viewMode === '3d' && (
            <>
              <button
                type="button"
                onClick={() => mapRef.current?.rotateBy(35)}
                className="flex h-11 w-11 lg:h-9 lg:w-10 items-center justify-center border-t border-line text-text-soft hover:bg-surface-2 hover:text-text"
                aria-label="Pivoter la caméra 3D"
                title="Pivoter la caméra"
              >
                <RotateCw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.setTilt(camera.pitch > 40 ? 28 : 62)}
                className="flex h-11 w-11 lg:h-9 lg:w-10 items-center justify-center border-t border-line text-text-soft hover:bg-surface-2 hover:text-text"
                aria-label="Ajuster l’inclinaison 3D"
                title="Inclinaison terrain"
              >
                <Box size={15} aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Boussole & Géolocalisation */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
          <button
            type="button"
            onClick={() => mapRef.current?.resetNorth()}
            className="flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center text-text-soft hover:bg-surface-2 hover:text-text"
            aria-label="Réorienter vers le Nord"
            title="Boussole — Nord"
          >
            <Compass
              size={18}
              style={{ transform: `rotate(${-(Number.isFinite(camera?.bearing) ? camera.bearing : 0)}deg)` }}
              className={Math.abs(camera?.bearing || 0) > 2 ? 'text-accent-strong' : ''}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => handleLocateUser(false)}
            disabled={locatingUser}
            className="flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center border-t border-line text-primary hover:bg-surface-2"
            aria-label="Ma position GPS"
            title="Me localiser"
          >
            <Crosshair size={18} className={locatingUser ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.resetHaiti()}
            className="flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center border-t border-line text-text-soft hover:bg-surface-2 hover:text-text"
            aria-label="Vue d’ensemble d’Haïti"
            title="Tout Haïti"
          >
            <Maximize2 size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Zoom + / - */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center text-text hover:bg-surface-2"
            aria-label="Zoom avant"
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-11 w-11 lg:h-10 lg:w-10 items-center justify-center border-t border-line text-text hover:bg-surface-2"
            aria-label="Zoom arrière"
          >
            <Minus size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* === BARRE & PANNEAU INFÉRIEUR MOBILE === */}
      {!navigating && (
        <div className="pointer-events-auto absolute inset-x-[12px] bottom-[12px] z-30 lg:hidden">
          {!mobileSheetOpen ? (
            <div className="flex items-center justify-between gap-[8px] rounded-2xl border border-line bg-surface/95 p-[8px] shadow-lift backdrop-blur-md">
              <button
                type="button"
                onClick={() => {
                  setLeftTab('explore')
                  setMobileSheetOpen(true)
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-[12px] py-[8px] text-sm font-semibold text-on-primary shadow-soft"
              >
                <List size={15} aria-hidden="true" />
                Liste ({filteredEstablishments.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab('directions')
                  setMobileSheetOpen(true)
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-2 px-[12px] py-[8px] text-sm font-semibold text-text"
              >
                <Navigation size={15} className="text-primary" aria-hidden="true" />
                Itinéraire
              </button>
            </div>
          ) : (
            <div className="h-[62dvh] max-h-[calc(100dvh-130px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
              {selectedEstablishment ? (
                <EstablishmentSheet
                  establishment={selectedEstablishment}
                  onClose={handleCloseSheet}
                  isFavorite={favorites.includes(selectedEstablishment.id)}
                  onToggleFavorite={handleToggleFavorite}
                  isCompared={compareIds.includes(selectedEstablishment.id)}
                  onToggleCompare={handleToggleCompare}
                  onDirections={handleStartDirectionsTo}
                  onShare={handleShare}
                />
              ) : (
                <EduMapsSidebar
                  activeTab={leftTab}
                  onTabChange={setLeftTab}
                  onClose={() => setMobileSheetOpen(false)}
                  allEstablishments={allEstablishments}
                  filteredEstablishments={filteredEstablishments}
                  selectedCategories={selectedCategories}
                  onToggleCategory={handleToggleCategory}
                  onClearCategories={() => setSelectedCategories([])}
                  selectedDepartment={selectedDepartment}
                  onSelectDepartment={handleSelectDepartment}
                  verificationFilter={verificationFilter}
                  onVerificationFilterChange={setVerificationFilter}
                  selectedEstablishment={selectedEstablishment}
                  onSelectEstablishment={handleSelectEstablishment}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  compareIds={compareIds}
                  onToggleCompare={handleToggleCompare}
                  onOpenCompare={() => setCompareModalOpen(true)}
                  userLocation={userLocation}
                  locatingUser={locatingUser}
                  onLoadOsmSchools={handleLoadOsmSchools}
                  loadingOsm={loadingOsm}
                  osmLoadedCount={osmSchools.length}
                  travelMode={travelMode}
                  onTravelModeChange={setTravelMode}
                  originLabel={originLabel}
                  originCoords={originCoords}
                  onUseMyLocationOrigin={() => handleLocateUser(true)}
                  onSelectOriginCoords={(coords, label) => {
                    setOriginCoords(coords)
                    setOriginLabel(label)
                  }}
                  onStartPickOriginOnMap={() => {
                    setPickingOriginOnMap(true)
                    setMobileSheetOpen(false)
                  }}
                  pickingOriginOnMap={pickingOriginOnMap}
                  destinationEst={destinationEst}
                  onSelectDestinationEst={setDestinationEst}
                  onSwapEndpoints={handleSwapEndpoints}
                  distanceUnit={distanceUnit}
                  onDistanceUnitChange={(u) => {
                    setDistanceUnit(u)
                    saveDistanceUnit(u)
                  }}
                  avoidMotorways={avoidMotorways}
                  onAvoidMotorwaysChange={setAvoidMotorways}
                  avoidFerries={avoidFerries}
                  onAvoidFerriesChange={setAvoidFerries}
                  routes={routes}
                  activeRouteIndex={activeRouteIndex}
                  onSelectRouteIndex={setActiveRouteIndex}
                  routingLoading={routingLoading}
                  routingError={routingError}
                  onRecalculateRoute={computeActiveRoute}
                  onStartNavigation={handleStartNavigation}
                  onShareRoute={() => handleShare(destinationEst)}
                  onFocusStep={(step) => {
                    if (step?.location) {
                      setMobileSheetOpen(false)
                      mapRef.current?.flyTo(step.location, 15.5)
                    }
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* === COMPARATEUR CÔTE À CÔTE === */}
      {compareModalOpen && (
        <Suspense fallback={null}>
          <CompareModal
            open={compareModalOpen}
            onClose={() => setCompareModalOpen(false)}
            establishments={compareSchools}
            userLocation={userLocation}
            onRemove={handleToggleCompare}
            onDirections={handleStartDirectionsTo}
          />
        </Suspense>
      )}
    </div>
  )
}
