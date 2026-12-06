/**
 * [TSA:FICHIER] site-navigation.test.ts
 * RÔLE      : Vérifie la connaissance complète du site TeknoSpace (pages, filières, ressources) et l'ouverture sécurisée de pages internes et web dans le site.
 * MODIFIER SI : « je veux ajouter un test de route ou de visionneuse web » → ajouter une assertion ci-dessous.
 * DÉPEND DE : node:assert/strict, ../actions/actionSchema.ts, ../tools/searchSite.ts, ../tools/uiAction.ts, ../agent/orchestrator.ts, ../agent/localFallback.ts, ../config/settings.schema.ts
 */
import assert from 'node:assert/strict'
import { isSafePublicWebUrl, validateAgentAction } from '../actions/actionSchema.ts'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { runAgentOrchestrator } from '../agent/orchestrator.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { runSearchSiteTool } from '../tools/searchSite.ts'
import { runUiActionTool } from '../tools/uiAction.ts'

// 1. Validation stricte des routes internes élargies et des URLs web publiques.
assert.equal(validateAgentAction({ type: 'ui.navigate', payload: { to: '/mes-documents' } }).ok, true)
assert.equal(validateAgentAction({ type: 'ui.navigate', payload: { to: '/filieres/technologiques' } }).ok, true)
assert.equal(validateAgentAction({ type: 'ui.navigate', payload: { to: '/filieres/series/smp' } }).ok, true)
assert.equal(validateAgentAction({ type: 'ui.navigate', payload: { to: '/ressources/res-001' } }).ok, true)
assert.equal(validateAgentAction({ type: 'ui.navigate', payload: { to: 'https://evil.example' } }).ok, false)

assert.equal(isSafePublicWebUrl('https://menfp.gouv.ht/'), true)
assert.equal(isSafePublicWebUrl('http://localhost:3000'), false)
assert.equal(isSafePublicWebUrl('http://127.0.0.1/admin'), false)
assert.equal(isSafePublicWebUrl('http://192.168.1.1'), false)
assert.equal(isSafePublicWebUrl('javascript:alert(1)'), false)

assert.equal(
  validateAgentAction({
    type: 'ui.openWebPage',
    payload: { url: 'https://menfp.gouv.ht/', title: 'MENFP' },
  }).ok,
  true,
)
assert.equal(
  validateAgentAction({
    type: 'ui.openWebPage',
    payload: { url: 'http://127.0.0.1:8080/secret' },
  }).ok,
  false,
)

// 2. Même si peutModifierCarte=false, la navigation interne et l'ouverture web dans le site restent actives.
const noMapSettings = resolveSettings({ pouvoirs: { peutModifierCarte: false } })
assert.equal(
  runUiActionTool({ type: 'ui.navigate', payload: { to: '/evaluation' } }, noMapSettings).accepted,
  true,
)
assert.equal(
  runUiActionTool(
    { type: 'ui.openWebPage', payload: { url: 'https://ueh.edu.ht/ueh/programmes?cycle=C1', title: 'UEH' } },
    noMapSettings,
  ).accepted,
  true,
)
assert.equal(
  runUiActionTool({ type: 'map.setFilter', payload: { department: 'Ouest' } }, noMapSettings).accepted,
  false,
)

// 3. Outil search_site : vue d'ensemble, séries NS, ressources et absence de faux positifs.
const overview = runSearchSiteTool({ query: 'Tu connais tout le site ?' })
assert.equal(overview.overviewRequested, true)
assert.ok(overview.pages.length >= 6)

const filieresSearch = runSearchSiteTool({ query: 'différence entre SVT et SMP' })
assert.ok(filieresSearch.series.some((s) => s.id === 'svt'))
assert.ok(filieresSearch.series.some((s) => s.id === 'smp'))

const resourceSearch = runSearchSiteTool({ query: 'MENFP portail officiel' })
assert.ok(resourceSearch.resources.some((r) => r.url === 'https://menfp.gouv.ht/'))

const emptyImaginary = runSearchSiteTool({
  query: 'Quel est le tarif exact du concours de l’université imaginaire Atlantis à Jacmel en 2027 ?',
})
assert.equal(emptyImaginary.pages.length, 0)
assert.equal(emptyImaginary.series.length, 0)
assert.equal(emptyImaginary.resources.length, 0)

// 4. Local fallback : connaissance du site + ouverture page interne + ouverture page web dans le site.
const fbSiteOverview = runLocalFallbackAgent({
  message: 'Tu connais tout le site TeknoSpace ?',
  settings: noMapSettings,
})
assert.equal(fbSiteOverview.meta.refus, false)
assert.ok(fbSiteOverview.meta.outilsAppeles.includes('search_site'))
assert.ok(fbSiteOverview.sources.length >= 5)

const fbNav = runLocalFallbackAgent({
  message: 'Ouvre le comparateur de séries',
  settings: noMapSettings,
})
assert.equal(fbNav.meta.refus, false)
assert.ok(fbNav.actions.some((a) => a.type === 'ui.navigate' && a.payload.to === '/filieres/comparateur'))

const fbWebResource = runLocalFallbackAgent({
  message: 'Ouvre le site web officiel du MENFP dans le site',
  settings: noMapSettings,
})
assert.equal(fbWebResource.meta.refus, false)
assert.ok(
  fbWebResource.actions.some(
    (a) => a.type === 'ui.openWebPage' && a.payload.url === 'https://menfp.gouv.ht/',
  ),
)

const fbExplicitUrl = runLocalFallbackAgent({
  message: 'Ouvre https://ueh.edu.ht/ueh/programmes?cycle=C1 dans le site',
  settings: noMapSettings,
})
assert.equal(fbExplicitUrl.meta.refus, false)
assert.ok(
  fbExplicitUrl.actions.some(
    (a) => a.type === 'ui.openWebPage' && a.payload.url === 'https://ueh.edu.ht/ueh/programmes?cycle=C1',
  ),
)

// 5. Orchestrateur avec adaptateur LLM : appelle search_site et ui.openWebPage même si peutModifierCarte=false.
const orchRes = await runAgentOrchestrator({
  message: 'Ouvre le site de l’UEH dans le site',
  settings: noMapSettings,
  llmAdapter: async (input) => {
    const last = input.messages[input.messages.length - 1]
    if (last?.role === 'user') {
      return {
        text: '',
        toolCalls: [
          { id: 's1', name: 'search_site', args: { query: 'UEH programmes' } },
          {
            id: 's2',
            name: 'ui_action',
            args: {
              type: 'ui.openWebPage',
              payload: { url: 'https://ueh.edu.ht/ueh/programmes?cycle=C1', title: 'UEH — Programmes' },
            },
          },
        ],
        provider: 'test',
        modelUsed: 'test',
      }
    }
    return {
      text: 'J’ai ouvert la page officielle des programmes de l’UEH directement dans TeknoSpace.',
      toolCalls: [],
      provider: 'test',
      modelUsed: 'test',
    }
  },
})

assert.equal(orchRes.meta.refus, false)
assert.ok(orchRes.meta.outilsAppeles.includes('search_site'))
assert.ok(
  orchRes.actions.some(
    (a) => a.type === 'ui.openWebPage' && a.payload.url === 'https://ueh.edu.ht/ueh/programmes?cycle=C1',
  ),
)

// 6. Vérification exhaustive : TS-Agent 01 peut ouvrir toutes les pages de src/App.jsx (par nom ou par /chemin).
const allRouteQueries: Array<[string, string]> = [
  ['Ouvre la page accueil', '/'],
  ['Ouvre avant de commencer', '/avant-de-commencer'],
  ['Ouvre le tableau de bord', '/tableau-de-bord'],
  ['Ouvre mon parcours', '/mon-parcours'],
  ['Ouvre mes pistes', '/mes-pistes'],
  ['Ouvre le catalogue des ressources', '/ressources'],
  ['Ouvre la fiche res-001', '/ressources/res-001'],
  ['Ouvre edumaps', '/edumaps'],
  ['Ouvre la carte', '/edumaps'],
  ['Ouvre /carte', '/edumaps'],
  ['Ouvre evaluation', '/evaluation'],
  ['Ouvre progression', '/progression'],
  ['Ouvre la page assistant', '/assistant'],
  ['Ouvre le chat', '/chat'],
  ['Ouvre mon profil', '/profil'],
  ['Ouvre mes documents', '/mes-documents'],
  ['Ouvre la page aide', '/aide'],
  ['Ouvre confidentialité', '/confidentialite'],
  ['Ouvre connexion', '/connexion'],
  ['Ouvre /login', '/connexion'],
  ['Ouvre bienvenue', '/bienvenue'],
  ['Ouvre admin', '/admin'],
  ['Ouvre Explorer', '/explorer'],
  ['Ouvre choisir sa série', '/filieres/choisir'],
  ['Ouvre le comparateur', '/filieres/comparateur'],
  ['Ouvre les séries technologiques', '/filieres/technologiques'],
  ['Ouvre la filière pédagogique', '/filieres/pedagogique'],
  ['Ouvre le guide', '/filieres/guide'],
  ['Ouvre le résumé du guide', '/filieres/guide/resume'],
  ['Ouvre ancien vs nouveau secondaire', '/filieres/ancien-nouveau'],
  ['Ouvre les sources des filières', '/filieres/sources'],
  ['Ouvre la série SVT', '/filieres/series/svt'],
  ['Ouvre la série SMP', '/filieres/series/smp'],
  ['Ouvre la série SES', '/filieres/series/ses'],
  ['Ouvre la série LLA', '/filieres/series/lla'],
  ['Ouvre la série STI', '/filieres/series/sti'],
  ['Ouvre la série STT', '/filieres/series/stt'],
  ['Ouvre la série STDR', '/filieres/series/stdr'],
  ['Ouvre la série STMS', '/filieres/series/stms'],
  ['Ouvre la série SI', '/filieres/series/si'],
  ['Ouvre /tableau-de-bord', '/tableau-de-bord'],
]

for (const [prompt, expectedPath] of allRouteQueries) {
  const res = runLocalFallbackAgent({ message: prompt, settings: noMapSettings })
  assert.equal(res.meta.refus, false, `Refus inattendu pour "${prompt}"`)
  const navAction = res.actions.find((a) => a.type === 'ui.navigate')
  assert.ok(navAction, `Aucune action ui.navigate générée pour "${prompt}"`)
  assert.equal(
    navAction.payload.to,
    expectedPath,
    `Pour "${prompt}", attendu "${expectedPath}" mais reçu "${navAction.payload.to}"`,
  )
  assert.equal(validateAgentAction(navAction).ok, true, `Action rejetée par schema pour "${prompt}"`)
}

console.log('Tests site-navigation OK : connaissance site, toutes les routes App.jsx et visionneuse web validées.')
