/**
 * [TSA:FICHIER] profile-completeness.test.ts
 * RÔLE      : Valide la vérification centralisée de complétion du profil
 *             (situation + intérêts + objectifs ; le « niveau » n'est plus
 *             exigé car il faisait double emploi avec la situation).
 */
import assert from 'node:assert/strict'
import { isProfileComplete, missingProfileFields } from '../../src/lib/profileCompleteness.ts'

// Profil complet (secondaire) → true.
assert.equal(
  isProfileComplete({ situation: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  true,
)

// Profil complet (post-secondaire) → true.
assert.equal(
  isProfileComplete({
    situation: 'fini_secondaire',
    interests: ['Informatique et technologie'],
    goals: ['Continuer à l’université'],
  }),
  true,
)

// Profil vide / null → false.
assert.equal(isProfileComplete(null), false)
assert.equal(isProfileComplete({}), false)

// Le prénom seul ne suffit pas.
assert.equal(isProfileComplete({ situation: '', interests: [], goals: [] }), false)

// Situation manquante → false.
assert.equal(
  isProfileComplete({ interests: ['SVT'], goals: ['Médecine'] }),
  false,
)

// Intérêts vides → false.
assert.equal(
  isProfileComplete({ situation: 'ns4', interests: [], goals: ['Médecine'] }),
  false,
)

// Objectifs vides → false.
assert.equal(
  isProfileComplete({ situation: 'ns4', interests: ['SVT'], goals: [] }),
  false,
)

// Champs manquants (profil vide).
assert.deepEqual(missingProfileFields({}), ['situation', 'interests', 'goals'])
// NS4 complet : aucun manquant (le niveau n'est plus exigé).
assert.deepEqual(
  missingProfileFields({ situation: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  [],
)
// Post-secondaire complet : aucun manquant.
assert.deepEqual(
  missingProfileFields({ situation: 'fini_secondaire', interests: ['Informatique'], goals: ['Continuer'] }),
  [],
)

console.log('Tests profile-completeness OK : complétion (situation + intérêts + objectifs) validée.')
