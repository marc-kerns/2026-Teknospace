/**
 * [TSA:FICHIER] roadmap-builder.test.ts
 * RÔLE      : Valide le moteur de planification académique (roadmapBuilder).
 *             Fiabilité : aucun diplôme/établissement inventé, sources vérifiées,
 *             parcours génériques par domaine, perspectives internationales.
 */
import assert from 'node:assert/strict'
import { buildStudyPath, completedStageCount, matchEstablishmentsForDomain } from '../../src/lib/roadmapBuilder.ts'
import { validateAgentAction } from '../../ts-agent-01/actions/actionSchema.ts'

const DOMAINS = [
  { id: 'sante', label: 'Sciences médicales', description: '', specializations: ['Médecine'], keywords: ['medecine', 'sante'] },
  { id: 'informatique', label: 'Informatique', description: '', specializations: ['Développement'], keywords: ['informatique', 'logiciel'] },
  { id: 'gestion', label: 'Gestion', description: '', specializations: ['Finance'], keywords: ['gestion', 'finance'] },
  { id: 'genie', label: 'Génie', description: '', specializations: ['Génie civil'], keywords: ['genie', 'batiment'] },
]

const ESTABLISHMENTS = [
  { id: 'fmp', name: 'Faculté de Médecine et de Pharmacie', commune: 'Port-au-Prince', department: 'Ouest', category: 'universites', programs: ['Médecine', 'Pharmacie'], summary: 'Formation médicale.' },
  { id: 'esih', name: 'ESIH', commune: 'Port-au-Prince', department: 'Ouest', category: 'universites', programs: ['Informatique', 'Génie logiciel'], summary: 'École d’informatique.' },
  { id: 'x', name: 'École de langues X', commune: 'Cap-Haïtien', department: 'Nord', category: 'langues', programs: ['Anglais', 'Espagnol'], summary: 'Langues.' },
]

// --- Scénario A : NS3 → médecin (parcours santé, départ secondaire). ---
{
  const p = buildStudyPath(
    { situation: 'ns3', interests: ['Sciences et santé'], goals: ['Continuer à l’université'] },
    { id: 'medecin', title: 'Médecin', domainId: 'sante', skills: ['Diagnostic', 'Soins'] },
    DOMAINS,
    ESTABLISHMENTS,
  )
  assert.equal(p.status, 'proposed')
  assert.equal(p.objective, 'Médecin')
  assert.equal(p.domainId, 'sante')
  assert.ok(p.steps.length >= 6, 'un parcours médecine comporte plusieurs grandes étapes')
  assert.equal(p.steps[0].status, 'in_progress', 'la première étape est en cours')
  assert.ok(p.steps[0].title.includes('secondaires'), 'la première étape concerne le secondaire')
  assert.ok(p.steps[0].level && p.steps[0].duration, 'chaque étape précise niveau et durée')
  assert.ok(p.steps.some((s) => s.title.includes('médecine')), 'le parcours mentionne la médecine')
  assert.ok(/biologie humaine|anatomie|physiologie/i.test(p.resourcesQuery), 'requête de ressources médicale')
  assert.ok(p.targetLevel.length > 0, 'le niveau visé est indiqué')
  assert.ok(p.international.length > 0, 'des perspectives internationales sont fournies')
}

// --- Scénario B : NS4 → médecin (même point de départ que NS3). ---
{
  const a = buildStudyPath({ situation: 'ns3', interests: ['Sciences et santé'] }, { id: 'medecin', title: 'Médecin', domainId: 'sante' }, DOMAINS, ESTABLISHMENTS)
  const b = buildStudyPath({ situation: 'ns4', interests: ['Sciences et santé'] }, { id: 'medecin', title: 'Médecin', domainId: 'sante' }, DOMAINS, ESTABLISHMENTS)
  assert.equal(a.steps[0].status, b.steps[0].status, 'NS3 et NS4 démarrent au même point')
}

// --- Scénario C : secondaire terminé → médecine en Haïti. ---
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: ['Sciences et santé'] }, { id: 'medecin', title: 'Médecin', domainId: 'sante' }, DOMAINS, ESTABLISHMENTS)
  assert.equal(p.steps[0].status, 'done', 'le secondaire est déjà terminé')
  assert.equal(p.steps[1].status, 'in_progress', 'l’étape suivante (admission) est en cours')
  assert.equal(p.establishments.length, 1, 'un établissement santé correspond')
  assert.equal(p.establishments[0].name, 'Faculté de Médecine et de Pharmacie')
  assert.ok(!p.establishments.some((e) => e.name === 'ESIH'), 'pas d’établissement informatique pour un parcours santé')
}

// --- Scénario D : médecine en France (perspective internationale identifiée). ---
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: ['Sciences et santé'] }, { id: 'medecin', title: 'Médecin', domainId: 'sante' }, DOMAINS, ESTABLISHMENTS)
  const france = p.international.find((o) => o.country === 'France')
  assert.ok(france, 'la France est une destination identifiée')
  assert.ok(france.access && france.admission && france.language, 'accès, admission et langue renseignés')
  assert.ok(p.international.some((o) => /reconnaissance|exercice/i.test(o.recognition + o.note)), 'reconnaissance / exercice distingués')
}

// --- Scénario E : déjà à l'université → parcours reprend après l'entrée. ---
{
  const p = buildStudyPath({ situation: 'universite', interests: ['Informatique et technologie'] }, null, DOMAINS, ESTABLISHMENTS)
  assert.equal(p.steps[0].status, 'done')
  assert.equal(p.steps[1].status, 'done')
  assert.equal(p.steps[2].status, 'in_progress', 'l’étudiant reprend en cours de formation')
}

// --- Générique : des domaines différents produisent des étapes différentes. ---
{
  const sante = buildStudyPath({ situation: 'fini_secondaire', interests: ['Sciences et santé'] }, null, DOMAINS, ESTABLISHMENTS)
  const info = buildStudyPath({ situation: 'fini_secondaire', interests: ['Informatique et technologie'] }, null, DOMAINS, ESTABLISHMENTS)
  const genie = buildStudyPath({ situation: 'fini_secondaire', interests: ['Bâtiment et travaux'] }, { id: 'gc', title: 'Ingénieur génie civil', domainId: 'genie' }, DOMAINS, ESTABLISHMENTS)
  assert.notDeepEqual(sante.steps.map((s) => s.title), info.steps.map((s) => s.title), 'santé ≠ informatique')
  assert.notDeepEqual(sante.steps.map((s) => s.title), genie.steps.map((s) => s.title), 'santé ≠ génie')
  assert.ok(genie.steps.some((s) => /génie|ingénieur/i.test(s.title + s.level)), 'le parcours génie mentionne le génie')
}

// --- Fiabilité : sources valides, aucune durée officielle inventée. ---
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: ['Informatique et technologie'] }, null, DOMAINS, ESTABLISHMENTS)
  for (const s of p.steps) {
    assert.ok(['general', 'verified'].includes(s.source), 'source valide')
    assert.ok(s.reason.length > 0, 'chaque étape est expliquée')
    assert.ok(['todo', 'in_progress', 'done', 'review'].includes(s.status), 'statut valide')
  }
  assert.ok(p.steps.some((s) => s.source === 'verified'), 'au moins une étape reliée à des formations vérifiées')
  assert.ok(p.disclaimer.includes('indicatives'), 'les durées sont présentées comme indicatives')
}

// --- Déterminisme. ---
{
  const a = buildStudyPath({ situation: 'universite', interests: ['Commerce et gestion'] }, { id: 'comptable', title: 'Comptable', domainId: 'gestion' }, DOMAINS, ESTABLISHMENTS)
  const b = buildStudyPath({ situation: 'universite', interests: ['Commerce et gestion'] }, { id: 'comptable', title: 'Comptable', domainId: 'gestion' }, DOMAINS, ESTABLISHMENTS)
  assert.deepEqual(a.steps.map((s) => s.title), b.steps.map((s) => s.title))
}

// --- Sans domaine ni carrière → parcours générique, aucun établissement. ---
{
  const p = buildStudyPath({ situation: 'fini_secondaire', interests: [] }, null, DOMAINS, ESTABLISHMENTS)
  assert.equal(p.establishments.length, 0)
  assert.ok(p.steps.length > 0, 'un parcours générique est produit')
}

// --- completedStageCount. ---
assert.equal(completedStageCount('ns3', 7), 0)
assert.equal(completedStageCount('fini_secondaire', 7), 1)
assert.equal(completedStageCount('universite', 7), 2)
assert.equal(completedStageCount('diplome', 7), 5)

// --- matchEstablishmentsForDomain. ---
{
  const res = matchEstablishmentsForDomain(ESTABLISHMENTS, DOMAINS[1], 5)
  assert.equal(res.length, 1)
  assert.ok(res[0].matchedPrograms.includes('Informatique'))
}

// --- L'action roadmap.preview est validée par le schéma. ---
{
  assert.equal(validateAgentAction({ type: 'roadmap.preview', payload: { objective: 'ingénieur biomédical' } }).ok, true)
  assert.equal(validateAgentAction({ type: 'roadmap.preview', payload: { objective: 'x' } }).ok, false)
}

console.log('Tests roadmap-builder OK : parcours génériques par domaine, sources vérifiées, international, aucun établissement inventé.')
