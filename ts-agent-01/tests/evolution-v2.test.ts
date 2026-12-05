/**
 * [TSA:FICHIER] evolution-v2.test.ts
 * RÔLE      : Valide les évolutions majeures de TS-Agent 01 : comparaison EduMaps + Haversine explicite,
 *             runtime LLM local réel (Ollama & OpenAI-compatible) vs garde-fou Vercel,
 *             résumé de raisonnement structuré, mémoire multi-tours non-destructive,
 *             et suppression de toute source synthétique "/assistant" sur les calculs math/logique.
 * DÉPEND DE : node:assert/strict, node:http, ../agent/llm.ts, ../agent/localFallback.ts, ../agent/orchestrator.ts, ../tools/queryEdumaps.ts
 */
import assert from 'node:assert/strict'
import http from 'node:http'
import { getAgentRuntimeStatus, probeLocalRuntime, resolveLlmProvider } from '../agent/llm.ts'
import agentHandler from '../api/agent.ts'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { runAgentOrchestrator } from '../agent/orchestrator.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeBrainDb } from '../brain/search.ts'
import { closeEdumapsDb, compareEdumaps, HAVERSINE_DISCLAIMER } from '../tools/queryEdumaps.ts'

const defaultSettings = resolveSettings({})

function withEnv(vars: Record<string, string | undefined>, fn: () => Promise<void>): Promise<void> {
  const prev: Record<string, string | undefined> = {}
  for (const key of Object.keys(vars)) {
    prev[key] = process.env[key]
    if (vars[key] === undefined) delete process.env[key]
    else process.env[key] = vars[key]
  }
  return fn().finally(() => {
    for (const key of Object.keys(vars)) {
      if (prev[key] === undefined) delete process.env[key]
      else process.env[key] = prev[key]
    }
  })
}

async function runTests() {
  // 1. Non-régression capture écran : aucune source artificielle "/assistant" sur les calculs math/logique
  const mathFallback = runLocalFallbackAgent({
    message: 'Combien font 15% de 2400 ?',
    settings: defaultSettings,
  })
  assert.equal(mathFallback.meta.refus, false)
  assert.ok(mathFallback.meta.outilsAppeles.includes('solve_math_logic'))
  assert.equal(mathFallback.sources.length, 0, 'Calcul math/logique ne doit pas émettre de source synthétique /assistant')
  assert.ok(
    !mathFallback.sources.some((s) => s.chemin === '/assistant' || /Moteur de calcul et logique/i.test(s.titre)),
    'Interdiction absolue de citer Moteur de calcul et logique (/assistant)',
  )
  assert.equal(mathFallback.meta.modeSimplifie, true)
  assert.equal(mathFallback.meta.raisonnement?.intention, 'calcul_logique')

  const mathOrch = await runAgentOrchestrator({
    message: 'Résous 3x + 6 = 21',
    settings: defaultSettings,
    llmAdapter: async (input) => {
      const last = input.messages[input.messages.length - 1]
      if (last?.role === 'user') {
        return {
          text: '',
          toolCalls: [{ id: 'm1', name: 'solve_math_logic', args: { problem: 'Résous 3x + 6 = 21' } }],
          provider: 'test-adapter',
          modelUsed: 'test',
        }
      }
      return {
        text: 'La solution est x = 5.',
        toolCalls: [],
        provider: 'test-adapter',
        modelUsed: 'test',
      }
    },
  })
  assert.equal(mathOrch.meta.refus, false)
  assert.equal(mathOrch.sources.length, 0)
  assert.ok(
    !mathOrch.sources.some((s) => s.chemin === '/assistant' || /Moteur de calcul et logique/i.test(s.titre)),
  )

  // 2. Comparaison multi-écoles EduMaps + mention Haversine à vol d'oiseau
  const cmp = compareEdumaps({ noms: ['ESIH', 'Quisqueya'], villeDepart: 'Pétion-Ville' }, defaultSettings)
  assert.equal(cmp.available, true)
  assert.ok(cmp.comparaison.length >= 2)
  assert.ok(cmp.haversineNote.includes('vol d’oiseau') || cmp.haversineNote === HAVERSINE_DISCLAIMER)

  const cmpFallback = runLocalFallbackAgent({
    message: 'Compare ESIH et Quisqueya pour étudier l’informatique.',
    settings: defaultSettings,
  })
  assert.equal(cmpFallback.meta.refus, false)
  assert.ok(cmpFallback.meta.outilsAppeles.includes('compare_edumaps'))
  assert.ok(/ESIH/i.test(cmpFallback.texte) && /Quisqueya/i.test(cmpFallback.texte))
  assert.ok(/vol d’oiseau|Haversine/i.test(cmpFallback.texte), 'Doit rappeler que la distance est à vol d’oiseau')
  assert.ok(cmpFallback.sources.some((s) => s.kind === 'edumaps'), 'Doit inclure les fiches EduMaps comparées')
  assert.ok(!cmpFallback.sources.some((s) => s.chemin === '/assistant'), 'Aucune source synthétique')

  // 3. Mémoire conversationnelle temporaire sans modifier le profil persistant
  const profileSnapshot = {
    level: 'NS3',
    department: 'Ouest',
    commune: '',
    interests: ['sciences'],
    goals: [],
    constraints: [],
  }
  const beforeProfileJson = JSON.stringify(profileSnapshot)
  const mtRes = runLocalFallbackAgent({
    message: 'Pétion-Ville.',
    history: [
      { role: 'user', content: 'Mwen vle etidye enfòmatik.' },
      { role: 'assistant', content: 'Di m nan ki zòn ou ye.' },
    ],
    profile: profileSnapshot,
    settings: defaultSettings,
  })
  assert.equal(mtRes.meta.refus, false)
  assert.ok(/ESIH|UNITECH|Pétion-Ville/i.test(mtRes.texte))
  assert.equal(mtRes.meta.raisonnement?.contexteSession.heriteDeHistorique, true)
  assert.equal(mtRes.meta.raisonnement?.contexteSession.localisation, 'Pétion-Ville')
  assert.equal(JSON.stringify(profileSnapshot), beforeProfileJson, 'Le profil persistant ne doit jamais être muté')

  // 4. Runtime LLM local réel (Ollama natif sur serveur HTTP éphémère) + blocage honnête sur Vercel
  const ollamaServer = http.createServer((req, res) => {
    if (req.url === '/api/tags' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ models: [{ name: 'qwen2.5:3b', details: { parameter_size: '3.1B', quantization_level: 'Q4_K_M' } }] }))
      return
    }
    if (req.url === '/api/show' && req.method === 'POST') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ capabilities: ['completion', 'tools'], model_info: { 'qwen2.context_length': 32768 } }))
      return
    }
    if (req.url === '/api/chat' && req.method === 'POST') {
      let body = ''
      req.on('data', (c) => {
        body += c
      })
      req.on('end', () => {
        const parsed = JSON.parse(body || '{}')
        const messages = Array.isArray(parsed.messages) ? parsed.messages : []
        const hasToolReply = messages.some((m: { role?: string }) => m.role === 'tool')
        res.writeHead(200, { 'Content-Type': 'application/json' })
        if (!hasToolReply) {
          res.end(
            JSON.stringify({
              message: {
                role: 'assistant',
                content: '',
                tool_calls: [{ function: { name: 'query_edumaps', arguments: { domaine: 'informatique', commune: 'Pétion-Ville' } } }],
              },
            }),
          )
        } else {
          res.end(
            JSON.stringify({
              message: {
                role: 'assistant',
                content: 'Depi Pétion-Ville, ESIH ak UNITECH se de opsyon solid pou etidye enfòmatik.',
              },
            }),
          )
        }
      })
      return
    }
    res.writeHead(404)
    res.end()
  })

  await new Promise<void>((resolve) => ollamaServer.listen(0, '127.0.0.1', () => resolve()))
  const addr = ollamaServer.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0

  try {
    await withEnv(
      {
        LOCAL_LLM_BASE_URL: `http://127.0.0.1:${port}`,
        LOCAL_LLM_MODEL: 'qwen2.5:3b',
        LOCAL_LLM_PROTOCOL: 'ollama',
        LLM_PROVIDER: 'local',
        VERCEL: undefined,
      },
      async () => {
        assert.equal(resolveLlmProvider('local-llm'), 'local')
        const probe = await probeLocalRuntime()
        assert.equal(probe.available, true)
        assert.equal(probe.status, 'connected')
        assert.equal(probe.protocol, 'ollama')
        assert.equal(probe.model, 'qwen2.5:3b')
        assert.equal(probe.contextLength, 32768)
        assert.equal(probe.toolCallingSupported, true)

        const runtime = await getAgentRuntimeStatus()
        assert.equal(runtime.provider, 'local')
        assert.equal(runtime.simplifiedMode, false)

        const orchLocal = await runAgentOrchestrator({
          message: 'Mwen vle etidye enfòmatik Pétion-Ville.',
          settings: resolveSettings({ limites: { modele: 'local-llm' } }),
        })
        assert.equal(orchLocal.meta.refus, false)
        assert.equal(orchLocal.meta.modeSimplifie, false)
        assert.equal(orchLocal.meta.fournisseur, 'local-ollama')
        assert.equal(orchLocal.meta.modeleUtilise, 'qwen2.5:3b')
        assert.ok(orchLocal.meta.outilsAppeles.includes('query_edumaps'))
        assert.ok(orchLocal.sources.some((s) => s.kind === 'edumaps'))
      },
    )

    // Vérification stricte de séparation Vercel serverless
    await withEnv(
      {
        LOCAL_LLM_BASE_URL: `http://127.0.0.1:${port}`,
        LOCAL_LLM_MODEL: 'qwen2.5:3b',
        LLM_PROVIDER: 'local',
        VERCEL: '1',
      },
      async () => {
        const probeVercel = await probeLocalRuntime()
        assert.equal(probeVercel.available, false)
        assert.equal(probeVercel.status, 'disabled_serverless')
        assert.equal(resolveLlmProvider('local-llm'), 'none')
      },
    )
  } finally {
    await new Promise<void>((resolve) => ollamaServer.close(() => resolve()))
  }

  // 6. Régression : itinéraire en créole ("mwen rete Delmas banm pakou pou mal UNASMOH") -> map.route vers UNASMOH
  const routeRes = runLocalFallbackAgent({
    message: 'mwen rete Delmas banm pakou pou mal UNASMOH',
    settings: resolveSettings({ ton: { langue: 'kr' }, pouvoirs: { peutModifierCarte: true } }),
  })
  assert.equal(routeRes.meta.refus, false)
  assert.ok(routeRes.sources.some((s) => /unasmoh/i.test(s.titre)), 'Doit trouver UNASMOH dans EduMaps')
  const routeAction = routeRes.actions.find((a) => a.type === 'map.route')
  assert.ok(routeAction && routeAction.type === 'map.route', 'Doit proposer action map.route')
  assert.equal(routeAction.payload.destinationId, 'edu-unasmoh')
  assert.equal(routeAction.payload.originLabel, 'Delmas')

  // 7. Régression : historique > 1500 caractères accepté sans erreur 400 "Too big"
  await withEnv(
    {
      LLM_PROVIDER: 'none',
      LLM_API_KEY: undefined,
      GEMINI_API_KEY: undefined,
      LOCAL_LLM_BASE_URL: undefined,
    },
    async () => {
      const captured: { statusCode: number; jsonBody: Record<string, unknown> | null } = {
        statusCode: 0,
        jsonBody: null,
      }
      const mockReq = {
        method: 'POST',
        headers: { host: '127.0.0.1:3000' },
        socket: { remoteAddress: '127.0.0.1' },
        body: {
          message: 'mwen rete Delmas banm pakou pou mal UNASMOH',
          history: [{ role: 'assistant', content: 'A'.repeat(2800) }],
        },
      } as unknown as Parameters<typeof agentHandler>[0]
      const mockRes = {
        setHeader: () => {},
        status(code: number) {
          captured.statusCode = code
          return this
        },
        json(payload: Record<string, unknown>) {
          captured.jsonBody = payload
          return this
        },
      } as unknown as Parameters<typeof agentHandler>[1]
      await agentHandler(mockReq, mockRes)
      assert.equal(captured.statusCode, 200, 'Une réponse précédente >1500 chars ne doit pas provoquer HTTP 400')
      assert.ok(captured.jsonBody && typeof captured.jsonBody.texte === 'string')
    },
  )

  console.log('Tests evolution-v2 OK : non-régression sources, comparaison EduMaps, map.route, historique long et runtime local validés.')
}

runTests()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => {
    closeBrainDb()
    closeEdumapsDb()
  })
