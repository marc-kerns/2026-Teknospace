/**
 * [TSA:FICHIER] profile-completeness.test.ts
 * RÔLE      : Valide la vérification centralisée de complétion du profil
 *             (situation + niveau + intérêts + objectifs).
 */
import assert from 'node:assert/strict'
import { isProfileComplete, missingProfileFields } from '../../src/lib/profileCompleteness.ts'

// Profil complet → true.
assert.equal(
  isProfileComplete({
    situation: 'fini_secondaire',
    level: 'bachelier',
    interests: ['Informatique et technologie'],
    goals: ['Continuer à l’université'],
  }),
  true,
)

// Profil vide / null → false.
assert.equal(isProfileComplete(null), false)
assert.equal(isProfileComplete({}), false)

// Le prénom seul ne suffit pas.
assert.equal(isProfileComplete({ situation: '', level: '', interests: [], goals: [] }), false)

// Situation manquante → false.
assert.equal(
  isProfileComplete({ level: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  false,
)

// Niveau manquant → false.
assert.equal(
  isProfileComplete({ situation: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  false,
)

// Intérêts vides → false.
assert.equal(
  isProfileComplete({ situation: 'ns4', level: 'ns4', interests: [], goals: ['Médecine'] }),
  false,
)

// Objectifs vides → false.
assert.equal(
  isProfileComplete({ situation: 'ns4', level: 'ns4', interests: ['SVT'], goals: [] }),
  false,
)

// Champs manquants listés correctement.
assert.deepEqual(missingProfileFields({}), ['situation', 'level', 'interests', 'goals'])
assert.deepEqual(
  missingProfileFields({ situation: 'ns4', level: 'ns4', interests: ['SVT'], goals: [] }),
  ['goals'],
)
assert.deepEqual(
  missingProfileFields({ situation: 'ns4', level: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  [],
)

console.log('Tests profile-completeness OK : vérification de complétion validée.')
