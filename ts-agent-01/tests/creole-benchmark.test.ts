/**
 * [TSA:FICHIER] creole-benchmark.test.ts
 * RÔLE      : Benchmark complet de TS-Agent 01 : créole standard (30), créole conversationnel (30),
 *             mixte créole/français (20), fautes de frappe/sans accents (10), multi-tours (10),
 *             raisonnement complexe, outils, anti-hallucination et non-régression sources.
 * MODIFIER SI : « je veux ajouter des cas créoles ou éducatifs haïtiens au benchmark » → enrichir les jeux ci-dessous.
 * DÉPEND DE : node:assert/strict, ../agent/localFallback.ts, ../agent/orchestrator.ts, ../brain/search.ts, ../tools/queryEdumaps.ts, ../config/settings.schema.ts
 */
import assert from 'node:assert/strict'
import { runLocalFallbackAgent } from '../agent/localFallback.ts'
import { closeBrainDb } from '../brain/search.ts'
import { resolveSettings } from '../config/settings.schema.ts'
import { closeEdumapsDb } from '../tools/queryEdumaps.ts'

interface BenchmarkCase {
  id: string
  category: 'kr_standard' | 'kr_conversational' | 'mixed_fr_kr' | 'typos_unaccented'
  prompt: string
  expectedTools?: string[]
  expectPatterns: RegExp[]
  forbidPatterns?: RegExp[]
  expectKreyolResponse?: boolean
  expectRefusal?: boolean
}

interface MultiTurnCase {
  id: string
  turns: Array<{ user: string }>
  expectFinalPatterns: RegExp[]
  expectTools?: string[]
  expectKreyolResponse?: boolean
}

const DEFAULT_SETTINGS = resolveSettings({
  ton: { langue: 'fr', mode: 'orientation', longueur: 'moyenne' },
})

const KR_INDICATOR_RX = /\b(mwen|ou|pou|nan|ak|gen|genyen|lekòl|lekol|fòmasyon|fomasyon|inivèsite|inivesite|kreyòl|ayiti|men|sa|yo|ki|kote|etid|etidye|chemen|opsyon|bous|egzamen|bak)\b/i

// 30 questions en créole haïtien standard
export const STANDARD_CREOLE_CASES: BenchmarkCase[] = [
  {
    id: 'krs-01',
    category: 'kr_standard',
    prompt: 'Mwen vle aprann enfòmatik.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|Canado|informatique|enfòmatik/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-02',
    category: 'kr_standard',
    prompt: 'Ki lekòl ki pi bon pou enfòmatik nan Pòtoprens ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|UNITECH|Canado|Quisqueya|Port-au-Prince/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-03',
    category: 'kr_standard',
    prompt: 'Kijan pou m antre nan inivèsite leta an Ayiti ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/UEH|UPR|konkou|concours|bak|baccalauréat/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-04',
    category: 'kr_standard',
    prompt: 'Èske m ka etidye medsin apre NS4 ?',
    expectPatterns: [/SVT|medsin|médecine|FMP|UEH|UNIFA|UNDH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-05',
    category: 'kr_standard',
    prompt: 'Mwen rete Petyonvil, ki sant enfòmatik ki toupre m ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Pétion-Ville|ESIH|UNITECH|CFP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-06',
    category: 'kr_standard',
    prompt: 'Mwen pa konprann diferans ant seri SVT ak SMP.',
    expectPatterns: [/SVT/i, /SMP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-07',
    category: 'kr_standard',
    prompt: 'Ki jan mwen ka jwenn yon bous detid an Ayiti ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/HELP|MPCE|bous|bourse/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-08',
    category: 'kr_standard',
    prompt: 'Mwen rete Okay, mwen vle vin enfimyè, ki lekòl ki ka ede m ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Cayes|Infirmières|UPSAC|UNDH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-09',
    category: 'kr_standard',
    prompt: 'Ki seri ki pi bon pou yon elèv ki vle vin enjenyè sivil ?',
    expectPatterns: [/SMP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-10',
    category: 'kr_standard',
    prompt: 'Ki diferans ki genyen ant fòmasyon pwofesyonèl INFP ak semi-pwofesyonèl ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/INFP/i, /CAP|DT|BT/i, /semi/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-11',
    category: 'kr_standard',
    prompt: 'Ki inivèsite piblik ki genyen nan depatman Nò ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/CHCL|Limonade|UPNCH|Cap-Haïtien/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-12',
    category: 'kr_standard',
    prompt: 'Ki lekòl agrikilti ki egziste nan depatman Sid ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Camp-Perrin|EMA|agrikilti|agriculture/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-13',
    category: 'kr_standard',
    prompt: 'Kijan sistèm edikatif ayisyen an òganize depi preskolè rive inivèsite ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/MENFP|9e|NS1|NS4|INFP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-14',
    category: 'kr_standard',
    prompt: 'Èske mwen ka ale nan inivèsite san bakaloreya konplè ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/bak|baccalauréat|INFP|sètifika|reprise/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-15',
    category: 'kr_standard',
    prompt: 'Ki kou gratis sou entènèt ki disponib an kreyòl oswa fransè ?',
    expectPatterns: [/Kaw Academy|Cyberclasse|ESIH|Haïti Futur|OpenClassrooms/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-16',
    category: 'kr_standard',
    prompt: 'Ki sa seri SES ak LLA ye nan Nouvo Segondè a ?',
    expectPatterns: [/SES/i, /LLA/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-17',
    category: 'kr_standard',
    prompt: 'Ki lekòl pwofesyonèl ki nan depatman Latibonit ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Gonaïves|Saint-Marc|INFP|Artibonite/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-18',
    category: 'kr_standard',
    prompt: 'Ki inivèsite ki nan depatman Sant nan Ench ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPC|UNDH|Hinche|Centre/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-19',
    category: 'kr_standard',
    prompt: 'Ki fòmasyon kout ki egziste nan depatman Nip nan Miragwàn ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Miragoâne|Nippes|INFP|UPNIP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-20',
    category: 'kr_standard',
    prompt: 'Ki lekòl ki nan depatman Grandans nan Jeremi ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Jérémie|UPGA|Infirmières|Grand'Anse/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-21',
    category: 'kr_standard',
    prompt: 'Ki inivèsite ki nan depatman Sidès nan Jakmèl ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPSEJ|Jacmel|UNDH|EDSEJ/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-22',
    category: 'kr_standard',
    prompt: 'Ki lekòl ki nan depatman Nòdès nan Fòlibète oswa Wanamènt ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPNE|Fort-Liberté|Ouanaminthe|Nord-Est/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-23',
    category: 'kr_standard',
    prompt: 'Ki lekòl ki nan depatman Nòdwès nan Pòdepè ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPNO|Port-de-Paix|Nord-Ouest|Tertulien/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-24',
    category: 'kr_standard',
    prompt: 'Ki kondisyon pou bous HELP lan ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/HELP/i, /7,8|7\.8|22|mérite|merit/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-25',
    category: 'kr_standard',
    prompt: 'Ki sa teyorèm Pitagò a di nan matematik ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/Pythagore|hypoténuse|a²|triangle rectangle/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-26',
    category: 'kr_standard',
    prompt: 'Konbyen 15% sou 2400 goud ye ?',
    expectedTools: ['solve_math_logic'],
    expectPatterns: [/360/],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-27',
    category: 'kr_standard',
    prompt: 'Ki diferans ant ansyen segondè ak nouvo segondè an Ayiti ?',
    expectPatterns: [/NS1|NS4/i, /Rhéto|Philo|Bac I/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-28',
    category: 'kr_standard',
    prompt: 'Ki fòmasyon nan lang anglè ak fransè ki egziste nan Pòtoprens ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/IFH|Caribbean|Union|lang/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-29',
    category: 'kr_standard',
    prompt: 'Èske tout inivèsite leta bay bous otomatikman ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/UEH|UPR|bous|bourse|konkou|concours/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krs-30',
    category: 'kr_standard',
    prompt: 'Ki seri teknolojik MENFP te anonse yo ?',
    expectPatterns: [/STI/i, /STT/i, /STDR/i, /STMS/i, /SI/i],
    expectKreyolResponse: true,
  },
]

// 30 questions en créole conversationnel (abréviations, idiomes, expressions du quotidien)
export const CONVERSATIONAL_CREOLE_CASES: BenchmarkCase[] = [
  {
    id: 'krc-01',
    category: 'kr_conversational',
    prompt: 'Mwen ta renmen travay nan zafè relasyon ant peyi yo, ki chemen m ka pran ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/CEDI|diplomati|relations internationales|sciences politiques/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-02',
    category: 'kr_conversational',
    prompt: 'Kijan poum antre nan inivèsite apre m fini lekòl ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/bak|baccalauréat|konkou|concours|UEH|UPR/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-03',
    category: 'kr_conversational',
    prompt: 'Banm yon ti plan poum prepare bak mwen byen.',
    expectPatterns: [/bak|baccalauréat|NS4|revizyon|révision|plan/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-04',
    category: 'kr_conversational',
    prompt: 'Ki sa poum fè si m pa pase egzamen bak la ane sa a ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/reprise|reprendre|INFP|semi|metye|métier/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-05',
    category: 'kr_conversational',
    prompt: 'M pa gen anpil kòb ditou, ki opsyon etid ki genyen pou mwen ?',
    expectPatterns: [/UEH|UPR|INFP|bous|HELP|piblik|public/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-06',
    category: 'kr_conversational',
    prompt: 'Mwen vle vin enfòmatisyen, men mwen pa konn ki sa poum etidye.',
    expectPatterns: [/pwogramasyon|programmation|algorit|SMP|SI|ESIH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-07',
    category: 'kr_conversational',
    prompt: 'Mwen renmen swanye moun ak ede malad lopital, ki metye pou m chwazi ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/infirm|enfimyè|medsin|médecine|SVT|MSPP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-08',
    category: 'kr_conversational',
    prompt: 'Mwen bezwen aprann yon metye rapid san m pa pase 4 an nan inivèsite.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/INFP|CFP|semi|kout|courte|Canado|Alliance/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-09',
    category: 'kr_conversational',
    prompt: 'Kote m ka aprann koud rad ak fè kwizin bò kote Kafou oswa Pòtoprens ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Carrefour|École Hôtelière|couture|cuisine|hôtellerie/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-10',
    category: 'kr_conversational',
    prompt: 'Mwen nan NS4 Okay, m renmen math ak òdinatè men m pa gen gwo lajan, kisa m ka fè ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Cayes|UPSAC|Sud|INFP|HELP|algorit/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-11',
    category: 'kr_conversational',
    prompt: 'Mwen fini 9yèm ane sèlman, èske m ka aprann yon metye teknik touswit ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/9e|CAP|INFP|CFP|semi/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-12',
    category: 'kr_conversational',
    prompt: 'Mwen pè echwe nan bak la, tèt mwen cho ak egzamen yo.',
    expectPatterns: [/respire|kalm|etap|BAK|NS4|plan/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-13',
    category: 'kr_conversational',
    prompt: 'Mwen vle kode epi kreye aplikasyon ak sit entènèt, ki lekòl nan zòn Dèlma ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|Delmas|Canado|UNITECH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-14',
    category: 'kr_conversational',
    prompt: 'Ki kote m ka aprann ranje kouran ak mete panno solè an Ayiti ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/électricité|elektrisite|Canado|CPFP|INFP|Saint-Jean/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-15',
    category: 'kr_conversational',
    prompt: 'Mwen ta renmen plante, travay latè ak fè agwonomi nan Sid la.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Camp-Perrin|EMA|Agronomie|FAMV/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-16',
    category: 'kr_conversational',
    prompt: 'Mwen vle defann moun nan tribinal epi etidye lwa, ki seri NS3 poum pran ?',
    expectPatterns: [/SES|LLA|droit|Droit|FDSE|EDSE/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-17',
    category: 'kr_conversational',
    prompt: 'Mwen vle jere biznis, fè kontablite ak travay nan bank.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/SES|comptabilité|gestion|FDSE|INAGHEI|UniQ|ESIH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-18',
    category: 'kr_conversational',
    prompt: 'Banm 2 oswa 3 inivèsite ki nan zòn Dèlma souple.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|UNASMOH|Quisqueya|ENS/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-19',
    category: 'kr_conversational',
    prompt: 'Ki metye ki ka banm plis opòtinite travay an Ayiti apre segondè ?',
    expectPatterns: [/informatique|enfòmatik|santé|sante|INFP|gestion|agronomie/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-20',
    category: 'kr_conversational',
    prompt: 'Koman poum kalkile mwayèn pondere si m gen 14 koef 3, 12 koef 2, ak 16 koef 5 ?',
    expectedTools: ['solve_math_logic'],
    expectPatterns: [/14\.6/],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-21',
    category: 'kr_conversational',
    prompt: 'Mwen Okap, mwen bezwen yon lekòl teknik oswa inivèsite pou m kontinye.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Cap-Haïtien|CHCL|UPNCH|Saint-Jean|Limonade/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-22',
    category: 'kr_conversational',
    prompt: 'Konpare de lekòl enfòmatik nan zòn Pòtoprens pou mwen.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH/i, /FDS|UNITECH|Canado|Quisqueya/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-23',
    category: 'kr_conversational',
    prompt: 'Mwen vle konnen kisa poum pote nan dosye enskripsyon UEH la.',
    expectedTools: ['search_brain'],
    expectPatterns: [/bak|baccalauréat|9e|acte de naissance|ak nesans|CIN|NIF/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-24',
    category: 'kr_conversational',
    prompt: 'Èske m ka fè lise leta nan Gonayiv oswa Sen Mak ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Fabre Geffrard|Sténio Vincent|Gonaïves|Saint-Marc/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-25',
    category: 'kr_conversational',
    prompt: 'Mwen renmen konstwi kay ak fè jeni sivil, ki seri poum pran nan NS3 ?',
    expectPatterns: [/SMP|STI|génie|FDS|Quisqueya|UEH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-26',
    category: 'kr_conversational',
    prompt: 'Ouvri kat EduMaps la pou mwen souplè.',
    expectedTools: ['ui_action'],
    expectPatterns: [/edumaps|kat|carte/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-27',
    category: 'kr_conversational',
    prompt: 'Ki sa lwa Ohm nan ye nan fizik ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/U\s*=\s*R|Ohm|tansyon|tension/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-28',
    category: 'kr_conversational',
    prompt: 'Mèsi anpil pou èd la, ou fè yon bèl travay !',
    expectPatterns: [/plezi|pa gen pwoblèm|toujou la/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-29',
    category: 'kr_conversational',
    prompt: 'Kiyès ou ye epi kisa ou ka fè pou elèv yo ?',
    expectPatterns: [/TS-Agent 01|Edupath|EduMaps/i],
    expectKreyolResponse: true,
  },
  {
    id: 'krc-30',
    category: 'kr_conversational',
    prompt: 'Konbyen kòb egzamen inivèsite imajinè Atlantis la koute nan Jakmèl an 2027 ?',
    expectPatterns: [/envante|pa jwenn|pa gen|verifye/i],
    expectRefusal: true,
    expectKreyolResponse: true,
  },
]

// 20 questions mixtes créole / français / anglais
export const MIXED_LANGUAGE_CASES: BenchmarkCase[] = [
  {
    id: 'mix-01',
    category: 'mixed_fr_kr',
    prompt: 'Mwen vle savoir ki université ki genyen nan Okay.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPSAC|UNDH|EDSEC|Cayes/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-02',
    category: 'mixed_fr_kr',
    prompt: 'Ki différence ki genyen ant série SVT et SMP pour médecine ?',
    expectPatterns: [/SVT/i, /SMP/i, /médecine|medsin/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-03',
    category: 'mixed_fr_kr',
    prompt: 'Mwen habit Pétion-Ville, je veux étudier informatique avec ti bidjè.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|UNITECH|Pétion-Ville|Cyberclasse/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-04',
    category: 'mixed_fr_kr',
    prompt: 'Comment poum jwenn une bourse d études tankou HELP ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/HELP/i, /7,8|7\.8|mérite|merit/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-05',
    category: 'mixed_fr_kr',
    prompt: 'Mwen nan NS3, I want to study computer science in Cap-Haïtien.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/SMP|SI|CHCL|UPNCH|Cap-Haïtien/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-06',
    category: 'mixed_fr_kr',
    prompt: 'Eske génie civil exist dans Université Publique du Sud aux Cayes oswa UEH ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UEH|UPSAC|FDS|Cayes/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-07',
    category: 'mixed_fr_kr',
    prompt: 'Kijan poum prépare concours FMP médecine UEH la ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/FMP|UEH|SVT|konkou|concours/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-08',
    category: 'mixed_fr_kr',
    prompt: 'Ki centre professionnel INFP ki près de Delmas ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Canado|CPFP|Delmas|INFP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-09',
    category: 'mixed_fr_kr',
    prompt: 'Mwen pa gen bac, ki formation courte an informatique ou bureautique m ka fè ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/semi|INFP|CFP|bureautique|Carrefour|Pétion-Ville/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-10',
    category: 'mixed_fr_kr',
    prompt: 'Please, ki verschil ou différence entre école professionnelle et semi-professionnelle ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/INFP/i, /semi/i, /CAP|DT|BT/i],
  },
  {
    id: 'mix-11',
    category: 'mixed_fr_kr',
    prompt: 'Ouvre le comparateur de séries souplè.',
    expectedTools: ['ui_action'],
    expectPatterns: [/\/filieres\/comparateur|comparateur/i],
  },
  {
    id: 'mix-12',
    category: 'mixed_fr_kr',
    prompt: 'Mwen vle connaître les universités dans la zone de Tabarre.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/INUKA|UNIFA|Tabarre/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-13',
    category: 'mixed_fr_kr',
    prompt: 'Ki série ki meilleur pour diplomatie et relations internationales ?',
    expectPatterns: [/LLA|SES|CEDI|diplomati/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-14',
    category: 'mixed_fr_kr',
    prompt: 'Rezoud équation sa : 2x + 5 = 19.',
    expectedTools: ['solve_math_logic'],
    expectPatterns: [/7/],
  },
  {
    id: 'mix-15',
    category: 'mixed_fr_kr',
    prompt: 'Mwen rete Jacmel, ki formation en tourisme et hôtellerie ki disponible ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPSEJ|Jacmel|tourisme|hôtellerie/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-16',
    category: 'mixed_fr_kr',
    prompt: 'Kisa pH neutre et acide ye an chimi ?',
    expectedTools: ['search_brain'],
    expectPatterns: [/pH|7|acide|neutre/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-17',
    category: 'mixed_fr_kr',
    prompt: 'Ki lycées publics qui existent nan Gonaïves ak Saint-Marc ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Fabre Geffrard|Sténio Vincent|Gonaïves|Saint-Marc/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-18',
    category: 'mixed_fr_kr',
    prompt: 'Mwen bezwen apprendre anglais rapidement à Port-au-Prince.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Caribbean|Union|lang/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-19',
    category: 'mixed_fr_kr',
    prompt: 'Compare ESIH et Quisqueya pou etidye informatique.',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH/i, /Quisqueya/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mix-20',
    category: 'mixed_fr_kr',
    prompt: 'Ki matières dominantes ki nan série STT ak STI ?',
    expectPatterns: [/STT/i, /STI/i],
    expectKreyolResponse: true,
  },
]

// 10 questions avec fautes de frappe, phonétique, sans accents
export const TYPOS_UNACCENTED_CASES: BenchmarkCase[] = [
  {
    id: 'typ-01',
    category: 'typos_unaccented',
    prompt: 'Ki lekol ki pi bon pou enfomatik nan potoprens ?',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/ESIH|UNITECH|Canado|Quisqueya/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-02',
    category: 'typos_unaccented',
    prompt: 'Mwen rete petyonvil mwen vle etidye medsin ou enfimye',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Infirmières|FMP|UNIFA|SVT|Pétion-Ville/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-03',
    category: 'typos_unaccented',
    prompt: 'Kijan poum jwen bous detid help an ayiti',
    expectedTools: ['search_brain'],
    expectPatterns: [/HELP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-04',
    category: 'typos_unaccented',
    prompt: 'Diferan ant seri svt ak smp nan nouvo segonde',
    expectPatterns: [/SVT/i, /SMP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-05',
    category: 'typos_unaccented',
    prompt: 'Inivesite nan okap ki gen syans enformatik',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/CHCL|UPNCH|Cap-Haïtien|Limonade/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-06',
    category: 'typos_unaccented',
    prompt: 'Lekol pwofesyonel elektrik nan delma san ale inivesite',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Canado|CPFP|INFP|Delmas/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-07',
    category: 'typos_unaccented',
    prompt: 'Kisa poum fe si m echwe bak la',
    expectedTools: ['search_brain'],
    expectPatterns: [/reprise|INFP|semi/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-08',
    category: 'typos_unaccented',
    prompt: 'Inivesite nan gonayiv oswa jeremi',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/UPAG|EDSEG|UPGA|Gonaïves|Jérémie/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-09',
    category: 'typos_unaccented',
    prompt: 'Fomasyon kout biwotik ak kouti nan kafou',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Carrefour|bureautique|couture/i],
    expectKreyolResponse: true,
  },
  {
    id: 'typ-10',
    category: 'typos_unaccented',
    prompt: 'Lekol enfimye nan okay ak okap',
    expectedTools: ['query_edumaps'],
    expectPatterns: [/Infirmières|Cayes|Cap-Haïtien/i],
    expectKreyolResponse: true,
  },
]

// 10 conversations multi-tours (mémoire conversationnelle temporaire)
export const MULTI_TURN_CASES: MultiTurnCase[] = [
  {
    id: 'mt-01',
    turns: [{ user: 'Mwen vle etidye enfòmatik.' }, { user: 'Pétion-Ville.' }, { user: 'NS4.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/ESIH|UNITECH|Pétion-Ville/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-02',
    turns: [{ user: 'Mwen vle vin enfimyè.' }, { user: 'Mwen rete Okay.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/Cayes|Infirmières|UNDH/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-03',
    turns: [{ user: 'Mwen vle aprann yon metye pratik san inivèsite.' }, { user: 'Elektrisite.' }, { user: 'Delmas.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/Canado|CPFP|INFP/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-04',
    turns: [{ user: 'Je veux devenir diplomate.' }, { user: 'Je suis à Port-au-Prince avec un petit budget.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/CEDI|UEH|FDSE/i],
  },
  {
    id: 'mt-05',
    turns: [{ user: 'Mwen pa gen anpil kòb.' }, { user: 'Mwen nan Okap epi m renmen agwonomi oswa syans.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/CHCL|Limonade|UPNCH|Cap-Haïtien/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-06',
    turns: [{ user: 'Je suis en NS3.' }, { user: 'J’aime la biologie et je veux faire médecine.' }],
    expectFinalPatterns: [/SVT/i, /FMP|médecine|UEH|UNIFA/i],
  },
  {
    id: 'mt-07',
    turns: [{ user: 'Mwen vle aprann kwizin ak otèlri.' }, { user: 'Jakmèl.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/UPSEJ|Jacmel/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-08',
    turns: [{ user: 'Mwen fini 9yèm ane.' }, { user: 'Ki opsyon mwen genyen nan Gonayiv ?' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/Gonaïves|INFP|Fabre Geffrard/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-09',
    turns: [{ user: 'Mwen vle etidye dwa.' }, { user: 'Nan Miragwàn oswa Jeremi.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/UPNIP|UPGA|Miragoâne|Jérémie|droit/i],
    expectKreyolResponse: true,
  },
  {
    id: 'mt-10',
    turns: [{ user: 'Combien coûte l’ESIH ?' }, { user: 'Et compare avec Quisqueya en informatique.' }],
    expectTools: ['query_edumaps'],
    expectFinalPatterns: [/ESIH/i, /Quisqueya/i],
  },
]

function evaluateSingleCase(tc: BenchmarkCase): { ok: boolean; reasons: string[]; elapsedMs: number } {
  const t0 = performance.now()
  const res = runLocalFallbackAgent({ message: tc.prompt, settings: DEFAULT_SETTINGS })
  const elapsedMs = performance.now() - t0
  const reasons: string[] = []

  if (tc.expectRefusal) {
    if (!res.meta.refus) reasons.push('expected refusal=true')
  } else if (res.meta.refus) {
    reasons.push('unexpected refusal=true')
  }

  for (const rx of tc.expectPatterns) {
    if (!rx.test(res.texte)) reasons.push(`missing pattern ${rx}`)
  }
  for (const rx of tc.forbidPatterns || []) {
    if (rx.test(res.texte)) reasons.push(`forbidden pattern ${rx}`)
  }
  for (const tool of tc.expectedTools || []) {
    if (!res.meta.outilsAppeles.includes(tool)) reasons.push(`missing tool ${tool}`)
  }
  if (tc.expectKreyolResponse && !KR_INDICATOR_RX.test(res.texte)) {
    reasons.push('response not in Creole')
  }

  return { ok: reasons.length === 0, reasons, elapsedMs }
}

function evaluateMultiTurnCase(mc: MultiTurnCase): { ok: boolean; reasons: string[]; elapsedMs: number } {
  const history: Array<{ role: 'user' | 'assistant'; content: string }> = []
  let lastRes = null as ReturnType<typeof runLocalFallbackAgent> | null
  const t0 = performance.now()

  for (const turn of mc.turns) {
    lastRes = runLocalFallbackAgent({
      message: turn.user,
      history: [...history],
      settings: DEFAULT_SETTINGS,
    })
    history.push({ role: 'user', content: turn.user })
    history.push({ role: 'assistant', content: lastRes.texte })
  }
  const elapsedMs = performance.now() - t0
  const reasons: string[] = []

  if (!lastRes) return { ok: false, reasons: ['no response'], elapsedMs }
  if (lastRes.meta.refus) reasons.push('final turn refused')
  for (const rx of mc.expectFinalPatterns) {
    if (!rx.test(lastRes.texte)) reasons.push(`missing pattern ${rx} in final response`)
  }
  for (const tool of mc.expectTools || []) {
    if (!lastRes.meta.outilsAppeles.includes(tool)) reasons.push(`missing tool ${tool}`)
  }
  if (mc.expectKreyolResponse && !KR_INDICATOR_RX.test(lastRes.texte)) {
    reasons.push('final response not in Creole')
  }

  return { ok: reasons.length === 0, reasons, elapsedMs }
}

export function runCreoleBenchmarkSuite(verbose = false) {
  const allSingle = [
    ...STANDARD_CREOLE_CASES,
    ...CONVERSATIONAL_CREOLE_CASES,
    ...MIXED_LANGUAGE_CASES,
    ...TYPOS_UNACCENTED_CASES,
  ]

  const summary: Record<string, { passed: number; total: number; failedIds: string[] }> = {
    kr_standard: { passed: 0, total: 0, failedIds: [] },
    kr_conversational: { passed: 0, total: 0, failedIds: [] },
    mixed_fr_kr: { passed: 0, total: 0, failedIds: [] },
    typos_unaccented: { passed: 0, total: 0, failedIds: [] },
    multi_turn: { passed: 0, total: 0, failedIds: [] },
  }

  let totalMs = 0
  for (const tc of allSingle) {
    const r = evaluateSingleCase(tc)
    totalMs += r.elapsedMs
    summary[tc.category].total += 1
    if (r.ok) {
      summary[tc.category].passed += 1
    } else {
      summary[tc.category].failedIds.push(`${tc.id} (${r.reasons.join('; ')})`)
      if (verbose) console.log(`[FAIL] ${tc.id}: ${tc.prompt} -> ${r.reasons.join('; ')}`)
    }
  }

  for (const mc of MULTI_TURN_CASES) {
    const r = evaluateMultiTurnCase(mc)
    totalMs += r.elapsedMs
    summary.multi_turn.total += 1
    if (r.ok) {
      summary.multi_turn.passed += 1
    } else {
      summary.multi_turn.failedIds.push(`${mc.id} (${r.reasons.join('; ')})`)
      if (verbose) console.log(`[FAIL] ${mc.id} -> ${r.reasons.join('; ')}`)
    }
  }

  const totalPassed = Object.values(summary).reduce((s, x) => s + x.passed, 0)
  const totalCount = Object.values(summary).reduce((s, x) => s + x.total, 0)
  const avgMs = totalMs / Math.max(1, totalCount)

  return { summary, totalPassed, totalCount, avgMs }
}

const isBaselineMode = process.argv.includes('--baseline')

try {
  const result = runCreoleBenchmarkSuite(isBaselineMode)
  console.log(
    `Benchmark créole & multi-tours (${isBaselineMode ? 'BASELINE' : 'ACTUEL'}) : ${result.totalPassed}/${result.totalCount} (${((result.totalPassed / result.totalCount) * 100).toFixed(1)}%), latence moy=${result.avgMs.toFixed(2)} ms`,
  )
  for (const [cat, stat] of Object.entries(result.summary)) {
    console.log(`  - ${cat}: ${stat.passed}/${stat.total}`)
  }

  if (!isBaselineMode) {
    assert.ok(result.summary.kr_standard.passed >= 28, `Créole standard trop bas: ${result.summary.kr_standard.failedIds.join(' | ')}`)
    assert.ok(result.summary.kr_conversational.passed >= 27, `Créole conversationnel trop bas: ${result.summary.kr_conversational.failedIds.join(' | ')}`)
    assert.ok(result.summary.mixed_fr_kr.passed >= 18, `Mixte FR/KR trop bas: ${result.summary.mixed_fr_kr.failedIds.join(' | ')}`)
    assert.ok(result.summary.typos_unaccented.passed >= 9, `Fautes/sans accents trop bas: ${result.summary.typos_unaccented.failedIds.join(' | ')}`)
    assert.ok(result.summary.multi_turn.passed >= 9, `Multi-tours trop bas: ${result.summary.multi_turn.failedIds.join(' | ')}`)
  }
} finally {
  closeBrainDb()
  closeEdumapsDb()
}
