/* Ce fichier déclare les routes. Les pages sont chargées à la demande
   (React.lazy) pour garder le premier chargement léger, utile avec une
   connexion instable. MODIFIER ICI : ajoutez une nouvelle page et sa route. */
import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation, Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import ErrorBoundary from './components/ErrorBoundary'
import InAppWebViewer from './components/InAppWebViewer'
import ToastViewport from './components/ToastViewport'
import { PageLoading } from './components/LoadingState'
import { fr } from './i18n/fr'

const Layout = lazy(() => import('./components/Layout'))

const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const MyDocuments = lazy(() => import('./pages/MyDocuments'))
const MyPath = lazy(() => import('./pages/MyPath'))
const MesPistes = lazy(() => import('./pages/MesPistes'))
const BeforeStart = lazy(() => import('./pages/BeforeStart'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Resources = lazy(() => import('./pages/Resources'))
const ResourceDetail = lazy(() => import('./pages/ResourceDetail'))
const Assessment = lazy(() => import('./pages/Assessment'))
const Progress = lazy(() => import('./pages/Progress'))
const Roadmap = lazy(() => import('./pages/Roadmap'))
const Assistant = lazy(() => import('./pages/Assistant'))
const Chat = lazy(() => import('./pages/Chat'))
const Profile = lazy(() => import('./pages/Profile'))
const Help = lazy(() => import('./pages/Help'))
const Privacy = lazy(() => import('./pages/Privacy'))
const FiliereOverview = lazy(() => import('./pages/FiliereOverview'))
const FiliereChooser = lazy(() => import('./pages/FiliereChooser'))
const FiliereDetail = lazy(() => import('./pages/FiliereDetail'))
const FilierePedagogique = lazy(() => import('./pages/FilierePedagogique'))
const FiliereComparator = lazy(() => import('./pages/FiliereComparator'))
const FiliereGuide = lazy(() => import('./pages/FiliereGuide'))
const FiliereGuideSummary = lazy(() => import('./pages/FiliereGuideSummary'))
const FiliereOldNew = lazy(() => import('./pages/FiliereOldNew'))
const FiliereSources = lazy(() => import('./pages/FiliereSources'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Admin = lazy(() => import('./pages/Admin'))
const EduMaps = lazy(() => import('./pages/EduMaps'))

function ScrollToTop() {
  const location = useLocation()
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' })
      return undefined
    }
    const targetId = location.hash.slice(1)
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const scrollToTarget = () => {
      const el = document.getElementById(targetId)
      if (!el) return false
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
      return true
    }
    if (scrollToTarget()) return undefined
    let attempts = 0
    const timer = window.setInterval(() => {
      attempts += 1
      if (scrollToTarget() || attempts >= 12) {
        window.clearInterval(timer)
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [location.pathname, location.hash])
  return null
}

function NotFoundFallback() {
  return (
    <div className="page-container py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Compass size={26} aria-hidden="true" />
      </div>
      <h1 className="text-3xl sm:text-4xl lg:text-5xl mt-5 font-title font-bold text-text">{fr.common.notFound}</h1>
      <p className="mt-2 text-base text-muted">{fr.common.notFoundText}</p>
      <Link to="/" className="btn btn-primary mt-6">
        <ArrowLeft size={16} aria-hidden="true" /> {fr.common.backHome}
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <InAppWebViewer />
      <ToastViewport />
      <ErrorBoundary>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/connexion" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/bienvenue" element={<Onboarding />} />
          <Route path="/admin" element={<Admin />} />

          <Route element={<Layout />}>
            <Route path="avant-de-commencer" element={<BeforeStart />} />
            <Route path="tableau-de-bord" element={<Dashboard />} />
            <Route path="mon-parcours" element={<MyPath />} />
            <Route path="mes-pistes" element={<MesPistes />} />
            <Route path="ressources" element={<Resources />} />
            <Route path="ressources/:id" element={<ResourceDetail />} />
            <Route path="edumaps" element={<EduMaps />} />
            <Route path="carte" element={<EduMaps />} />
            <Route path="evaluation" element={<Assessment />} />
            <Route path="progression" element={<Progress />} />
            <Route path="feuille-de-route" element={<Roadmap />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="chat" element={<Chat />} />
            <Route path="profil" element={<Profile />} />
            <Route path="mes-documents" element={<MyDocuments />} />
            <Route path="aide" element={<Help />} />
            <Route path="confidentialite" element={<Privacy />} />
            <Route path="explorer" element={<FiliereOverview />} />
            <Route path="filieres" element={<Navigate to="/explorer" replace />} />
            <Route path="filieres/choisir" element={<FiliereChooser />} />
            <Route path="filieres/pedagogique" element={<FilierePedagogique />} />
            <Route path="filieres/comparateur" element={<FiliereComparator />} />
            <Route path="filieres/guide" element={<FiliereGuide />} />
            <Route path="filieres/guide/resume" element={<FiliereGuideSummary />} />
            <Route path="filieres/ancien-nouveau" element={<FiliereOldNew />} />
            <Route path="filieres/sources" element={<FiliereSources />} />
            <Route path="filieres/series/:id" element={<FiliereDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      </ErrorBoundary>
    </>
  )
}
