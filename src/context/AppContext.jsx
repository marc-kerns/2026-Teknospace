/* Ce fichier centralise l’état de l’interface : session serveur, profil,
   filières publiques, ressources personnelles, thème et préférences locales.
   Les ressources et les autorisations ne viennent plus du localStorage :
   elles sont chargées depuis l’API, qui décide ce que chaque rôle peut voir. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { ensureLanguageLoaded, fr, getActiveLanguage, isSupportedLanguage, setDictionaryLanguage } from '../i18n/fr'
import { api, isDemoMode, setCsrfToken } from '../lib/api'
import { addToast as pushToast, dismissToast as removeToast } from '../lib/toastStore'
import {
  auth,
  deleteUserCloudDataFromFirestore,
  loadAssessmentFromFirestore,
  loadJourneyPreferencesFromFirestore,
  loadUserProfileFromFirestore,
  reloadCurrentUser,
  resendVerificationEmail as firebaseResendVerification,
  resetUserProfileCloudDataFromFirestore,
  signOutFirebase,
  syncAssessmentToFirestore,
  syncJourneyPreferencesToFirestore,
  syncUserProfileToFirestore,
} from '../lib/firebase'
import { DEMO_KEYS, removeDemo, resetAllDemo, writeDemo } from '../lib/demoStore'
import { clearDemoDocuments } from '../lib/demoDocuments'
import { getEduMapsFavorites, saveEduMapsFavorites } from '../lib/edumaps/storage'
import { isSeriesLevel, scoreSeries } from '../data/scoring'
import {
  applyTheme as applyThemeToDocument,
  clearAllData,
  getActivity,
  getAssistantReports,
  getComparedResources,
  getComparedSeries,
  getGuideChecklist,
  getNotifications,
  getResourceViews,
  getRoadmap,
  getSavedSeries,
  getStoredTheme,
  loadValue,
  recordActivity,
  recordResourceView,
  removeValue,
  saveValue,
  setComparedResources,
  setComparedSeries,
  setGuideChecklist,
  setNotifications,
  setRoadmap,
  setSavedSeries,
  setStoredTheme,
} from '../lib/storage'

const AppContext = createContext(null)

const EMPTY_FILIERES = {
  meta: { verifiedAt: '', sourceDocument: '', disclaimer: '' },
  organisation: { duree: '', etapes: [], tronc_commun: [], acces: {}, approche_par_competences: { ce_que_cela_change: [] } },
  series_generales: [],
  series_technologiques: [],
  filiere_pedagogique: null,
  guide_choix: { etapes: [], questions: [] },
  sources: [],
  ancien_vs_nouveau: { lignes: [], note: '' },
}

function generateId(prefix = 'local') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function profileFromUser(user) {
  if (!user) return null
  return {
    firstName: user.firstName || user.username || '',
    username: user.username,
    email: user.email || '',
    emailVerified: Boolean(user.emailVerified),
    photoURL: user.photoURL || '',
    authProvider: user.authProvider || 'local',
    role: user.role,
    situation: user.situation || '',
    level: user.level || '',
    region: user.region || '',
    department: user.department || '',
    commune: user.commune || '',
    constraints: user.constraints || [],
    interests: user.interests || [],
    goals: user.goals || [],
    school: user.school || '',
    academicNotes: user.academicNotes || '',
    langue: user.langue || 'fr',
    mustChangePassword: Boolean(user.mustChangePassword),
    onboardingComplete: Boolean(user.situation && (user.interests || []).length),
    isDemo: false,
  }
}

function uniqueResources(resources = []) {
  return [...new Map(resources.filter(Boolean).map((resource) => [resource.id, resource])).values()]
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [serverConfig, setServerConfig] = useState({
    demoMode: false,
    testMode: false,
    studentCanBrowseAll: true,
    maxMessageChars: 800,
    maxDocumentBytes: 5 * 1024 * 1024,
    maxDocumentsPerStudent: 20,
  })
  const [filieresData, setFilieresData] = useState(EMPTY_FILIERES)
  const [filieresLoading, setFilieresLoading] = useState(true)
  const [myResources, setMyResources] = useState({ recommended: [], saved: [], cited: [], browseAll: false })
  const [catalogResources, setCatalogResources] = useState([])
  const [previewResources, setPreviewResources] = useState([])
  const [adminResources, setAdminResources] = useState([])
  const [categories, setCategories] = useState([])
  const [themeMode, setThemeModeState] = useState(() => getStoredTheme())
  const [language, setLanguageState] = useState(() => getActiveLanguage())
  const [comparedResourceIds, setComparedResourceIdsState] = useState(() => getComparedResources())
  const [savedSeriesIds, setSavedSeriesIdsState] = useState(() => getSavedSeries())
  const [comparedSeriesIds, setComparedSeriesIdsState] = useState(() => getComparedSeries())
  const [assessment, setAssessmentState] = useState(null)
  const [roadmap, setRoadmapState] = useState(() => getRoadmap())
  const [roadmapPreview, setRoadmapPreviewState] = useState(null)
  const [checklist, setChecklistState] = useState(() => getGuideChecklist())
  const [notificationPrefs, setNotificationPrefsState] = useState(() => getNotifications())
  const [activity, setActivity] = useState(() => getActivity())
  const [resourceViews, setResourceViews] = useState(() => getResourceViews())
  const [reports, setReports] = useState(() => getAssistantReports())
  const [verificationTick, setVerificationTick] = useState(0)
  const [profileUpdatedAt, setProfileUpdatedAt] = useState(0)
  const authLoadedRef = useRef(false)
  const authMeInFlightRef = useRef(null)

  const profile = useMemo(() => profileFromUser(user), [user])
  const isDemo = isDemoMode()
  const isAdmin = user?.role === 'admin'
  const isStudent = !isAdmin
  const series = useMemo(
    () => [
      ...(filieresData.series_generales || []).map((item) => ({ ...item, type: 'generale' })),
      // Anciennes séries technologiques (STI/STT/STDR/STMS/SI) retirées de l'affichage :
      // elles restent dans filieres.json mais ne sont plus présentées comme filières du secondaire.
      ...(filieresData.filiere_pedagogique ? [{ ...filieresData.filiere_pedagogique, type: 'pedagogique' }] : []),
    ],
    [filieresData],
  )
  const savedResourceIds = useMemo(() => (myResources.saved || []).map((item) => item.id), [myResources.saved])
  const resources = useMemo(() => {
    if (isAdmin) {
      return uniqueResources([
        ...adminResources,
        ...catalogResources,
        ...(myResources.saved || []),
      ])
    }
    if (isStudent) {
      return uniqueResources([
        ...catalogResources,
        ...(myResources.recommended || []),
        ...(myResources.saved || []),
        ...(myResources.cited || []),
      ])
    }
    return previewResources
  }, [isAdmin, isStudent, myResources, adminResources, previewResources, catalogResources])

  /* === TOASTS (store externe pour éviter de re-rendre toute l'app) === */
  const addToast = useCallback((message, tone = 'success') => pushToast(message, tone), [])
  const dismissToast = useCallback((id) => removeToast(id), [])

  /* === THÈME === */
  useEffect(() => {
    applyThemeToDocument(themeMode)
    document.documentElement.dataset.themeMode = themeMode
    setDictionaryLanguage(language, { persist: false })
  }, [themeMode, language])

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return undefined
    const handleChange = () => {
      if (themeMode === 'system') applyThemeToDocument('system')
    }
    media.addEventListener?.('change', handleChange)
    return () => media.removeEventListener?.('change', handleChange)
  }, [themeMode])

  const setTheme = useCallback((mode) => {
    setStoredTheme(mode)
    setThemeModeState(mode)
  }, [])

  /* === LANGUE === */
  const setLanguage = useCallback(
    async (code) => {
      if (!isSupportedLanguage(code)) return false
      await ensureLanguageLoaded(code)
      setDictionaryLanguage(code)
      setLanguageState(code)
      if (user) {
        try {
          const data = await api.put('/auth/profile', { langue: code })
          const currentFb = auth?.currentUser
          if (currentFb?.emailVerified) {
            await syncUserProfileToFirestore(currentFb, { ...(data?.user || {}), langue: code })
          }
          setUser((prev) => ({ ...(prev || {}), ...(data?.user || {}), langue: code }))
        } catch {
          addToast(fr.language.error, 'danger')
          return false
        }
      }
      return true
    },
    [user, addToast],
  )

  useEffect(() => {
    setDictionaryLanguage(language, { persist: false })
  }, [language])

  // La langue du compte est l’autorité après connexion.
  useEffect(() => {
    if (!user?.langue || !isSupportedLanguage(user.langue)) return
    let active = true
    ensureLanguageLoaded(user.langue).then(() => {
      if (!active) return
      setDictionaryLanguage(user.langue)
      setLanguageState((current) => (current === user.langue ? current : user.langue))
    })
    return () => {
      active = false
    }
  }, [user?.id, user?.langue])

  /* === DONNÉES PUBLIQUES === */
  const refreshFilieres = useCallback(async () => {
    try {
      const [data, cats] = await Promise.all([
        api.get('/filieres'),
        api.get('/resources/categories').catch(() => ({ categories: [] })),
      ])
      setFilieresData(data)
      setCategories(cats.categories || [])
      setFilieresLoading(false)
    } catch {
      setFilieresLoading(false)
      addToast('Impossible de charger les filières. Vérifiez que le serveur est démarré.', 'danger')
    }
  }, [addToast])

  const refreshPreview = useCallback(async () => {
    try {
      const data = await api.get('/resources/preview?limit=4')
      setPreviewResources(data.resources || [])
    } catch {
      setPreviewResources([])
    }
  }, [])

  const refreshMyResources = useCallback(async () => {
    try {
      const data = await api.get('/resources/mine')
      setMyResources(data)
    } catch {
      setMyResources({ recommended: [], saved: [], cited: [], browseAll: true })
    }
  }, [])

  // Catalogue complet en lecture seule (nouvelle règle élève).
  const refreshCatalog = useCallback(async () => {
    try {
      const data = await api.get('/resources')
      setCatalogResources(data.resources || [])
    } catch {
      setCatalogResources([])
    }
  }, [])

  const refreshAdminResources = useCallback(async () => {
    try {
      const data = await api.get('/resources')
      setAdminResources(data.resources || [])
    } catch {
      setAdminResources([])
    }
  }, [])

  const mergeWithFirebaseUser = useCallback((baseUser, fbUser, cloudProfile = null) => {
    if (!fbUser) return baseUser
    const provider = fbUser.providerData?.some((p) => p?.providerId === 'google.com') ? 'google' : 'password'
    const fallbackName =
      fbUser.displayName ||
      (baseUser?.firstName && baseUser.firstName !== 'Élève' ? baseUser.firstName : '') ||
      fbUser.email?.split('@')[0] ||
      'Élève'
    return {
      ...(baseUser || {}),
      ...(cloudProfile || {}),
      id: fbUser.uid,
      uid: fbUser.uid,
      email: fbUser.email || baseUser?.email || '',
      emailVerified: Boolean(fbUser.emailVerified),
      photoURL: fbUser.photoURL || cloudProfile?.photoURL || '',
      authProvider: provider,
      role: baseUser?.role === 'admin' ? 'admin' : 'eleve',
      firstName: cloudProfile?.firstName || fallbackName,
      langue: cloudProfile?.langue || baseUser?.langue || 'fr',
    }
  }, [])

  const fetchAuthMeDeduped = useCallback(() => {
    if (!authMeInFlightRef.current) {
      authMeInFlightRef.current = api.get('/auth/me').finally(() => {
        authMeInFlightRef.current = null
      })
    }
    return authMeInFlightRef.current
  }, [])

  const refreshAuth = useCallback(async () => {
    try {
      const data = await fetchAuthMeDeduped()
      setCsrfToken(data.csrfToken)
      setServerConfig(data.config || {})
      const currentFb = auth?.currentUser
      if (currentFb) {
        let cloudProfile = null
        if (currentFb.emailVerified) {
          cloudProfile = await loadUserProfileFromFirestore(currentFb).catch(() => null)
        }
        setUser(mergeWithFirebaseUser(data.user, currentFb, cloudProfile))
      } else {
        setUser(data.user)
      }
      return data.user
    } catch {
      const fallback = {
        id: 'demo-student',
        role: 'eleve',
        firstName: 'Élève',
        langue: 'fr',
      }
      const currentFb = auth?.currentUser
      setUser(currentFb ? mergeWithFirebaseUser(fallback, currentFb) : fallback)
      setServerConfig({ demoMode: false, testMode: false, studentCanBrowseAll: true })
      return null
    } finally {
      setAuthLoading(false)
      authLoadedRef.current = true
    }
  }, [fetchAuthMeDeduped, mergeWithFirebaseUser])

  useEffect(() => {
    refreshAuth()
    refreshFilieres()
  }, [refreshAuth, refreshFilieres])

  useEffect(() => {
    if (!auth) return undefined
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser)
      if (!fbUser) {
        if (authLoadedRef.current) {
          refreshAuth()
        }
        return
      }
      let baseUser
      try {
        const data = await fetchAuthMeDeduped()
        if (data?.csrfToken) setCsrfToken(data.csrfToken)
        if (data?.config) setServerConfig(data.config)
        baseUser = data?.user || null
      } catch {
        baseUser = null
      }
      let cloudProfile = null
      if (fbUser.emailVerified) {
        try {
          cloudProfile = await loadUserProfileFromFirestore(fbUser)
          if (!cloudProfile) {
            cloudProfile = await syncUserProfileToFirestore(fbUser, baseUser || {})
          }
          const [cloudJourney, cloudAssessment] = await Promise.all([
            loadJourneyPreferencesFromFirestore(fbUser),
            loadAssessmentFromFirestore(fbUser),
          ])
          if (cloudJourney) {
            if (Array.isArray(cloudJourney.savedSeriesIds) && cloudJourney.savedSeriesIds.length > 0) {
              setSavedSeriesIdsState(cloudJourney.savedSeriesIds)
              setSavedSeries(cloudJourney.savedSeriesIds)
            }
            if (Array.isArray(cloudJourney.comparedSeriesIds) && cloudJourney.comparedSeriesIds.length > 0) {
              setComparedSeriesIdsState(cloudJourney.comparedSeriesIds)
              setComparedSeries(cloudJourney.comparedSeriesIds)
            }
            if (Array.isArray(cloudJourney.checklistIds) && cloudJourney.checklistIds.length > 0) {
              setChecklistState(cloudJourney.checklistIds)
              setGuideChecklist(cloudJourney.checklistIds)
            }
            if (Array.isArray(cloudJourney.savedResourceIds) && cloudJourney.savedResourceIds.length > 0) {
              writeDemo(DEMO_KEYS.saved, cloudJourney.savedResourceIds)
              if (authLoadedRef.current) refreshMyResources()
            }
            if (Array.isArray(cloudJourney.edumapsFavoriteIds) && cloudJourney.edumapsFavoriteIds.length > 0) {
              saveEduMapsFavorites(cloudJourney.edumapsFavoriteIds)
            }
          }
          if (cloudAssessment?.answers) {
            const hydrated = {
              completedAt: cloudAssessment.completedAt,
              level: cloudAssessment.level,
              answers: cloudAssessment.answers,
              isSeriesLevel: isSeriesLevel(cloudAssessment.level),
              matches: scoreSeries(cloudAssessment.answers),
            }
            saveValue(`assessment:${fbUser.uid}`, hydrated)
            setAssessmentState(hydrated)
          }
        } catch {
          cloudProfile = null
        }
      }
      const merged = mergeWithFirebaseUser(baseUser, fbUser, cloudProfile)
      setUser(merged)
      setAuthLoading(false)
      authLoadedRef.current = true
    })
    return () => unsubscribe()
  }, [fetchAuthMeDeduped, mergeWithFirebaseUser, refreshAuth, refreshMyResources])

  useEffect(() => {
    if (authLoading) return
    refreshMyResources()
    refreshCatalog()
    if (isAdmin) refreshAdminResources()
  }, [authLoading, isAdmin, user?.id, user?.role, refreshMyResources, refreshCatalog, refreshAdminResources])

  // Le questionnaire local est séparé par compte pour éviter de mélanger
  // les réponses de deux personnes sur le même navigateur.
  useEffect(() => {
    if (authLoading) return
    const key = `assessment:${user?.id || 'demo-student'}`
    setAssessmentState(loadValue(key, null))
  }, [authLoading, user?.id])

  const updateProfile = useCallback(async (patch) => {
    const data = await api.put('/auth/profile', {
      firstName: patch.firstName,
      situation: patch.situation,
      level: patch.level,
      region: patch.region,
      department: patch.department,
      commune: patch.commune,
      constraints: patch.constraints,
      interests: patch.interests,
      goals: patch.goals,
      school: patch.school,
      academicNotes: patch.academicNotes,
      langue: patch.langue,
    })
    const currentFb = auth?.currentUser
    let nextUser = data.user
    if (currentFb) {
      let cloudProfile = null
      if (currentFb.emailVerified) {
        cloudProfile = await syncUserProfileToFirestore(currentFb, { ...(data.user || {}), ...patch })
      }
      nextUser = mergeWithFirebaseUser(data.user, currentFb, cloudProfile)
    }
    setUser(nextUser)
    setProfileUpdatedAt(Date.now())
    return nextUser
  }, [mergeWithFirebaseUser])

  const logout = useCallback(async () => {
    try {
      await signOutFirebase()
    } catch {
      /* ignore */
    }
    try {
      await api.post('/auth/logout')
    } catch {
      /* ignore */
    }
    setFirebaseUser(null)
    await refreshAuth()
  }, [refreshAuth])

  const resendVerificationEmail = useCallback(async () => {
    await firebaseResendVerification()
  }, [])

  const refreshVerificationStatus = useCallback(async () => {
    const reloaded = await reloadCurrentUser()
    if (reloaded) {
      setFirebaseUser(reloaded)
      setVerificationTick((tick) => tick + 1)
      if (reloaded.emailVerified) {
        const cloudProfile = await syncUserProfileToFirestore(reloaded, user || {}).catch(() => null)
        setUser((prev) => mergeWithFirebaseUser(prev, reloaded, cloudProfile))
      }
    }
    return Boolean(reloaded?.emailVerified)
  }, [mergeWithFirebaseUser, user])

  const completeOnboarding = useCallback(async (data) => {
    await updateProfile(data)
    addToast(fr.onboarding.saved)
  }, [addToast, updateProfile])

  const persistJourneyToCloud = useCallback(
    (nextSavedSeries, nextComparedSeries, nextChecklist, nextSavedResources = savedResourceIds) => {
      const currentFb = auth?.currentUser
      if (!currentFb?.emailVerified) return
      syncJourneyPreferencesToFirestore(currentFb, {
        savedSeriesIds: nextSavedSeries,
        comparedSeriesIds: nextComparedSeries,
        checklistIds: nextChecklist,
        savedResourceIds: nextSavedResources,
        edumapsFavoriteIds: getEduMapsFavorites(),
      }).catch(() => {
        addToast('Enregistré localement, mais la synchronisation cloud a échoué.', 'warning')
      })
    },
    [addToast, savedResourceIds],
  )

  const syncEduMapsFavorites = useCallback(
    (ids) => {
      saveEduMapsFavorites(ids)
      persistJourneyToCloud(savedSeriesIds, comparedSeriesIds, checklist, savedResourceIds)
    },
    [checklist, comparedSeriesIds, persistJourneyToCloud, savedResourceIds, savedSeriesIds],
  )

  /* === RESSOURCES PERSONNELLES === */
  const toggleSavedResource = useCallback(async (id) => {
    const saved = (myResources.saved || []).some((resource) => resource.id === id)
    const source = [...catalogResources, ...(myResources.recommended || []), ...(myResources.cited || [])].find(
      (resource) => resource.id === id,
    )
    const nextSaved = saved
      ? (myResources.saved || []).filter((resource) => resource.id !== id)
      : [...(myResources.saved || []), source || { id }]
    setMyResources((current) => ({ ...current, saved: nextSaved }))
    try {
      if (saved) await api.delete(`/resources/${id}/save`)
      else await api.post(`/resources/${id}/save`)
      persistJourneyToCloud(
        savedSeriesIds,
        comparedSeriesIds,
        checklist,
        nextSaved.map((item) => item.id),
      )
      addToast(saved ? 'Ressource retirée de vos sauvegardes.' : 'Ressource sauvegardée.')
      await refreshMyResources()
      return true
    } catch (error) {
      await refreshMyResources()
      addToast(error.message || 'Impossible de sauvegarder cette ressource.', 'danger')
      return false
    }
  }, [addToast, catalogResources, checklist, comparedSeriesIds, myResources, persistJourneyToCloud, refreshMyResources, savedSeriesIds])

  const toggleComparedResource = useCallback((id) => {
    let allowed = true
    setComparedResourceIdsState((current) => {
      if (current.includes(id)) {
        const next = current.filter((item) => item !== id)
        setComparedResources(next)
        return next
      }
      if (current.length >= 3) {
        allowed = false
        return current
      }
      const next = [...current, id]
      setComparedResources(next)
      return next
    })
    return allowed
  }, [])

  /* === SÉRIES === */
  const toggleSavedSeries = useCallback(
    (id) => {
      setSavedSeriesIdsState((current) => {
        const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
        setSavedSeries(next)
        persistJourneyToCloud(next, comparedSeriesIds, checklist)
        return next
      })
    },
    [comparedSeriesIds, checklist, persistJourneyToCloud],
  )

  const toggleComparedSeries = useCallback(
    (id) => {
      let allowed = true
      setComparedSeriesIdsState((current) => {
        if (current.includes(id)) {
          const next = current.filter((item) => item !== id)
          setComparedSeries(next)
          persistJourneyToCloud(savedSeriesIds, next, checklist)
          return next
        }
        if (current.length >= 3) {
          allowed = false
          return current
        }
        const next = [...current, id]
        setComparedSeries(next)
        persistJourneyToCloud(savedSeriesIds, next, checklist)
        return next
      })
      return allowed
    },
    [savedSeriesIds, checklist, persistJourneyToCloud],
  )

  const setComparedSeriesSelection = useCallback(
    (ids) => {
      const unique = [...new Set(ids)].slice(0, 3)
      setComparedSeriesIdsState(unique)
      setComparedSeries(unique)
      persistJourneyToCloud(savedSeriesIds, unique, checklist)
    },
    [savedSeriesIds, checklist, persistJourneyToCloud],
  )

  /* === QUESTIONNAIRE ET GUIDE === */
  const saveAssessmentResult = useCallback((result) => {
    setAssessmentState(result)
    if (user) saveValue(`assessment:${user.id}`, result)
    const currentFb = auth?.currentUser
    if (currentFb?.emailVerified) {
      syncAssessmentToFirestore(currentFb, result).catch(() => {
        addToast('Enregistré localement, mais la synchronisation cloud a échoué.', 'warning')
      })
    }
    setActivity(recordActivity('assessment', 'Questionnaire terminé'))
    addToast(user ? fr.assessment.savedResult : 'Résultat affiché pour cette session. Créez un compte pour le conserver.', 'info')
  }, [addToast, user])

  const resetAssessment = useCallback(() => {
    setAssessmentState(null)
    if (user) saveValue(`assessment:${user.id}`, null)
    const currentFb = auth?.currentUser
    if (currentFb?.emailVerified) {
      syncAssessmentToFirestore(currentFb, null).catch(() => {
        addToast('Réinitialisé localement, mais la synchronisation cloud a échoué.', 'warning')
      })
    }
  }, [addToast, user])

  const toggleChecklistItem = useCallback(
    (id) => {
      setChecklistState((current) => {
        const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
        setGuideChecklist(next)
        persistJourneyToCloud(savedSeriesIds, comparedSeriesIds, next)
        return next
      })
    },
    [savedSeriesIds, comparedSeriesIds, persistJourneyToCloud],
  )
  const resetChecklist = useCallback(() => {
    setChecklistState([])
    setGuideChecklist([])
    persistJourneyToCloud(savedSeriesIds, comparedSeriesIds, [])
  }, [savedSeriesIds, comparedSeriesIds, persistJourneyToCloud])

  const saveRoadmap = useCallback((roadmap) => {
    setRoadmapState(roadmap)
    setRoadmap(roadmap)
    return roadmap
  }, [])

  const toggleRoadmapStep = useCallback((stepId) => {
    setRoadmapState((current) => {
      if (!current) return current
      const next = {
        ...current,
        steps: (current.steps || []).map((step) => (step.id === stepId ? { ...step, done: !step.done } : step)),
      }
      setRoadmap(next)
      return next
    })
  }, [])

  const updateRoadmapObjective = useCallback((objective) => {
    setRoadmapState((current) => {
      const next = current ? { ...current, objective } : { objective, situation: '', domain: '', steps: [] }
      setRoadmap(next)
      return next
    })
  }, [])

  // Ajoute une recommandation (objectif / étape) à la feuille de route, proposée par le conseiller IA.
  const addRoadmapItem = useCallback((item = {}) => {
    const objective = String(item?.objective || '').trim().slice(0, 200)
    const stepTitle = String(item?.step || '').trim().slice(0, 160)
    setRoadmapState((current) => {
      if (!current) {
        const next = {
          objective: objective || 'Mon parcours',
          situation: '',
          domain: '',
          steps: stepTitle ? [{ id: generateId('step'), title: stepTitle, done: false }] : [],
          updatedAt: new Date().toISOString(),
        }
        setRoadmap(next)
        return next
      }
      const next = {
        ...current,
        ...(objective ? { objective } : {}),
        steps: stepTitle
          ? [...(current.steps || []), { id: generateId('step'), title: stepTitle, done: false }]
          : current.steps || [],
      }
      setRoadmap(next)
      return next
    })
  }, [])

  // --- Prévisualisation de parcours (proposition non enregistrée) ---
  const setRoadmapPreview = useCallback((preview) => {
    setRoadmapPreviewState(preview)
    return preview
  }, [])

  const clearRoadmapPreview = useCallback(() => {
    setRoadmapPreviewState(null)
  }, [])

  // Confirme la prévisualisation : elle devient la feuille de route enregistrée.
  const confirmRoadmap = useCallback(() => {
    setRoadmapPreviewState((preview) => {
      if (!preview) return preview
      const confirmed = {
        ...preview,
        status: 'confirmed',
        steps: (preview.steps || []).map((s) => ({ ...s, status: s.status === 'review' ? 'todo' : s.status })),
        updatedAt: new Date().toISOString(),
      }
      setRoadmapState(confirmed)
      setRoadmap(confirmed)
      return null
    })
  }, [])

  // Met à jour le statut d'une étape de la feuille de route (todo → en cours → terminé → à revoir).
  const setRoadmapStepStatus = useCallback((stepId, status) => {
    setRoadmapState((current) => {
      if (!current) return current
      const next = {
        ...current,
        steps: (current.steps || []).map((step) => (step.id === stepId ? { ...step, status } : step)),
        updatedAt: new Date().toISOString(),
      }
      setRoadmap(next)
      return next
    })
  }, [])

  const updateNotificationPrefs = useCallback((prefs) => {
    setNotificationPrefsState(prefs)
    setNotifications(prefs)
  }, [])

  const viewResource = useCallback((id) => {
    setResourceViews(recordResourceView(id))
    setActivity(recordActivity('resource-view', id))
  }, [])

  const reportAssistant = useCallback((report) => {
    setReports((current) => [...current, { ...report, at: new Date().toISOString() }].slice(-30))
    addToast('Merci. Votre retour est enregistré localement en attendant l’envoi serveur.', 'info')
  }, [addToast])

  /* === DONNÉES LOCALES DE PRÉFÉRENCE === */
  const eraseLocalPreferences = useCallback(() => {
    clearAllData()
    setThemeModeState('light')
    setChecklistState([])
    setNotificationPrefsState({ weekly: true, resources: false, updates: false })
    setComparedResourceIdsState([])
    setComparedSeriesIdsState([])
    setSavedSeriesIdsState([])
    setActivity([])
    setResourceViews([])
    setReports([])
  }, [])

  const deleteAllUserData = useCallback(async () => {
    const currentFb = auth?.currentUser
    let cloudResult = { cloudDeleted: false, authDeleted: false }
    if (currentFb) {
      cloudResult = await deleteUserCloudDataFromFirestore(currentFb).catch(() => ({
        cloudDeleted: false,
        authDeleted: false,
      }))
    }
    try {
      await api.delete('/auth/account')
    } catch {
      /* ignore local/demo fallback */
    }
    resetAllDemo()
    await clearDemoDocuments().catch(() => null)
    eraseLocalPreferences()
    setAssessmentState(null)
    setMyResources({ recommended: [], saved: [], cited: [], browseAll: true })
    if (user?.id) removeValue(`assessment:${user.id}`)
    try {
      const keysToRemove = []
      for (let idx = 0; idx < window.localStorage.length; idx += 1) {
        const key = window.localStorage.key(idx)
        if (
          key &&
          (key.startsWith('ts-agent-01.') ||
            key.startsWith('teknospace.edumaps.') ||
            key.includes('help-messages'))
        ) {
          keysToRemove.push(key)
        }
      }
      keysToRemove.forEach((key) => window.localStorage.removeItem(key))
    } catch {
      /* ignore */
    }
    try {
      await signOutFirebase()
    } catch {
      /* ignore */
    }
    setFirebaseUser(null)
    await refreshAuth()
    return cloudResult
  }, [eraseLocalPreferences, refreshAuth, user?.id])

  /* === SUPPRESSION DU PROFIL (conserve le compte d'authentification) === */
  const deleteProfile = useCallback(async () => {
    const currentFb = auth?.currentUser
    const result = { server: false, cloud: false, local: true }

    // 1. Réinitialise le profil côté serveur/local, en conservant le compte.
    try {
      await api.put('/auth/profile', {
        firstName: '',
        situation: '',
        level: '',
        region: '',
        department: '',
        commune: '',
        constraints: [],
        interests: [],
        goals: [],
        school: '',
        academicNotes: '',
      })
      result.server = true
    } catch {
      result.server = false
    }

    // 2. Réinitialise les données cloud (profil + parcours + questionnaire), sans supprimer l'authentification.
    if (currentFb?.emailVerified) {
      try {
        const cloud = await resetUserProfileCloudDataFromFirestore(currentFb)
        result.cloud = cloud.ok
      } catch {
        result.cloud = false
      }
    } else {
      result.cloud = true
    }

    // 3. Réinitialise l'état global en mémoire.
    setRoadmapState(null)
    setRoadmap(null)
    setAssessmentState(null)
    setChecklistState([])
    setGuideChecklist([])
    setSavedSeriesIdsState([])
    setSavedSeries([])
    setComparedSeriesIdsState([])
    setComparedSeries([])
    setComparedResourceIdsState([])
    setComparedResources([])
    setActivity([])
    setResourceViews([])
    setReports([])
    setNotificationPrefsState({ weekly: true, resources: false, updates: false })
    setNotifications({ weekly: true, resources: false, updates: false })
    saveEduMapsFavorites([])
    setMyResources({ recommended: [], saved: [], cited: [], browseAll: true })

    // 4. Supprime les données locales liées au profil.
    ;['roadmap', 'assessment', 'saved-series', 'compared-series', 'compared-resources', 'guide-checklist', 'activity', 'resource-views', 'assistant-reports', 'notifications', 'profile'].forEach(
      (key) => removeValue(key),
    )
    if (user?.id) removeValue(`assessment:${user.id}`)
    try {
      const extra = []
      for (let idx = 0; idx < window.localStorage.length; idx += 1) {
        const key = window.localStorage.key(idx)
        if (key && (key.startsWith('ts-agent-01.') || key.startsWith('teknospace.edumaps.'))) {
          extra.push(key)
        }
      }
      extra.forEach((key) => window.localStorage.removeItem(key))
    } catch {
      /* stockage indisponible : on ignore */
    }
    // Profil, favoris et historique de démonstration (la session démo est conservée).
    removeDemo(DEMO_KEYS.profile)
    removeDemo(DEMO_KEYS.saved)
    removeDemo(DEMO_KEYS.cited)
    removeDemo(DEMO_KEYS.chat)

    // 5. Met à jour l'utilisateur en mémoire (profil vidé, identité et rôle conservés).
    setUser((prev) =>
      prev
        ? {
            ...prev,
            firstName: '',
            situation: '',
            level: '',
            region: '',
            department: '',
            commune: '',
            constraints: [],
            interests: [],
            goals: [],
            school: '',
            academicNotes: '',
          }
        : prev,
    )

    return result
  }, [user?.id])

  const value = useMemo(
    () => ({
      // Session et rôle
      user,
      firebaseUser,
      verificationTick,
      profileUpdatedAt,
      isAuthenticated: Boolean(firebaseUser),
      profile,
      isDemo,
      isAdmin,
      isStudent,
      authLoading,
      serverConfig,
      testMode: false,
      demoMode: isDemo,
      updateProfile,
      completeOnboarding,
      refreshAuth,
      logout,
      resendVerificationEmail,
      refreshVerificationStatus,

      // Filières publiques
      filieresData,
      series,
      filieresLoading,
      refreshFilieres,

      // Ressources autorisées
      resources,
      catalogResources,
      myResources,
      previewResources,
      adminResources,
      categories,
      refreshMyResources,
      refreshCatalog,
      refreshAdminResources,
      refreshPreview,
      savedResourceIds,
      toggleSavedResource,

      // Préférences et sélections locales
      themeMode,
      setTheme,
      language,
      setLanguage,
      comparedResourceIds,
      toggleComparedResource,
      savedSeriesIds,
      comparedSeriesIds,
      toggleSavedSeries,
      toggleComparedSeries,
      setComparedSeriesSelection,
      assessment,
      saveAssessmentResult,
      resetAssessment,
      roadmap,
      saveRoadmap,
      toggleRoadmapStep,
      updateRoadmapObjective,
      addRoadmapItem,
      roadmapPreview,
      setRoadmapPreview,
      clearRoadmapPreview,
      confirmRoadmap,
      setRoadmapStepStatus,
      checklist,
      toggleChecklistItem,
      resetChecklist,
      notificationPrefs,
      updateNotificationPrefs,
      activity,
      resourceViews,
      viewResource,
      reports,
      reportAssistant,
      eraseLocalPreferences,
      deleteAllUserData,
      deleteProfile,
      syncEduMapsFavorites,

      // Utilitaires
      addToast,
      dismissToast,
      generateId,
      limits: { resources: 3, series: 3 },
    }),
    [
      user, firebaseUser, verificationTick, profileUpdatedAt, profile, isDemo, isAdmin, isStudent, authLoading, serverConfig,
      updateProfile, completeOnboarding, refreshAuth, logout, resendVerificationEmail, refreshVerificationStatus,
      filieresData, series, filieresLoading, refreshFilieres,
      resources, catalogResources, myResources, previewResources, adminResources, categories,
      refreshMyResources, refreshCatalog, refreshAdminResources, refreshPreview, savedResourceIds, toggleSavedResource,
      themeMode, setTheme, language, setLanguage, comparedResourceIds, toggleComparedResource,
      savedSeriesIds, comparedSeriesIds, toggleSavedSeries, toggleComparedSeries, setComparedSeriesSelection,
      assessment, saveAssessmentResult, resetAssessment, roadmap, saveRoadmap, toggleRoadmapStep, updateRoadmapObjective, addRoadmapItem, roadmapPreview, setRoadmapPreview, clearRoadmapPreview, confirmRoadmap, setRoadmapStepStatus, checklist, toggleChecklistItem, resetChecklist,
      notificationPrefs, updateNotificationPrefs, activity, resourceViews, viewResource, reports, reportAssistant,
      eraseLocalPreferences, deleteAllUserData, deleteProfile, syncEduMapsFavorites, addToast, dismissToast,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp doit être utilisé dans AppProvider')
  return context
}

export default AppContext
