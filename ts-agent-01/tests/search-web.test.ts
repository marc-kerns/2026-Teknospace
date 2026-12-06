/**
 * [TSA:FICHIER] search-web.test.ts
 * RÔLE      : Valide l'outil search_web (Tavily) avec des réponses HTTP simulées : configuration,
 *             nettoyage/déduplication, erreurs HTTP, résultats vides.
 */
import assert from 'node:assert/strict'
import { isWebSearchConfigured, searchWeb } from '../tools/searchWeb.ts'

const originalFetch = globalThis.fetch

function mockFetch(status: number, body: unknown) {
  globalThis.fetch = (async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => '',
  })) as unknown as typeof fetch
}

// 1. Sans clé → non configuré.
delete process.env.TAVILY_API_KEY
assert.equal(isWebSearchConfigured(), false)
const noKey = await searchWeb('python')
assert.equal(noKey.ok, false)
assert.equal(noKey.error, 'WEB_SEARCH_NOT_CONFIGURED')

// 2. Avec clé + réponse simulée → nettoyage (titre/URL invalides) et déduplication par URL.
process.env.TAVILY_API_KEY = 'test-key'
assert.equal(isWebSearchConfigured(), true)
mockFetch(200, {
  results: [
    { title: 'Documentation officielle Python', url: 'https://docs.python.org', content: '…', score: 0.95 },
    { title: '   ', url: 'https://bad.example.com', content: '' }, // titre vide → filtré
    { title: 'Lien non-http', url: 'ftp://example.com', content: '' }, // URL invalide → filtré
    { title: 'Duplicata', url: 'https://docs.python.org', content: 'dup' }, // URL dupliquée → filtrée
  ],
})
const res = await searchWeb('documentation python débutant', 5)
assert.equal(res.ok, true)
assert.equal(res.results.length, 1)
assert.equal(res.results[0].url, 'https://docs.python.org')
assert.ok(res.results.every((r) => r.title && /^https?:\/\//i.test(r.url)))

// 3. Erreur HTTP 500 → erreur propre sans secret.
mockFetch(500, {})
const errRes = await searchWeb('python')
assert.equal(errRes.ok, false)
assert.equal(errRes.error, 'TAVILY_HTTP_500')

// 4. Résultats vides.
mockFetch(200, { results: [] })
const empty = await searchWeb('python')
assert.equal(empty.ok, true)
assert.equal(empty.results.length, 0)

// 5. Query vide.
const emptyQuery = await searchWeb('   ')
assert.equal(emptyQuery.ok, false)
assert.equal(emptyQuery.error, 'EMPTY_QUERY')

globalThis.fetch = originalFetch
delete process.env.TAVILY_API_KEY
console.log('Tests search-web OK : configuration, nettoyage, déduplication, erreurs HTTP, résultats vides.')
