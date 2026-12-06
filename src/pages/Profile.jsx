/* Profil et paramètres. Les informations d’identité sont enregistrées sur le
   serveur ; le thème et les notifications restent des préférences locales. */
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  CircleHelp,
  FileText,
  Info,
  Languages,
  LockKeyhole,
  Moon,
  Palette,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Badge from '../components/Badge'
import Modal from '../components/Modal'
import CustomDomain from '../components/CustomDomain'
import { PageLoading } from '../components/LoadingState'
import Select from '../components/ui/Select'
import { fr, LANGUAGES } from '../i18n/fr'
import { useApp } from '../context/AppContext'
import { PROFILE_DEPARTMENTS } from '../data/scoring'

const REGION_TO_DEPT = {
  'port-au-prince': 'ouest',
  'cap-haitien': 'nord',
  cayes: 'sud',
  gonaives: 'artibonite',
  jacmel: 'sud-est',
  'peu-importe': 'en-ligne',
}

const DEPT_TO_REGION = {
  ouest: 'port-au-prince',
  nord: 'cap-haitien',
  sud: 'cayes',
  artibonite: 'gonaives',
  'sud-est': 'jacmel',
  'en-ligne': 'peu-importe',
  'nord-est': 'autre',
  'nord-ouest': 'autre',
  centre: 'autre',
  'grand-anse': 'autre',
  nippes: 'autre',
  deplacement: 'peu-importe',
}

function Toggle({ checked, onChange, label, description, id }) {
  return (
    <div className="flex items-center justify-between gap-[12px] py-2.5">
      <div className="min-w-0"><p id={`${id}-label`} className="text-sm font-semibold text-text sm:text-base">{label}</p>{description && <p id={`${id}-desc`} className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">{description}</p>}</div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-label`} aria-describedby={description ? `${id}-desc` : undefined} onClick={() => onChange(!checked)} className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-end">
        <span className={`relative block h-6 w-11 rounded-pill border transition-colors ${checked ? 'border-primary bg-primary' : 'border-[var(--color-border-strong)] bg-surface-3'}`}>
          <span className={`absolute top-0.5 rounded-full bg-surface shadow-soft transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} style={{ width: 18, height: 18 }} aria-hidden="true" />
        </span>
      </button>
    </div>
  )
}

function initials(name) {
  if (!name) return 'E'
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
}

export default function Profile() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    user,
    isAuthenticated,
    profile,
    authLoading,
    updateProfile,
    deleteProfile,
    themeMode,
    setTheme,
    language,
    setLanguage,
    notificationPrefs,
    updateNotificationPrefs,
    addToast,
  } = useApp()
  const [form, setForm] = useState({
    firstName: '',
    situation: '',
    region: 'port-au-prince',
    department: 'ouest',
    commune: '',
    constraints: [],
    interests: [],
    goals: [],
    school: '',
    academicNotes: '',
  })
  const [busy, setBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!profile) return
    const nextRegion = profile.region || 'port-au-prince'
    const nextDepartment = profile.department || REGION_TO_DEPT[nextRegion] || ''
    setForm({
      firstName: profile.firstName || '',
      situation: profile.situation || '',
      region: nextRegion,
      department: nextDepartment,
      commune: profile.commune || '',
      constraints: profile.constraints || [],
      interests: profile.interests || [],
      goals: profile.goals || [],
      school: profile.school || '',
      academicNotes: profile.academicNotes || '',
    })
  }, [profile])

  useEffect(() => {
    if (location.hash) {
      const target = document.querySelector(location.hash)
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const handleDepartmentChange = (value) => {
    setForm((current) => ({
      ...current,
      department: value,
      region: DEPT_TO_REGION[value] || current.region,
    }))
  }
  const handleRegionChange = (value) => {
    setForm((current) => ({
      ...current,
      region: value,
      department: REGION_TO_DEPT[value] || current.department,
    }))
  }
  const toggleInterest = (interest) => updateField('interests', form.interests.includes(interest) ? form.interests.filter((item) => item !== interest) : [...form.interests, interest])
  const toggleGoal = (goal) => updateField('goals', form.goals.includes(goal) ? form.goals.filter((item) => item !== goal) : [...form.goals, goal])

  // Domaines personnalisés = centres d'intérêt qui ne font pas partie de la liste standard.
  const customDomains = form.interests.filter((interest) => !fr.onboarding.interests.includes(interest))
  const addCustomDomain = (domain) => {
    if (!form.interests.includes(domain)) {
      updateField('interests', [...form.interests, domain])
      addToast(fr.profile.customDomain.added, 'success')
    }
  }
  const removeCustomDomain = (domain) => {
    updateField('interests', form.interests.filter((item) => item !== domain))
    addToast(fr.profile.customDomain.removed, 'info')
  }

  const saveIdentity = async (event) => {
    event.preventDefault()
    if (!form.firstName.trim()) {
      addToast(fr.onboarding.requiredName, 'danger')
      return
    }
    setBusy(true)
    try {
      await updateProfile({ ...form, firstName: form.firstName.trim() })
      addToast(fr.profile.saved)
    } catch (error) {
      addToast(error.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteProfile = async () => {
    setDeleting(true)
    try {
      const result = await deleteProfile()
      setDeleteOpen(false)
      if (result?.cloud === false || result?.server === false) {
        addToast(fr.profile.deleteProfilePartial, 'warning')
      } else {
        addToast(fr.profile.deleteProfileSuccess)
      }
      navigate('/bienvenue')
    } catch (error) {
      setDeleteOpen(false)
      addToast(error?.message || fr.profile.deleteProfileError, 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const regionOptions = fr.assessment.questions.region.options
  const goalOptions = fr.assessment.questions.goals.options.map((option) => option.label)
  const profileName = profile?.firstName || fr.profile.guest
  const identity = isAuthenticated
    ? user?.emailVerified
      ? 'Compte vérifié'
      : 'Compte en attente de vérification'
    : fr.profile.localAccount

  if (authLoading) return <PageLoading label={fr.common.loading} />

  return (
    <div className="page-container py-7 md:py-9">
      <PageHeader
        eyebrow={fr.profile.eyebrow}
        title={fr.profile.title}
        copy={fr.profile.copy}
        actions={
          <>
            <Badge tone={isAuthenticated ? 'success' : 'neutral'} icon="verified">{identity}</Badge>
            <Link
              to={`/chat?q=${encodeURIComponent('Analyse mon profil actuel et propose-moi des pistes d’orientation vérifiées.')}`}
              className="btn btn-primary btn-sm"
            >
              <Sparkles size={14} aria-hidden="true" /> Demander à TS-Agent 01
            </Link>
            <Link to="/connexion" className="btn btn-secondary btn-sm">
              {isAuthenticated ? 'Gérer ma connexion' : 'Se connecter (Google / E-mail)'}
            </Link>
            <Link to="/confidentialite" className="btn btn-ghost"><ShieldCheck size={15} aria-hidden="true" /> {fr.profile.privacyCta}</Link>
          </>
        }
      />

      <section className="card relative mb-4 overflow-hidden p-[16px] sm:p-5 md:p-6">
        <div className="absolute right-0 top-0 h-32 w-32 translate-x-10 -translate-y-10 rounded-full bg-primary-soft" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          {profile?.photoURL ? (
            <img src={profile.photoURL} alt={profileName} referrerPolicy="no-referrer" className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-glow" />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-gradient font-title text-xl font-bold text-on-primary shadow-glow">{initials(profileName)}</span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-title text-xl font-bold text-text sm:text-2xl">{profileName}</h2><Badge tone="success">{identity}</Badge></div>
            <p className="mt-1 break-words text-sm text-muted">{user?.email || 'Profil local'} · {form.situation ? fr.profile.situations.find((item) => item.id === form.situation)?.short : fr.profile.situationNotSet}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{form.interests.slice(0, 4).map((interest) => <span key={interest} className="chip !py-0.5 !text-xs"><Check size={10} aria-hidden="true" /> {interest}</span>)}</div>
          </div>
        </div>
      </section>

      <div className="grid gap-[16px] lg:grid-cols-[1.2fr_0.8fr] lg:gap-4">
        <div className="min-w-0 space-y-4">
          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex items-center gap-2"><span className="icon-box !h-9 !w-9 !rounded-xl"><UserRound size={17} aria-hidden="true" /></span><h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.profile.sectionIdentity}</h2></div>
            <form onSubmit={saveIdentity} className="mt-4" noValidate>
                <div className="grid gap-[14px] sm:grid-cols-2 sm:gap-4">
                  <div><label htmlFor="profile-first" className="label">{fr.profile.firstName} *</label><input id="profile-first" className="input" value={form.firstName} onChange={(event) => updateField('firstName', event.target.value)} /></div>
                  <div><label htmlFor="profile-email" className="label">{fr.auth.email}</label><input id="profile-email" className="input" value={user?.email || 'Mode local (non connecté)'} readOnly disabled /></div>
                  <div>
                    <label htmlFor="profile-situation" className="label">{fr.profile.situation}</label>
                    <Select
                      id="profile-situation"
                      value={form.situation}
                      onChange={(value) => updateField('situation', value)}
                      options={[
                        { value: '', label: fr.profile.situationNotSet },
                        ...fr.profile.situations.map((item) => ({ value: item.id, label: item.label })),
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-department" className="label">Département</label>
                    <Select
                      id="profile-department"
                      value={form.department}
                      onChange={handleDepartmentChange}
                      options={[
                        { value: '', label: 'Non précisé' },
                        ...PROFILE_DEPARTMENTS.map((item) => ({ value: item.id, label: item.label })),
                      ]}
                    />
                  </div>
                  <div><label htmlFor="profile-commune" className="label">Commune / ville</label><input id="profile-commune" className="input" value={form.commune} onChange={(event) => updateField('commune', event.target.value)} placeholder="Ex. : Delmas, Cap-Haïtien…" /></div>
                  <div>
                    <label htmlFor="profile-region" className="label">{fr.profile.region}</label>
                    <Select
                      id="profile-region"
                      value={form.region}
                      onChange={handleRegionChange}
                      options={regionOptions.map((item) => ({ value: item.id, label: item.label }))}
                    />
                  </div>
                  <div><label htmlFor="profile-school" className="label">{fr.profile.school}</label><input id="profile-school" className="input" value={form.school} onChange={(event) => updateField('school', event.target.value)} placeholder={fr.profile.schoolPlaceholder} /></div>
                  <div className="sm:col-span-2"><label htmlFor="profile-notes" className="label">{fr.profile.academicNotes}</label><textarea id="profile-notes" rows={2} className="textarea" value={form.academicNotes} onChange={(event) => updateField('academicNotes', event.target.value)} placeholder={fr.profile.academicNotesPlaceholder} /><p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">{fr.profile.academicNotesHint}</p></div>
                </div>
                <fieldset className="mt-4"><legend className="label">{fr.profile.interests}</legend><div className="flex flex-wrap gap-[8px]">{fr.onboarding.interests.map((interest) => <button key={interest} type="button" onClick={() => toggleInterest(interest)} aria-pressed={form.interests.includes(interest)} className={`chip min-h-[40px] sm:min-h-[34px] !py-1.5 ${form.interests.includes(interest) ? 'chip-active' : ''}`}>{form.interests.includes(interest) && <Check size={11} aria-hidden="true" />}{interest}</button>)}{customDomains.map((interest) => <button key={interest} type="button" onClick={() => removeCustomDomain(interest)} aria-pressed="true" title={fr.profile.customDomain.remove} className="chip chip-active min-h-[40px] sm:min-h-[34px] !py-1.5"><Check size={11} aria-hidden="true" />{interest}<X size={12} className="ml-1 opacity-70" aria-hidden="true" /></button>)}</div><div className="mt-3"><CustomDomain interests={form.interests} onAdd={addCustomDomain} /></div></fieldset>
                <fieldset className="mt-4"><legend className="label">{fr.profile.goals}</legend><div className="flex flex-wrap gap-[8px]">{goalOptions.map((goal) => <button key={goal} type="button" onClick={() => toggleGoal(goal)} aria-pressed={form.goals.includes(goal)} className={`chip min-h-[40px] sm:min-h-[34px] !py-1.5 ${form.goals.includes(goal) ? 'chip-active' : ''}`}>{goal}</button>)}</div></fieldset>
                <div className="mt-5 flex flex-wrap items-center gap-[8px]"><button type="submit" className="btn btn-primary" disabled={busy}><Save size={15} aria-hidden="true" /> {fr.profile.save}</button><Link to="/progression" className="btn btn-ghost">{fr.nav.journey}</Link></div>
            </form>
          </section>

          <section className="card p-[16px] sm:p-5 md:p-6">
            <div className="flex items-center gap-2"><span className="icon-box !h-9 !w-9 !rounded-xl"><Palette size={17} aria-hidden="true" /></span><h2 className="font-title text-lg font-semibold text-text sm:text-xl">{fr.profile.sectionPreferences}</h2></div>
            <div className="mt-4"><p className="label">{fr.profile.theme}</p><div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-[8px]" role="group" aria-label={fr.profile.theme}>{[{ id: 'light', label: fr.profile.themeLight, icon: Sun }, { id: 'dark', label: fr.profile.themeDark, icon: Moon }, { id: 'system', label: fr.profile.themeSystem, icon: Settings }].map((option) => <button key={option.id} type="button" onClick={() => setTheme(option.id)} aria-pressed={themeMode === option.id} className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-[10px] py-[8px] text-sm font-semibold ${themeMode === option.id ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-muted hover:bg-surface-2'}`}><option.icon size={15} aria-hidden="true" /> {option.label}</button>)}</div><p className="mt-2 text-xs text-muted sm:text-sm">{fr.profile.themeHint}</p></div>
            <div className="mt-4 border-t border-line pt-4">
              <label htmlFor="profile-language" className="label flex items-center gap-1.5"><Languages size={14} aria-hidden="true" /> {fr.profile.language}</label>
              <Select
                id="profile-language"
                value={language}
                onChange={async (value) => {
                  const ok = await setLanguage(value)
                  if (ok) addToast(fr.language.changed, 'info')
                }}
                options={LANGUAGES.map((item) => ({ value: item.code, label: `${item.flag} ${item.label}` }))}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">{fr.language.profileHint}</p>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="card p-5" id="notifications">
            <div className="flex items-center gap-2"><span className="icon-box !h-9 !w-9 !rounded-xl"><Bell size={17} aria-hidden="true" /></span><h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.profile.sectionNotifications}</h2></div>
            <div className="mt-2 divide-y divide-line">
              <Toggle id="notif-weekly" checked={notificationPrefs.weekly} onChange={(value) => updateNotificationPrefs({ ...notificationPrefs, weekly: value })} label={fr.profile.notifications.weekly} description={fr.profile.notifications.weeklyCopy} />
              <Toggle id="notif-resources" checked={notificationPrefs.resources} onChange={(value) => updateNotificationPrefs({ ...notificationPrefs, resources: value })} label={fr.profile.notifications.resources} description={fr.profile.notifications.resourcesCopy} />
              <Toggle id="notif-updates" checked={notificationPrefs.updates} onChange={(value) => updateNotificationPrefs({ ...notificationPrefs, updates: value })} label={fr.profile.notifications.updates} description={fr.profile.notifications.updatesCopy} />
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted"><Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />{fr.profile.notificationsLocal}</p>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2"><FileText size={17} className="text-primary" aria-hidden="true" /><h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.documents.title}</h2></div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{fr.documents.profileCopy}</p>
            <Link to="/mes-documents" className="btn btn-secondary btn-sm mt-3 w-full justify-between">{fr.documents.title} <span aria-hidden="true">→</span></Link>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2"><span className="icon-box !h-9 !w-9 !rounded-xl"><LockKeyhole size={17} aria-hidden="true" /></span><h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.profile.sectionData}</h2></div>
            <Link to="/confidentialite" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary"><ShieldCheck size={12} aria-hidden="true" /> {fr.profile.privacyCta}</Link>
          </section>

          <section className="card p-4"><div className="flex items-start gap-2"><CircleHelp size={16} className="mt-0.5 text-muted" aria-hidden="true" /><div><h2 className="font-title text-base font-semibold text-text sm:text-lg">{fr.nav.help}</h2><p className="mt-1 text-sm leading-relaxed text-muted">{fr.help.copy}</p><Link to="/aide" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">{fr.help.eyebrow} →</Link></div></div></section>
        </div>
      </div>

      {/* === ZONE DE DANGER === */}
      <section
        className="mt-6 rounded-card border border-danger bg-danger-soft p-[16px] sm:p-5 md:p-6"
        aria-labelledby="danger-zone-title"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p id="danger-zone-title" className="eyebrow !text-danger">{fr.profile.dangerZoneTitle}</p>
            <h2 className="mt-1 font-title text-lg font-semibold text-text sm:text-xl">{fr.profile.deleteProfileTitle}</h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">{fr.profile.deleteProfileCopy}</p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="btn btn-danger shrink-0 self-start"
          >
            <Trash2 size={15} aria-hidden="true" /> {fr.profile.deleteProfileCta}
          </button>
        </div>
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={fr.profile.deleteProfileConfirmTitle}
        description={fr.profile.deleteProfileConfirmCopy}
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              {fr.profile.deleteProfileCancel}
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDeleteProfile} disabled={deleting}>
              {deleting ? fr.profile.deleteProfileDeleting : fr.profile.deleteProfileConfirm}
            </button>
          </>
        }
      />
    </div>
  )
}
