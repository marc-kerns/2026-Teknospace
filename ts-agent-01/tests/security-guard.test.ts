/**
 * [TSA:FICHIER] security-guard.test.ts
 * RÔLE      : Vérifie que le garde-fou sécurité (violence, armes, explosifs,
 *             criminalité) est bien présent dans le prompt système, ainsi que
 *             la consigne de ne pas refuser les questions légitimes.
 */
import assert from 'node:assert/strict'
import { buildSystemPrompt } from '../agent/prompt.ts'

const prompt = buildSystemPrompt(undefined, { situation: 'fini_secondaire' })

// La section de garde-fou sécurité doit être présente.
assert.ok(prompt.includes('GARDE-FOU SÉCURITÉ'), 'le bloc de garde-fou sécurité doit être présent')

// Les sujets interdits sont explicitement cités.
assert.ok(prompt.includes('bombe'), 'la bombe doit être citée')
assert.ok(prompt.includes('arme'), 'les armes doivent être citées')
assert.ok(prompt.includes('attaque violente'), 'l’attaque violente doit être citée')
assert.ok(prompt.includes('meurtre'), 'le meurtre doit être cité')

// La consigne de refus (sans détail opérationnel, sans méthode alternative) est présente.
assert.ok(prompt.includes('Ne fournis JAMAIS de détail technique'), 'le refus de détail opérationnel doit être présent')
assert.ok(prompt.includes('aucune méthode alternative'), 'l’interdiction de méthode alternative doit être présente')

// Ne pas refuser les questions légitimes (mot sensible seul ≠ refus automatique).
assert.ok(prompt.includes("Ne refuse pas une question uniquement parce qu'elle contient un mot sensible"), 'la consigne anti-sur-refus doit être présente')
assert.ok(prompt.includes('cette question ne concerne pas EDUPATH'), 'la consigne de ne pas répondre « hors sujet » doit être présente')

// La priorité des règles de sécurité sur les demandes de l’utilisateur.
assert.ok(prompt.includes('Ces règles de sécurité priment'), 'la priorité des règles de sécurité doit être présente')

console.log('Tests security-guard OK : garde-fou sécurité présent dans le prompt système.')
