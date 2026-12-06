import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import firebaseConfig from '../../firebase-applet-config.json'

const app = initializeApp(firebaseConfig)
let db
try {
  db = initializeFirestore(
    app,
    {
      experimentalForceLongPolling: true,
      useFetchStreams: false,
    },
    firebaseConfig.firestoreDatabaseId,
  )
} catch {
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId)
}
export { db }
export const auth = getAuth(app)

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
}

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  }
  console.error('Firestore Error:', JSON.stringify(errInfo))
  throw new Error(JSON.stringify(errInfo))
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  try {
    await getDocFromServer(doc(db, 'test', 'connection'))
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore temporairement inaccessible (mode hors ligne actif).')
    }
  }
}
if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => testConnection(), { timeout: 3000 })
  } else {
    window.setTimeout(() => testConnection(), 2500)
  }
}

function clampStr(value, maxLen) {
  return String(value ?? '').trim().slice(0, maxLen)
}

function clampList(values, maxItems = 12) {
  if (!Array.isArray(values)) return []
  return values
    .map((item) => clampStr(item, 80))
    .filter(Boolean)
    .slice(0, maxItems)
}

function detectAuthProvider(fbUser) {
  const hasGoogle = fbUser?.providerData?.some((p) => p?.providerId === 'google.com')
  return hasGoogle ? 'google' : 'password'
}

const VALID_LANGUES = new Set(['fr', 'ht', 'en', 'es'])

function safeProfilePhotoUrl(rawUrl) {
  const value = clampStr(rawUrl, 500)
  if (!value) return ''
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString().slice(0, 500) : ''
  } catch {
    return ''
  }
}

export async function signInWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider)
  return credential.user
}

export async function signInWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''))
  return credential.user
}

export async function signUpWithEmail({ email, password, firstName }) {
  const cleanName = clampStr(firstName, 80) || 'Élève'
  const credential = await createUserWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''))
  await updateFirebaseProfile(credential.user, { displayName: cleanName })
  try {
    await sendEmailVerification(credential.user)
  } catch {
    /* L'utilisateur pourra renvoyer le lien depuis l'interface si besoin */
  }
  return credential.user
}

export async function requestPasswordReset(email) {
  await sendPasswordResetEmail(auth, String(email || '').trim())
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('Aucun utilisateur connecté.')
  await sendEmailVerification(auth.currentUser)
}

export async function reloadCurrentUser() {
  if (!auth.currentUser) return null
  await reload(auth.currentUser)
  return auth.currentUser
}

export async function signOutFirebase() {
  await signOut(auth)
}

export async function loadUserProfileFromFirestore(fbUser) {
  if (!fbUser?.uid) return null
  const profilePath = `users/${fbUser.uid}`
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid))
    if (!snap.exists()) return null
    return snap.data()
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    handleFirestoreError(error, OperationType.GET, profilePath)
  }
}

export async function syncUserProfileToFirestore(fbUser, patch = {}) {
  if (!fbUser?.uid || !fbUser.emailVerified) return null

  const uid = fbUser.uid
  const userPath = `users/${uid}`
  const privatePath = `users/${uid}/private/info`
  const userRef = doc(db, 'users', uid)
  const privateRef = doc(db, 'users', uid, 'private', 'info')

  const langueCandidate = clampStr(patch.langue, 4)
  const safeLangue = VALID_LANGUES.has(langueCandidate) ? langueCandidate : 'fr'
  const fallbackName = clampStr(fbUser.displayName, 80) || clampStr(fbUser.email?.split('@')[0], 80) || 'Élève'

  try {
    const existingSnap = await getDoc(userRef)

    if (!existingSnap.exists()) {
      const createPayload = {
        uid,
        firstName: clampStr(patch.firstName, 80) || fallbackName,
        photoURL: safeProfilePhotoUrl(fbUser.photoURL || patch.photoURL),
        situation: clampStr(patch.situation, 40),
        level: clampStr(patch.level, 40),
        region: clampStr(patch.region, 60),
        department: clampStr(patch.department, 60),
        commune: clampStr(patch.commune, 80),
        school: clampStr(patch.school, 120),
        academicNotes: clampStr(patch.academicNotes, 600),
        langue: safeLangue,
        interests: clampList(patch.interests, 12),
        goals: clampList(patch.goals, 12),
        constraints: clampList(patch.constraints, 12),
        authProvider: detectAuthProvider(fbUser),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
      await setDoc(userRef, createPayload)
    } else {
      const current = existingSnap.data()
      const updatePayload = {
        firstName: clampStr(patch.firstName ?? current.firstName, 80) || fallbackName,
        photoURL: safeProfilePhotoUrl(fbUser.photoURL ?? patch.photoURL ?? current.photoURL),
        situation: clampStr(patch.situation ?? current.situation, 40),
        level: clampStr(patch.level ?? current.level, 40),
        region: clampStr(patch.region ?? current.region, 60),
        department: clampStr(patch.department ?? current.department, 60),
        commune: clampStr(patch.commune ?? current.commune, 80),
        school: clampStr(patch.school ?? current.school, 120),
        academicNotes: clampStr(patch.academicNotes ?? current.academicNotes, 600),
        langue: VALID_LANGUES.has(clampStr(patch.langue ?? current.langue, 4))
          ? clampStr(patch.langue ?? current.langue, 4)
          : 'fr',
        interests: clampList(patch.interests ?? current.interests, 12),
        goals: clampList(patch.goals ?? current.goals, 12),
        constraints: clampList(patch.constraints ?? current.constraints, 12),
        authProvider: detectAuthProvider(fbUser),
        updatedAt: serverTimestamp(),
      }
      await updateDoc(userRef, updatePayload)
    }

    if (fbUser.email) {
      try {
        await setDoc(privateRef, {
          uid,
          email: clampStr(fbUser.email, 200),
          emailVerified: Boolean(fbUser.emailVerified),
          updatedAt: serverTimestamp(),
        })
      } catch (privateErr) {
        handleFirestoreError(privateErr, OperationType.WRITE, privatePath)
      }
    }

    const refreshed = await getDoc(userRef)
    return refreshed.exists() ? refreshed.data() : null
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    handleFirestoreError(error, OperationType.WRITE, userPath)
  }
}

export async function loadJourneyPreferencesFromFirestore(fbUser) {
  if (!fbUser?.uid || !fbUser.emailVerified) return null
  const journeyPath = `users/${fbUser.uid}/preferences/journey`
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid, 'preferences', 'journey'))
    if (!snap.exists()) return null
    const data = snap.data() || {}
    return {
      savedSeriesIds: clampList(data.savedSeriesIds, 12),
      comparedSeriesIds: clampList(data.comparedSeriesIds, 3),
      checklistIds: clampList(data.checklistIds, 30),
      savedResourceIds: clampList(data.savedResourceIds, 30),
      edumapsFavoriteIds: clampList(data.edumapsFavoriteIds, 30),
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    console.warn('Firestore journey load error:', journeyPath, msg)
    return null
  }
}

export async function syncJourneyPreferencesToFirestore(fbUser, prefs = {}) {
  if (!fbUser?.uid || !fbUser.emailVerified) return null
  const uid = fbUser.uid
  const journeyRef = doc(db, 'users', uid, 'preferences', 'journey')
  const payload = {
    uid,
    savedSeriesIds: clampList(prefs.savedSeriesIds, 12),
    comparedSeriesIds: clampList(prefs.comparedSeriesIds, 3),
    checklistIds: clampList(prefs.checklistIds, 30),
    savedResourceIds: clampList(prefs.savedResourceIds, 30),
    edumapsFavoriteIds: clampList(prefs.edumapsFavoriteIds, 30),
    updatedAt: serverTimestamp(),
  }
  try {
    await setDoc(journeyRef, payload, { merge: true })
    return payload
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/preferences/journey`)
  }
}

export async function loadAssessmentFromFirestore(fbUser) {
  if (!fbUser?.uid || !fbUser.emailVerified) return null
  const assessmentPath = `users/${fbUser.uid}/preferences/assessment`
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid, 'preferences', 'assessment'))
    if (!snap.exists()) return null
    const data = snap.data() || {}
    return {
      completedAt: clampStr(data.completedAt, 40) || new Date().toISOString(),
      level: clampStr(data.level, 40),
      answers: {
        subjects: clampList(data.subjects, 12),
        interests: clampList(data.interests, 12),
        constraints: clampList(data.constraints, 12),
        goal: clampStr(data.goal, 80),
        region: clampStr(data.region, 80),
      },
      recommendedSeriesIds: clampList(data.recommendedSeriesIds, 12),
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    console.warn('Firestore assessment load error:', assessmentPath, msg)
    return null
  }
}

export async function syncAssessmentToFirestore(fbUser, assessment) {
  if (!fbUser?.uid || !fbUser.emailVerified) return null
  const uid = fbUser.uid
  const assessmentRef = doc(db, 'users', uid, 'preferences', 'assessment')
  if (!assessment) {
    try {
      await deleteDoc(assessmentRef)
      return null
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      if (msg.toLowerCase().includes('offline')) return null
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/preferences/assessment`)
    }
  }
  const answers = assessment.answers || {}
  const payload = {
    uid,
    level: clampStr(assessment.level, 40),
    completedAt: clampStr(assessment.completedAt, 40) || new Date().toISOString(),
    subjects: clampList(answers.subjects, 12),
    interests: clampList(answers.interests, 12),
    constraints: clampList(answers.constraints, 12),
    goal: clampStr(answers.goal, 80),
    region: clampStr(answers.region, 80),
    recommendedSeriesIds: clampList(
      (assessment.matches || []).slice(0, 4).map((m) => m?.id || m),
      12,
    ),
    updatedAt: serverTimestamp(),
  }
  try {
    await setDoc(assessmentRef, payload)
    return payload
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline')) return null
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/preferences/assessment`)
  }
}

export async function submitSupportMessageToFirestore(fbUser, { subject, message, senderName }) {
  if (!fbUser?.uid || !fbUser.emailVerified) {
    throw new Error('Connexion avec adresse e-mail vérifiée requise pour envoyer à l’équipe.')
  }
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '')
  const path = `support_messages/${id}`
  const payload = {
    id,
    uid: fbUser.uid,
    senderName: clampStr(senderName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Élève', 80),
    subject: clampStr(subject, 140),
    message: clampStr(message, 1500),
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  try {
    await setDoc(doc(db, 'support_messages', id), payload)
    return { ...payload, createdAt: new Date().toISOString(), synced: true }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function loadMySupportMessagesFromFirestore(fbUser) {
  if (!fbUser?.uid) return []
  const path = 'support_messages'
  try {
    const q = query(
      collection(db, 'support_messages'),
      where('uid', '==', fbUser.uid),
      limit(25),
    )
    const snap = await getDocs(q)
    return snap.docs
      .map((item) => {
        const d = item.data()
        return {
          ...d,
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt || null,
          updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : d.updatedAt || null,
          synced: true,
        }
      })
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('permission')) return []
    console.warn('Support messages load error:', path, msg)
    return []
  }
}

export async function checkFirebaseAdminStatus(fbUser) {
  if (!fbUser?.uid || !fbUser.emailVerified) return false
  if (String(fbUser.email || '').toLowerCase() === 'kernssanon@gmail.com') return true
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid))
    return snap.exists()
  } catch {
    return false
  }
}

export async function fetchAdminCloudOverview(fbUser) {
  const isAdmin = await checkFirebaseAdminStatus(fbUser)
  if (!isAdmin) return null
  try {
    const [usersCountSnap, messagesSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')).catch(() => null),
      getDocs(query(collection(db, 'support_messages'), orderBy('createdAt', 'desc'), limit(50))).catch(() => null),
    ])
    const supportMessages = messagesSnap
      ? messagesSnap.docs.map((item) => {
          const d = item.data()
          return {
            ...d,
            createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : d.createdAt || null,
            updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : d.updatedAt || null,
          }
        })
      : []
    return {
      cloudStudents: usersCountSnap ? usersCountSnap.data().count : 0,
      supportMessages,
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users|support_messages')
  }
}

export async function updateSupportMessageStatus(messageId, status, adminNote = '') {
  const path = `support_messages/${messageId}`
  try {
    await updateDoc(doc(db, 'support_messages', messageId), {
      status: status === 'resolved' ? 'resolved' : 'open',
      adminNote: clampStr(adminNote, 500),
      updatedAt: serverTimestamp(),
    })
    return true
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

/**
 * Réinitialise UNIQUEMENT le profil EDUPATH dans Firestore (prénom, situation,
 * préférences de parcours et questionnaire) SANS supprimer le compte
 * d'authentification Firebase. Empêche qu'une ancienne sauvegarde cloud
 * restaure automatiquement le profil après suppression.
 * @returns {{ ok: boolean, cloudError: boolean }}
 */
export async function resetUserProfileCloudDataFromFirestore(fbUser) {
  if (!fbUser?.uid) return { ok: false, cloudError: false }
  const uid = fbUser.uid
  let cloudError = false
  if (fbUser.emailVerified) {
    const paths = [
      doc(db, 'users', uid, 'preferences', 'journey'),
      doc(db, 'users', uid, 'preferences', 'assessment'),
      doc(db, 'users', uid),
    ]
    for (const ref of paths) {
      try {
        await deleteDoc(ref)
      } catch (err) {
        if (err?.code !== 'not-found') cloudError = true
      }
    }
  }
  return { ok: !cloudError, cloudError }
}

export async function deleteUserCloudDataFromFirestore(fbUser) {
  if (!fbUser?.uid) return { cloudDeleted: false, authDeleted: false, cloudError: false }
  const uid = fbUser.uid
  let cloudDeleted = false
  let cloudError = false
  if (fbUser.emailVerified) {
    const paths = [
      doc(db, 'users', uid, 'private', 'info'),
      doc(db, 'users', uid, 'preferences', 'journey'),
      doc(db, 'users', uid, 'preferences', 'assessment'),
      doc(db, 'users', uid),
    ]
    for (const ref of paths) {
      try {
        await deleteDoc(ref)
      } catch (err) {
        if (err?.code !== 'not-found') cloudError = true
      }
    }
    try {
      const supportSnap = await getDocs(
        query(collection(db, 'support_messages'), where('uid', '==', uid), limit(50)),
      )
      for (const item of supportSnap.docs) {
        try {
          await deleteDoc(item.ref)
        } catch (err) {
          if (err?.code !== 'not-found') cloudError = true
        }
      }
    } catch (err) {
      if (err?.code !== 'not-found') cloudError = true
    }
    cloudDeleted = !cloudError
  }
  let authDeleted
  try {
    await deleteUser(fbUser)
    authDeleted = true
  } catch {
    authDeleted = false
  }
  return { cloudDeleted, authDeleted, cloudError }
}

export function formatFirebaseAuthError(error) {
  const code = error?.code || ''
  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide. Vérifie le format (ex. prenom@exemple.com).'
    case 'auth/user-disabled':
      return 'Ce compte a été désactivé.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.'
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail. Connecte-toi ou réinitialise ton mot de passe.'
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.'
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie dans quelques instants.'
    case 'auth/popup-closed-by-user':
      return 'La fenêtre Google a été fermée avant la fin de la connexion.'
    case 'auth/popup-blocked':
      return 'Ton navigateur a bloqué la fenêtre Google. Autorise les fenêtres contextuelles pour ce site.'
    case 'auth/cancelled-popup-request':
      return 'Une demande de connexion Google est déjà en cours.'
    case 'auth/network-request-failed':
      return 'Connexion réseau impossible. Tu peux utiliser le mode local hors ligne en attendant.'
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail/mot de passe doit être activée dans Firebase Console (Authentication → Sign-in method → Email/Password).'
    case 'auth/unauthorized-domain':
      return 'Ce domaine n’est pas encore autorisé dans Firebase Console (Authentication → Settings → Authorized domains).'
    default:
      return error?.message || 'Impossible de finaliser la connexion.'
  }
}
