/**
 * [TSA:FICHIER] profile-personalization.test.ts
 * RÔLE      : Valide la transmission du prénom au conseiller et la personnalisation
 *             du prompt système, ainsi que la neutralisation du nom complet.
 */
import assert from 'node:assert/strict'
import { buildSystemPrompt } from '../agent/prompt.ts'
import { sanitizeProfile } from '../api/agent.ts'

// 1. Le prénom est conservé, le nom complet est réduit au premier mot.
{
  const p = sanitizeProfile({
    firstName: 'Samuel Jean',
    situation: 'fini_secondaire',
    level: 'bachelier',
    interests: ['Informatique'],
    goals: ['Continuer à l’université'],
    constraints: [],
  })
  assert.ok(p, 'profil non nul attendu')
  assert.equal(p?.firstName, 'Samuel')
  assert.equal(p?.situation, 'fini_secondaire')
}

// 2. Aucun prénom → champ vide (jamais un prénom inventé).
{
  const p = sanitizeProfile({ situation: 'ns4', level: 'ns4' })
  assert.ok(p, 'profil non nul attendu')
  assert.equal(p?.firstName, '')
}

// 3. Un profil vide/nul est neutralisé.
assert.equal(sanitizeProfile(null), null)
assert.equal(sanitizeProfile({}), null)

// 4. Le prénom apparaît dans le prompt système (transmission au conseiller).
{
  const prompt = buildSystemPrompt(undefined, {
    firstName: 'Samuel',
    situation: 'fini_secondaire',
    level: 'bachelier',
  })
  assert.ok(prompt.includes('prénom=Samuel'), 'le prénom doit être transmis au modèle')
  assert.ok(prompt.includes("PRÉNOM DE L'ÉLÈVE & PERSONNALISATION"), 'la consigne de personnalisation doit être présente')
}

// 5. Sans prénom, le prompt reste neutre (aucun prénom inventé).
{
  const prompt = buildSystemPrompt(undefined, { situation: 'ns4' })
  assert.ok(prompt.includes('prénom=non précisé'), 'sans prénom, le profil doit rester neutre')
  assert.ok(!prompt.includes('prénom=Samuel'), 'aucun prénom ne doit être inventé')
}

console.log('Tests profile-personalization OK : transmission du prénom et neutralisation validées.')
