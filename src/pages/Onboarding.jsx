/* Petit parcours d’accueil : prénom → niveau → centres d’intérêt.
   MODIFIER ICI : les choix sont dans fr.js et la progression ci-dessous. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import { fr } from '../i18n/fr'
import { useApp } from '../context/AppContext'

function StepDots({ current, total }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={`h-1.5 rounded-full transition-all ${
            index < current ? 'w-8 bg-primary' : index === current ? 'w-8 bg-accent' : 'w-4 bg-surface-3'
          }`}
        />
      ))}
    </div>
  )
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { profile, completeOnboarding, addToast } = useApp()
  const [step, setStep] = useState(0)
  const [firstName, setFirstName] = useState(profile?.firstName || '')
  const [situation, setSituation] = useState(profile?.situation || '')
  const [level, setLevel] = useState(profile?.level || '')
  const [interests, setInterests] = useState(profile?.interests || [])
  const [goals, setGoals] = useState(profile?.goals || [])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const total = 3
  const goalOptions = fr.assessment.questions.goals.options.map((option) => option.label)
  const toggleInterest = (interest) => {
    setInterests((current) =>
      current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest],
    )
    setError('')
  }
  const toggleGoal = (goal) => {
    setGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal],
    )
    setError('')
  }

  const next = async () => {
    if (saving) return
    setError('')
    if (step === 0 && !firstName.trim()) {
      setError(fr.onboarding.requiredName)
      return
    }
    if (step === 1 && (!situation || !level)) {
      setError(!situation ? 'Choisis ta situation académique.' : fr.onboarding.requiredLevel)
      return
    }
    if (step === 2) {
      if (interests.length === 0) {
        setError(fr.onboarding.requiredInterests)
        return
      }
      if (goals.length === 0) {
        setError(fr.onboarding.requiredGoals)
        return
      }
      setSaving(true)
      try {
        await completeOnboarding({ firstName: firstName.trim(), situation, level, interests, goals })
        navigate('/tableau-de-bord')
      } catch (apiError) {
        setError(apiError.message || 'Impossible d’enregistrer le profil.')
      } finally {
        setSaving(false)
      }
      return
    }
    setStep((current) => current + 1)
  }

  const skip = () => {
    addToast('Vous pourrez compléter votre profil plus tard.', 'info')
    navigate('/tableau-de-bord')
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-hero-glow">
      <div className="pointer-events-none absolute -left-20 top-24 h-72 w-72 rounded-full bg-primary-soft opacity-60 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-10 bottom-24 h-64 w-64 rounded-full bg-accent-soft opacity-60 blur-3xl" aria-hidden="true" />

      <SiteHeader />

      <main className="page-container relative z-10 flex flex-1 flex-col justify-center py-[20px] md:py-12">
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={skip} disabled={saving} className="btn btn-ghost btn-sm">
            {fr.onboarding.skip}
          </button>
        </div>
        <div className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
          <aside className="hidden lg:block">
            <div className="eyebrow mb-3">
              <Sparkles size={14} aria-hidden="true" /> {fr.onboarding.eyebrow}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-title font-bold leading-[1.08] tracking-tight text-text">
              {fr.onboarding.title}
            </h1>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-muted">{fr.onboarding.copy}</p>

            <div className="mt-8 space-y-4">
              {[
                { icon: UserRound, title: fr.onboarding.stepName, text: fr.onboarding.stepNameHint },
                { icon: GraduationCap, title: fr.onboarding.stepLevel, text: fr.onboarding.stepLevelHint },
                { icon: Sparkles, title: fr.onboarding.stepInterests, text: fr.onboarding.stepInterestsHint },
              ].map((item, index) => (
                <div key={item.title} className={`flex items-start gap-3 transition-opacity ${index > step ? 'opacity-40' : 'opacity-100'}`}>
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${index < step ? 'bg-success-soft text-success' : index === step ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted'}`}>
                    {index < step ? <Check size={17} aria-hidden="true" /> : <item.icon size={17} aria-hidden="true" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-text">{item.title}</p>
                    <p className="mt-0.5 text-xs sm:text-sm leading-relaxed text-muted">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-start gap-2 rounded-xl border border-line bg-surface/70 px-3.5 py-3 text-xs leading-relaxed text-muted backdrop-blur-sm">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
              {fr.beforeStart.cards[0].text}
            </div>
          </aside>

          <div className="card w-full p-[16px] shadow-lift sm:p-6 md:p-8">
            <div className="flex items-center justify-between gap-3">
              <StepDots current={step} total={total} />
              <span className="text-xs font-semibold text-muted">
                {fr.onboarding.stepCounter.replace('{current}', step + 1)}
              </span>
            </div>

            <div className="mt-7 min-h-[290px]">
              {step === 0 && (
                <div className="animate-fade-in">
                  <span className="icon-box">
                    <UserRound size={21} aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-title text-xl font-bold leading-tight text-text sm:text-2xl">{fr.onboarding.stepName}</h2>
                  <p className="mt-1.5 text-sm text-muted sm:text-base">{fr.onboarding.stepNameHint}</p>
                  <label htmlFor="onboarding-name" className="label mt-6">
                    {fr.profile.firstName}
                  </label>
                  <input
                    id="onboarding-name"
                    autoFocus
                    type="text"
                    className="input !py-3"
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value)
                      setError('')
                    }}
                    placeholder={fr.onboarding.namePlaceholder}
                    aria-invalid={Boolean(error)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') next()
                    }}
                  />
                  <p className="mt-2 text-xs sm:text-sm text-muted">{fr.onboarding.guestNote}</p>
                </div>
              )}

              {step === 1 && (
                <div className="animate-fade-in">
                  <span className="icon-box">
                    <GraduationCap size={21} aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-title text-xl font-bold leading-tight text-text sm:text-2xl">{fr.onboarding.stepLevel}</h2>
                  <p className="mt-1.5 text-sm text-muted sm:text-base">{fr.onboarding.stepLevelHint}</p>
                  <div className="mt-5" role="radiogroup" aria-label={fr.profile.situation}>
                    <p className="mb-1.5 text-sm font-semibold text-text-soft">{fr.profile.situation}</p>
                    <div className="grid grid-cols-1 gap-[8px]">
                      {fr.profile.situations.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={situation === item.id}
                          onClick={() => {
                            setSituation(item.id)
                            setError('')
                          }}
                          className={`min-h-[44px] rounded-xl border px-[12px] py-[8px] text-left transition-colors ${
                            situation === item.id
                              ? 'border-primary bg-primary-soft'
                              : 'border-line bg-surface hover:border-primary-muted hover:bg-surface-2'
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-title text-sm font-semibold text-text">{item.label}</span>
                            {situation === item.id && <CheckCircle2 size={15} className="shrink-0 text-primary" aria-hidden="true" />}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 min-[380px]:grid-cols-2 gap-[8px]" role="radiogroup" aria-label={fr.onboarding.stepLevel}>
                    {fr.onboarding.levels.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={level === item.id}
                        onClick={() => {
                          setLevel(item.id)
                          setError('')
                        }}
                        className={`min-h-[52px] rounded-xl border px-[12px] py-[10px] text-left transition-colors ${
                          level === item.id
                            ? 'border-primary bg-primary-soft'
                            : 'border-line bg-surface hover:border-primary-muted hover:bg-surface-2'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-title text-sm font-semibold text-text">{item.label}</span>
                          {level === item.id && <CheckCircle2 size={15} className="shrink-0 text-primary" aria-hidden="true" />}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-muted">{item.detail}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="animate-fade-in">
                  <span className="icon-box">
                    <Sparkles size={21} aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-title text-xl font-bold leading-tight text-text sm:text-2xl">{fr.onboarding.stepInterests}</h2>
                  <p className="mt-1.5 text-sm text-muted sm:text-base">{fr.onboarding.stepInterestsHint}</p>
                  <div className="mt-5 flex flex-wrap gap-[8px]" role="group" aria-label={fr.onboarding.stepInterests}>
                    {fr.onboarding.interests.map((interest) => {
                      const active = interests.includes(interest)
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleInterest(interest)}
                          aria-pressed={active}
                          className={`min-h-[42px] rounded-pill border px-[14px] py-[8px] text-sm font-semibold transition-all ${
                            active
                              ? 'border-primary bg-primary text-on-primary shadow-soft'
                              : 'border-line bg-surface text-text-soft hover:border-primary-muted hover:bg-primary-soft'
                          }`}
                        >
                          {active && <Check size={12} className="mr-1 inline" aria-hidden="true" />}
                          {interest}
                        </button>
                      )
                    })}
                  </div>

                  <p className="mt-6 text-sm font-semibold text-text-soft">{fr.assessment.questions.goals.title}</p>
                  <p className="mt-1 text-xs text-muted sm:text-sm">{fr.assessment.questions.goals.hint}</p>
                  <div className="mt-3 flex flex-wrap gap-[8px]" role="group" aria-label={fr.assessment.questions.goals.title}>
                    {goalOptions.map((goal) => {
                      const active = goals.includes(goal)
                      return (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => toggleGoal(goal)}
                          aria-pressed={active}
                          className={`min-h-[42px] rounded-pill border px-[14px] py-[8px] text-sm font-semibold transition-all ${
                            active
                              ? 'border-primary bg-primary text-on-primary shadow-soft'
                              : 'border-line bg-surface text-text-soft hover:border-primary-muted hover:bg-primary-soft'
                          }`}
                        >
                          {active && <Check size={12} className="mr-1 inline" aria-hidden="true" />}
                          {goal}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {error && (
                <div className="alert alert-danger mt-4 font-medium" role="alert">
                  {error}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap-reverse items-center justify-between gap-[10px] border-t border-line pt-4 min-[360px]:flex-nowrap">
              <button
                type="button"
                onClick={() => (step === 0 ? navigate('/') : setStep((current) => current - 1))}
                disabled={saving}
                className="btn btn-ghost w-full min-[360px]:w-auto"
              >
                {step === 0 ? <ArrowLeft size={16} aria-hidden="true" /> : <ChevronLeft size={16} aria-hidden="true" />}
                {step === 0 ? fr.common.back : fr.onboarding.previous}
              </button>
              <button type="button" onClick={next} disabled={saving} className="btn btn-primary w-full min-[360px]:w-auto">
                {saving ? fr.common.loading : step === 2 ? fr.onboarding.finish : fr.onboarding.next}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
