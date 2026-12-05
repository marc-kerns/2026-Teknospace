/* Assistant de la version démo.
   1. Si la fonction serverless /api/chat répond (clé IA configurée sur Vercel),
      on affiche sa réponse.
   2. Sinon, on répond localement en mode simplifié à partir des ressources et
      des fiches de séries embarquées. Aucune invention : sources et dates. */
import {
  DEMO_KEYS,
  readDemo,
  writeDemo,
} from './demoStore'
import {
  demoRecordCitation,
  getDemoConfig,
  getDemoResources,
  getDemoSeriesList,
  getDemoUser,
} from './demoApi'
import { solveMathLogic } from './mathLogicSolver'

const LIST_ALL_PATTERN =
  /\b(toutes? les? (ressources|universit[eé]s|formations|bourses|[eé]coles)|catalogue complet|liste compl[eè]te|tous les [eé]tablissements)\b/i
const FEE_PATTERN = /frais|co[uû]t|prix|tarif|combien/i
const ALLOWED_SIGLES = ['SVT', 'SMP', 'SES', 'LLA', 'STI', 'STT', 'STDR', 'STMS', 'SI']
const STOPWORDS = new Set([
  'quelle', 'quels', 'quel', 'pour', 'avec', 'dans', 'sont', 'être', 'etre', 'les', 'des', 'une',
  'est', 'que', 'qui', 'quoi', 'comment', 'mon', 'mes', 'ma', 'son', 'ses', 'sur', 'parle',
  'parler', 'moi', 'veux', 'faire', 'devenir', 'donne', 'toutes', 'tous', 'série', 'serie',
  'séries', 'series', 'frais', 'cout', 'coût', 'prix', 'universite', 'université', 'formation',
  'formations', 'admission', 'condition', 'conditions', 'comment', 'puis', 'info', 'infos',
])

const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const now = () => new Date().toISOString()

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function meaningfulTokens(question) {
  return normalize(question)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 4 && !STOPWORDS.has(token))
}

function categoryFromQuestion(question) {
  const text = question.toLowerCase()
  if (/bourse|financement|aide financi/.test(text)) return 'bourses'
  if (/emploi|travail|job|carri/.test(text)) return 'emploi'
  if (/langue|anglais|français|créole/.test(text)) return 'langues'
  if (/en ligne|mooc|openclassrooms|cours en ligne/.test(text)) return 'en-ligne'
  if (/technique|professionnel|métier|atelier/.test(text)) return 'technique'
  if (/universit|école sup|facult|admission|médecine|infirm|droit/.test(text)) return 'universites'
  return null
}

function searchResources(question, resources, limit = 5) {
  const words = meaningfulTokens(question)
  const category = categoryFromQuestion(question)
  return resources
    .map((resource) => {
      const haystack = normalize(
        `${resource.title} ${resource.summary} ${resource.details} ${resource.subcategory} ${(resource.tags || []).join(' ')}`,
      )
      let score = category && resource.category === category ? 3 : 0
      for (const word of words) if (haystack.includes(word)) score += 2
      return { resource, score }
    })
    .filter((entry) => entry.score > 0 || (!words.length && category && entry.resource.category === category))
    .sort((a, b) => b.score - a.score || a.resource.title.localeCompare(b.resource.title, 'fr'))
    .slice(0, limit)
    .map((entry) => entry.resource)
}

function sourceOf(resource, kind = 'Ressource vérifiée') {
  return {
    resourceId: resource.id,
    title: resource.title,
    url: resource.url,
    verifiedAt: resource.verifiedAt,
    kind,
  }
}

function pickListAll(resources) {
  const ids = ['res-003', 'res-019', 'res-050', 'res-031', 'res-023']
  return ids.map((id) => resources.find((resource) => resource.id === id)).filter(Boolean)
}

function admissionParagraphs(question, resources) {
  const text = normalize(question)
  if (!/ueh|undh|universit|medecine|infirm|droit|admission|concours/.test(text)) return null
  const match = resources.find((resource) => {
    if (!resource.requiresEntranceExam && !resource.bacPointsRequired) return false
    const haystack = normalize(`${resource.title} ${resource.summary}`)
    return text.includes('ueh') ? haystack.includes('ueh') : text.includes('undh') ? haystack.includes('undh') : true
  })
  if (!match) return null
  const bac = match.bacPointsRequired || {}
  const matieres = Array.isArray(bac.matieres) ? bac.matieres.join(', ') : 'matières scientifiques'
  const prep = resources
    .filter((resource) => resource.category === 'en-ligne')
    .filter((resource) => {
      const haystack = normalize(`${resource.title} ${resource.summary} ${(resource.tags || []).join(' ')}`)
      return /sante|biologie|chimie|informatique|math|droit|gestion/.test(haystack)
    })
    .slice(0, 2)
  const prepLines = prep.map((resource) => `- ${resource.title} : ${resource.url}`).join('\n')
  return {
    content: [
      `**${match.title}**`,
      match.requiresEntranceExam
        ? `Concours d’entrée : oui. ${match.entranceExamDetails}`
        : 'Concours d’entrée : non indiqué dans la fiche.',
      `**Prérequis Bac** : ${matieres}. ${bac.seuil || 'Vérifie le seuil exact auprès de l’établissement.'}`,
      bac.note ? `À confirmer : ${bac.note}` : 'À confirmer auprès de l’établissement.',
      prepLines ? `**Préparation en ligne** :\n${prepLines}` : '',
      'Les dates et seuils changent chaque année : confirme avant de t’inscrire.',
    ]
      .filter(Boolean)
      .join('\n\n'),
    sources: [sourceOf(match, 'Fiche admission'), ...prep.map((resource) => sourceOf(resource, 'Cours de préparation'))],
    cited: [match.id, ...prep.map((resource) => resource.id)],
  }
}

export function buildSimplifiedAnswer(question, user) {
  const resources = getDemoResources()
  const series = getDemoSeriesList()
  const profile = user || getDemoUser()

  const admission = admissionParagraphs(question, resources)
  if (admission) {
    return {
      content: `**Assistant en mode simplifié** — voici les conditions d’admission trouvées dans les fiches.\n\n${admission.content}`,
      sources: admission.sources,
      cited: admission.cited,
      simplified: true,
    }
  }

  if (LIST_ALL_PATTERN.test(question)) {
    const curated = pickListAll(resources)
    const list = curated
      .map(
        (resource) =>
          `- **${resource.title}** : ${resource.summary} Source : ${resource.url} — vérifiée le ${resource.verifiedAt}.`,
      )
      .join('\n')
    return {
      content: [
        '**Assistant en mode simplifié** — voici cinq ressources du catalogue.',
        curated.length > 0 ? `Quelques pistes pour commencer :\n${list}` : 'Aucune ressource disponible pour le moment.',
        'Retrouve tout le catalogue, la recherche et les filtres sur la page « Ressources » (/ressources).',
        'À confirmer : les frais, les dates et les conditions d’admission auprès de chaque établissement.',
      ].join('\n\n'),
      sources: curated.map((resource) => sourceOf(resource)),
      cited: curated.map((resource) => resource.id),
      simplified: true,
    }
  }

  const mathSolved = solveMathLogic(question, {
    language: user?.langue === 'ht' ? 'kr' : 'fr',
  })
  if (mathSolved) {
    return {
      content: mathSolved.formatted,
      sources: [],
      cited: [],
      simplified: true,
    }
  }

  const upper = question.toUpperCase()
  const sigles = ALLOWED_SIGLES.filter((sigle) => new RegExp(`\\b${sigle}\\b`).test(upper))
  if (/infirm|sant[eé]|m[eé]decin|soin/.test(question.toLowerCase())) sigles.push('SVT')
  if (/informatique|num[eé]rique|programmation|ordinateur/.test(question.toLowerCase())) sigles.push('SMP', 'SI')
  const uniqueSigles = [...new Set(sigles)].filter((sigle) => ALLOWED_SIGLES.includes(sigle))
  const foundSeries = uniqueSigles
    .map((sigle) => series.find((item) => String(item.sigle).toUpperCase() === sigle))
    .filter(Boolean)

  let matched = searchResources(question, resources)
  if (FEE_PATTERN.test(question) && matched.length > 0) {
    const words = meaningfulTokens(question)
    if (words.length > 0) {
      matched = matched.filter((resource) =>
        words.some((word) => normalize(`${resource.title} ${resource.summary}`).includes(word)),
      )
    }
  }

  const parts = ['**Assistant en mode simplifié** — la recherche fonctionne dans les ressources, sans modèle IA externe.']

  if (/infirm|sant[eé]|m[eé]decin|soin/.test(question.toLowerCase())) {
    parts.push(
      'La série SVT est la plus proche des domaines de la santé parmi les séries générales. Elle ne donne pas un diplôme médical : l’entrée en soins infirmiers ou en médecine dépend des concours, des prérequis et des places.',
    )
  }
  if (/informatique|num[eé]rique|programmation|ordinateur/.test(question.toLowerCase())) {
    parts.push(
      'Il n’existe pas de série générale « informatique ». SMP fournit un appui en mathématiques et en logique ; la série SI (Systèmes informatiques) a été annoncée en 2024, mais son ouverture dans une école doit être confirmée.',
    )
  }

  for (const item of foundSeries.slice(0, 3)) {
    parts.push(
      `**${item.sigle} — ${item.nom}**\n${item.signification || item.phrase || ''}\nDominantes : ${(item.matieres_dominantes || []).slice(0, 4).join(', ')}. Point de vigilance : ${item.vigilance || 'à vérifier auprès de l’établissement'}.`,
    )
  }

  if (matched.length > 0) {
    const list = matched
      .slice(0, 4)
      .map(
        (resource) =>
          `- **${resource.title}** : ${resource.summary} Source : ${resource.url} — vérifiée le ${resource.verifiedAt}.`,
      )
      .join('\n')
    parts.push(`Quelques ressources liées :\n${list}`)
  }

  if (foundSeries.length === 0 && matched.length === 0) {
    parts.push(
      'Je n’ai pas trouvé d’information fiable dans les ressources disponibles pour répondre à cette question. Je préfère te le dire plutôt que d’inventer une date, des frais ou une condition d’admission. Tu peux reformuler ou demander à un enseignant ou à un conseiller.',
    )
  }

  const profileHint =
    profile && (profile.level || profile.department || (profile.interests || []).length)
      ? `Ton profil indique le niveau ${String(profile.level || 'non précisé').toUpperCase()}${profile.department ? `, le département ${profile.department}` : ''}${(profile.interests || []).length ? ` et des intérêts pour ${profile.interests.join(', ')}` : ''}. Je m’en sers uniquement pour proposer des pistes. Tu peux le modifier sur la page « Mon parcours » (/mon-parcours).`
      : 'Il me manque ton niveau, ton département ou tes centres d’intérêt pour personnaliser la réponse. Ouvre « Mon parcours » (/mon-parcours) pour les renseigner : bouton « Modifier mon profil ».'
  parts.push(profileHint)
  parts.push(
    'À confirmer : les frais, les dates, les conditions d’admission et l’ouverture réelle des séries auprès de l’établissement, du MENFP, de la Direction départementale ou du MSPP pour la santé. Une série ne garantit ni admission ni emploi.',
  )

  const sources = []
  for (const item of foundSeries) {
    sources.push({
      resourceId: null,
      title: `Fiche ${item.sigle} — ${item.nom}`,
      url: '/filieres/series/' + item.id,
      verifiedAt: item.verifiedAt || '2026-11-08',
      kind: 'Fiche du Nouveau Secondaire',
    })
  }
  for (const resource of matched) sources.push(sourceOf(resource))

  return {
    content: parts.join('\n\n'),
    sources,
    cited: matched.map((resource) => resource.id),
    simplified: true,
  }
}

function getHistory() {
  const messages = readDemo(DEMO_KEYS.chat, [])
  return Array.isArray(messages) ? messages : []
}

function pushMessage(role, content, sources = []) {
  const user = getDemoUser()
  if (!user) return null
  const message = { id: newId('msg'), role, content, sources, createdAt: now() }
  const next = [...getHistory(), message].slice(-100)
  writeDemo(DEMO_KEYS.chat, next)
  return message
}

async function tryServerlessChat(message, excerpts, langue) {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 16000)
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        langue: langue || 'fr',
        history: getHistory().slice(-6).map(({ role, content }) => ({ role, content })),
        excerpts: excerpts.slice(0, 5).map((resource) => ({
          title: resource.title,
          summary: resource.summary,
          url: resource.url,
          verifiedAt: resource.verifiedAt,
          category: resource.category,
        })),
      }),
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (!response.ok) return null
    const data = await response.json()
    if (!data || typeof data.answer !== 'string' || data.answer.trim().length < 10) return null
    return { answer: data.answer.trim(), model: data.model || null }
  } catch {
    return null
  }
}

export async function demoStreamChat(message, callbacks = {}, signal, options = {}) {
  const user = getDemoUser()
  const question = String(message || '').slice(0, getDemoConfig().maxMessageChars)
  const local = buildSimplifiedAnswer(question, user)
  const excerpts = local.cited
    .map((id) => getDemoResources().find((resource) => resource.id === id))
    .filter(Boolean)
  for (const source of local.sources) {
    if (source.resourceId) demoRecordCitation(source.resourceId)
  }

  const remote = options?.skipRemote
    ? null
    : await tryServerlessChat(question, excerpts.length > 0 ? excerpts : getDemoResources().slice(0, 5), user?.langue)
  const answer = remote ? remote.answer : local.content
  const simplified = !remote
  const messageId = newId('msg')

  pushMessage('user', question)
  callbacks.onMeta?.({ messageId, simplified, warning: false })

  const chunkSize = 26
  for (let index = 0; index < answer.length; index += chunkSize) {
    if (signal?.aborted) break
    callbacks.onDelta?.(answer.slice(index, index + chunkSize))
    // Petit délai pour l’effet de streaming, sans bloquer l’interface.
    await new Promise((resolve) => setTimeout(resolve, 8))
  }

  const sources = local.sources
  pushMessage('assistant', answer, sources)
  callbacks.onDone?.({ messageId, sources, simplified, warning: false, model: remote?.model || null })
}

export default demoStreamChat
