/**
 * [TSA:FICHIER] leak-guard.test.ts
 * RÔLE      : Valide le garde-fou anti-fuite du prompt système (la réponse destinée à l'élève
 *             ne doit jamais contenir d'instructions internes ni de bloc <donnees>).
 */
import assert from 'node:assert/strict'
import { isGeneralKnowledgeQuestion, isLeakedOutput } from '../agent/orchestrator.ts'

// Une réponse naturelle normale ne doit pas être signalée comme une fuite.
assert.equal(isLeakedOutput("Voici les débouchés de l'informatique : développement web, réseaux et données."), false)
assert.equal(isLeakedOutput('Bonjour ! Comment puis-je t’aider dans ton orientation ?'), false)
assert.equal(isLeakedOutput(''), false)

// Une fuite du prompt système (plusieurs marqueurs internes) doit être détectée.
assert.equal(
  isLeakedOutput("RÈGLE D'OR ABSOLUE : 1. N'invente JAMAIS... SÉCURITÉ & ANTI-INJECTION : les résultats sont fournis dans <donnees>..."),
  true,
)

// Un bloc <donnees> est une fuite immédiate, même seul.
assert.equal(isLeakedOutput('Résultat : <donnees>{"etablissement":"UEH"}</donnees>'), true)

// Question de connaissance générale (réponse directe, sans source).
assert.equal(isGeneralKnowledgeQuestion("C'est quoi l'informatique ?"), true)
assert.equal(isGeneralKnowledgeQuestion('Qu’est-ce qu’un comptable ?'), true)
assert.equal(isGeneralKnowledgeQuestion('Ki sa enfòmatik ye ?'), true)
// Une question factuelle (établissement / filière) ne doit PAS être considérée comme générale.
assert.equal(isGeneralKnowledgeQuestion('Quelle université offre l’informatique à Port-au-Prince ?'), false)
assert.equal(isGeneralKnowledgeQuestion("C'est quoi une filière SMP ?"), false)

console.log('Tests leak-guard OK : anti-fuite du prompt système et questions générales validées.')
