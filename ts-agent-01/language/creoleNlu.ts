/**
 * [TSA:FICHIER] creoleNlu.ts
 * RÔLE      : Compréhension linguistique avancée du créole haïtien (standard, conversationnel, abrégé, fautes de frappe, mixte FR/KR/EN) + extraction sémantique.
 * MODIFIER SI : « je veux enrichir la détection de langue, les variantes créoles, les communes ou la carte sémantique » → éditer les tables ci-dessous.
 * DÉPEND DE : Aucune dépendance externe (sobre en RAM).
 */

export type DetectedLanguage = 'kr' | 'fr' | 'en' | 'es'

export interface LanguageAnalysis {
  primary: DetectedLanguage
  responseLanguage: 'fr' | 'kr'
  isMixed: boolean
  detectedLanguages: DetectedLanguage[]
  confidence: number
  kreyolScore: number
  frenchScore: number
  englishScore: number
  spanishScore: number
}

export interface CityDetection {
  label: string
  isOrigin: boolean
}

export interface NormalizedCreoleResult {
  raw: string
  asciiLower: string
  expandedText: string
  semanticConcepts: string[]
  detectedCity: CityDetection | null
  mentionedCities: string[]
  detectedDepartment: string | null
  detectedLevel: string | null
  requestedCount: number | null
  domainKeywords: string[]
  constraints: {
    lowBudget: boolean
    boursesExplicit: boolean
    wantsShortPath: boolean
    wantsZoneProximity: boolean
    wantsCompare: boolean
    wantsStudyHelp: boolean
    wantsGreetingOnly: boolean
    wantsSiteOpen: boolean
  }
}

export function stripAccents(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function toAsciiLower(value: string): string {
  return stripAccents(value)
    .toLowerCase()
    .replace(/[’'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Marqueurs morphosyntaxiques forts du créole haïtien (pas de mots isolés ambigus).
const KREYOL_STRONG_TOKENS = new Set([
  'mwen', 'ou', 'li', 'nou', 'yo', 'poum', 'pou', 'banm', 'map', 'wap', 'kap', 'nap', 'yap',
  'eske', 'kijan', 'ki', 'kote', 'kisa', 'pouki', 'poukisa', 'konbyen', 'koman', 'komye',
  'genyen', 'gen', 'rete', 'vle', 'renmen', 'bezwen', 'konprann', 'konn', 'konnen', 'jwenn',
  'apran', 'aprann', 'etidye', 'fomasyon', 'lekol', 'inivesite', 'enfomatik', 'enformatik',
  'enfirmye', 'enfimye', 'medsin', 'metye', 'bous', 'detid', 'kob', 'lajan', 'bidje', 'bak',
  'bakaloreya', 'egzamen', 'ekonomik', 'kreyol', 'ayiti', 'ayisyen', 'pwofesyonel', 'teknik',
  'toupre', 'ansanm', 'souple', 'mesi', 'anpil', 'bonjou', 'bonswa', 'kiyes', 'koman', 'fok',
  'dwe', 'kapab', 'kab', 'ale', 'antre', 'pase', 'echwe', 'chache', 'cheche', 'gade', 'ouvri',
  'louvri', 'kat', 'seri', 'segonde', 'nouvo', 'ansyen', 'diferans', 'diferan', 'konpare',
  'relasyon', 'peyi', 'swanye', 'malad', 'lopital', 'koud', 'kwizin', 'kouran', 'plante',
  'agrikilti', 'agwonomi', 'otelri', 'lwa', 'tribinal', 'biznis', 'kontablite', 'enjenye',
  'kalkile', 'mwayen', 'koyefisyan', 'koef', 'goud', 'teyorem', 'pitago', 'okay', 'okap',
  'petyonvil', 'potoprens', 'gonayiv', 'jakmel', 'jeremi', 'ench', 'miragwan', 'wanament',
  'folibete', 'podepe', 'senmak', 'delma', 'kafou', 'latibonit', 'grandans', 'nip', 'sides',
  'nodes', 'nodwes', 'lwes', 'sid', 'sant',
])

const KREYOL_BIGRAMS: RegExp[] = [
  /\b(ki\s+(?:jan|kote|sa|lekol|seri|metye|fomasyon|inivesite|bous|kou|opsyon|chemen|moun))\b/,
  /\b(pou\s+m|m\s+ap|w\s+ap|k\s+ap|n\s+ap|y\s+ap|m\s+vle|m\s+pa|m\s+gen|m\s+rete|pa\s+gen|pa\s+konn)\b/,
  /\b(nan\s+(?:zone?|zon|lekol|inivesite|peyi|ayiti|ns\d|segonde|okay|okap|delma|kafou))\b/,
  /\b(ta\s+renmen|bo\s+kote|an\s+ayiti|sou\s+pl[ei]|bous\s+detid|ti\s+bidje)\b/,
]

const FRENCH_STRONG_TOKENS = new Set([
  'je', 'tu', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'suis', 'etes', 'sommes', 'avez',
  'veux', 'voudrais', 'aimerais', 'souhaite', 'besoin', 'cherche', 'comment', 'combien',
  'pourquoi', 'quel', 'quelle', 'quelles', 'quels', 'dans', 'avec', 'sans', 'pour', 'sur',
  'entre', 'depuis', 'pres', 'autour', 'ecole', 'ecoles', 'universite', 'universites',
  'formation', 'formations', 'bourse', 'bourses', 'etudier', 'apprendre', 'metier', 'metiers',
  'savoir', 'connaitre', 'comprendre', 'comparer', 'difference', 'ouvre', 'ouvrir', 'affiche',
  'calcul', 'equation', 'moyenne', 'pourcentage', 'bonjour', 'bonsoir', 'merci', 'beaucoup',
  'departement', 'commune', 'etablissement', 'filiere', 'serie', 'nouveau', 'secondaire',
])

const ENGLISH_STRONG_TOKENS = new Set([
  'i', 'you', 'we', 'they', 'want', 'would', 'like', 'study', 'learn', 'school', 'schools',
  'university', 'universities', 'college', 'degree', 'scholarship', 'computer', 'science',
  'nursing', 'medicine', 'engineering', 'where', 'what', 'which', 'how', 'much', 'many',
  'please', 'help', 'near', 'between', 'difference', 'compare', 'haiti', 'in', 'the',
])

const SPANISH_STRONG_TOKENS = new Set([
  'hola', 'quiero', 'estudiar', 'universidad', 'escuela', 'beca', 'donde', 'como', 'cual',
  'carrera', 'gracias', 'por', 'favor', 'ayuda', 'informatica', 'medicina', 'haiti',
])

// [TSA:NLU] Détecte la langue principale et le mélange linguistique (créole/français/anglais/espagnol).
export function detectLanguageWithContext(
  rawText: string,
  preferredLang: 'fr' | 'kr' = 'fr',
): LanguageAnalysis {
  const norm = toAsciiLower(rawText)
  const words = norm.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)

  let kr = 0
  let fr = 0
  let en = 0
  let es = 0

  for (const w of words) {
    if (KREYOL_STRONG_TOKENS.has(w)) kr += 1.4
    if (FRENCH_STRONG_TOKENS.has(w)) fr += 1.1
    if (ENGLISH_STRONG_TOKENS.has(w)) en += 1.1
    if (SPANISH_STRONG_TOKENS.has(w)) es += 1.2
  }

  for (const rx of KREYOL_BIGRAMS) {
    if (rx.test(norm)) kr += 2.2
  }

  // Indices orthographiques spécifiquement créoles dans le texte original (è, ò, à en finale / ayisyen)
  if (/[òè]/.test(rawText.toLowerCase()) && /\b(mwen|ki|nan|pou|gen|lekòl|fòmasyon|kòb|inivèsite|pòtoprens)\b/i.test(rawText)) {
    kr += 2.0
  }
  if (/\b(?:m|w|n|y)\s+(?:vle|pa|gen|ka|rete|renmen|bezwen|konn)\b/.test(norm)) {
    kr += 2.0
  }

  const scores: Array<{ lang: DetectedLanguage; val: number }> = (
    [
      { lang: 'kr' as DetectedLanguage, val: kr },
      { lang: 'fr' as DetectedLanguage, val: fr },
      { lang: 'en' as DetectedLanguage, val: en },
      { lang: 'es' as DetectedLanguage, val: es },
    ]
  ).sort((a, b) => b.val - a.val)

  const top = scores[0]
  const second = scores[1]
  const detectedLanguages = scores.filter((s) => s.val >= 1.4).map((s) => s.lang)
  const isMixed =
    detectedLanguages.length >= 2 ||
    (kr >= 1.4 && (fr >= 1.1 || en >= 1.1))

  let primary: DetectedLanguage = top.val > 0 ? top.lang : preferredLang
  // En contexte haïtien, dès qu'il y a une intention grammaticale créole claire dans une phrase mixte, répondre en créole naturel.
  const hasCreoleGrammar =
    kr >= 2.2 ||
    /\b(mwen|ki\s+jan|kijan|poum|banm|eske|nan\s+|genyen|pou\s+m|pa\s+gen|fomasyon|lekol|inivesite|kisa|kiyes|souple|mesi)\b/.test(
      norm,
    )

  if (hasCreoleGrammar && kr >= fr * 0.65) {
    primary = 'kr'
  }

  const responseLanguage: 'fr' | 'kr' =
    primary === 'kr' || hasCreoleGrammar ? 'kr' : primary === 'fr' ? 'fr' : preferredLang

  const total = kr + fr + en + es
  const confidence = total > 0 ? Number(Math.min(0.99, Math.max(top.val, hasCreoleGrammar ? kr : 0) / Math.max(1, total)).toFixed(2)) : 0.4

  return {
    primary,
    responseLanguage,
    isMixed,
    detectedLanguages: detectedLanguages.length > 0 ? detectedLanguages : [primary],
    confidence,
    kreyolScore: Number(kr.toFixed(2)),
    frenchScore: Number(fr.toFixed(2)),
    englishScore: Number(en.toFixed(2)),
    spanishScore: Number(es.toFixed(2)),
  }
}

// Départements d'Haïti reconnus en français, créole et variantes sans accents.
export const CREOLE_DEPARTMENTS: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\bgrand['’\s-]?anse\b|\bgrandans\b/i, value: "Grand'Anse" },
  { pattern: /\bnord[\s-]?est\b|\bnod[\s-]?es\b/i, value: 'Nord-Est' },
  { pattern: /\bnord[\s-]?ouest\b|\bnod[\s-]?wes\b/i, value: 'Nord-Ouest' },
  { pattern: /\bsud[\s-]?est\b|\bsid[\s-]?es\b/i, value: 'Sud-Est' },
  { pattern: /\bartibonite\b|\blatibonit\b/i, value: 'Artibonite' },
  { pattern: /\b(?:depatman|departement|nan|du)\s+(?:du\s+)?(?:centre|sant)\b|\bplateau\s+central\b|\bplato\s+santral\b|\bcentre\b/i, value: 'Centre' },
  { pattern: /\bnippes?\b/i, value: 'Nippes' },
  { pattern: /\bouest\b|\blwes\b/i, value: 'Ouest' },
  { pattern: /\b(?:depatman|departement|nan|du)\s+no\b|\bnord\b/i, value: 'Nord' },
  { pattern: /\b(?:depatman|departement|nan|du)?\s*(?:sud|sid)\b(?!\s*est|\s*es)/i, value: 'Sud' },
]

// Villes et communes reconnues en orthographe française, créole, phonétique et abrégée.
export const CREOLE_CITIES: Array<{ pattern: RegExp; label: string; department: string }> = [
  { pattern: /\b(?:petion[\s-]?ville|petionville|petyon[\s-]?vil)\b/i, label: 'Pétion-Ville', department: 'Ouest' },
  { pattern: /\b(?:port[\s-]?au[\s-]?prince|potoprens|potoprans|pap)\b/i, label: 'Port-au-Prince', department: 'Ouest' },
  { pattern: /\b(?:cap[\s-]?haitien|okap|kap\s+ayisyen)\b/i, label: 'Cap-Haïtien', department: 'Nord' },
  { pattern: /\b(?:croix[\s-]?des[\s-]?bouquets|kwadebouke|kwa\s+de\s+bouke)\b/i, label: 'Croix-des-Bouquets', department: 'Ouest' },
  { pattern: /\b(?:port[\s-]?de[\s-]?paix|podepe|po\s+de\s+pe)\b/i, label: 'Port-de-Paix', department: 'Nord-Ouest' },
  { pattern: /\b(?:petit[\s-]?goave|tigwav|ti\s+gwav)\b/i, label: 'Petit-Goâve', department: 'Ouest' },
  { pattern: /\b(?:fort[\s-]?liberte|folibete|fo\s+libete)\b/i, label: 'Fort-Liberté', department: 'Nord-Est' },
  { pattern: /\b(?:saint[\s-]?marc|sen[\s-]?mak)\b/i, label: 'Saint-Marc', department: 'Artibonite' },
  { pattern: /\b(?:les\s+cayes|cayes|okay|okaye|oke)\b/i, label: 'Les Cayes', department: 'Sud' },
  { pattern: /\b(?:delmas|delma)\b/i, label: 'Delmas', department: 'Ouest' },
  { pattern: /\b(?:carrefour|kafou)\b/i, label: 'Carrefour', department: 'Ouest' },
  { pattern: /\b(?:tabarre|taba)\b/i, label: 'Tabarre', department: 'Ouest' },
  { pattern: /\b(?:gonaives|gonayiv)\b/i, label: 'Gonaïves', department: 'Artibonite' },
  { pattern: /\b(?:jacmel|jakmel)\b/i, label: 'Jacmel', department: 'Sud-Est' },
  { pattern: /\b(?:jeremie|jeremi)\b/i, label: 'Jérémie', department: "Grand'Anse" },
  { pattern: /\b(?:hinche|ench)\b/i, label: 'Hinche', department: 'Centre' },
  { pattern: /\b(?:miragoane|miragwan)\b/i, label: 'Miragoâne', department: 'Nippes' },
  { pattern: /\b(?:ouanaminthe|wanament|wanamen)\b/i, label: 'Ouanaminthe', department: 'Nord-Est' },
  { pattern: /\b(?:leogane|leogan|leyogan)\b/i, label: 'Léogâne', department: 'Ouest' },
  { pattern: /\b(?:mirebalais|mibale)\b/i, label: 'Mirebalais', department: 'Centre' },
  { pattern: /\b(?:limonade|limonad)\b/i, label: 'Limonade', department: 'Nord' },
  { pattern: /\b(?:camp[\s-]?perrin|kanperen|kan\s+peren)\b/i, label: 'Camp-Perrin', department: 'Sud' },
  { pattern: /\b(?:anse[\s-]?a[\s-]?veau|ansavo)\b/i, label: 'Anse-à-Veau', department: 'Nippes' },
  { pattern: /\b(?:trou[\s-]?du[\s-]?nord|twoudino)\b/i, label: 'Trou-du-Nord', department: 'Nord-Est' },
  { pattern: /\b(?:saint[\s-]?louis[\s-]?du[\s-]?nord|senlwi\s+dino)\b/i, label: 'Saint-Louis-du-Nord', department: 'Nord-Ouest' },
  { pattern: /\b(?:aquin|aken)\b/i, label: 'Aquin', department: 'Sud' },
  { pattern: /\b(?:lascahobas|laskawobas)\b/i, label: 'Lascahobas', department: 'Centre' },
]

// Remplacements lexicaux non destructifs : on normalise les contractions et fautes fréquentes tout en gardant le sens créole.
const CREOLE_LEXICAL_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bpoum\b/g, 'pou mwen'],
  [/\bpouw\b/g, 'pou ou'],
  [/\bbanm\b/g, 'ban mwen'],
  [/\bmap\b/g, 'mwen ap'],
  [/\bwap\b/g, 'ou ap'],
  [/\bkap\b/g, 'ki ap'],
  [/\bnap\b/g, 'nou ap'],
  [/\byap\b/g, 'yo ap'],
  [/\bkomye\b/g, 'konbyen'],
  [/\bkoman\b/g, 'kijan'],
  [/\bpoukisa\b/g, 'pouki'],
  [/\bkiyes\b/g, 'ki moun'],
  [/\bsouple\b/g, 'silvouple'],
  [/\b(?:lekol|lekols)\b/g, 'lekol ecole'],
  [/\b(?:inivesite|inivsite|inivesit)\b/g, 'inivesite universite'],
  [/\b(?:enfomatik|enformatik|enformatisyen|enfomatisyen)\b/g, 'informatique programmation'],
  [/\b(?:enfirmye|enfimye|enfimyere|infimye)\b/g, 'infirmier infirmiere sante'],
  [/\b(?:medsin|medsen|dokte)\b/g, 'medecine sante'],
  [/\b(?:enjenye|enjenyeri|jeni\s+sivil)\b/g, 'ingenieur genie civil'],
  [/\b(?:fomasyon|fomasyon)\b/g, 'fomasyon formation'],
  [/\b(?:pwofesyonel|pwofesyonel)\b/g, 'professionnel infp'],
  [/\b(?:semi[\s-]?pwofesyonel|semi[\s-]?pro)\b/g, 'semi-professionnel formation courte'],
  [/\b(?:bous\s+detid|bous)\b/g, 'bourse bourses'],
  [/\b(?:kob|lajan|bidje|monnen)\b/g, 'budget'],
  [/\b(?:metye)\b/g, 'metier'],
  [/\b(?:egzamen|egzamin)\b/g, 'examen concours'],
  [/\b(?:bak|bakaloreya)\b/g, 'baccalaureat'],
  [/\b(?:konkou)\b/g, 'concours admission'],
  [/\b(?:teyorem\s+pitago|pitago)\b/g, 'theoreme pythagore'],
  [/\b(?:lwa\s+ohm|lwa\s+om)\b/g, 'loi ohm tension electricite'],
  [/\b(?:chimi)\b/g, 'chimie'],
  [/\b(?:fizik)\b/g, 'physique'],
  [/\b(?:matematik|mat)\b/g, 'mathematiques'],
  [/\b(?:biwotik)\b/g, 'bureautique informatique'],
  [/\b(?:kouti|koud\s+rad)\b/g, 'couture coupe'],
  [/\b(?:kwizin|fe\s+manje|patisri)\b/g, 'cuisine patisserie hotellerie'],
  [/\b(?:otelri|touris)\b/g, 'hotellerie tourisme'],
  [/\b(?:agrikilti|agwonomi)\b/g, 'agriculture agronomie agroforesterie'],
  [/\b(?:elektrisite|elektrik)\b/g, 'electricite electrotechnique'],
  [/\b(?:mekanik)\b/g, 'mecanique'],
  [/\b(?:plonbri)\b/g, 'plomberie'],
  [/\b(?:kontablite|kontab)\b/g, 'comptabilite gestion'],
  [/\b(?:diplomasi|diplomat)\b/g, 'relations internationales'],
  [/\b(?:relasyon\s+ant\s+peyi\s+yo|zafe\s+ant\s+peyi)\b/g, 'relations internationales sciences politiques'],
  [/\b(?:echwe|pa\s+pase|rate)\b/g, 'echec reprise'],
  [/\b(?:9yem|9em|nevyem)\b/g, '9e af'],
  [/\b(?:preskole)\b/g, 'prescolaire'],
  [/\b(?:segonde)\b/g, 'secondaire'],
  [/\b(?:nouvo)\b/g, 'nouveau'],
  [/\b(?:ansyen)\b/g, 'ancien'],
  [/\b(?:diferan|diferans)\b/g, 'difference'],
  [/\b(?:konpare|compare)\b/g, 'comparer'],
  [/\b(?:ouvri|louvri)\b/g, 'ouvrir'],
  [/\b(?:toupre|bo\s+kote)\b/g, 'pres de dans la zone'],
  [/\b(?:zon)\b/g, 'zone'],
  [/\b(?:sistem)\b/g, 'systeme'],
  [/\b(?:edikatif)\b/g, 'educatif education'],
  [/\b(?:oganize)\b/g, 'organisation organise menfp'],
  [/\b(?:ayisyen)\b/g, 'haiti haitien'],
]

// Cartographie sémantique : relie des expressions du quotidien (sans mot-clé exact) aux concepts éducatifs haïtiens.
const SEMANTIC_CONCEPT_RULES: Array<{ pattern: RegExp; concepts: string[]; keywords: string[] }> = [
  {
    pattern: /\b(?:relasyon\s+ant\s+peyi|zafe\s+ant\s+peyi|anbasad|diplomat|diplomasi|relaciones?\s+internacionales?|international\s+relations)\b/,
    concepts: ['diplomatie', 'relations internationales', 'sciences politiques', 'droit international'],
    keywords: ['diplomatie', 'relations internationales', 'sciences politiques'],
  },
  {
    pattern: /\b(?:swanye\s+moun|ede\s+malad|lopital|sante|infirm|enfirm|enfimy|nurs(?:ing|e)|medsin|medecine|dokte|famasi|pharmac)\b/,
    concepts: ['santé', 'sciences infirmières', 'médecine', 'SVT'],
    keywords: ['infirmier', 'médecine', 'santé'],
  },
  {
    pattern: /\b(?:kode|kod|kreye\s+(?:sit|aplikasyon|lojisyel)|odinate|ordinateur|pwogram(?:asyon|e)|informatique|enfomatik|computer\s+science|coding|software|cyber)\b/,
    concepts: ['informatique', 'programmation', 'systèmes informatiques', 'SMP', 'SI'],
    keywords: ['informatique', 'programmation'],
  },
  {
    pattern: /\b(?:kouran|panno\s+sole|panneaux?\s+solaires?|elektrisite|elektrik|electricite|electromecanique)\b/,
    concepts: ['électricité', 'électromécanique', 'énergie', 'formation professionnelle INFP'],
    keywords: ['électricité', 'technique'],
  },
  {
    pattern: /\b(?:plante|travay\s+late|agrikilti|agwonomi|agronomie|agroforesterie|elevaj)\b/,
    concepts: ['agronomie', 'agriculture', 'agroforesterie', 'SVT'],
    keywords: ['agriculture', 'agronomie'],
  },
  {
    pattern: /\b(?:konstwi\s+kay|batiman|pon|jeni\s+sivil|genie\s+civil|architecture|achitekti|ingenier)\b/,
    concepts: ['génie civil', 'architecture', 'bâtiment', 'SMP', 'STI'],
    keywords: ['génie', 'bâtiment', 'architecture'],
  },
  {
    pattern: /\b(?:defann\s+moun|tribinal|avoka|avocat|droit|lwa)\b/,
    concepts: ['droit', 'sciences juridiques', 'SES', 'LLA'],
    keywords: ['droit'],
  },
  {
    pattern: /\b(?:jere\s+biznis|kontablite|comptabilite|gestion|jesyon|bank|ekonomi|economie|komes)\b/,
    concepts: ['gestion', 'comptabilité', 'économie', 'SES', 'STT'],
    keywords: ['gestion', 'comptabilité', 'économie'],
  },
  {
    pattern: /\b(?:koud\s+rad|kouti|couture|kwizin|fe\s+manje|patisri|cuisine|otelri|hotellerie|touris|tourisme|koze\s+cheve|estetik)\b/,
    concepts: ['couture', 'cuisine', 'hôtellerie', 'tourisme', 'semi_professionnel'],
    keywords: ['couture', 'cuisine', 'hôtellerie', 'tourisme'],
  },
  {
    pattern: /\b(?:echwe|pa\s+pase\s+egzamen|rate\s+bak|echec\s+au?\s+bac|reprise|examens?\s+permanents?)\b/,
    concepts: ['échec bac', 'reprise BUNEXE', 'passerelles', 'INFP', 'semi_professionnel'],
    keywords: ['échec', 'baccalauréat', 'passerelles', 'INFP'],
  },
  {
    pattern: /\b(?:9e|9yem|9em|nevyem|apre\s+9|apres\s+la\s+9)\b/,
    concepts: ['9e AF', 'passerelles secondaire', 'NS1', 'INFP CAP'],
    keywords: ['9e', 'passerelles', 'fondamental', 'INFP'],
  },
  {
    pattern: /\b(?:pa\s+gen\s+(?:anpil\s+)?(?:kob|lajan|mwayen)|ti\s+bidje|petit\s+budget|budget\s+limite|bous|bourse|gratuit|gratis|leta|piblik|public)\b/,
    concepts: ['bourses', 'HELP', 'MPCE', 'universités publiques', 'UEH', 'UPR', 'cours gratuits'],
    keywords: ['bourses', 'publique', 'HELP', 'gratuit'],
  },
  {
    pattern: /\b(?:kou\s+gratis|cours\s+gratuits?|sou\s+entenet|en\s+ligne|cyberclasse|kaw\s+academy)\b/,
    concepts: ['cours en ligne gratuits', 'Cyberclasse ESIH', 'Kaw Academy', 'Haïti Futur', 'OpenClassrooms'],
    keywords: ['cours gratuits', 'en ligne', 'Kaw Academy', 'Cyberclasse'],
  },
  {
    pattern: /\b(?:dosye|pieces?|papye|ak\s+nesans|acte\s+de\s+naissance|cin|nif|enskripsyon|inscription)\b/,
    concepts: ['dossier admission', 'concours UEH', 'documents requis'],
    keywords: ['dossier', 'inscription', 'concours', 'UEH'],
  },
  {
    pattern: /\b(?:lang|langle|angle|franse|espanyol|anglais|espagnol|english|toefl)\b/,
    concepts: ['langues', 'écoles de langues', 'anglais', 'français', 'espagnol'],
    keywords: ['langues', 'anglais'],
  },
  {
    pattern: /\b(?:sistem\s+edikatif|systeme\s+educatif|preskole.*inivesite|prescolaire.*universite)\b/,
    concepts: ['système éducatif haïtien', 'MENFP', 'fondamental', '9e AF', 'NS1 NS4', 'INFP'],
    keywords: ['système éducatif', 'MENFP', 'fondamental', 'secondaire'],
  },
]

const NLU_STOP_WORDS = new Set([
  'a', 'ai', 'ak', 'ale', 'an', 'ans', 'ap', 'apre', 'apres', 'au', 'aucun', 'aussi', 'autre', 'avec', 'avoir',
  'ayiti', 'bac', 'baccalaureat', 'bak', 'ban', 'besoin', 'bezwen', 'bidje', 'bon', 'bonjou', 'bonswa', 'bous',
  'bourse', 'bourses', 'budget', 'carte', 'ce', 'centre', 'centres', 'ces', 'cette', 'chez', 'choisir', 'chwazi',
  'combien', 'comme', 'comment', 'comparer', 'compare', 'concours', 'connais', 'connaitre', 'conseil', 'cout',
  'coute', 'dans', 'de', 'depatman', 'departement', 'depuis', 'des', 'detid', 'devenir', 'diferan', 'diferans',
  'difference', 'dirige', 'dites', 'ditou', 'donc', 'donne', 'donner', 'du', 'dwe', 'ecole', 'ecoles', 'edikasyon',
  'educatif', 'education', 'edumaps', 'egzamen', 'elle', 'en', 'entre', 'epi', 'eske', 'est', 'et', 'etablissement',
  'etablissements', 'etat', 'etatique', 'etid', 'etidye', 'etre', 'etudier', 'exact', 'examen', 'existe',
  'existent', 'explique', 'expliquer', 'faire', 'faut', 'fe', 'filiere', 'filieres', 'fini', 'fok', 'fomasyon',
  'formation', 'formations', 'frais', 'gen', 'genyen', 'gratis', 'gratuit', 'gratuite', 'gwo', 'habite', 'habit',
  'haiti', 'help', 'hors', 'il', 'inivesite', 'inscription', 'je', 'jwenn', 'ka', 'kapab', 'kat', 'ki', 'kijan',
  'koman', 'komye', 'konbyen', 'konn', 'konnen', 'konpare', 'konprann', 'kote', 'kout', 'courte', 'la', 'le',
  'lekol', 'les', 'leta', 'leur', 'li', 'liste', 'lister', 'louvri', 'ma', 'mais', 'me', 'men', 'mes', 'mesi',
  'metier', 'metye', 'moi', 'mon', 'montre', 'moun', 'mwayen', 'mwen', 'nan', 'national', 'nationale', 'ne',
  'niveau', 'nivo', 'nou', 'nouveau', 'nouvo', 'ns1', 'ns2', 'ns3', 'ns4', 'ofri', 'opsyon', 'option', 'options',
  'orientation', 'oryantasyon', 'oswa', 'ou', 'ouvri', 'ouvrir', 'pa', 'par', 'parle', 'pas', 'pase', 'pays',
  'peyi', 'petit', 'peu', 'peux', 'pi', 'piste', 'pistes', 'plis', 'plus', 'pou', 'pouki', 'poukisa', 'poum',
  'pour', 'pourquoi', 'pres', 'proche', 'propose', 'proposent', 'public', 'publique', 'publiques', 'puis',
  'pwofesyonel', 'qu', 'que', 'quel', 'quelle', 'quelles', 'quels', 'question', 'qui', 'quoi', 'rapid', 'renmen',
  'rete', 'sa', 'san', 'sans', 'savoir', 'se', 'secondaire', 'segonde', 'selman', 'semi', 'seri', 'serie',
  'series', 'si', 'silvouple', 'son', 'sont', 'sou', 'souple', 'stresse', 'suis', 'sur', 'systeme', 'ta',
  'ti', 'tout', 'toupre', 'tres', 'trouve', 'trouver', 'un', 'une', 'universite', 'universites', 'veut', 'veux',
  'ville', 'vin', 'vini', 'vle', 'voie', 'voies', 'voudrais', 'w', 'y', 'yo', 'yon', 'zafe', 'zone', 'zon',
  'svt', 'smp', 'ses', 'lla', 'sti', 'stt', 'stdr', 'stms', 'want', 'study', 'in', 'the', 'what', 'which', 'how',
  'please', 'can', 'and', 'for', 'with', 'near', 'ont', 'coutent', 'coute', 'elles', 'elle', 'ceux', 'celles',
  'ayisyen', 'depi', 'rive', 'sistem', 'systeme', 'edikatif', 'educatif', 'oganize', 'organise', 'organisation',
  'bel', 'travay', 'anpil', 'pouki', 'poukisa', 'poutet', 'fason', 'jan',
])

function extractCountFromText(asciiLower: string): number | null {
  const rangeMatch = asciiLower.match(
    /\b(\d{1,2})\s*(?:ou|oswa|a|or|-)\s*(\d{1,2})\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (rangeMatch) {
    const hi = Number(rangeMatch[2])
    if (Number.isFinite(hi) && hi >= 1 && hi <= 10) return hi
  }
  const singleMatch = asciiLower.match(
    /\b(\d{1,2})\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (singleMatch) {
    const n = Number(singleMatch[1])
    if (Number.isFinite(n) && n >= 1 && n <= 10) return n
  }
  const wordMap: Record<string, number> = { deux: 2, de: 2, trois: 3, twa: 3, quatre: 4, kat: 4, cinq: 5, senk: 5 }
  const wordMatch = asciiLower.match(
    /\b(deux|trois|twa|quatre|cinq|senk)\s+(?:universites?|inivesite|ecoles?|lekol|etablissements?|centres?|sant|options?|pistes?|formations?|lycees?)\b/,
  )
  if (wordMatch) return wordMap[wordMatch[1]] || null
  return null
}

// [TSA:NLU] Normalise un message (FR/KR/EN/mixte) et extrait concepts, villes, niveaux et contraintes sans perdre le sens original.
export function normalizeCreoleInput(rawText: string): NormalizedCreoleResult {
  const raw = String(rawText || '').trim()
  const asciiLower = toAsciiLower(raw)

  let expanded = asciiLower
  for (const [pattern, replacement] of CREOLE_LEXICAL_NORMALIZATIONS) {
    expanded = expanded.replace(pattern, replacement)
  }
  expanded = expanded.replace(/\s+/g, ' ').trim()

  const semanticConcepts: string[] = []
  const conceptKeywords: string[] = []
  for (const rule of SEMANTIC_CONCEPT_RULES) {
    if (rule.pattern.test(asciiLower) || rule.pattern.test(expanded)) {
      semanticConcepts.push(...rule.concepts)
      conceptKeywords.push(...rule.keywords)
    }
  }

  const mentionedCities: string[] = []
  let detectedCity: CityDetection | null = null
  for (const city of CREOLE_CITIES) {
    const match = asciiLower.match(city.pattern)
    if (!match) continue
    if (!mentionedCities.includes(city.label)) {
      mentionedCities.push(city.label)
    }
    if (!detectedCity) {
      const idx = match.index ?? 0
      const before = asciiLower.slice(Math.max(0, idx - 34), idx)
      const isOrigin =
        /(je suis|j habite|depuis|mwen nan|mwen rete|m rete|m nan|mwen okap|m okap|depart|depi)\b/.test(before) ||
        /\b(?:m|mwen)\s+(?:okap|okay|petyonvil|potoprens|delma|kafou)\b/.test(asciiLower)
      detectedCity = { label: city.label, isOrigin }
    }
  }

  const deptMatch = CREOLE_DEPARTMENTS.find((d) => d.pattern.test(asciiLower))
  let detectedDepartment = deptMatch?.value || null
  if (!detectedDepartment && mentionedCities.length === 1) {
    const cityObj = CREOLE_CITIES.find((c) => c.label === mentionedCities[0])
    if (cityObj) detectedDepartment = cityObj.department
  }

  let detectedLevel: string | null = null
  if (/\bns4\b|\bphilo\b|\bterminale\b/.test(asciiLower)) detectedLevel = 'NS4'
  else if (/\bns3\b|\brheto\b/.test(asciiLower)) detectedLevel = 'NS3'
  else if (/\bns2\b/.test(asciiLower)) detectedLevel = 'NS2'
  else if (/\bns1\b/.test(asciiLower)) detectedLevel = 'NS1'
  else if (/\b(?:9e|9yem|9em|nevyem)\b/.test(asciiLower)) detectedLevel = '9E'
  else if (/\b(?:bac|bak|bakaloreya)\b/.test(asciiLower)) detectedLevel = 'BAC'

  const wantsShortPath =
    /\b(?:sans\s+(?:aller\s+a\s+l\s+|l\s+|faire\s+d\s+)?universites?|pas\s+d\s+universites?|hors\s+universites?|san\s+(?:m\s+pa\s+)?(?:ale\s+)?(?:nan\s+|pase\s+\d+\s+an\s+nan\s+)?inivesite|formation\s+courte|fomasyon\s+kout|metye\s+rapid|centre\s+technique|sant\s+teknik|infp|cfp)\b/.test(
      asciiLower,
    )

  const boursesExplicit =
    /\b(?:bourse|bourses|bous|gratuit|gratuitement|gratuite|gratis|sans\s+frais|leta|etatique|public|publique|publiques|piblik)\b/.test(
      asciiLower,
    )

  const lowBudget =
    boursesExplicit ||
    /\b(?:petit\s+budget|ti\s+bidje|mwayen\s+ekonomik|budget\s+limite|tres\s+limite|pas\s+beaucoup\s+de\s+budget|pas\s+d\s+argent|moyens\s+limites|pa\s+gen\s+(?:anpil\s+|gwo\s+)?(?:kob|lajan|mwayen)|san\s+(?:anpil\s+)?kob)\b/.test(
      asciiLower,
    )

  const wantsZoneProximity =
    /\b(?:zone\s+de|dans\s+la\s+zone|nan\s+zon|nan\s+zone|alentours?|environs?|autour\s+de|pres\s+de|proche\s+de|pas\s+loin\s+de|bo\s+kote|toupre)\b/.test(
      asciiLower,
    )

  const wantsCompare = /\b(?:difference|diferan|diferans|compare|comparer|konpare|vs|ant\s+.+\s+ak\s+)\b/.test(
    asciiLower,
  )

  const wantsStudyHelp =
    /\b(?:exercice|ekzesis|theoreme|teyorem|pythagore|pitago|equation|formule|fomil|dissertation|chapitre|devoir|cours|kou|chimie|chimi|physique|fizik|svt|biologie|philosophie|histoire|geometrie|algebre|mitose|optique|ohm|ph|calcul|derivee|integrale|math|maths|mathematiques|matematik)\b/.test(
      asciiLower,
    )

  const wantsSiteOpen =
    /\b(?:ouvre|ouvrir|ouve|ouvri|louvri|affiche|afficher|afiche|montre|montrer|va\s+sur|va\s+a|aller\s+sur|aller\s+a|ale\s+sou|ale\s+nan|page\s+web|site\s+web|dans\s+le\s+site)\b/.test(
      asciiLower.replace(/\bsans\s+aller\s+a\b/g, ' '),
    ) || /(?:^|\s)\/(?=[a-z])[a-z0-9/_-]*(?=\s|$|[.,!?])/i.test(asciiLower)

  const wantsGreetingOnly =
    asciiLower.length <= 75 &&
    !wantsStudyHelp &&
    !/\b(?:ecole|lekol|universite|inivesite|formation|fomasyon|bourse|bous|serie|seri|edumaps|metye|metier)\b/.test(asciiLower) &&
    /\b(?:bonjour|bonsoir|salut|bonjou|bonswa|coucou|hey|hello|hi|merci|mesi|au\s+revoir|babay|na\s+we|koman\s+ou\s+ye|sak\s+pase|ca\s+va|ki\s+moun\s+ou\s+ye|kiyes\s+ou\s+ye)\b/.test(
      asciiLower,
    )

  // Extraction propre des mots-clés de domaine à partir du texte étendu + concepts sémantiques
  let cleanForDomain = expanded
  for (const city of CREOLE_CITIES) {
    cleanForDomain = cleanForDomain.replace(city.pattern, ' ')
  }
  for (const dept of CREOLE_DEPARTMENTS) {
    cleanForDomain = cleanForDomain.replace(dept.pattern, ' ')
  }

  const rawDomainTokens = cleanForDomain
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !NLU_STOP_WORDS.has(t))

  const domainKeywords = [...new Set([...conceptKeywords, ...rawDomainTokens])].slice(0, 8)

  return {
    raw,
    asciiLower,
    expandedText: expanded,
    semanticConcepts: [...new Set(semanticConcepts)],
    detectedCity,
    mentionedCities,
    detectedDepartment,
    detectedLevel,
    requestedCount: extractCountFromText(asciiLower),
    domainKeywords,
    constraints: {
      lowBudget,
      boursesExplicit,
      wantsShortPath,
      wantsZoneProximity,
      wantsCompare,
      wantsStudyHelp,
      wantsGreetingOnly,
      wantsSiteOpen,
    },
  }
}
