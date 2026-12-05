/**
 * [TSA:FICHIER] knowledgeGraph.ts
 * RÔLE      : Graphe de connaissances léger reliant niveaux scolaires haïtiens, séries NS3–NS4, matières, diplômes, débouchés, bourses et départements.
 * MODIFIER SI : « je veux enrichir les relations du système éducatif haïtien ou les termes d'expansion sémantique TS-o1 » → éditer KG_NODES ci-dessous.
 * DÉPEND DE : ../language/creoleNlu.ts
 */
import type { NormalizedCreoleResult } from '../language/creoleNlu.ts'

export interface KnowledgeGraphNode {
  id: string
  kind: 'niveau' | 'serie' | 'domaine' | 'programme' | 'territoire'
  label: string
  triggers: RegExp
  relatedSeries: string[]
  relatedDiplomas: string[]
  relatedInstitutions: string[]
  ftsTerms: string[]
}

export interface KnowledgeGraphExpansion {
  matchedNodes: Array<{ id: string; kind: KnowledgeGraphNode['kind']; label: string }>
  recommendedSeries: string[]
  relatedDiplomas: string[]
  relatedInstitutions: string[]
  ftsExpansionTerms: string[]
}

const KG_NODES: KnowledgeGraphNode[] = [
  {
    id: 'domaine:diplomatie',
    kind: 'domaine',
    label: 'Diplomatie & Relations internationales',
    triggers: /\b(diplomat|diplomatie|diplomasi|relations?\s+internationales?|relasyon\s+ant\s+peyi|zafe\s+ant\s+peyi|sciences?\s+politiques?)\b/i,
    relatedSeries: ['LLA', 'SES'],
    relatedDiplomas: ['Baccalauréat', 'Licence'],
    relatedInstitutions: ['CEDI', 'FDSE-UEH', 'INAGHEI'],
    ftsTerms: ['relations', 'internationales', 'politiques', 'cedi', 'lla', 'ses'],
  },
  {
    id: 'domaine:informatique',
    kind: 'domaine',
    label: 'Informatique & Systèmes numériques',
    triggers: /\b(informatique|enfomatik|enformatik|programmation|pwogramasyon|developpeur|kode|kod|ordinateur|odinate|bureautique|biwotik|algorit|cyberclasse)\b/i,
    relatedSeries: ['SMP', 'SI', 'STT'],
    relatedDiplomas: ['CAP', 'DT', 'Licence', 'Ingéniorat'],
    relatedInstitutions: ['ESIH', 'UNITECH', 'UniQ', 'FDS-UEH', 'CHCL', 'Canado-Technique', 'Cyberclasse'],
    ftsTerms: ['informatique', 'programmation', 'algorithmique', 'esih', 'smp', 'si'],
  },
  {
    id: 'domaine:sante',
    kind: 'domaine',
    label: 'Médecine & Sciences infirmières',
    triggers: /\b(medecine|medsin|medecin|dokte|infirm|enfirm|enfimy|sante|swanye\s+moun|malad|lopital|pharmacie|famasi|stms)\b/i,
    relatedSeries: ['SVT', 'STMS'],
    relatedDiplomas: ['Baccalauréat', 'Licence en sciences infirmières', 'Doctorat en médecine'],
    relatedInstitutions: ['FMP-UEH', 'Écoles Nationales d’Infirmières (MSPP/UEH)', 'UNIFA', 'UNDH', 'UNEPH'],
    ftsTerms: ['médecine', 'infirmières', 'santé', 'svt', 'fmp', 'stms'],
  },
  {
    id: 'domaine:genie',
    kind: 'domaine',
    label: 'Génie civil, Architecture & Technique industrielle',
    triggers: /\b(genie\s+civil|jeni\s+sivil|ingenieur|enjenye|architecture|konstwi\s+kay|batiman|electricite|elektrisite|elektrik|kouran|panno\s+sole|mecanique|mekanik|plonbri|plomberie|sti)\b/i,
    relatedSeries: ['SMP', 'STI'],
    relatedDiplomas: ['CAP', 'DT', 'BT', 'Licence', 'Ingéniorat'],
    relatedInstitutions: ['FDS-UEH', 'UniQ', 'UNITECH', 'Canado-Technique', 'CPFP-INFP', 'Saint-Jean Bosco'],
    ftsTerms: ['génie', 'ingénieur', 'électricité', 'smp', 'sti', 'infp'],
  },
  {
    id: 'domaine:droit_gestion',
    kind: 'domaine',
    label: 'Droit, Gestion, Économie & Comptabilité',
    triggers: /\b(droit|lwa|avoka|avocat|tribinal|gestion|jesyon|comptabilite|kontablite|kontab|economie|ekonomi|biznis|bank|commerce|stt|ses)\b/i,
    relatedSeries: ['SES', 'LLA', 'STT'],
    relatedDiplomas: ['Licence', 'Master'],
    relatedInstitutions: ['FDSE-UEH', 'EDSEC/EDSEG/EDSEJ', 'INAGHEI', 'UniQ', 'ESIH'],
    ftsTerms: ['droit', 'gestion', 'comptabilité', 'économie', 'ses', 'lla', 'fdse'],
  },
  {
    id: 'domaine:agronomie',
    kind: 'domaine',
    label: 'Agronomie & Développement rural',
    triggers: /\b(agronomie|agwonomi|agriculture|agrikilti|plante|travay\s+late|agroforesterie|stdr)\b/i,
    relatedSeries: ['SVT', 'STDR'],
    relatedDiplomas: ['CAP', 'DT', 'Ingénieur agronome'],
    relatedInstitutions: ['FAMV-UEH', 'EMA Camp-Perrin', 'CHCL', 'UNDH'],
    ftsTerms: ['agronomie', 'agriculture', 'camp-perrin', 'famv', 'svt', 'stdr'],
  },
  {
    id: 'domaine:hotellerie_artisanat',
    kind: 'domaine',
    label: 'Hôtellerie, Cuisine, Couture & Métiers pratiques',
    triggers: /\b(hotellerie|otelri|tourisme|touris|cuisine|kwizin|patisri|couture|kouti|koud\s+rad|coiffure|estetik|menuiserie)\b/i,
    relatedSeries: ['STT', 'LLA'],
    relatedDiplomas: ['Attestation courte', 'CAP INFP', 'Licence tourisme'],
    relatedInstitutions: ['École Hôtelière d’Haïti', 'UPSEJ', 'Centres semi-professionnels'],
    ftsTerms: ['hôtellerie', 'tourisme', 'cuisine', 'couture', 'semi-professionnel', 'upsej'],
  },
  {
    id: 'programme:bourses_gratuit',
    kind: 'programme',
    label: 'Bourses, Université publique & Cours gratuits',
    triggers: /\b(bous|bourse|help|mpce|kaw\s+academy|cyberclasse|haiti\s+futur|openclassrooms|gratis|gratuit|inivesite\s+leta|universite\s+publique|ti\s+bidje|pa\s+gen\s+anpil\s+kob)\b/i,
    relatedSeries: [],
    relatedDiplomas: [],
    relatedInstitutions: ['HELP', 'MPCE', 'UEH', 'UPR', 'Kaw Academy', 'Cyberclasse ESIH'],
    ftsTerms: ['bourse', 'help', 'mpce', 'ueh', 'upr', 'gratuit', 'cyberclasse', 'kaw'],
  },
  {
    id: 'niveau:passerelles_examens',
    kind: 'niveau',
    label: 'Passerelles 9e AF, NS1–NS4, Reprise Bac & Dossier UEH',
    triggers: /\b(9e|9yem|9em|nevyem|echwe|echec|reprise|san\s+bak|sans\s+bac|ansyen\s+segonde|ancien\s+secondaire|nouvo\s+segonde|nouveau\s+secondaire|dosye|dossier|enskripsyon|inscription|seri\s+teknolojik|series\s+technologiques)\b/i,
    relatedSeries: ['SVT', 'SMP', 'SES', 'LLA', 'STI', 'STT', 'STDR', 'STMS', 'SI'],
    relatedDiplomas: ['9e AF', 'CAP', 'DT', 'BT', 'Baccalauréat unique'],
    relatedInstitutions: ['MENFP', 'BUNEXE', 'INFP', 'UEH'],
    ftsTerms: ['passerelles', '9e', 'baccalauréat', 'reprise', 'dossier', 'nouveau', 'secondaire', 'sti', 'stt', 'stdr', 'stms', 'si'],
  },
  {
    id: 'matiere:maths_sciences',
    kind: 'programme',
    label: 'Révision Bac & Matières scientifiques (Maths, Physique, Chimie, SVT)',
    triggers: /\b(pythagore|pitago|teyorem|theoreme|ohm|tansyon|tension|newton|optique|ph\b|acide|neutre|mitose|meiose|photosynthese|discriminant|second\s+degre|derivee|suite)\b/i,
    relatedSeries: ['SMP', 'SVT'],
    relatedDiplomas: ['Baccalauréat NS4'],
    relatedInstitutions: ['MENFP', 'BUNEXE'],
    ftsTerms: ['pythagore', 'hypoténuse', 'ohm', 'tension', 'ph', 'acide', 'neutre', 'mitose', 'discriminant'],
  },
]

// [TSA:BRAIN] Enrichit une requête normalisée via le graphe de connaissances éducatif haïtien sans inventer de faits.
export function expandQueryWithKnowledgeGraph(nlu: NormalizedCreoleResult): KnowledgeGraphExpansion {
  const matchedNodes: KnowledgeGraphExpansion['matchedNodes'] = []
  const series = new Set<string>()
  const diplomas = new Set<string>()
  const institutions = new Set<string>()
  const ftsTerms = new Set<string>()

  const target = `${nlu.asciiLower} ${nlu.expandedText} ${nlu.semanticConcepts.join(' ')}`

  for (const node of KG_NODES) {
    if (node.triggers.test(target)) {
      matchedNodes.push({ id: node.id, kind: node.kind, label: node.label })
      for (const s of node.relatedSeries) series.add(s)
      for (const d of node.relatedDiplomas) diplomas.add(d)
      for (const inst of node.relatedInstitutions) institutions.add(inst)
      for (const term of node.ftsTerms) ftsTerms.add(term)
    }
  }

  return {
    matchedNodes,
    recommendedSeries: [...series],
    relatedDiplomas: [...diplomas],
    relatedInstitutions: [...institutions],
    ftsExpansionTerms: [...ftsTerms].slice(0, 12),
  }
}
