/**
 * [TSA:FICHIER] orientation-smart.test.ts
 * RÔLE      : Vérifie que le conseiller d'orientation enrichi (langues, contenus,
 *             débouchés/marché, proximité, feuille de route) est présent dans le
 *             prompt système, et que l'action roadmap.add est validée correctement.
 */
import assert from 'node:assert/strict'
import { buildSystemPrompt } from '../agent/prompt.ts'
import { validateAgentAction } from '../actions/actionSchema.ts'

const prompt = buildSystemPrompt(undefined, { situation: 'fini_secondaire' })

// Blocs d'orientation enrichie présents.
assert.ok(prompt.includes('ORIENTATION LINGUISTIQUE'), 'le bloc langues doit être présent')
assert.ok(prompt.includes('RESSOURCES & CONTENUS ÉDUCATIFS'), 'le bloc contenus doit être présent')
assert.ok(prompt.includes('DÉBOUCHÉS & MARCHÉ DU TRAVAIL'), 'le bloc débouchés doit être présent')
assert.ok(prompt.includes('PROXIMITÉ GÉOGRAPHIQUE'), 'le bloc proximité doit être présent')
assert.ok(prompt.includes('ÉTUDES COMPLÉMENTAIRES'), 'le bloc études complémentaires doit être présent')
assert.ok(prompt.includes('FEUILLE DE ROUTE'), 'le bloc feuille de route doit être présent')
assert.ok(prompt.includes('roadmap.add'), 'l’action roadmap.add doit être mentionnée')

// Anti-invention renforcée sur les statistiques.
assert.ok(prompt.includes("N'invente JAMAIS de taux d'embauche"), 'l’interdiction des stats inventées doit être présente')

// Validation de l'action roadmap.add.
assert.equal(validateAgentAction({ type: 'roadmap.add', payload: { step: 'Créer un compte sur Khan Academy' } }).ok, true)
assert.equal(validateAgentAction({ type: 'roadmap.add', payload: { objective: 'Devenir développeur' } }).ok, true)
assert.equal(validateAgentAction({ type: 'roadmap.add', payload: {} }).ok, true)
assert.equal(validateAgentAction({ type: 'roadmap.add', payload: { step: 123 } }).ok, false)
assert.equal(validateAgentAction({ type: 'roadmap.nope', payload: {} }).ok, false)

console.log('Tests orientation-smart OK : conseiller enrichi et action roadmap.add validés.')
