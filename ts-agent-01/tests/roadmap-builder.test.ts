/**
 * [TSA:FICHIER] roadmap-builder.test.ts
 * RÔLE      : Valide le moteur déterministe de parcours d'études (roadmapBuilder).
 *             Fiabilité : aucun diplôme/établissement inventé, sources vérifiées.
 */
import assert from 'node:assert/strict'
import { buildStudyPath, matchEstablishmentsForDomain } from '../../src/lib/roadmapBuilder.ts'
import { validateAgentAction } from '../../ts-agent-01/actions/actionSchema.ts'

const DOMAINS = [
  { id: 'sante', label: 'Sciences médicales', description: '', specializations: ['Médecine'], keywords: ['medecine', 'sante'] },
  { id: 'informatique', label: 'Informatique', description: '', specializations: ['Développement'], keywords: ['informatique', 'logiciel'] },
  { id: 'gestion', label: 'Gestion', description: '', specializations: ['Finance'], keywords: ['gestion', 'finance'] },
]

const ESTABLISHMENTS = [
  { id: 'fmp', name: 'Faculté de Médecine et de Pharmacie', commune: 'Port-au-Prince', department: 'Ouest', category: 'universites', programs: ['Médecine', 'Pharmacie'], summary: 'Formation médicale.' },
  { id: 'esih', name: 'ESIH', commune: 'Port-au-Prince', department: 'Ouest', category: 'universites', programs: ['Informatique', 'Génie logiciel'], summary: 'École d’informatique.' },
  { id: 'x', name: 'École de langues X', commune: 'Cap-Haïtien', department: 'Nord', category: 'langues', programs: ['Anglais', 'Espagnol'], summary: 'Langues.' },
]

// 1. Parcours santé depuis le secondaire → 5 étapes, première « en cours », objectif final.
{
  const p = buildStudyPath(
    { situation: 'ns4', interests: ['Sciences et santé'], goals: ['Continuer à l’université'] },
    { id: 'medecin', title: 'Médecin', domainId: 'sante', skills: ['Diagnostic', 'Soins'] },
    DOMAINS,
    ESTABLISHMENTS,
  )
  assert.equal(p.status, 'proposed')
  assert.equal(p.objective, 'Médecin')
  assert.equal(p.steps.length, 5, 'un parcours complet comporte 5 étapes')
  assert.equal(p.steps[0].status, 'in_progress', 'la première étape est en cours')
  assert.equal(p.steps[4].kind, 'objectif', 'la dernière étape est l’objectif final')
  assert.ok(p.steps[4].skills.some((s) => s === 'Diagnostic'), 'les compétences métier enrichissent l’objectif final')
  assert.ok(/biologie humaine|anatomie|physiologie/i.test(p.resourcesQuery), 'requête de ressources adaptée au domaine')
}

// 2. Établissements : seul l'établissement santé est proposé (aucun établissement inventé).
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: ['Sciences et santé'] }, { id: 'medecin', title: 'Médecin', domainId: 'sante' }, DOMAINS, ESTABLISHMENTS)
  assert.equal(p.establishments.length, 1, 'un seul établissement correspond au domaine santé')
  assert.equal(p.establishments[0].name, 'Faculté de Médecine et de Pharmacie')
  assert.ok(!p.establishments.some((e) => e.name === 'ESIH'), 'un établissement informatique ne doit pas apparaître pour un parcours santé')
}

// 3. Chaque étape cite sa source (general vs verified) et une raison (explicabilité).
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: ['Informatique et technologie'] }, null, DOMAINS, ESTABLISHMENTS)
  for (const s of p.steps) {
    assert.ok(['general', 'verified'].includes(s.source), 'source d’étape valide')
    assert.ok(s.reason.length > 0, 'chaque étape est expliquée')
    assert.ok(['todo', 'in_progress', 'done', 'review'].includes(s.status), 'statut d’étape valide')
  }
  assert.ok(p.steps.some((s) => s.source === 'verified'), 'au moins une étape est reliée à des formations vérifiées')
}

// 4. Déterminisme : deux appels identiques produisent des étapes identiques.
{
  const a = buildStudyPath({ situation: 'universite', interests: ['Commerce et gestion'] }, { id: 'comptable', title: 'Comptable', domainId: 'gestion' }, DOMAINS, ESTABLISHMENTS)
  const b = buildStudyPath({ situation: 'universite', interests: ['Commerce et gestion'] }, { id: 'comptable', title: 'Comptable', domainId: 'gestion' }, DOMAINS, ESTABLISHMENTS)
  assert.deepEqual(a.steps.map((s) => s.id), b.steps.map((s) => s.id))
  assert.deepEqual(a.steps.map((s) => s.title), b.steps.map((s) => s.title))
}

// 5. Sans domaine ni carrière → aucun établissement, parcours générique quand même.
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: [] }, null, DOMAINS, ESTABLISHMENTS)
  assert.equal(p.establishments.length, 0)
  assert.ok(p.steps.length > 0, 'un parcours générique est produit')
}

// 6. matchEstablishmentsForDomain : limite et programmes correspondants.
{
  const res = matchEstablishmentsForDomain(ESTABLISHMENTS, DOMAINS[1], 5)
  assert.equal(res.length, 1)
  assert.ok(res[0].matchedPrograms.includes('Informatique'))
}

// 7. L'action roadmap.preview est validée par le schéma (déclenchement depuis le chat).
{
  const ok = validateAgentAction({ type: 'roadmap.preview', payload: { objective: 'ingénieur biomédical' } })
  assert.equal(ok.ok, true, 'roadmap.preview doit être une action autorisée')
  const bad = validateAgentAction({ type: 'roadmap.preview', payload: { objective: 'x' } })
  assert.equal(bad.ok, false, 'un objectif trop court est rejeté')
}

console.log('Tests roadmap-builder OK : parcours déterministe, sources vérifiées, aucun établissement inventé.')
