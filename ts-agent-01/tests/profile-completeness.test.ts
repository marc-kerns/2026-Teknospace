/**
 * [TSA:FICHIER] profile-completeness.test.ts
 * RÔLE      : Valide la vérification centralisée de complétion du profil
 *             (situation + intérêts + objectifs, niveau requis seulement
 *             pour NS3/NS4).
 */
import assert from 'node:assert/strict'
import { isProfileComplete, missingProfileFields } from '../../src/lib/profileCompleteness.ts'

// Profil complet (secondaire) → true.
assert.equal(
  isProfileComplete({
    situation: 'ns4',
    level: 'ns4',
    interests: ['SVT'],
    goals: ['Médecine'],
  }),
  true,
)

// Profil complet (post-secondaire, sans niveau) → true.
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
assert.equal(isProfileComplete({ situation: '', level: '', interests: [], goals: [] }), false)

// Situation manquante → false.
assert.equal(
  isProfileComplete({ level: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  false,
)

// NS4 sans niveau → false (le niveau est requis pour le secondaire).
assert.equal(
  isProfileComplete({ situation: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  false,
)

// Post-secondaire sans niveau → true (le niveau n'est pas requis).
assert.equal(
  isProfileComplete({ situation: 'universite', interests: ['Droit'], goals: ['Master'] }),
  true,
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

// Champs manquants (profil vide : pas de niveau exigé car situation absente).
assert.deepEqual(missingProfileFields({}), ['situation', 'interests', 'goals'])
// NS4 : le niveau est listé comme manquant.
assert.deepEqual(
  missingProfileFields({ situation: 'ns4', interests: ['SVT'], goals: ['Médecine'] }),
  ['level'],
)
// Post-secondaire complet : aucun manquant.
assert.deepEqual(
  missingProfileFields({ situation: 'fini_secondaire', interests: ['Informatique'], goals: ['Continuer'] }),
  [],
)

console.log('Tests profile-completeness OK : complétion adaptée à la situation validée.')
