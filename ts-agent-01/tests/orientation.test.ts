/**
 * [TSA:FICHIER] orientation.test.ts
 * RÔLE      : Valide le moteur central de personnalisation d'Explorer (domaines
 *             prioritaires/secondaires, complémentaires, requête de recherche).
 */
import assert from 'node:assert/strict'
import { buildOrientation, COMPLEMENTARY_DOMAINS, INTEREST_TO_DOMAIN } from '../../src/lib/orientation.ts'

const DOMAINS = [
  { id: 'sante', label: 'Sciences médicales', description: '', specializations: ['Médecine'], keywords: ['medecine'] },
  { id: 'informatique', label: 'Informatique', description: '', specializations: ['Développement'], keywords: ['informatique'] },
  { id: 'gestion', label: 'Gestion', description: '', specializations: ['Finance'], keywords: ['gestion'] },
  { id: 'langues', label: 'Langues', description: '', specializations: ['Traduction'], keywords: ['langue'] },
]

// 1. Profil « sciences de la santé » → domaine prioritaire = sante.
{
  const o = buildOrientation({ interests: ['Sciences et santé'], goals: ['Continuer à l’université'] }, DOMAINS)
  assert.equal(o.mainDomain?.id, 'sante', 'le domaine santé doit être prioritaire')
  assert.deepEqual(o.domainIds, ['sante'])
  assert.ok(o.priorityDomains.some((d) => d.id === 'sante'))
  assert.ok(o.secondaryDomains.some((d) => d.id === 'informatique'), 'l’informatique est secondaire pour un profil santé')
  assert.ok(o.complementary.length > 0, 'des domaines complémentaires sont fournis')
}

// 2. Profil « informatique » → domaine prioritaire = informatique, complémentaires adaptés.
{
  const o = buildOrientation({ interests: ['Informatique et technologie'], goals: [] }, DOMAINS)
  assert.equal(o.mainDomain?.id, 'informatique')
  assert.ok(COMPLEMENTARY_DOMAINS.informatique.some((c) => c.label === 'Anglais technique'))
}

// 3. Changement santé → informatique : l'ancien domaine prioritaire disparaît.
{
  const sante = buildOrientation({ interests: ['Sciences et santé'] }, DOMAINS)
  const info = buildOrientation({ interests: ['Informatique et technologie'] }, DOMAINS)
  assert.notEqual(sante.mainDomain?.id, info.mainDomain?.id)
  assert.ok(!info.priorityDomains.some((d) => d.id === 'sante'), 'aucune ancienne priorité ne doit rester')
}

// 4. Requête de recherche adaptée au domaine prioritaire.
{
  const o = buildOrientation({ interests: ['Sciences et santé'], situation: 'fini_secondaire' }, DOMAINS)
  assert.ok(/biologie humaine|anatomie|physiologie/i.test(o.searchQuery), 'requête médicale attendue')
}

// 5. Profil sans intérêt → aucun domaine prioritaire, pas de complémentaire.
{
  const o = buildOrientation({ interests: [], goals: [] }, DOMAINS)
  assert.equal(o.mainDomain, null)
  assert.equal(o.priorityDomains.length, 0)
  assert.equal(o.complementary.length, 0)
  assert.equal(o.secondaryDomains.length, DOMAINS.length)
}

// 6. Correspondance intérêt → domaine complète (8 intérêts).
assert.equal(INTEREST_TO_DOMAIN['Agriculture et environnement'], 'agriculture')
assert.equal(INTEREST_TO_DOMAIN['Bâtiment et travaux'], 'genie')
assert.equal(INTEREST_TO_DOMAIN['Enseignement et social'], 'social')

console.log('Tests orientation OK : moteur central de personnalisation validé.')
