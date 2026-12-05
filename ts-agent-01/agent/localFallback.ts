/**
 * [TSA:FICHIER] localFallback.ts
 * RÔLE      : Mode simplifié local de TS-Agent 01 : s'appuie sur le moteur de raisonnement (NLU créole/mixte, mémoire multi-tours, Knowledge Graph), interroge EduMaps et TS-o1 sur disque et rédige des réponses naturelles et fidèles aux sources.
 * MODIFIER SI : « je veux ajuster la détection d'intention locale, la comparaison EduMaps ou la rédaction FR/KR » → éditer ce fichier.
 * DÉPEND DE : ../actions/actionSchema.ts, ../config/settings.defaults.ts, ../language/creoleNlu.ts, ../brain/knowledgeGraph.ts, ../tools/*, ./orchestrator.ts, ./prompt.ts, ./reasoning.ts
 */
import { type AgentAction, isSafePublicWebUrl } from '../actions/actionSchema.ts'
import { type BrainPassage } from '../brain/search.ts'
import { type AgentSettings, DEFAULT_SETTINGS } from '../config/settings.defaults.ts'
import { CREOLE_CITIES, CREOLE_DEPARTMENTS, toAsciiLower } from '../language/creoleNlu.ts'
import {
  type CompareEdumapsResult,
  compareEdumaps,
  type EdumapsCandidate,
  HAVERSINE_DISCLAIMER,
  type QueryEdumapsInput,
  queryEdumaps,
} from '../tools/queryEdumaps.ts'
import { runSearchBrainTool } from '../tools/searchBrain.ts'
import { isSiteOverviewQuery, runSearchSiteTool, type SearchSiteResult } from '../tools/searchSite.ts'
import { runUiActionTool } from '../tools/uiAction.ts'
import { isMathOrLogicQuery, solveMathLogic } from '../../src/lib/mathLogicSolver.js'
import {
  type AgentResponsePayload,
  type AgentSource,
  buildNoSourceMessage,
  deduplicateSources,
  filterValidatedActions,
  isPromptInjectionAttempt,
  isPureGreeting,
} from './orchestrator.ts'
import type { PromptPageContext, SanitizedStudentProfile } from './prompt.ts'
import { buildVerifiedReasoningSummary, understandAndPlanRequest } from './reasoning.ts'

export interface LocalFallbackInput {
  message: string
  history?: Array<{ role: 'user' | 'assistant' | 'model'; content: string }>
  settings?: AgentSettings
  profile?: SanitizedStudentProfile | null
  pageContext?: PromptPageContext
  dbPaths?: {
    brainDbPath?: string
    edumapsDbPath?: string
  }
}

interface ConversationSignals {
  isGreeting: boolean
  isThanks: boolean
  isHowAreYou: boolean
  isWhoAreYou: boolean
  isFarewell: boolean
  isStressedOrLost: boolean
  wantsShortPath: boolean
  lowBudget: boolean
  boursesExplicit: boolean
  asksDifference: boolean
  asksFollowUp: boolean
  wantsZoneProximity: boolean
  requestedCount: number | null
  detectedCity: string | null
  detectedLevel: string | null
}

// [TSA:EDIT-HERE] Mots génériques ignorés lors de l'extraction de domaine pour EduMaps.
const QUERY_STOP_WORDS = new Set([
  'a', 'ai', 'aime', 'ak', 'aller', 'an', 'ans', 'annee', 'annees', 'apres', 'au', 'aucun', 'aussi', 'autre', 'autres', 'avec', 'avoir', 'bac',
  'bak', 'bakaloreya', 'beaucoup', 'bidje', 'bon', 'bous', 'bourse', 'bourses', 'branche', 'branches', 'carte', 'ce', 'centre', 'centres',
  'ces', 'cette', 'chez', 'choisir', 'chwazi', 'classique', 'classiques', 'combien', 'comme', 'comment', 'concours', 'connais', 'connaitre', 'conseil',
  'cout', 'coute', 'coutent', 'dans', 'date', 'de', 'departement', 'departements', 'depatman', 'depuis', 'des', 'detid', 'devenir', 'diferans', 'diferan', 'difference', 'dispense', 'dispensent', 'dites',
  'donc', 'donne', 'du', 'ecole', 'ecoles', 'edikasyon', 'educatif', 'education', 'edumaps', 'en', 'entre', 'epi', 'est', 'et', 'etat', 'etatique', 'etablissement',
  'etablissements', 'etid', 'etidye', 'etre', 'etudier', 'exact', 'exacte', 'existe', 'existent', 'expliquer', 'faire', 'faut', 'fe', 'filiere',
  'filieres', 'fini', 'fomasyon', 'fondamental', 'fondamentale', 'fondamentaux', 'font', 'formation', 'formations', 'frais', 'gen', 'genyen', 'gratis', 'gratuit', 'gratuite',
  'gwo', 'habite', 'habit', 'haiti', 'haitien', 'haitienne', 'ayiti', 'hors', 'il', 'imaginaire', 'imajine', 'inivesite', 'inivsite', 'inscription', 'jaime', 'jan',
  'je', 'jouer', 'jour', 'jours', 'jwenn', 'ka', 'kab', 'kapab', 'kat', 'ki', 'kijan', 'koman', 'komye', 'konbyen', 'konpare', 'kote', 'kout', 'courte', 'courtes', 'la', 'le',
  'lekol', 'les', 'leta', 'leur', 'limite', 'limitee', 'liste', 'lister', 'loin', 'l', 'lycee', 'lycees', 'lise', 'ma', 'mais', 'me', 'mes', 'metier',
  'metye', 'moi', 'mois', 'mon', 'montre', 'moun', 'mwayen', 'mwen', 'nan', 'national', 'nationale', 'ne', 'niveau', 'nivo', 'ns1', 'ns2',
  'ns3', 'ns4', 'nouveau', 'nouvo', 'offre', 'offrent', 'ont', 'organisation', 'ou', 'opsyon', 'option', 'options', 'orientation', 'oryantasyon',
  'oswa', 'pa', 'par', 'parle', 'pas', 'pase', 'pays', 'peyi', 'perdu', 'petit', 'petite', 'peu', 'peur', 'peux', 'piste', 'pistes', 'plis', 'plus', 'pou', 'pouki', 'poukisa', 'poum', 'pour',
  'pourquoi', 'pres', 'prescolaire', 'preskole', 'prix', 'prive', 'privee', 'prives', 'privees', 'pro', 'professionnel', 'professionnelle', 'professionnels', 'professionnelles', 'programme', 'programmes', 'propose', 'proposent', 'public', 'publique', 'publiques', 'piblik', 'puis', 'pwofesyonel', 'qu', 'que', 'quel', 'quelle',
  'quelles', 'quels', 'question', 'qui', 'quoi', 'region', 'regions', 'renmen', 'rete', 's', 'sa', 'san', 'sans', 'sant', 'savoir', 'se',
  'secondaire', 'section', 'sections', 'segonde', 'selman', 'semi', 'seri', 'serie', 'series', 'si', 'silvouple', 'son', 'sont', 'sou', 'specialite', 'specialites', 'stress', 'stresse', 'suis', 'superieur', 'superieure', 'sur', 'systeme',
  'tarif', 'technique', 'teknik', 'tellement', 'ti', 'tout', 'tres', 'trouve', 'trouvent', 'trouver', 'type', 'types', 'un', 'une', 'universite', 'universites',
  'veut', 'veux', 'ville', 'vivre', 'vle', 'voie', 'voies', 'vont', 'vraiment', 'y', 'yo', 'yon', 'zon', 'zone', 'decourage', 'ekonomik', 'etap', 'etape', 'explique',
  'exercice', 'ekzesis', 'hesite', 'apprendre', 'apran', 'aprann', 'cour', 'cours', 'kou', 'sujet', 'sujets',
  'fait', 'fais', 'toi', 'lui', 'nous', 'vous', 'eux', 'deux', 'de', 'trois', 'twa', 'quatre', 'cinq', 'senk', 'six', 'sept', 'huit', 'dix',
  'alentour', 'alentours', 'environs', 'autour', 'proche', 'proches', 'voisin', 'voisines', 'secteur', 'coin', 'toupre',
  'peut', 'pouvez', 'pouvons', 'voudrais', 'aimerais', 'souhaite', 'besoin', 'bezwen', 'aide', 'aider', 'ede', 'donner', 'proposer', 'suggere', 'suggerer',
  'cherche', 'chercher', 'chache', 'cheche', 'indique', 'indiquer', 'precise', 'precis', 'precisement', 'meilleur', 'meilleurs', 'meilleure', 'meilleures',
  'bons', 'bonne', 'bonnes', 'quelque', 'quelques', 'plusieurs', 'certain', 'certains', 'certaine', 'certaines',
  'compare', 'comparer', 'explication', 'detail', 'details', 'detaille', 'detaillee', 'complique', 'compliquee', 'komplike', 'complexe', 'comprendre', 'konprann',
  'eske', 'svp', 'stp', 'sil', 'plait', 'fok', 'dwe', 'entrer', 'antre', 'reussir', 'echoue', 'echwe', 'echec',
  'condition', 'conditions', 'kondisyon', 'dossier', 'dossiers', 'dosye', 'admission', 'admissions', 'critere', 'criteres', 'passerelle', 'passerelles', 'duree',
  'statut', 'reconnaissance', 'coefficient', 'coefficients', 'koyefisyan', 'matiere', 'matieres', 'matye', 'svt', 'smp', 'ses', 'lla', 'sti', 'stt', 'stdr', 'stms',
  '9e', '9yem', '9em', 'nevyem', 'af', 'cap', 'dt', 'bt', 'lmd', 'bachelier', 'bacheliers', 'eleve', 'eleves', 'elev', 'etudiant', 'etudiants', 'diplome', 'diplomes',
  'certificat', 'setifika', 'attestation', 'reprise', 'pieces', 'papye', 'help', 'mpce', 'gratuitement', 'disponib', 'egziste', 'fictif', 'fictive',
  'elle', 'elles', 'celle', 'celles', 'celui', 'ceux', 'dont', 'dire', 'voir', 'venir', 'prendre', 'pran', 'ale', 'vin', 'vini',
  'passer', 'rester', 'porter', 'suivre', 'demander', 'pouvoir', 'vouloir', 'devoir', 'kob', 'lajan', 'banm', 'kontinye', 'prepare', 'anbasad',
  'want', 'study', 'in', 'the', 'what', 'which', 'how', 'please', 'can', 'and', 'for', 'with', 'near', 'to',
  'ont', 'ayisyen', 'depi', 'rive', 'sistem', 'edikatif', 'oganize', 'organise', 'bel', 'travay', 'anpil',
])

const KNOWN_SCHOOL_KEYWORDS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\besih\b/i, label: 'ESIH' },
  { pattern: /\b(?:quisqueya|uniq)\b/i, label: 'Quisqueya' },
  { pattern: /\bundh\b/i, label: 'UNDH' },
  { pattern: /\bunitech\b/i, label: 'UNITECH' },
  { pattern: /\bcanado\b/i, label: 'Canado' },
  { pattern: /\binuka\b/i, label: 'INUKA' },
  { pattern: /\bunifa\b/i, label: 'UNIFA' },
  { pattern: /\bunasmoh\b/i, label: 'UNASMOH' },
  { pattern: /\bcedi\b/i, label: 'CEDI' },
  { pattern: /\bchcl\b/i, label: 'CHCL' },
  { pattern: /\bupnch\b/i, label: 'UPNCH' },
  { pattern: /\bupsac\b/i, label: 'UPSAC' },
  { pattern: /\bupsej\b/i, label: 'UPSEJ' },
  { pattern: /\bupag\b/i, label: 'UPAG' },
  { pattern: /\bupc\b/i, label: 'UPC' },
  { pattern: /\bupne\b/i, label: 'UPNE' },
  { pattern: /\bupno\b/i, label: 'UPNO' },
  { pattern: /\bupga\b/i, label: 'UPGA' },
  { pattern: /\bupnip\b/i, label: 'UPNIP' },
  { pattern: /\bfmp\b/i, label: 'FMP' },
  { pattern: /\bfds\b/i, label: 'FDS' },
  { pattern: /\bfdse\b/i, label: 'FDSE' },
  { pattern: /\binaghei\b/i, label: 'INAGHEI' },
  { pattern: /\bfamv\b/i, label: 'FAMV' },
  { pattern: /\bueh\b/i, label: 'UEH' },
]

function normalize(text: string): string {
  return toAsciiLower(text)
}

function extractExplicitHttpUrl(text: string): string | null {
  const match = String(text || '').match(/https?:\/\/[^\s<>"')]+/i)
  if (!match) return null
  return match[0].replace(/[.,;!?]+$/, '')
}

function detectOpenIntent(norm: string): boolean {
  const withoutNegatedMove = norm.replace(/\bsans\s+aller\s+a\b/g, ' ')
  return (
    /\b(ouvre|ouvrir|ouve|ouvri|louvri|affiche|afficher|afiche|montre|montrer|va\s+sur|va\s+a|aller\s+sur|aller\s+a|ale\s+sou|ale\s+nan|amene|emmene|dirige|redirige|accede|acceder|visite|visiter|lance|lancer|passe\s+sur|passe\s+a|mets|mettre|reviens|retourne|page\s+web|site\s+web|dans\s+le\s+site)\b/.test(
      withoutNegatedMove,
    ) || /(?:^|\s)\/(?=[a-z])[a-z0-9/_-]*(?=\s|$|[.,!?])/i.test(withoutNegatedMove)
  )
}

function detectWebPageIntent(norm: string): boolean {
  return /\b(site\s+web|page\s+web|site\s+officiel|portail|lien\s+web|dans\s+le\s+site)\b/.test(norm)
}

function detectSiteOrFiliereIntent(norm: string): boolean {
  return /\b(teknospace|edupath|accueil|home|edumaps|carte|comparateur|evaluation|questionnaire|mes\s+documents|documents|mes\s+pistes|mon\s+parcours|tableau\s+de\s+bord|dashboard|confidentialite|avant\s+de\s+commencer|progression|bienvenue|connexion|login|aide|faq|assistant|chat|admin|profil|svt|smp|ses|lla|sti|stt|stdr|stms|pedagogique|tronc\s+commun|nouveau\s+secondaire|nouvo\s+segonde|ancien\s+secondaire|ansyen\s+segonde|rheto|philo|serie|series|seri|filiere|filieres|menfp|ueh|mspp|quisqueya|uniq|undh|esih|ressources|catalogue)\b/.test(
    norm,
  )
}

function detectStudyIntent(norm: string): boolean {
  return /\b(exercice|ekzesis|theoreme|teyorem|pythagore|pitago|equation|formule|fomil|dissertation|chapitre|devoir|cours|chimie|chimi|physique|fizik|svt|biologie|byoloji|philosophie|filozofi|histoire|istwa|geometrie|algebre|mitose|optique|ohm|ph|calcul|kalkil|derivee|integrale|math|maths|mathematiques|matematik)\b/.test(
    norm,
  )
}

function detectEducationSystemIntent(norm: string): boolean {
  return /\b(education\s+nationale|edikasyon\s+nasyonal|systeme\s+educatif|sistem\s+edikatif|menfp|bunexe|dde|infp|eni|efacap|upr|upnch|upne|upno|upag|upc|upsac|upsej|upga|upnip|edseg|edsec|edsej|chcl|semi[\s-]?(?:professionnel(?:le)?s?|pwofesyonel|pro)|ecoles?\s+(?:classiques?|professionnelles?|fondamentales?|publiques?|privees?)|universites?\s+(?:publiques?|privees?|d\s*etat)|inivesite\s+leta|enseignement\s+(?:fondamental|secondaire|superieur|professionnel)|9e\s+af|9e\s+annee|9yem|9em|nevyem|reforme\s+bernard|passerelles?|echec|echwe|pa\s+pase|10\s+departements|dix\s+departements|dosye|nskripsyon|enskripsyon|cyberclasse|kaw\s+academy|kou\s+gratis|cours\s+gratuits?|entenet|en\s+ligne)\b/.test(
    norm,
  )
}

function detectRouteIntent(norm: string): boolean {
  return /\b(pakou|parcours|itineraire|trajet|wout|kiman|ki\s+wout|pou\s+m?\s*al|pou\s+ale|koman\s+(?:m\s+ka\s+)?al|comment\s+aller)\b/.test(
    norm,
  )
}

function detectOrientationIntent(norm: string): boolean {
  return /\b(ecoles?|lekol|etablissements?|universites?|inivesite|facultes?|centres?|sant|formations?|fomasyon|metiers?|metye|diplomate|diplomasi|relasyon|programmeurs?|developpeurs?|programmation|pwogramasyon|informatique|enfomatik|enformatik|enformatisyen|enfomatisyen|bureautique|biwotik|couture|kouti|koud|cuisine|kwizin|patisserie|patisri|hotellerie|otelri|tourisme|touris|plomberie|plonbri|menuiserie|electricite|elektrisite|elektrik|kouran|solaire|sole|mecanique|mekanik|agronomie|agwonomi|agrikilti|plante|architecture|achitekti|droit|dwa|lwa|medecin|medecine|medsin|infirmier|infirmiere|enfirmye|enfimye|swanye|malad|lopital|avocat|avoka|ingenieur|ingenierie|enjenye|genie|jeni|pharmacie|famasi|comptable|comptabilite|kontab|kontablite|gestion|jesyon|biznis|economie|ekonomi|etudier|etidye|apprendre|apran|aprann|budget|bidje|kob|lajan|bourses?|bous|edumaps|carte|kat|filieres?|series?|seri|orientation|oryantasyon|devenir|options?|opsyon|pistes?|technique|teknik|professionnel(?:le)?s?|pwofesyonel|semi[\s-]?(?:professionnel(?:le)?s?|pwofesyonel|pro)|classiques?|fondamental(?:e|es|aux)?|prescolaire|preskole|lycees?|lise|infp|cfp|eni|efacap|upr|leta|sciences|syans|lang|langle|langues?|anglais|angle|franse|francais|espagnol|kode|odinate|esih|quisqueya|uniq|undh|unitech|canado|inuka|unifa|unasmoh|cedi|chcl|upnch|upsac|upsej|upag|upc|upne|upno|upga|upnip|fmp|fds|fdse|inaghei|famv|ueh)\b/.test(
    norm,
  )
}

function detectComplexQuestion(norm: string): boolean {
  const hasMultiClauses =
    /[,;?]|\b(?:et\s+aussi|ainsi\s+que|par\s+ailleurs|en\s+plus|ou\s+bien|plutot\s+que|epi|ak)\b/.test(norm) &&
    norm.length >= 52
  const hasDeepTopic =
    /\b(difference|diferan|diferans|compare|comparer|konpare|passerelle|echec|echoue|echwe|pa\s+pase|sans\s+bac|9e\s+af|9yem|apres\s+la\s+9e|admission|dossier|dosye|pieces|concours|konkou|bourse|bourses|bous|help|mpce|coefficient|koyefisyan|statut|lmd|cap|dt|bt|ancien\s+secondaire|ansyen\s+segonde|nouveau\s+secondaire|nouvo\s+segonde|comment\s+fonctionne|comment\s+choisir|comment\s+obtenir|comment\s+preparer|peut\s+on|est\s+ce\s+que|eske|kijan|koman|pouki|que\s+faire|ki\s+sa\s+poum)\b/.test(
      norm,
    )
  return hasMultiClauses || hasDeepTopic
}

function extractRequestedCount(norm: string): number | null {
  const rangeMatch = norm.match(
    /\b(\d{1,2})\s*(?:ou|oswa|a|-)\s*(\d{1,2})\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (rangeMatch) {
    const hi = Number(rangeMatch[2])
    if (Number.isFinite(hi) && hi >= 1 && hi <= 10) return hi
  }
  const singleMatch = norm.match(
    /\b(\d{1,2})\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (singleMatch) {
    const n = Number(singleMatch[1])
    if (Number.isFinite(n) && n >= 1 && n <= 10) return n
  }
  const wordMap: Record<string, number> = { deux: 2, de: 2, trois: 3, twa: 3, quatre: 4, kat: 4, cinq: 5, senk: 5 }
  const wordMatch = norm.match(
    /\b(deux|trois|twa|quatre|cinq|senk|de)\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (wordMatch) return wordMap[wordMatch[1]] || null
  return null
}

function analyzeSignals(norm: string, question: string): ConversationSignals {
  const cityMatch = CREOLE_CITIES.find((c) => c.pattern.test(norm))
  const levelMatch = norm.match(/\b(ns1|ns2|ns3|ns4|philo|rheto|terminale|bac|bak|9e|9yem|9em)\b/i)
  const noUniversity =
    /\b(sans\s+(?:aller\s+a\s+l\s+|l\s+|faire\s+d\s+)?universite?s?|pas\s+d\s+universite?s?|hors\s+universite?s?|san\s+(?:m\s+pa\s+)?(?:ale\s+)?(?:nan\s+|pase\s+\d+\s+an\s+nan\s+)?inivesite|formation\s+courte|fomasyon\s+kout|metye\s+rapid|centre\s+technique|sant\s+teknik|infp|cfp)\b/i.test(
      norm,
    )
  const boursesExplicit =
    /\b(bourse|bourses|bous|gratuit|gratuitement|gratuite|gratis|sans\s+frais|leta|etatique|public|publique|publiques|piblik)\b/i.test(
      norm,
    )
  const lowBudget =
    boursesExplicit ||
    /\b(petit\s+budget|ti\s+bidje|mwayen\s+ekonomik|budget\s+limite|tres\s+limite|pas\s+beaucoup\s+de\s+budget|pas\s+d\s+argent|moyens\s+limites|pa\s+gen\s+(?:anpil\s+|gwo\s+)?(?:kob|lajan|mwayen)|san\s+(?:anpil\s+)?kob)\b/i.test(
      norm,
    )

  return {
    isGreeting: isPureGreeting(question),
    isThanks: /\b(merci|mesi|top|super|genial|parfait|cool)\b/.test(norm),
    isHowAreYou: /\b(ca\s+va|comment\s+ca\s+va|comment\s+vas\s+tu|tu\s+vas\s+bien|koman\s+ou\s+ye|sak\s+pase)\b/.test(norm),
    isWhoAreYou: /\b(qui\s+es\s+tu|tu\s+es\s+qui|comment\s+tu\s+t\s+appelles|ki\s+moun\s+ou\s+ye|kiyes\s+ou\s+ye)\b/.test(norm),
    isFarewell: /\b(au\s+revoir|a\s+bientot|babay|na\s+we)\b/.test(norm),
    isStressedOrLost:
      /\b(stresse|stress|peur|pe|angoisse|perdu|hesite|decourage|panique|pa\s+konn\s+sa\s+pou\s+m\s+fe|tet\s+mwen\s+cho|komplike|difficile)\b/.test(
        norm,
      ),
    wantsShortPath: noUniversity,
    lowBudget,
    boursesExplicit,
    asksDifference: /\b(difference|diferan|diferans|compare|comparer|konpare|entre|ant)\b/.test(norm),
    asksFollowUp: /^(oui|ouais|wi|d\s*accord|ok|vas\s*y|continue|dis\s*moi|eksplike|plis|plus\s+de\s+details|et\s+pour|et\s+nan|et\s+compare|ak)\b/.test(
      norm,
    ),
    wantsZoneProximity:
      /\b(zone\s+de|dans\s+la\s+zone|nan\s+zon|nan\s+zone|alentours?|environs?|autour\s+de|pres\s+de|proche\s+de|pas\s+loin\s+de|bo\s+kote|toupre)\b/.test(
        norm,
      ),
    requestedCount: extractRequestedCount(norm),
    detectedCity: cityMatch?.label || null,
    detectedLevel: levelMatch ? levelMatch[1].toUpperCase() : null,
  }
}

function extractDomaineTokens(norm: string): string[] {
  let clean = norm
  for (const c of CREOLE_CITIES) clean = clean.replace(c.pattern, ' ')
  for (const d of CREOLE_DEPARTMENTS) clean = clean.replace(d.pattern, ' ')

  const rawTokens = clean
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !QUERY_STOP_WORDS.has(t))

  return [...new Set(rawTokens)].slice(0, 6)
}

function extractNamedSchools(norm: string): string[] {
  const names: string[] = []
  for (const entry of KNOWN_SCHOOL_KEYWORDS) {
    if (entry.pattern.test(norm) && !names.includes(entry.label)) {
      names.push(entry.label)
    }
  }
  return names.slice(0, 4)
}

function buildHumanSmallTalk(
  signals: ConversationSignals,
  settings: AgentSettings,
  profile?: SanitizedStudentProfile | null,
): string {
  const isKr = settings.ton.langue === 'kr'
  const levelHint = profile?.level ? ` (${String(profile.level).toUpperCase()})` : ''

  if (signals.isThanks) {
    return isKr
      ? 'Pa gen pwoblèm ditou, sa fè m plezi pou m ede w ! Si w gen yon lòt kesyon sou kou ou yo, Bak la oswa yon lekòl nan EduMaps, mwen toujou la.'
      : 'Avec grand plaisir ! Si tu veux qu’on regarde autre chose — une révision, une série ou une école près de chez toi — n’hésite surtout pas.'
  }

  if (signals.isFarewell) {
    return isKr
      ? 'N a wè pita ! Bon kouraj ak etid ou yo, ou kapab retounen nenpòt ki lè.'
      : 'À très bientôt ! Bon courage pour la suite de tes révisions, je reste disponible dès que tu as besoin.'
  }

  if (signals.isWhoAreYou) {
    return isKr
      ? 'Mwen se TS-Agent 01, konpayon ou sou Edupath AI. Travay mwen se ede elèv segondè an Ayiti konprann seri yo, prepare egzamen ak jwenn bon fòmasyon reyèl nan EduMaps san okenn devinèt. E ou menm, nan ki klas ou ye ?'
      : 'Je suis TS-Agent 01, ton conseiller sur Edupath AI. Je suis là pour t’aider à y voir clair dans les séries du Nouveau Secondaire, réviser le Bac pas à pas ou repérer de vraies formations en Haïti sans te raconter d’histoires. Tu es en quelle classe en ce moment ?'
  }

  if (signals.isHowAreYou) {
    return isKr
      ? `Mwen anfòm nèt, mèsi paske ou mande ! E ou menm, kijan etid yo ap mache jodi a${levelHint} ? Di m sa k ap trakase w oswa sa w ap chèche.`
      : `Ça va très bien, merci de demander ! Et toi, comment avancent tes cours et tes projets en ce moment ? Dis-moi ce sur quoi je peux te donner un coup de main.`
  }

  if (signals.isStressedOrLost) {
    return isKr
      ? 'Respire yon ti kras epi rete kalm, sa toutafè nòmal pou w santi presyon oswa ezite devan tout chwa sa yo. Nou ka pran l etap pa etap ansanm : di m sa ki pi enkyete w la — yon matyè pou Bak la oswa chwa yon metye.'
      : 'Prends une petite respiration : c’est tout à fait normal de se sentir un peu perdu ou sous pression devant le Bac et les choix d’orientation. On va débloquer ça ensemble tranquillement — dis-moi ce qui te préoccupe le plus en ce moment.'
  }

  return isKr
    ? 'Bonjou ! Kontan pale avè w. Di m ki sa k nan tèt ou jodi a : ou bezwen èd pou yon egzamen, konprann diferan seri NS yo, oswa chèche yon bon lekòl oswa bous an Ayiti ?'
    : 'Bonjour ! Ravi de discuter avec toi. Qu’est-ce que je peux faire pour t’aider aujourd’hui : préparer un sujet de cours, comparer les séries du secondaire ou chercher une formation adaptée à ton budget ?'
}

function formatHumanTutorResponse(
  passages: BrainPassage[],
  settings: AgentSettings,
  signals: ConversationSignals,
  isStudyQuestion: boolean,
): string {
  const isKr = settings.ton.langue === 'kr'
  const nbHints = settings.ton.nbIndicesAvantSolution
  const top = passages[0]

  const introParts: string[] = []
  if (signals.isStressedOrLost) {
    introParts.push(
      isKr
        ? 'Respire yon ti kras epi rete kalm : pa dekouraje, nou pral gade sa etap pa etap ansanm.'
        : 'Pas de panique, respire un peu : on va décortiquer ça calmement étape par étape ensemble.',
    )
  }

  if (settings.ton.mode === 'tuteur' && nbHints > 0 && isStudyQuestion) {
    const sentences = top.extrait
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const opener = isKr
      ? `Ann pran sa etap pa etap apati **${top.titre}** pou w ka jwenn lojik la pou kont ou :`
      : `On va avancer pas à pas ensemble à partir de **${top.titre}**, comme ça tu gardes la main sur le raisonnement :`

    const hints: string[] = []
    if (sentences.length > 0) {
      hints.push(isKr ? `**Endis 1 :** ${sentences[0]}` : `**Indice 1 :** ${sentences[0]}`)
    }
    if (nbHints >= 2) {
      hints.push(
        sentences[1]
          ? isKr
            ? `**Endis 2 :** ${sentences[1]}`
            : `**Indice 2 :** ${sentences[1]}`
          : isKr
            ? '**Endis 2 :** Kòmanse pa ekri done ou deja konnen nan enonse a anvan ou aplike fòmil la.'
            : '**Indice 2 :** Note d’abord proprement les valeurs données dans ton énoncé avant de poser ton calcul.',
      )
    }

    const closing = isKr
      ? 'Ki premye etap ou ta eseye ak de endis sa yo ? Ekri m sa w panse a !'
      : 'Avec ces deux pistes, quelle première étape tenterais-tu ? Écris-moi ton idée et on vérifie ensemble !'

    return [...introParts, opener, ...hints, closing].join('\n\n')
  }

  const maxItems = settings.ton.longueur === 'courte' ? 2 : settings.ton.longueur === 'detaillee' ? 4 : 3
  const selected = passages.slice(0, maxItems)

  let lead = isKr
    ? 'Men enfòmasyon verifye ki soti nan baz konesans TS-o1 sou edikasyon ak kou an Ayiti :'
    : 'Voici les repères essentiels tirés de notre base vérifiée sur l’éducation et les programmes en Haïti :'

  if (signals.asksDifference) {
    lead = isKr
      ? 'Se yon bon kesyon ! Men kijan pou w distenge yo fasilman :'
      : 'C’est une très bonne question pour bien t’orienter ! Voici comment les distinguer simplement :'
  }

  const body = selected.map((p) => `- **${p.titre}** : ${p.extrait}`).join('\n')
  const followUp = isKr
    ? 'Èske pwen sa yo klè pou ou, oswa ou vle m apwofondi youn ladan yo ?'
    : 'Est-ce que ça t’éclaire déjà un peu mieux ? Dis-moi si tu veux explorer un département ou un type d’école en particulier.'

  return [...introParts, lead, body, followUp].join('\n\n')
}

function formatCompareEdumapsResponse(
  result: CompareEdumapsResult,
  settings: AgentSettings,
): string {
  const isKr = settings.ton.langue === 'kr'
  const items = result.comparaison
  const intro = isKr
    ? `Men yon konparezon kòt a kòt pou **${items.length} etablisman** nan EduMaps (depi ${result.pointDepartUtilise.label}) :`
    : `Voici une comparaison directe de **${items.length} établissements** dans EduMaps (depuis ${result.pointDepartUtilise.label}) :`

  const rows = items.map((row) => {
    const progs = row.formations.length > 0 ? row.formations.slice(0, 3).join(', ') : isKr ? 'pou konfime' : 'à confirmer'
    const dist =
      row.distanceKmVolOiseau !== null
        ? isKr
          ? `${row.distanceKmVolOiseau} km a vòl zwazo`
          : `${row.distanceKmVolOiseau} km à vol d’oiseau`
        : isKr
          ? 'distans pou verifye'
          : 'distance à vérifier'
    const isUnknownFee = /^inconnu/i.test(row.frais)
    const fee = isUnknownFee ? (isKr ? 'pou konfime dirèkteman' : 'à confirmer auprès de l’établissement') : row.frais
    const statusLabel =
      row.statutVerification === 'confirmed'
        ? isKr
          ? 'konfime'
          : 'confirmé'
        : row.statutVerification === 'partial'
          ? isKr
            ? 'pasyèl'
            : 'partiel'
          : isKr
            ? 'pou verifye'
            : 'à vérifier'

    if (isKr) {
      return `- **${row.nom}** (${row.localisation}, ${dist}, estati : ${statusLabel}) — Pwogram : ${progs} · Dire : ${row.duree} · Frè : ${fee}.`
    }
    return `- **${row.nom}** (${row.localisation}, ${dist}, statut : ${statusLabel}) — Programmes : ${progs} ; durée : ${row.duree} ; frais : ${fee}.`
  })

  const haversineNote = isKr
    ? 'Remak distans : distans yo kalkile an liy dwat (a vòl zwazo, fòmil Haversine), sa pa reprezante distans sou wout ni tan trajè.'
    : HAVERSINE_DISCLAIMER

  const closing = isKr
    ? 'Èske ou vle plis detay sou youn nan etablisman sa yo (kontak, admisyon oswa kat EduMaps) ?'
    : 'Souhaites-tu approfondir la fiche de l’un de ces établissements (admission, site officiel ou localisation sur EduMaps) ?'

  return [intro, rows.join('\n'), haversineNote, closing].join('\n\n')
}

function formatHumanEdumapsResponse(
  result: {
    pointDepartUtilise: { label: string }
    totalCorrespondances: number
    etablissements: EdumapsCandidate[]
    avertissementDonneesManquantes?: string
  },
  settings: AgentSettings,
  signals: ConversationSignals,
  hasBrainAbove: boolean,
): string {
  const isKr = settings.ton.langue === 'kr'
  const baseShown = settings.ton.longueur === 'courte' ? 2 : settings.ton.longueur === 'detaillee' ? 5 : 4
  const maxShown = signals.requestedCount ? Math.min(signals.requestedCount, result.etablissements.length) : baseShown
  const items = result.etablissements.slice(0, maxShown)

  let intro = ''
  if (hasBrainAbove) {
    intro = isKr
      ? `Anplis de sa, men **${items.length} etablisman** nan EduMaps depi ${result.pointDepartUtilise.label} :`
      : `Côté établissements concrets, voici aussi **${items.length} piste${items.length > 1 ? 's' : ''}** repérée${items.length > 1 ? 's' : ''} depuis ${result.pointDepartUtilise.label} :`
  } else if (signals.wantsZoneProximity && signals.detectedCity) {
    intro = isKr
      ? `Men **${items.length} opsyon** ki pi pre zòn ${signals.detectedCity} (nan ${signals.detectedCity} oswa nan komin vwazen imedya yo) :`
      : `Dans la zone de **${signals.detectedCity}** (et communes voisines immédiates à quelques kilomètres), voici **${items.length} établissement${items.length > 1 ? 's' : ''}** vérifié${items.length > 1 ? 's' : ''} :`
  } else if (signals.wantsShortPath) {
    intro = isKr
      ? `Se yon chwa trè entèlijan pou aprann yon metye pratik san w pa oblije pase nan yon long sik inivèsitè. Men ${items.length} sant nan baz EduMaps (depi ${result.pointDepartUtilise.label}) ki ka mache ak pwojè w la :`
      : `Vouloir te former de manière pratique et rapide sans passer par un long cursus universitaire est une approche très réaliste. Depuis ${result.pointDepartUtilise.label}, voici ${items.length} piste${items.length > 1 ? 's' : ''} concrète${items.length > 1 ? 's' : ''} dans EduMaps :`
  } else if (signals.lowBudget && signals.detectedCity) {
    intro = isKr
      ? `Ou nan ${signals.detectedCity} epi w ap chèche yon bon chemen ki respekte yon ti bidjè — se trè byen pou w antisipe sa depi kounye a. Men sa m jwenn pou ou nan EduMaps (depi ${result.pointDepartUtilise.label}) :`
      : `Préparer ton projet depuis ${signals.detectedCity} en faisant attention au budget, c’est exactement le bon réflexe. J’ai repéré ${result.totalCorrespondances} piste${result.totalCorrespondances > 1 ? 's' : ''} sérieuse${result.totalCorrespondances > 1 ? 's' : ''} pour toi (au départ de ${result.pointDepartUtilise.label}) :`
  } else if (signals.lowBudget) {
    intro = isKr
      ? `Mwen konprann toutafè ou vle jwenn opòtinite ki pa peze twò lou sou bidjè w. Men ${items.length} etablisman nan EduMaps pou w gade (depi ${result.pointDepartUtilise.label}) :`
      : `Je comprends tout à fait ton souci de trouver une piste accessible financièrement. Voici ${items.length} établissement${items.length > 1 ? 's' : ''} vérifié${items.length > 1 ? 's' : ''} depuis ${result.pointDepartUtilise.label} :`
  } else {
    intro = isKr
      ? `Bon, mwen gade sa ki disponib pou ou nan EduMaps depi ${result.pointDepartUtilise.label} : men ${items.length} opsyon ki koresponn ak sa w ap chèche a :`
      : `Voici ce que j’ai trouvé de plus pertinent pour toi au départ de ${result.pointDepartUtilise.label} (${result.totalCorrespondances} correspondance${result.totalCorrespondances > 1 ? 's' : ''} au total) :`
  }

  const bullets = items.map((est) => {
    const dist =
      est.distanceKm !== null
        ? isKr
          ? `anviwon ${est.distanceKm} km a vòl zwazo`
          : `à environ ${est.distanceKm} km à vol d’oiseau`
        : isKr
          ? 'distans pou verifye'
          : 'distance à vérifier'

    const formations =
      est.formations.length > 0
        ? est.formations.slice(0, 3).join(', ')
        : isKr
          ? 'pwogram pou konfime dirèkteman'
          : 'formations à confirmer sur place'

    const cleanFee = String(est.frais || '').replace(/\.+$/, '')
    const isUnknownFee = /^inconnu/i.test(cleanFee)
    const fraisNote = isUnknownFee
      ? isKr
        ? 'frè yo pou konfime dirèkteman ak etablisman an'
        : 'frais à confirmer directement auprès de l’établissement'
      : isKr
        ? `frè endike : ${cleanFee}`
        : `frais indiqués : ${cleanFee}`

    if (isKr) {
      return `- **${est.nom}** nan ${est.commune} (${est.departement}, ${dist}) — Pwogram : ${formations}. ${fraisNote}.`
    }
    return `- **${est.nom}** à ${est.commune} (${est.departement}, ${dist}) — Formations : ${formations} ; ${fraisNote}.`
  })

  const noteDist = isKr
    ? '*(Distans yo kalkile an liy dwat — a vòl zwazo ak fòmil Haversine — non pa wout ni tan trajè.)*'
    : `*(${HAVERSINE_DISCLAIMER})*`

  const closing = isKr
    ? 'Èske youn nan pis sa yo atire atansyon w, oswa ou vle nou gade nan yon lòt komin ?'
    : 'Est-ce qu’une de ces pistes te parle, ou tu préfères qu’on élargisse la recherche à une autre ville ou un autre domaine ?'

  return [intro, bullets.join('\n'), noteDist, closing].join('\n\n')
}

function formatSiteKnowledgeResponse(
  siteRes: SearchSiteResult,
  settings: AgentSettings,
  openedAction: AgentAction | null,
): string {
  const isKr = settings.ton.langue === 'kr'
  const blocks: string[] = []

  if (openedAction?.type === 'ui.openWebPage') {
    const label = openedAction.payload.title || openedAction.payload.url
    blocks.push(
      isKr
        ? `Mwen louvri paj entènèt **${label}** dirèkteman andan TeknoSpace pou ou.`
        : `J’ouvre la page web **${label}** directement dans la visionneuse intégrée de TeknoSpace.`,
    )
  } else if (openedAction?.type === 'ui.navigate') {
    blocks.push(
      isKr
        ? `Mwen louvri paj **${openedAction.payload.to}** sou TeknoSpace pou ou.`
        : `J’ouvre la page **${openedAction.payload.to}** sur TeknoSpace.`,
    )
  }

  if (siteRes.overviewRequested) {
    blocks.push(
      isKr
        ? 'Men sa w ka jwenn toupatou sou TeknoSpace (Edupath AI) pou gide pwojè w la :'
        : 'Je connais toutes les rubriques de TeknoSpace (Edupath AI) et je peux même ouvrir chaque page ou lien vérifié directement ici :',
    )
    const pageLines = siteRes.pages.map((p) => `- **${p.title}** (${p.path}) : ${p.summary}`)
    blocks.push(pageLines.join('\n'))
    if (siteRes.organisationNote) {
      blocks.push(siteRes.organisationNote)
    }
    blocks.push(
      isKr
        ? 'Di m ki paj oswa ki sit ofisyèl (ex. MENFP, UEH, MSPP) ou vle m ouvri pou ou !'
        : 'Dis-moi simplement quelle page du site (comparateur, évaluation, mes documents, EduMaps…) ou quel portail officiel tu veux que j’ouvre pour toi !',
    )
    return blocks.join('\n\n')
  }

  if (siteRes.series.length > 0) {
    const header = isKr
      ? 'Men enfòmasyon verifye sou seri Nouvo Segondè yo :'
      : 'Voici les informations vérifiées sur les séries du Nouveau Secondaire :'
    const lines = siteRes.series.slice(0, 5).map((s) => {
      const mats =
        s.matieresDominantes.length > 0
          ? isKr
            ? ` Matyè kle yo : ${s.matieresDominantes.slice(0, 3).join(', ')}.`
            : ` Matières clés : ${s.matieresDominantes.slice(0, 3).join(', ')}.`
          : ''
      const deb =
        s.debouches.length > 0
          ? isKr
            ? ` Debouche : ${s.debouches.slice(0, 2).join(' ; ')}.`
            : ` Pistes : ${s.debouches.slice(0, 2).join(' ; ')}.`
          : ''
      return `- **${s.sigle} — ${s.nom}** (${s.statut}) : ${s.signification}${mats}${deb}`
    })
    blocks.push([header, lines.join('\n')].join('\n\n'))
    const keyInfoPages = siteRes.pages.filter(
      (p) => (p.path === '/filieres/technologiques' || p.path === '/filieres/ancien-nouveau') && p.score >= 8,
    )
    if (keyInfoPages.length > 0) {
      blocks.push(keyInfoPages.map((p) => `${p.title} (${p.path}) : ${p.summary}`).join('\n'))
    }
    if (siteRes.series[0]?.vigilance) {
      blocks.push(
        isKr
          ? `Pou w sonje : ${siteRes.series[0].vigilance}`
          : `À garder en tête : ${siteRes.series[0].vigilance}`,
      )
    }
  }

  if (siteRes.resources.length > 0) {
    const header = isKr
      ? 'Men resous ofisyèl ak lyen verifye ki nan katalòg TeknoSpace lan :'
      : 'Voici les ressources et liens officiels repérés dans le catalogue TeknoSpace :'
    const lines = siteRes.resources.slice(0, 4).map((r) => `- **${r.title}** : ${r.summary} (${r.url})`)
    blocks.push([header, lines.join('\n')].join('\n\n'))
  }

  if (siteRes.pages.length > 0 && siteRes.series.length === 0 && siteRes.resources.length === 0) {
    const header =
      openedAction?.type === 'ui.navigate'
        ? isKr
          ? 'Men sa w ap jwenn sou paj sa a :'
          : 'Voici ce que tu trouveras sur cette page :'
        : isKr
          ? 'Men paj TeknoSpace ki koresponn ak sa w ap chèche a :'
          : 'Voici les pages de TeknoSpace qui correspondent à ta demande :'
    const lines = siteRes.pages.slice(0, 4).map((p) => `- **${p.title}** (${p.path}) : ${p.summary}`)
    blocks.push([header, lines.join('\n')].join('\n\n'))
  }

  return blocks.join('\n\n')
}

// [TSA:GUARD] [TSA:TOOL] Exécute TS-Agent 01 en mode simplifié local vérifié (zéro appel réseau, zéro invention).
export function runLocalFallbackAgent(input: LocalFallbackInput): AgentResponsePayload {
  const baseSettings = input.settings || DEFAULT_SETTINGS
  const question = String(input.message || '').trim()
  const isPureMath = isMathOrLogicQuery(question)

  const understanding = understandAndPlanRequest({
    message: question,
    history: input.history,
    settings: baseSettings,
    profile: input.profile || null,
    pageContext: input.pageContext,
    isMathOrLogic: isPureMath,
  })

  const settings: AgentSettings =
    understanding.language.responseLanguage === 'kr' && baseSettings.ton.langue !== 'kr'
      ? { ...baseSettings, ton: { ...baseSettings.ton, langue: 'kr' } }
      : baseSettings

  const calledTools = new Set<string>()
  const collectedSources: AgentSource[] = []
  const collectedActions: AgentAction[] = []

  if (isPromptInjectionAttempt(question)) {
    return {
      texte: buildNoSourceMessage(settings, true),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [],
        reglagesActifs: settings,
        refus: true,
        modeLocal: true,
        modeSimplifie: true,
        fournisseur: 'deterministic-local',
        raisonnement: buildVerifiedReasoningSummary({
          understanding,
          sourcesCount: 0,
          edumapsCount: 0,
          brainCount: 0,
          refus: true,
        }),
      },
    }
  }

  // 1. Demande explicite avec URL http(s) fournie par l'élève (visionneuse intégrée).
  const explicitUrl = extractExplicitHttpUrl(question)
  if (explicitUrl) {
    if (!isSafePublicWebUrl(explicitUrl)) {
      return {
        texte:
          settings.ton.langue === 'kr'
            ? 'Pou sekirite w, mwen pa ka louvri yon adrès lokal oswa ki pa pwoteje.'
            : 'Pour ta sécurité, je ne peux pas ouvrir une adresse locale ou non publique. Utilise uniquement une adresse web publique commençant par https://.',
        actions: [],
        sources: [],
        meta: {
          outilsAppeles: [],
          reglagesActifs: settings,
          refus: true,
          modeLocal: true,
          modeSimplifie: true,
          fournisseur: 'deterministic-local',
          raisonnement: buildVerifiedReasoningSummary({
            understanding,
            sourcesCount: 0,
            edumapsCount: 0,
            brainCount: 0,
            refus: true,
          }),
        },
      }
    }
    const hostname = new URL(explicitUrl).hostname
    const uiRes = runUiActionTool(
      { type: 'ui.openWebPage', payload: { url: explicitUrl, title: hostname } },
      settings,
    )
    if (uiRes.accepted && uiRes.action) {
      collectedActions.push(uiRes.action)
      collectedSources.push({ titre: hostname, url: explicitUrl, kind: 'resource' })
    }
    const actions = filterValidatedActions(collectedActions, settings)
    const sources = deduplicateSources(collectedSources)
    return {
      texte:
        settings.ton.langue === 'kr'
          ? `Mwen louvri paj **${hostname}** dirèkteman andan TeknoSpace pou ou.`
          : `J’ouvre **${hostname}** directement dans la visionneuse intégrée de TeknoSpace !`,
      actions,
      sources,
      meta: {
        outilsAppeles: ['ui_action'],
        reglagesActifs: settings,
        refus: false,
        modeLocal: true,
        modeSimplifie: true,
        fournisseur: 'deterministic-local',
        raisonnement: buildVerifiedReasoningSummary({
          understanding,
          sourcesCount: sources.length,
          edumapsCount: 0,
          brainCount: 0,
          refus: false,
        }),
      },
    }
  }

  const normRaw = understanding.nlu.asciiLower
  const signals = analyzeSignals(normRaw, question)

  let effectiveQuestion = understanding.plan.reconstructedQuery || question
  if (signals.asksFollowUp && !understanding.session.carriedOverFromHistory && input.history?.length) {
    const prevUser = [...input.history].reverse().find((h) => h.role === 'user' && h.content.trim().length > 10)
    if (prevUser) {
      effectiveQuestion = `${prevUser.content} ${question}`
    }
  }

  const hasUnknownEntitySignal = /\b(atlantis|imaginaire|imajine|ficti(?:f|ve)|poudlard|hogwarts|wakanda)\b/i.test(
    normRaw,
  )

  const hasBacExamCue = /\b(bak|bac|baccalaureat|bakaloreya|egzamen|examen|reprise|echwe|echec)\b/i.test(normRaw)
  const rawDomainTokens = extractDomaineTokens(normRaw)
  const wantsRoute = detectRouteIntent(normRaw)
  const hasNamedSchool = extractNamedSchools(normRaw).length > 0
  const hasTopicIntent =
    detectStudyIntent(normRaw) ||
    detectOrientationIntent(normRaw) ||
    detectComplexQuestion(normRaw) ||
    detectOpenIntent(normRaw) ||
    detectSiteOrFiliereIntent(normRaw) ||
    isSiteOverviewQuery(normRaw) ||
    wantsRoute ||
    hasNamedSchool ||
    understanding.nlu.semanticConcepts.length > 0 ||
    understanding.session.carriedOverFromHistory ||
    hasBacExamCue ||
    isPureMath

  const stressedWithoutConcreteTopic =
    signals.isStressedOrLost &&
    rawDomainTokens.length === 0 &&
    !detectStudyIntent(normRaw) &&
    !hasBacExamCue &&
    !isPureMath &&
    !understanding.session.carriedOverFromHistory

  if (
    !signals.asksFollowUp &&
    (stressedWithoutConcreteTopic ||
      (!hasTopicIntent &&
        (signals.isGreeting || signals.isThanks || signals.isHowAreYou || signals.isWhoAreYou || signals.isFarewell)))
  ) {
    return {
      texte: buildHumanSmallTalk(signals, settings, input.profile),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [],
        reglagesActifs: settings,
        refus: false,
        modeLocal: true,
        modeSimplifie: true,
        fournisseur: 'deterministic-local',
        raisonnement: buildVerifiedReasoningSummary({
          understanding,
          sourcesCount: 0,
          edumapsCount: 0,
          brainCount: 0,
          refus: false,
        }),
      },
    }
  }

  const norm = normalize(effectiveQuestion)
  const wantsOpen = detectOpenIntent(norm)

  // 2. Moteur déterministe math & logique (aucune source artificielle "/assistant").
  if (!wantsOpen && !hasUnknownEntitySignal) {
    const wantsDirectAnswer = /\b(donne|montre|affiche|banm).*(reponse|solution|repons)\b/i.test(normRaw)
    const mathLogicSolved = solveMathLogic(effectiveQuestion, {
      language: settings.ton.langue,
      tutorMode: settings.ton.mode === 'tuteur' && !wantsDirectAnswer,
      nbHints: settings.ton.nbIndicesAvantSolution,
    })
    if (mathLogicSolved) {
      let formattedMath = mathLogicSolved.formatted
      if (
        settings.ton.langue === 'kr' &&
        !/\b(men|ak|yo|ou|mwen|pou|nan|rezilta|endis)\b/i.test(formattedMath)
      ) {
        formattedMath = `Men kalkil ak etap yo :\n\n${formattedMath}`
      } else if (
        settings.ton.langue === 'kr' &&
        !/\b(mwen|ou|pou|nan|ak|gen|genyen|men|sa|yo|ki|kote)\b/i.test(formattedMath)
      ) {
        formattedMath = `Men rezolisyon an ak etap kle yo :\n\n${formattedMath}`
      }
      return {
        texte: formattedMath,
        actions: [],
        sources: [],
        meta: {
          outilsAppeles: ['solve_math_logic'],
          reglagesActifs: settings,
          refus: false,
          modeLocal: true,
          modeSimplifie: true,
          fournisseur: 'deterministic-local',
          raisonnement: buildVerifiedReasoningSummary({
            understanding,
            sourcesCount: 0,
            edumapsCount: 0,
            brainCount: 0,
            refus: false,
          }),
        },
      }
    }
  }

  const isStudy = detectStudyIntent(norm)
  const isEducationSystem = detectEducationSystemIntent(norm)
  const isComplex = detectComplexQuestion(norm)
  const isOrientation = detectOrientationIntent(norm) || understanding.nlu.semanticConcepts.length > 0
  const wantsWebPage = detectWebPageIntent(norm)
  const asksAboutSeriesExplicitly =
    /\b(seri|serie|series|ns1|ns2|ns3|ns4|segonde|secondaire|nouvo|nouveau|ancien|ansyen|technologique|teknolojik)\b/.test(
      norm,
    )
  const wantsSiteOrFiliere =
    detectSiteOrFiliereIntent(norm) ||
    isSiteOverviewQuery(norm) ||
    (understanding.kg.recommendedSeries.length > 0 && asksAboutSeriesExplicitly)

  // 3. Base de connaissances TS-o1 (sauf navigation pure ou demande stricte de liste N écoles par proximité)
  const isStrictProximityCountQuery =
    Boolean(signals.requestedCount && signals.wantsZoneProximity) &&
    !isStudy &&
    !isEducationSystem &&
    !signals.boursesExplicit

  let brainPassages: BrainPassage[] = []
  if (
    !wantsOpen &&
    !isSiteOverviewQuery(norm) &&
    !isStrictProximityCountQuery &&
    (isStudy ||
      isEducationSystem ||
      isComplex ||
      !isOrientation ||
      signals.boursesExplicit ||
      signals.lowBudget ||
      signals.wantsShortPath ||
      signals.isStressedOrLost ||
      understanding.kg.matchedNodes.length > 0)
  ) {
    calledTools.add('search_brain')
    const brainRes = runSearchBrainTool({ query: effectiveQuestion }, settings, {
      dbPath: input.dbPaths?.brainDbPath,
    })
    brainPassages = brainRes.passages
    for (const p of brainPassages) {
      const isPdf = Boolean(p.url && /\.pdf(?:$|\?)/i.test(p.url))
      collectedSources.push({
        titre: p.titre,
        chemin: p.chemin,
        ...(p.url && isSafePublicWebUrl(p.url) ? { url: p.url } : {}),
        ...(p.dateVerification ? { dateVerification: p.dateVerification } : {}),
        kind: isPdf ? 'pdf' : 'document',
      })
    }
  }

  // 4. Atlas du site TeknoSpace (pages, filières du NS, ressources officielles)
  let siteResult: SearchSiteResult | null = null
  let primarySiteAction: AgentAction | null = null

  if ((wantsOpen || wantsSiteOrFiliere) && !hasUnknownEntitySignal) {
    calledTools.add('search_site')
    let siteQuery = effectiveQuestion
    if (wantsOpen) {
      siteQuery = siteQuery.replace(/\bkat\b/gi, 'carte').replace(/\blouvri|ouvri\b/gi, 'ouvrir')
    } else if (
      asksAboutSeriesExplicitly &&
      understanding.kg.recommendedSeries.length > 0 &&
      !/\b(svt|smp|ses|lla|sti|stt|stdr|stms|si)\b/i.test(norm)
    ) {
      siteQuery = `${siteQuery} ${understanding.kg.recommendedSeries.join(' ')}`
    }

    siteResult = runSearchSiteTool({ query: siteQuery }, settings)

    for (const page of siteResult.pages) {
      collectedSources.push({ titre: page.title, chemin: page.path, kind: 'page' })
    }
    for (const serie of siteResult.series) {
      collectedSources.push({
        titre: `${serie.sigle} — ${serie.nom}`,
        chemin: serie.route,
        dateVerification: serie.verifiedAt,
        kind: 'filiere',
      })
    }
    for (const resource of siteResult.resources) {
      const isPdf = Boolean(resource.url && /\.pdf(?:$|\?)/i.test(resource.url))
      collectedSources.push({
        titre: resource.title,
        chemin: resource.route,
        ...(resource.url && isSafePublicWebUrl(resource.url) ? { url: resource.url } : {}),
        dateVerification: resource.verifiedAt,
        kind: isPdf ? 'pdf' : 'resource',
      })
    }

    if (wantsOpen) {
      const resourceWithUrl = siteResult.resources.find((r) => r.url && isSafePublicWebUrl(r.url))
      const wantsResourceDetail =
        siteResult.resources.length > 0 &&
        (/\b(res-\d+|fiche)\b/.test(norm) || (siteResult.pages.length === 0 && !wantsWebPage))

      if (wantsResourceDetail) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.navigate', payload: { to: siteResult.resources[0].route } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if ((wantsWebPage || siteResult.pages.length === 0) && resourceWithUrl) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.openWebPage', payload: { url: resourceWithUrl.url, title: resourceWithUrl.title } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if (
        siteResult.series.length > 0 &&
        /\b(svt|smp|ses|lla|sti|stt|stdr|stms|si|pedagogique)\b/.test(norm) &&
        !/\bcomparateur\b/.test(norm)
      ) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool(
          { type: 'ui.navigate', payload: { to: siteResult.series[0].route } },
          settings,
        )
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      } else if (siteResult.pages.length > 0) {
        calledTools.add('ui_action')
        const uiRes = runUiActionTool({ type: 'ui.navigate', payload: { to: siteResult.pages[0].path } }, settings)
        if (uiRes.accepted && uiRes.action) {
          collectedActions.push(uiRes.action)
          primarySiteAction = uiRes.action
        }
      }
    }
  }

  // 5. EduMaps : comparaison multi-écoles OU recherche / proximité / multi-villes
  let edumapsResult: ReturnType<typeof queryEdumaps> | null = null
  let compareResult: CompareEdumapsResult | null = null
  let edumapsCount = 0
  let hasUnknownTuition = false

  const sessionDomainTokens = understanding.nlu.domainKeywords.filter((t) => !QUERY_STOP_WORDS.has(normalize(t)))
  const rawOrSessionDomain = extractDomaineTokens(norm)
  const effectiveDomainTokens = [...new Set([...rawOrSessionDomain, ...sessionDomainTokens])].slice(0, 6)
  const noUniversity = understanding.session.wantsShortPath || signals.wantsShortPath
  const boursesExplicit = understanding.session.boursesExplicit || signals.boursesExplicit
  const lowBudgetHint = understanding.session.lowBudget || signals.lowBudget

  const namedSchools = extractNamedSchools(`${normRaw} ${norm}`)
  const isRouteWithSchool = wantsRoute && namedSchools.length > 0
  const skipEdumapsForPureSiteNav =
    !isRouteWithSchool && (Boolean(primarySiteAction) || isSiteOverviewQuery(norm))

  const isCompareEdumapsRequest =
    !skipEdumapsForPureSiteNav &&
    !hasUnknownEntitySignal &&
    (understanding.plan.intention === 'comparaison_etablissements' ||
      (understanding.session.wantsCompare && namedSchools.length >= 2))

  if (isCompareEdumapsRequest) {
    calledTools.add('query_edumaps')
    calledTools.add('compare_edumaps')
    const domaineStr = effectiveDomainTokens.join(' ') || undefined
    const targetCity =
      understanding.session.mentionedCities[0] ||
      (understanding.nlu.detectedCity?.label ?? undefined)
    const targetDept = understanding.session.departement || undefined
    compareResult = compareEdumaps(
      {
        ...(namedSchools.length > 0 ? { noms: namedSchools } : {}),
        ...(domaineStr ? { domaine: domaineStr } : {}),
        ...(targetCity ? { commune: targetCity, villeDepart: targetCity } : {}),
        ...(targetDept ? { departement: targetDept } : {}),
        limite: signals.requestedCount ? Math.min(4, Math.max(2, signals.requestedCount)) : 3,
      },
      settings,
      { dbPath: input.dbPaths?.edumapsDbPath },
    )
    edumapsCount = compareResult.comparaison.length
    if (compareResult.avertissementDonneesManquantes) hasUnknownTuition = true
    for (const row of compareResult.comparaison) {
      collectedSources.push({
        titre: row.nom,
        id: row.id,
        ...(row.siteWeb && isSafePublicWebUrl(row.siteWeb) ? { url: row.siteWeb } : {}),
        kind: 'edumaps',
      })
    }
  } else if (
    !skipEdumapsForPureSiteNav &&
    (isOrientation ||
      isEducationSystem ||
      !isStudy ||
      hasUnknownEntitySignal ||
      (brainPassages.length === 0 && effectiveDomainTokens.length > 0))
  ) {
    const mentionedCities =
      understanding.session.mentionedCities.length > 0
        ? understanding.session.mentionedCities
        : signals.detectedCity
          ? [signals.detectedCity]
          : []
    const deptValue =
      CREOLE_DEPARTMENTS.find((d) => d.pattern.test(normRaw))?.value ||
      (mentionedCities.length === 0 ? understanding.session.departement : null)

    const wantsSemiPro = /\bsemi[\s-]?(?:professionnel(?:le)?s?|pwofesyonel|pro)\b/.test(norm)
    const wantsPro =
      !wantsSemiPro && /\b(ecoles?\s+professionnelles?|professionnel(?:le)?s?|pwofesyonel|infp|cfp|eni)\b/.test(norm)
    const wantsClassic = /\b(ecoles?\s+classiques?|classiques?|fondamental(?:e|es|aux)?|prescolaire|preskole|lycees?|lise)\b/.test(norm)
    const wantsUni = !noUniversity && /\b(universites?|inivesite|facultes?|upr|superieur)\b/.test(norm)
    const wantsLangues = /\b(langue|langues|lang|langle|anglais|angle|franse|espagnol|espanyol)\b/.test(norm)
    const pathwayHits = [wantsSemiPro, wantsPro, wantsClassic, wantsUni].filter(Boolean).length

    let typeEtablissement: string | undefined
    if (noUniversity) {
      typeEtablissement = 'technique'
    } else if (pathwayHits === 1) {
      if (wantsSemiPro) typeEtablissement = 'semi_professionnel'
      else if (wantsClassic)
        typeEtablissement =
          /\b(lycees?|lise)\b/.test(norm) && !/\b(classiques?|fondamental|prescolaire|preskole)\b/.test(norm)
            ? 'lycees'
            : 'classique'
      else if (wantsPro) typeEtablissement = 'professionnel'
      else if (wantsUni) typeEtablissement = 'universites'
    } else if (wantsLangues && pathwayHits === 0) {
      typeEtablissement = 'langues'
    }

    const domaine = effectiveDomainTokens.join(' ')
    const primaryCity = mentionedCities[0] || undefined
    const zoneCity = signals.wantsZoneProximity
      ? primaryCity || understanding.session.localisation || undefined
      : primaryCity
    const isOuestCity = Boolean(zoneCity && CREOLE_CITIES.find((c) => c.label === zoneCity)?.department === 'Ouest')
    const defaultZoneKm = isOuestCity ? 10 : 18

    const allowBroadOrientation =
      !hasUnknownEntitySignal &&
      !domaine &&
      (isOrientation ||
        isEducationSystem ||
        lowBudgetHint ||
        Boolean(deptValue) ||
        Boolean(zoneCity) ||
        noUniversity ||
        pathwayHits > 0)

    const isNationalOverview =
      !deptValue && /\b(10\s+departements|dix\s+departements|tout\s+le\s+pays|niveau\s+national)\b/.test(norm)

    if (isRouteWithSchool) {
      calledTools.add('query_edumaps')
      const originCity = mentionedCities[0] || understanding.session.localisation || settings.contraintesEleve.villeDepart
      edumapsResult = queryEdumaps(
        {
          domaine: namedSchools[0],
          ...(originCity ? { villeDepart: originCity } : {}),
          distanceMaxKm: null,
        },
        settings,
        { dbPath: input.dbPaths?.edumapsDbPath },
      )
      if (edumapsResult.etablissements.length > 0) {
        edumapsCount = edumapsResult.etablissements.length
        if (edumapsResult.avertissementDonneesManquantes) hasUnknownTuition = true
        for (const est of edumapsResult.etablissements) {
          collectedSources.push({
            titre: est.nom,
            id: est.id,
            ...(est.siteWeb && isSafePublicWebUrl(est.siteWeb) ? { url: est.siteWeb } : {}),
            ...(est.dateVerification ? { dateVerification: est.dateVerification } : {}),
            kind: 'edumaps',
          })
        }
        const target = edumapsResult.etablissements[0]
        if (settings.pouvoirs.peutModifierCarte && target) {
          calledTools.add('ui_action')
          const uiRes = runUiActionTool(
            {
              type: 'map.route',
              payload: {
                destinationId: target.id,
                destinationQuery: target.nomCourt || target.nom,
                ...(originCity ? { originLabel: originCity } : {}),
              },
            },
            settings,
          )
          if (uiRes.accepted && uiRes.action) {
            collectedActions.push(uiRes.action)
          }
        }
      }
    } else if (domaine || allowBroadOrientation) {
      calledTools.add('query_edumaps')

      if (mentionedCities.length >= 2 && !signals.wantsZoneProximity && !hasUnknownEntitySignal) {
        const perCity = mentionedCities.slice(0, 2).map((cityLabel) => {
          const cityDept = CREOLE_CITIES.find((c) => c.label === cityLabel)?.department
          const cityQuery: QueryEdumapsInput = {
            ...(domaine ? { domaine } : {}),
            ...(typeEtablissement ? { typeEtablissement } : {}),
            ...(cityDept ? { departement: cityDept } : {}),
            commune: cityLabel,
            villeDepart: cityLabel,
            expandNearCommune: true,
            zoneProximiteKm: cityDept === 'Ouest' ? 10 : 18,
            ...(boursesExplicit || (!domaine && lowBudgetHint) ? { boursesSeulement: true } : {}),
          }
          return queryEdumaps(cityQuery, settings, { dbPath: input.dbPaths?.edumapsDbPath })
        })

        const merged: EdumapsCandidate[] = []
        const seenIds = new Set<string>()
        const maxLen = Math.max(perCity[0].etablissements.length, perCity[1].etablissements.length)
        for (let i = 0; i < maxLen; i += 1) {
          for (const bucket of perCity) {
            const candidate = bucket.etablissements[i]
            if (candidate && !seenIds.has(candidate.id)) {
              seenIds.add(candidate.id)
              merged.push(candidate)
            }
          }
        }

        edumapsResult = {
          available: perCity.some((r) => r.available),
          pointDepartUtilise: perCity[0].pointDepartUtilise,
          totalCorrespondances: merged.length,
          etablissements: merged.slice(0, settings.limites.maxResultatsEdumaps),
          haversineNote: HAVERSINE_DISCLAIMER,
          ...(merged.some((e) => /^inconnu/i.test(e.frais))
            ? {
                avertissementDonneesManquantes:
                  'Certains frais ou téléphones sont marqués « inconnu » dans EduMaps : ne pas les inventer et inviter à vérifier directement.',
              }
            : {}),
        }
      } else {
        const baseQuery: QueryEdumapsInput = {
          ...(domaine ? { domaine } : {}),
          ...(typeEtablissement ? { typeEtablissement } : {}),
          ...(deptValue ? { departement: deptValue } : {}),
          ...(zoneCity ? { commune: zoneCity } : {}),
          ...(understanding.nlu.detectedCity?.isOrigin && primaryCity
            ? { villeDepart: primaryCity }
            : zoneCity
              ? { villeDepart: zoneCity }
              : understanding.session.localisation
                ? { villeDepart: understanding.session.localisation }
                : {}),
          ...((signals.wantsZoneProximity || understanding.session.wantsZoneProximity) && zoneCity
            ? { expandNearCommune: true, zoneProximiteKm: defaultZoneKm }
            : {}),
          ...(isNationalOverview ? { distanceMaxKm: null } : {}),
          ...(boursesExplicit || (!domaine && lowBudgetHint) ? { boursesSeulement: true } : {}),
        }

        let res = queryEdumaps(baseQuery, settings, { dbPath: input.dbPaths?.edumapsDbPath })

        if (!hasUnknownEntitySignal && res.etablissements.length === 0 && zoneCity && !baseQuery.expandNearCommune) {
          res = queryEdumaps(
            {
              ...baseQuery,
              departement: undefined,
              expandNearCommune: true,
              zoneProximiteKm: isOuestCity ? 10 : 20,
            },
            settings,
            { dbPath: input.dbPaths?.edumapsDbPath },
          )
        }

        if (noUniversity && res.etablissements.length === 0 && !hasUnknownEntitySignal) {
          const alt = queryEdumaps(
            { ...baseQuery, typeEtablissement: undefined },
            settings,
            { dbPath: input.dbPaths?.edumapsDbPath },
          )
          const nonUni = alt.etablissements.filter((e) => e.categorie !== 'universites')
          res = {
            ...alt,
            totalCorrespondances: nonUni.length,
            etablissements: nonUni,
          }
        } else if (
          !hasUnknownEntitySignal &&
          res.etablissements.length === 0 &&
          baseQuery.boursesSeulement &&
          (domaine || deptValue || zoneCity)
        ) {
          res = queryEdumaps(
            { ...baseQuery, boursesSeulement: false },
            settings,
            { dbPath: input.dbPaths?.edumapsDbPath },
          )
        }

        edumapsResult = res
      }

      if (edumapsResult) {
        edumapsCount = edumapsResult.etablissements.length
        if (edumapsResult.avertissementDonneesManquantes) hasUnknownTuition = true

        for (const est of edumapsResult.etablissements) {
          collectedSources.push({
            titre: est.nom,
            id: est.id,
            ...(est.siteWeb && isSafePublicWebUrl(est.siteWeb) ? { url: est.siteWeb } : {}),
            ...(est.dateVerification ? { dateVerification: est.dateVerification } : {}),
            kind: 'edumaps',
          })
        }

        if (wantsOpen && wantsWebPage && !primarySiteAction) {
          const estWithSite = edumapsResult.etablissements.find((e) => e.siteWeb && isSafePublicWebUrl(e.siteWeb))
          if (estWithSite) {
            calledTools.add('ui_action')
            const uiRes = runUiActionTool(
              { type: 'ui.openWebPage', payload: { url: estWithSite.siteWeb, title: estWithSite.nom } },
              settings,
            )
            if (uiRes.accepted && uiRes.action) {
              collectedActions.push(uiRes.action)
              primarySiteAction = uiRes.action
            }
          }
        } else if (
          edumapsResult.etablissements.length > 0 &&
          settings.pouvoirs.peutModifierCarte &&
          (Boolean(domaine) || Boolean(deptValue) || /\b(edumaps|carte|kat|montre)\b/.test(norm))
        ) {
          const filterPayload: Record<string, unknown> = {}
          if (domaine) filterPayload.query = effectiveDomainTokens[0]
          if (deptValue) filterPayload.department = deptValue
          else if (edumapsResult.etablissements[0]?.departement) {
            filterPayload.department = edumapsResult.etablissements[0].departement
          }
          const uiRes = runUiActionTool({ type: 'map.setFilter', payload: filterPayload }, settings)
          if (uiRes.accepted && uiRes.action) {
            collectedActions.push(uiRes.action)
          }
        }
      }
    }
  }

  // 6. Filet secondaire TS-o1 + site si aucun résultat jusque-là
  if (collectedSources.length === 0 && !calledTools.has('search_brain')) {
    calledTools.add('search_brain')
    const brainRes = runSearchBrainTool({ query: effectiveQuestion }, settings, {
      dbPath: input.dbPaths?.brainDbPath,
    })
    brainPassages = brainRes.passages
    for (const p of brainPassages) {
      const isPdf = Boolean(p.url && /\.pdf(?:$|\?)/i.test(p.url))
      collectedSources.push({
        titre: p.titre,
        chemin: p.chemin,
        ...(p.url && isSafePublicWebUrl(p.url) ? { url: p.url } : {}),
        ...(p.dateVerification ? { dateVerification: p.dateVerification } : {}),
        kind: isPdf ? 'pdf' : 'document',
      })
    }
  }

  if (collectedSources.length === 0 && !calledTools.has('search_site') && !hasUnknownEntitySignal) {
    calledTools.add('search_site')
    const fallbackSite = runSearchSiteTool({ query: effectiveQuestion }, settings)
    if (fallbackSite.pages.length > 0 || fallbackSite.series.length > 0 || fallbackSite.resources.length > 0) {
      siteResult = fallbackSite
      for (const page of fallbackSite.pages) {
        collectedSources.push({ titre: page.title, chemin: page.path, kind: 'page' })
      }
      for (const serie of fallbackSite.series) {
        collectedSources.push({
          titre: `${serie.sigle} — ${serie.nom}`,
          chemin: serie.route,
          dateVerification: serie.verifiedAt,
          kind: 'filiere',
        })
      }
      for (const resource of fallbackSite.resources) {
        const isPdf = Boolean(resource.url && /\.pdf(?:$|\?)/i.test(resource.url))
        collectedSources.push({
          titre: resource.title,
          chemin: resource.route,
          ...(resource.url && isSafePublicWebUrl(resource.url) ? { url: resource.url } : {}),
          dateVerification: resource.verifiedAt,
          kind: isPdf ? 'pdf' : 'resource',
        })
      }
    }
  }

  const sources = deduplicateSources(collectedSources)
  const actions = filterValidatedActions(collectedActions, settings)

  if (sources.length === 0) {
    const refus = settings.fiabilite.sourcesObligatoires && settings.fiabilite.siPasDeSource === 'refuser'
    return {
      texte: buildNoSourceMessage(settings, false),
      actions: [],
      sources: [],
      meta: {
        outilsAppeles: [...calledTools],
        reglagesActifs: settings,
        refus,
        modeLocal: true,
        modeSimplifie: true,
        fournisseur: 'deterministic-local',
        raisonnement: buildVerifiedReasoningSummary({
          understanding,
          sourcesCount: 0,
          edumapsCount,
          brainCount: brainPassages.length,
          refus,
          hasUnknownTuition,
        }),
      },
    }
  }

  const sections: string[] = []
  if (brainPassages.length > 0) {
    sections.push(formatHumanTutorResponse(brainPassages, settings, signals, isStudy))
  }
  if (
    siteResult &&
    (siteResult.overviewRequested ||
      siteResult.pages.length > 0 ||
      siteResult.series.length > 0 ||
      siteResult.resources.length > 0)
  ) {
    sections.push(formatSiteKnowledgeResponse(siteResult, settings, primarySiteAction))
  }
  if (compareResult && compareResult.comparaison.length > 0) {
    sections.push(formatCompareEdumapsResponse(compareResult, settings))
  } else if (edumapsResult && edumapsResult.etablissements.length > 0) {
    sections.push(formatHumanEdumapsResponse(edumapsResult, settings, signals, sections.length > 0))
  }

  return {
    texte: sections.join('\n\n'),
    actions,
    sources,
    meta: {
      outilsAppeles: [...calledTools],
      reglagesActifs: settings,
      refus: false,
      modeLocal: true,
      modeSimplifie: true,
      fournisseur: 'deterministic-local',
      raisonnement: buildVerifiedReasoningSummary({
        understanding,
        sourcesCount: sources.length,
        edumapsCount,
        brainCount: brainPassages.length,
        refus: false,
        hasUnknownTuition,
      }),
    },
  }
}
