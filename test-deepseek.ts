/**
 * Script de test local de TS-Agent 01 avec DeepSeek.
 * Usage : npx tsx test-deepseek.ts "Ta question ici"
 */
import fs from 'node:fs'

// Charge .env.local / .env (mêmes règles que server.ts)
for (const f of ['.env.local', '.env']) {
  try {
    const c = fs.readFileSync(f, 'utf8')
    for (const raw of c.split(/\r?\n/)) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const i = line.indexOf('=')
      if (i <= 0) continue
      const k = line.slice(0, i).trim()
      if (process.env[k] !== undefined && process.env[k] !== '') continue
      process.env[k] = line.slice(i + 1).trim()
    }
  } catch {
    /* ignore */
  }
}

const { runAgentOrchestrator } = await import('./ts-agent-01/agent/orchestrator.ts')

const message =
  process.argv[2] ||
  "Je suis en NS4 à Port-au-Prince. Quelles sont 2 ou 3 universités publiques ou écoles d'ingénierie proches de chez moi ?"

const started = Date.now()
const result = await runAgentOrchestrator({
  message,
  history: [],
  profile: { level: 'NS4', department: 'Ouest', commune: 'Port-au-Prince', interests: ['sciences', 'informatique'] },
  pageContext: {},
})

console.log('\n=========== RÉPONSE ===========')
console.log(result.texte)
console.log('\n=========== MÉTA ===========')
console.log(
  JSON.stringify(
    {
      outils: result.meta.outilsAppeles,
      refus: result.meta.refus,
      modeLocal: result.meta.modeLocal ?? false,
      sources: result.sources.map((s) => s.titre),
      actions: result.actions.map((a) => a.type),
      dureeMs: Date.now() - started,
    },
    null,
    2,
  ),
)
