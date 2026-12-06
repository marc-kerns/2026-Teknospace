/**
 * [TSA:FICHIER] searchWeb.ts
 * RÔLE      : Outil search_web — recherche de ressources pédagogiques réelles sur Internet via Tavily Search API.
 * MODIFIER SI : « je veux changer de fournisseur de recherche Web ou le nombre de résultats » → éditer les constantes [TSA:EDIT-HERE].
 * SÉCURITÉ  : la clé API reste côté serveur (TAVILY_API_KEY). Les résultats sont traités comme des données non fiables.
 */

// [TSA:EDIT-HERE] Endpoint et fournisseur de recherche Web.
const WEB_SEARCH_PROVIDER = String(process.env.WEB_SEARCH_PROVIDER || 'tavily').toLowerCase()
const TAVILY_ENDPOINT = 'https://api.tavily.com/search'

export interface WebSearchResult {
  title: string
  url: string
  content?: string
  score?: number
}

export interface WebSearchResponse {
  ok: boolean
  results: WebSearchResult[]
  error?: string
}

export function isWebSearchConfigured(): boolean {
  return Boolean(String(process.env.TAVILY_API_KEY || '').trim())
}

// [TSA:TOOL] Recherche réelle sur Internet (Tavily). Aucun résultat n'est inventé.
export async function searchWeb(query: string, maxResults = 5): Promise<WebSearchResponse> {
  const apiKey = String(process.env.TAVILY_API_KEY || '').trim()
  if (!apiKey) return { ok: false, results: [], error: 'WEB_SEARCH_NOT_CONFIGURED' }
  if (!String(query || '').trim()) return { ok: false, results: [], error: 'EMPTY_QUERY' }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)

  try {
    const response = await fetch(TAVILY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query: String(query).trim(),
        max_results: Math.min(Math.max(1, maxResults), 8),
        search_depth: 'basic',
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      return { ok: false, results: [], error: `TAVILY_HTTP_${response.status}` }
    }

    const data = (await response.json()) as { results?: Array<{ title?: string; url?: string; content?: string; score?: number }> }
    const raw = (Array.isArray(data?.results) ? data.results : [])
      .map((r) => ({
        title: String(r?.title || '').trim().slice(0, 220),
        url: String(r?.url || '').trim(),
        content: String(r?.content || '').slice(0, 500),
        score: typeof r?.score === 'number' ? r.score : undefined,
      }))
      .filter((r) => r.title && /^https?:\/\//i.test(r.url))

    // Déduplication par URL (insensible à la casse).
    const seen = new Set<string>()
    const results = raw
      .filter((r) => {
        const key = r.url.toLowerCase()
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .slice(0, maxResults)

    return { ok: true, results }
  } catch (err) {
    const name = err instanceof Error ? err.name : ''
    return {
      ok: false,
      results: [],
      error: name === 'AbortError' ? 'WEB_SEARCH_TIMEOUT' : 'WEB_SEARCH_ERROR',
    }
  } finally {
    clearTimeout(timer)
  }
}
