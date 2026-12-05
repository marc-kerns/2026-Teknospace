/**
 * [TSA:FICHIER] build-brain-db.mjs
 * RÔLE      : Construit la base documentaire SQLite FTS5 ts-agent-01/brain/brain.db (TS-o1) couvrant
 *             l'Éducation nationale d'Haïti (MENFP, A–I, 4 voies, 10 départements, passerelles, concours, bourses, langues)
 *             et les fiches complètes NS1–NS4 / Bac avec métadonnées de qualité et traçabilité.
 * MODIFIER SI : « je veux enrichir les fiches de cours ou la base documentaire de l'Éducation nationale d'Haïti »
 *             → ajouter des documents/chunks ci-dessous puis exécuter `node ts-agent-01/brain/build-brain-db.mjs`.
 * DÉPEND DE : node:fs, node:path, node:sqlite
 */
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const OUTPUT_PATH = path.join(process.cwd(), 'ts-agent-01', 'brain', 'brain.db')
const VERIFIED_DATE = '2026-12-05'

const BRAIN_DOCUMENTS = [
  {
    doc_code: 'EDU-HT-01',
    title: 'Système éducatif national d’Haïti (MENFP) — Architecture complète',
    path: 'education-haiti/menfp-architecture.md',
    category: 'architecture',
    source: 'Référentiel MENFP — Architecture du système éducatif haïtien',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2024-09-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Le Ministère de l’Éducation Nationale et de la Formation Professionnelle (MENFP) supervise l’ensemble du système éducatif haïtien à travers 10 Directions Départementales d’Éducation (DDE : Ouest, Nord, Nord-Est, Nord-Ouest, Artibonite, Centre, Sud, Sud-Est, Grand’Anse, Nippes) et le Bureau National des Examens d’État (BUNEXE).',
      'Issue de la réforme Bernard, l’école haïtienne s’organise en quatre grands paliers : le préscolaire (3 à 5 ans), l’enseignement fondamental classique de 9 ans (1re à 9e Année Fondamentale), l’enseignement secondaire classique et technique de 4 ans (Nouveau Secondaire NS1 à NS4 menant au Baccalauréat unique), et l’enseignement supérieur universitaire ou la formation professionnelle et technique régulée par l’INFP.',
      'Le secteur éducatif en Haïti combine un réseau public gratuit ou à frais modiques (Écoles Nationales fondamentales, EFACAP, Lycées nationaux, CFP publics, UEH et Universités Publiques en Régions UPR) et un large secteur non public (écoles congréganistes, presbytérales, privées laïques, communautaires et universités privées reconnues).',
    ],
  },
  {
    doc_code: 'EDU-HT-02',
    title: 'Écoles classiques en Haïti : Préscolaire, Fondamental (1re–9e AF) et Secondaire (NS1–NS4)',
    path: 'education-haiti/ecoles-classiques.md',
    category: 'classique',
    source: 'MENFP — Réforme Bernard & Nouveau Secondaire',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / DDE',
    published_at: '2024-09-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Les écoles classiques en Haïti regroupent l’enseignement préscolaire (3–5 ans, non obligatoire mais préparatoire), l’enseignement fondamental (1er cycle 1re–4e AF, 2e cycle 5e–6e AF, 3e cycle 7e–9e AF) et le secondaire classique (NS1 à NS4). À la fin de la 9e Année Fondamentale, les élèves passent les examens officiels d’État organisés par le BUNEXE pour obtenir le certificat de 9e AF, passeport obligatoire vers le Nouveau Secondaire ou les centres professionnels.',
      'Le Nouveau Secondaire (NS1 à NS4) remplace progressivement l’ancien système (3e, Seconde, Rhéto, Philo / Bac I et Bac II). Les années NS1 et NS2 forment un tronc commun polyvalent ; en NS3 et NS4, les élèves se spécialisent dans l’une des quatre séries générales (SVT, SMP, SES, LLA) ou dans les séries technologiques annoncées (STI, STT, STDR, STMS, SI) jusqu’au Baccalauréat unique.',
      'Parmi les établissements classiques publics emblématiques figurent les Écoles Nationales fondamentales, les EFACAP (Écoles Fondamentales d’Application et Centres d’Appui Pédagogique) et les grands Lycées nationaux historiques présents dans les 10 départements (Lycée Alexandre Pétion, Lycée Toussaint Louverture, Lycée Philippe Guerrier du Cap-Haïtien et des Cayes, Lycée Fabre Geffrard des Gonaïves, Lycée Pinchinat de Jacmel, Lycée Nord Alexis de Jérémie, Lycée Charlemagne Péralte de Hinche, Lycée Tertulien Guilbaud de Port-de-Paix).',
    ],
  },
  {
    doc_code: 'EDU-HT-03',
    title: 'Écoles professionnelles et techniques en Haïti (INFP, CFP, ENI, Santé, Agriculture)',
    path: 'education-haiti/ecoles-professionnelles.md',
    category: 'professionnel',
    source: 'INFP — Répertoire des Centres de Formation Professionnelle',
    url: 'https://menfp.gouv.ht/',
    organism: 'INFP / MENFP / MSPP',
    published_at: '2024-10-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'La formation technique et professionnelle en Haïti est régulée et accréditée par l’Institut National de Formation Professionnelle (INFP), organisme technique sous tutelle du MENFP. Les Centres de Formation Professionnelle (CFP) publics, mixtes et privés préparent en 1 à 3 ans au Certificat d’Aptitude Professionnelle (CAP), au Diplôme de Technicien (DT) ou au Brevet de Technicien (BT).',
      'Les grandes filières professionnelles couvrent l’électricité bâtiment et industrielle, les énergies solaires / panneaux solaires, l’électromécanique, la mécanique automobile et diesel, la plomberie, la maçonnerie, le froid et la climatisation, la menuiserie, les télécommunications et réseaux informatiques (ex. Canado-Technique, CPFP-INFP, École Technique Saint-Jean Bosco, Alliance).',
      'La voie professionnelle inclut aussi des écoles spécialisées publiques ou reconnues : les Écoles Normales d’Instituteurs (ENI) qui forment les enseignants du fondamental sous l’autorité du MENFP, les Écoles Nationales d’Infirmières (Port-au-Prince, Cap-Haïtien, Les Cayes, Jérémie) sous double repère UEH/MSPP, les écoles hôtelières (École Hôtelière d’Haïti) et l’École Moyenne d’Agriculture de Camp-Perrin (EMA) dans le Sud.',
    ],
  },
  {
    doc_code: 'EDU-HT-04',
    title: 'Écoles semi-professionnelles et formations courtes en Haïti',
    path: 'education-haiti/ecoles-semi-professionnelles.md',
    category: 'semi_professionnel',
    source: 'Répertoire TeknoSpace — Formations modulaires et semi-professionnelles',
    url: '',
    organism: 'INFP / Centres modulaires',
    published_at: '2025-02-01',
    reliability: 'moyen',
    validation_status: 'partial',
    chunks: [
      'Les écoles et centres semi-professionnels en Haïti proposent des formations courtes, pratiques et modulaires (généralement de 3 à 12 mois) visant l’apprentissage rapide d’un métier ou d’une compétence opérationnelle, souvent accessibles dès le niveau fondamental (9e AF) ou secondaire sans exigence systématique du Baccalauréat.',
      'Les programmes semi-professionnels les plus répandus dans les 10 départements concernent la bureautique et le secrétariat informatique, la maintenance et le dépannage d’ordinateurs, la coupe et couture, l’esthétique et la coiffure, la cuisine-pâtisserie et le service en hôtellerie, la transformation agroalimentaire, l’artisanat et les ateliers de langues vivantes (anglais, français, espagnol).',
      'Avant de s’inscrire dans un centre semi-professionnel, il est recommandé de vérifier si le programme délivre une attestation de centre privé ou un certificat reconnu par l’INFP, ainsi que les frais totaux, la durée réelle de pratique en atelier et les horaires disponibles.',
    ],
  },
  {
    doc_code: 'EDU-HT-05',
    title: 'Universités et enseignement supérieur en Haïti (UEH, UPR, réseau privé)',
    path: 'education-haiti/universites-superieur.md',
    category: 'universites',
    source: 'MENFP / UEH — Réseau universitaire public et privé reconnu',
    url: 'https://ueh.edu.ht/',
    organism: 'UEH / UPR / MENFP',
    published_at: '2025-01-15',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'L’enseignement supérieur haïtien repose sur un secteur public structuré autour de l’Université d’État d’Haïti (UEH), des Universités Publiques en Régions (UPR) et des écoles publiques spécialisées, auxquels s’ajoutent des universités privées et confessionnelles agréées par le MENFP.',
      'L’UEH regroupe à Port-au-Prince des entités phares (Faculté des Sciences FDS, Faculté de Médecine et de Pharmacie FMP, Faculté de Droit et des Sciences Économiques FDSE, FAMV à Damien, École Normale Supérieure ENS, INAGHEI, Sciences humaines, Ethnologie, IERAH, Linguistique) ainsi que le Campus Henry Christophe de Limonade (CHCL) dans le Nord et des Écoles de Droit et des Sciences Économiques en province (Cap-Haïtien, Gonaïves, Les Cayes, Jacmel).',
      'Le réseau des Universités Publiques en Régions (UPR) permet aux bacheliers d’étudier sans quitter leur département : UPNCH (Nord), UPNE (Nord-Est), UPNO (Nord-Ouest), UPAG (Artibonite), UPC (Centre), UPSAC (Sud), UPSEJ (Sud-Est), UPGA (Grand’Anse) et UPNIP (Nippes). Du côté privé et confessionnel, l’UNDH rayonne dans plusieurs départements via ses UDERS aux côtés d’universités comme UniQ, ESIH, INUKA, UNITECH, UNIFA, UNAF, UNASMOH, UNEPH, IUS, GOC et CREFIMA. L’admission exige le Baccalauréat complet et souvent un concours d’entrée.',
    ],
  },
  {
    doc_code: 'EDU-HT-06',
    title: 'Passerelles, admissions et décisions selon le niveau (9e AF, NS1–NS4, échec ou réussite au Bac)',
    path: 'education-haiti/passerelles-niveaux.md',
    category: 'passerelles',
    source: 'MENFP / BUNEXE / INFP — Parcours et passerelles officielles',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE / INFP',
    published_at: '2024-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Après la 9e Année Fondamentale (certificat d’État BUNEXE), deux grandes voies s’ouvrent : soit poursuivre au secondaire général ou technique (NS1 à NS4 en lycée ou collège jusqu’au Baccalauréat unique), soit intégrer directement un Centre de Formation Professionnelle (CFP-INFP) ou un centre semi-professionnel pour préparer un CAP ou un certificat pratique de métier en 3 à 24 mois.',
      'Peut-on entrer à l’université sans le Baccalauréat complet en Haïti ? Non pour un cursus universitaire diplômant de premier cycle (Licence, Doctorat en médecine, Ingéniorat) : le Baccalauréat complet (ou la fiche d’examen NS4 sous réserve temporaire selon les consignes officielles de l’établissement) est exigé. Sans Bac complet, l’élève peut suivre des formations professionnelles/techniques INFP, des certificats courts non universitaires ou préparer sa session de reprise.',
      'En cas d’échec partiel ou total au Baccalauréat unique (ou ancien Bac II), le candidat peut se réinscrire aux sessions de reprise ou examens permanents organisés par le MENFP/BUNEXE selon le calendrier officiel, tout en profitant de modules semi-professionnels courts (bureautique, anglais, dépannage, électricité, couture) pour acquérir une compétence pratique sans perdre d’année.',
      'Différence entre Ancien Secondaire (3e, Seconde, Rhéto, Philo avec Bac I et Bac II) et Nouveau Secondaire (NS1, NS2, NS3, NS4 avec Baccalauréat unique) : le Nouveau Secondaire supprime l’examen d’État intermédiaire de Rhéto (Bac I), instaure deux années de tronc commun (NS1–NS2) et spécialise les élèves en NS3–NS4 avant un examen unique de fin d’études.',
    ],
  },
  {
    doc_code: 'EDU-HT-07',
    title: 'Comparatif des diplômes et titres en Haïti (9e AF, CAP, DT, BT, Bac, Licence, Master)',
    path: 'education-haiti/diplomes-comparatif.md',
    category: 'diplomes',
    source: 'MENFP / INFP — Nomenclature des titres et architecture LMD',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / INFP',
    published_at: '2024-10-15',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Différence entre voie professionnelle (INFP) et voie semi-professionnelle : la formation professionnelle dure généralement 1 à 3 ans dans un CFP accrédité et délivre un titre officiel d’État (CAP, DT ou BT), tandis que la formation semi-professionnelle dure 3 à 12 mois en atelier ou institut privé pour une maîtrise opérationnelle rapide (bureautique, coupe-couture, coiffure, cuisine, dépannage), souvent sanctionnée par une attestation ou un certificat de centre.',
      'Dans l’enseignement supérieur haïtien (architecture LMD progressive) : le cycle court / certificat spécialisé dure 1 à 2 ans ; la Licence universitaire dure 3 à 4 ans (et 5 ans pour les écoles d’ingénieurs ou d’agronomie comme la FDS ou la FAMV) ; la Maîtrise / Master dure 2 ans après la Licence ; les études de Médecine durent 6 à 7 ans incluant l’internat et le service social.',
      'Différence entre université publique (UEH, UPR) et université privée (UniQ, UNDH, INUKA, UNITECH, UNIFA, ESIH, UNASMOH) : le secteur public offre des frais d’inscription très bas mais une sélection très compétitive sur concours ; le secteur privé propose davantage de places, des horaires souvent plus souples (matin, après-midi, soir/week-end) et des modalités parfois hybrides, avec des frais de scolarité semestriels ou annuels à confirmer directement.',
    ],
  },
  {
    doc_code: 'EDU-HT-08',
    title: 'Choisir sa série en NS3–NS4 : comparatif complet SVT, SMP, SES, LLA et séries technologiques',
    path: 'education-haiti/comparatif-series-ns.md',
    category: 'series',
    source: 'MENFP — Guides et fiches séries du Nouveau Secondaire',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP',
    published_at: '2024-09-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Série SVT (Sciences de la Vie et de la Terre) vs Série SMP (Sciences Mathématiques et Physiques) : les deux sont scientifiques, mais la SVT met l’accent sur la biologie, la géologie et la chimie (idéale pour médecine, pharmacie, sciences infirmières, agronomie, biologie, environnement), alors que la SMP renforce les mathématiques avancées et la physique (idéale pour génie civil/électrique/informatique, architecture, statistiques, physique et informatique).',
      'Série SES (Sciences Économiques et Sociales) vs Série LLA (Lettres, Langues et Arts) : la SES privilégie l’économie, la sociologie, les mathématiques appliquées, la gestion et l’histoire-géographie (débouchés en gestion, comptabilité, banque, économie, droit, administration publique) ; la LLA privilégie la littérature, les langues vivantes, la philosophie et l’expression (débouchés en droit, communication, journalisme, traduction, enseignement, arts et relations internationales / diplomatie).',
      'Séries technologiques annoncées par le MENFP (septembre 2024) : STI (Sciences et Technologies Industrielles — électricité, mécanique, génie industriel), STT (Sciences et Technologies Tertiaires — gestion, comptabilité, administration, commerce), STDR (Sciences et Technologies du Développement Rural — agriculture, élevage, environnement), STMS (Sciences et Technologies Médico-Sociales — santé communautaire, soins) et SI (Systèmes Informatiques — programmation, réseaux, numérique). Leur ouverture réelle dépend de chaque lycée ou collège autorisé : il faut toujours vérifier auprès de la direction ou de la DDE si la série existe effectivement sur place. La filière pédagogique reste non stabilisée.',
    ],
  },
  {
    doc_code: 'EDU-HT-09',
    title: 'Concours d’entrée, dossiers d’admission, bourses d’études et financement en Haïti',
    path: 'education-haiti/bourses-admissions-concours.md',
    category: 'bourses_concours',
    source: 'UEH / HELP / MPCE — Procédures d’admission et bourses vérifiées',
    url: 'https://ueh.edu.ht/',
    organism: 'UEH / HELP / MPCE',
    published_at: '2026-01-15',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dossier type d’inscription aux universités et concours d’entrée en Haïti (UEH, UPR, UNDH, privées) : certificat ou relevé de notes de 9e AF, diplôme ou relevé de notes du Baccalauréat complet (ou fiche d’examen NS4 sous réserve temporaire selon l’établissement), extrait d’acte de naissance ou carte d’identification nationale (CIN / NIF), photos d’identité récentes, reçu des frais d’inscription au concours et fiche d’inscription remplie.',
      'Est-ce que toutes les universités d’État (UEH, UPR) donnent des bourses automatiquement ? Non : les universités publiques (UEH et UPR) pratiquent des frais d’inscription très modiques après réussite au concours d’admission, mais elles ne versent pas automatiquement de bourse d’études ni d’allocation de subsistance à tous les étudiants. Il faut bien distinguer : université publique à faible coût, gratuité ou exonération partielle, et bourse d’études attribuée sur dossier.',
      'Concours d’admission à l’UEH, aux UPR et aux Écoles Nationales d’Infirmières (MSPP) : la plupart des entités publiques sélectionnent sur épreuves écrites (français, culture générale, mathématiques, physique/chimie ou biologie selon la faculté visée) avec un nombre de places limité. La préparation gagne à démarrer dès la NS4 avec les annales et notions clés du Bac.',
      'Bourses et financement vérifiés : le programme HELP (Haitian Education & Leadership Program) attribue des bourses universitaires sur critères de mérite académique et de besoin financier (le formulaire 2026-2027 indique une moyenne d’au moins 7,8/10 de la 9e AF au NS4, un âge maximal de 22 ans à l’inscription et l’exclusion des études de médecine). Le MPCE publie aussi des offres de maîtrise/doctorat et des formations courtes réservées aux agents de la fonction publique. Toujours vérifier la campagne active avant de postuler.',
      'Ressources gratuites et cours en ligne vérifiés en Haïti : ESIH propose un cours gratuit d’algorithmique sur Cyberclasse ; Kaw Academy propose des cours gratuits en créole haïtien (Excel, marketing, entrepreneuriat) ; Haïti Futur offre des leçons scolaires en français et créole ; Booster Mind Academy et OpenClassrooms proposent des initiations gratuites en informatique, Python et gestion de projet.',
    ],
  },
  {
    doc_code: 'EDU-HT-10',
    title: 'Débouchés & Parcours : Relations internationales, Droit, Gestion, Informatique, Génie civil, Santé et Préparation Bac',
    path: 'education-haiti/relations-droit-gestion-metiers.md',
    category: 'architecture',
    source: 'Guide d’orientation Edupath AI / TeknoSpace',
    url: '',
    organism: 'Edupath AI / TeknoSpace',
    published_at: '2026-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Relations internationales et carrière internationale en Haïti : au secondaire, les séries LLA (langues vivantes, lettres, culture générale) et SES (économie, sociologie, géopolitique) préparent le mieux à cette voie. Au supérieur, on peut viser le CEDI (Centre d’Études Diplomatiques et Internationales à Port-au-Prince), les facultés de droit et sciences économiques/politiques de l’UEH (FDSE, EDSEC/EDSEG/EDSEJ), l’INAGHEI (administration publique) ou l’UniQ, tout en renforçant le français, l’anglais et l’espagnol.',
      'Droit, Gestion, Comptabilité et Banque : la série SES (ou LLA pour le droit, STT pour le tertiaire) mène vers la FDSE-UEH, les Écoles de Droit en province, l’INAGHEI, l’UniQ et l’ESIH. Génie civil et architecture : privilégier la série SMP (ou STI) puis la Faculté des Sciences (FDS-UEH), UniQ ou UNITECH. Informatique et développement web/logiciel : privilégier SMP ou SI, puis ESIH, UNITECH, UniQ, FDS-UEH, CHCL à Limonade ou le cours gratuit d’algorithmique Cyberclasse ESIH et Kaw Academy.',
      'Plan de révision efficace pour le Baccalauréat unique (NS4) : 1) vérifier le programme officiel et les coefficients de sa série ; 2) alterner cours/fiches de synthèse et sujets types des années passées (annales BUNEXE) ; 3) planifier des blocs courts quotidiens sur les matières dominantes ; 4) travailler les notions clés en mathématiques, physique/chimie ou SVT/SES/philosophie par étapes régulières pour éviter la surcharge et le stress avant les examens.',
    ],
  },
  {
    doc_code: 'EDU-HT-11',
    title: 'Langues en Haïti et cours gratuits en ligne (Créole, Français, Anglais, Espagnol, Cyberclasse, Kaw Academy)',
    path: 'education-haiti/langues-formations-gratuite.md',
    category: 'langues_cours',
    source: 'Catalogue des ressources vérifiées Edupath AI',
    url: '',
    organism: 'ESIH / Kaw Academy / Haïti Futur / Écoles de langues',
    published_at: '2026-01-20',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Les langues jouent un rôle stratégique dans l’éducation et l’emploi en Haïti : le créole haïtien et le français sont les deux langues officielles d’enseignement et des examens MENFP, tandis que l’anglais et l’espagnol sont très recherchés dans l’informatique, le tourisme, les ONG, les relations internationales et le commerce régional.',
      'Pour apprendre ou perfectionner l’anglais et le français en présentiel ou semi-présentiel dans l’Ouest, on retrouve notamment l’Institut Français en Haïti (IFH), Caribbean English School, Union School et des centres de langues modulaires dans plusieurs villes de province.',
      'Pour apprendre gratuitement en ligne : Kaw Academy offre des cours gratuits en créole haïtien (Excel, bureautique, marketing, entrepreneuriat) ; Cyberclasse ESIH propose une initiation gratuite à l’algorithmique et à la programmation ; Haïti Futur diffuse des contenus scolaires en français et en créole ; OpenClassrooms et Booster Mind Academy offrent des parcours gratuits en développement web, Python et gestion de projet.',
    ],
  },
  {
    doc_code: 'EDU-HT-12',
    title: 'Département de l’Ouest — Panorama éducatif (Port-au-Prince, Delmas, Pétion-Ville, Carrefour, Tabarre, Léogâne)',
    path: 'education-haiti/departement-ouest.md',
    category: 'departement',
    source: 'DDE Ouest & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Ouest / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département de l’Ouest (DDE Ouest, chef-lieu Port-au-Prince, communes de Delmas, Pétion-Ville, Tabarre, Carrefour, Croix-des-Bouquets, Léogâne, Petit-Goâve, Cabaret, Arcahaie, Kenscoff), l’offre éducative classique comprend des écoles nationales fondamentales (ex. École Nationale République du Brésil), des lycées nationaux historiques (Lycée Alexandre Pétion, Lycée Toussaint Louverture, Lycée Technique de Port-au-Prince à Delmas, Lycée Anacaona de Léogâne) et des collèges congréganistes reconnus (Saint-Louis de Gonzague à Delmas, Sainte-Rose de Lima).',
      'Pour la voie professionnelle et semi-professionnelle dans l’Ouest, on retrouve le Centre Pilote de Formation Professionnelle (CPFP — INFP), Canado-Technique sur la route de Delmas/Nazon, l’École Normale d’Instituteurs (ENI) de Port-au-Prince, l’École Hôtelière d’Haïti à Pétion-Ville, l’ENARTS, le CFP Haïti à Pétion-Ville, CAMEDYC et Alliance à Delmas, les ateliers semi-professionnels et bureautiques à Carrefour, et les écoles de langues (IFH, Caribbean English School, Union School).',
      'L’enseignement supérieur dans l’Ouest concentre le rectorat et les facultés de l’UEH (FDS, FMP, ENIP, FAMV à Damien, ENS), l’Université Quisqueya (UniQ à Turgeau), l’UNDH à Port-au-Prince, l’ESIH (Bourdon / Pétion-Ville, proche de Delmas), l’INUKA à Tabarre 43, l’UNIFA à Tabarre, l’UNITECH à Pétion-Ville, l’UNASMOH à Christ-Roi/Bourdon, le CEDI, ainsi que UNEPH, IUS, GOC et CREFIMA.',
    ],
  },
  {
    doc_code: 'EDU-HT-13',
    title: 'Département du Nord — Panorama éducatif (Cap-Haïtien, Limonade, Milot, Limbé, Plaisance)',
    path: 'education-haiti/departement-nord.md',
    category: 'departement',
    source: 'DDE Nord & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Nord / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Nord (DDE Nord, chef-lieu Cap-Haïtien, communes de Limonade, Milot, Limbé, Plaisance), l’enseignement classique réunit les écoles nationales fondamentales (dont l’EFACAP de Limonade et les écoles nationales du Cap-Haïtien), le Lycée National Philippe Guerrier du Cap-Haïtien et des institutions congréganistes reconnues comme le Collège Notre-Dame du Perpétuel Secours.',
      'La formation professionnelle et semi-professionnelle dans le Nord s’appuie sur l’École d’Infirmières Notre-Dame de la Sagesse du Cap-Haïtien (UEH/MSPP), l’École Technique et Professionnelle Saint-Jean Bosco et les centres INFP du Nord offrant électricité, mécanique, bureautique, hôtellerie pratique, couture et formations courtes.',
      'L’enseignement supérieur dans le Nord est porté par le Campus Henry Christophe de l’UEH à Limonade (CHCL), l’Université Publique du Nord au Cap-Haïtien (UPNCH), l’École de Droit et des Sciences Économiques du Cap-Haïtien (EDSEC-UEH) et l’Université Anténor Firmin (UNAF).',
    ],
  },
  {
    doc_code: 'EDU-HT-14',
    title: 'Département du Nord-Est — Panorama éducatif (Fort-Liberté, Ouanaminthe, Trou-du-Nord)',
    path: 'education-haiti/departement-nord-est.md',
    category: 'departement',
    source: 'DDE Nord-Est & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Nord-Est / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Nord-Est (DDE Nord-Est, chef-lieu Fort-Liberté, Ouanaminthe, Trou-du-Nord), l’enseignement classique s’appuie sur les écoles nationales fondamentales publiques (Fort-Liberté, Ouanaminthe), le Lycée National de Fort-Liberté et le Lycée National Capois-la-Mort de Ouanaminthe en NS1–NS4.',
      'La formation professionnelle et semi-professionnelle dans le Nord-Est est assurée par le centre technique et professionnel INFP de Fort-Liberté (bâtiment, électricité, agriculture) et les centres de formation courte INFP à Ouanaminthe (bureautique, langues vivantes, métiers pratiques transfrontaliers).',
      'L’enseignement supérieur dans le Nord-Est repose principalement sur l’Université Publique du Nord-Est (UPNE) à Fort-Liberté, qui forme en sciences administratives, sciences de l’éducation et développement local.',
    ],
  },
  {
    doc_code: 'EDU-HT-15',
    title: 'Département du Nord-Ouest — Panorama éducatif (Port-de-Paix, Saint-Louis-du-Nord, Jean-Rabel)',
    path: 'education-haiti/departement-nord-ouest.md',
    category: 'departement',
    source: 'DDE Nord-Ouest & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Nord-Ouest / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Nord-Ouest (DDE Nord-Ouest, chef-lieu Port-de-Paix, Saint-Louis-du-Nord, Jean-Rabel), l’enseignement classique réunit les écoles nationales fondamentales de Port-de-Paix et des communes voisines, le Lycée Tertulien Guilbaud de Port-de-Paix et le Lycée National de Saint-Louis-du-Nord.',
      'Pour la voie professionnelle et semi-professionnelle dans le Nord-Ouest, le centre INFP de Port-de-Paix et les ateliers de formation courte proposent des parcours en métiers du bâtiment, menuiserie, électricité, techniques agricoles, bureautique et coupe-couture.',
      'L’enseignement supérieur dans le Nord-Ouest est représenté par l’Université Publique du Nord-Ouest (UPNO) à Port-de-Paix pour les filières de sciences de l’éducation, administration et droit.',
    ],
  },
  {
    doc_code: 'EDU-HT-16',
    title: 'Département de l’Artibonite — Panorama éducatif (Gonaïves, Saint-Marc, Gros-Morne, Verrettes)',
    path: 'education-haiti/departement-artibonite.md',
    category: 'departement',
    source: 'DDE Artibonite & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Artibonite / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département de l’Artibonite (DDE Artibonite, chef-lieu Gonaïves, Saint-Marc, Gros-Morne, Verrettes), les écoles classiques comprennent les écoles nationales fondamentales des Gonaïves et de Saint-Marc, le Lycée Fabre Geffrard des Gonaïves et le Lycée Sténio Vincent de Saint-Marc.',
      'La formation professionnelle et semi-professionnelle dans l’Artibonite s’appuie sur le centre de formation professionnelle INFP des Gonaïves (électricité, mécanique automobile, plomberie, informatique) et les centres semi-professionnels de Saint-Marc orientés vers la bureautique, le secrétariat, les langues et les métiers courts de services.',
      'L’enseignement supérieur dans l’Artibonite associe l’Université Publique de l’Artibonite aux Gonaïves (UPAG) et l’École de Droit et des Sciences Économiques des Gonaïves (EDSEG), entité régionale de l’UEH.',
    ],
  },
  {
    doc_code: 'EDU-HT-17',
    title: 'Département du Centre — Panorama éducatif (Hinche, Mirebalais, Lascahobas)',
    path: 'education-haiti/departement-centre.md',
    category: 'departement',
    source: 'DDE Centre & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Centre / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Centre / Plateau Central (DDE Centre, chef-lieu Hinche, Mirebalais, Lascahobas), les écoles classiques incluent les écoles nationales fondamentales de Hinche et Mirebalais, le Lycée Charlemagne Péralte de Hinche et le Lycée National Guy Joseph Bonnet de Mirebalais.',
      'La voie professionnelle et semi-professionnelle dans le Centre comprend le centre INFP de Mirebalais (techniques agricoles, bureautique, métiers pratiques) et les ateliers semi-professionnels de Hinche dédiés à la transformation agroalimentaire, la coupe-couture et l’informatique appliquée.',
      'L’enseignement supérieur dans le Plateau Central est assuré par l’Université Publique du Centre (UPC) à Hinche et par le campus régional UDERS de l’UNDH à Hinche (sciences de l’éducation, gestion et santé).',
    ],
  },
  {
    doc_code: 'EDU-HT-18',
    title: 'Département du Sud — Panorama éducatif (Les Cayes, Camp-Perrin, Aquin, Port-Salut)',
    path: 'education-haiti/departement-sud.md',
    category: 'departement',
    source: 'DDE Sud & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Sud / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Sud (DDE Sud, chef-lieu Les Cayes, Camp-Perrin, Aquin, Port-Salut), les écoles classiques regroupent les écoles nationales fondamentales des Cayes et le Lycée Philippe Guerrier des Cayes en NS1–NS4.',
      'La formation professionnelle et semi-professionnelle dans le Sud est très riche : l’École Nationale d’Infirmières des Cayes (UEH/MSPP), l’École Moyenne d’Agriculture de Camp-Perrin (EMA) pour les techniciens agricoles et l’agroforesterie, ainsi que les centres INFP et semi-professionnels des Cayes pour la bureautique, la couture, la pâtisserie et les langues.',
      'L’enseignement supérieur dans le Sud s’appuie sur l’Université Publique du Sud aux Cayes (UPSAC), l’École de Droit et des Sciences Économiques des Cayes (EDSEC-UEH) et le campus régional de l’UNDH aux Cayes.',
    ],
  },
  {
    doc_code: 'EDU-HT-19',
    title: 'Département du Sud-Est — Panorama éducatif (Jacmel, Bainet, Belle-Anse)',
    path: 'education-haiti/departement-sud-est.md',
    category: 'departement',
    source: 'DDE Sud-Est & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Sud-Est / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département du Sud-Est (DDE Sud-Est, chef-lieu Jacmel, Bainet, Belle-Anse), l’enseignement classique rassemble les écoles nationales fondamentales de Jacmel et le Lycée Pinchinat de Jacmel pour les séries SVT, SMP, SES et LLA.',
      'Pour la voie professionnelle et semi-professionnelle, le Sud-Est s’appuie sur le centre INFP de Jacmel et les ateliers pratiques spécialisés dans l’artisanat d’art, la menuiserie, l’hôtellerie-tourisme, l’électricité et la bureautique.',
      'L’enseignement supérieur dans le Sud-Est réunit l’Université Publique du Sud-Est à Jacmel (UPSEJ, connue notamment pour le tourisme, le patrimoine et les sciences de l’éducation), l’École de Droit et des Sciences Économiques de Jacmel (EDSEJ-UEH) et le campus UDERS de l’UNDH à Jacmel.',
    ],
  },
  {
    doc_code: 'EDU-HT-20',
    title: 'Département de la Grand’Anse — Panorama éducatif (Jérémie, Dame-Marie, Anse-d’Hainault)',
    path: 'education-haiti/departement-grand-anse.md',
    category: 'departement',
    source: 'DDE Grand’Anse & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Grand’Anse / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département de la Grand’Anse (DDE Grand’Anse, chef-lieu Jérémie, Dame-Marie, Anse-d’Hainault), l’enseignement classique réunit les écoles nationales fondamentales publiques de Jérémie et le Lycée Nord Alexis de Jérémie.',
      'La voie professionnelle et semi-professionnelle dans la Grand’Anse repose sur l’École Nationale d’Infirmières de Jérémie (UEH/MSPP) et le centre INFP de Jérémie pour les métiers agricoles, l’agroforesterie, la menuiserie, le bâtiment, la bureautique et la couture.',
      'L’enseignement supérieur dans la Grand’Anse est porté par l’Université Publique de la Grand’Anse (UPGA) à Jérémie et par le campus régional UDERS de l’UNDH à Jérémie.',
    ],
  },
  {
    doc_code: 'EDU-HT-21',
    title: 'Département des Nippes — Panorama éducatif (Miragoâne, Anse-à-Veau, Baradères)',
    path: 'education-haiti/departement-nippes.md',
    category: 'departement',
    source: 'DDE Nippes & Répertoire EduMaps',
    url: '',
    organism: 'MENFP DDE Nippes / EduMaps',
    published_at: '2025-11-01',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans le département des Nippes (DDE Nippes, chef-lieu Miragoâne, Anse-à-Veau, Baradères), l’enseignement classique comprend les écoles nationales fondamentales publiques de Miragoâne et les lycées publics tels que le Lycée National de Miragoâne et le Lycée National d’Anse-à-Veau.',
      'La voie professionnelle et semi-professionnelle dans les Nippes s’appuie sur le centre de formation professionnelle INFP des Nippes à Miragoâne (électricité, mécanique, plomberie, agriculture et pêche) et sur les ateliers semi-professionnels courts de bureautique, secrétariat et couture.',
      'L’enseignement supérieur dans les Nippes est assuré par l’Université Publique des Nippes (UPNIP) à Miragoâne en sciences administratives, sciences de l’éducation et droit.',
    ],
  },
  {
    doc_code: 'BAC-NS4-MATH',
    title: 'Bac NS4 Mathématiques — Géométrie, algèbre, fonctions et probabilités',
    path: 'bac/ns4/maths_pythagore_2025.md',
    category: 'matiere_bac',
    source: 'Programme officiel MENFP — Mathématiques NS4 (SMP / SVT / SES)',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2025-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'Dans un triangle rectangle, le théorème de Pythagore relie la longueur de l’hypoténuse (le côté opposé à l’angle droit) aux deux autres côtés : a² + b² = c². Exercice type Bac : calculer BC sachant AB = 6 cm et AC = 8 cm en identifiant d’abord l’angle droit.',
      'Réciproque du théorème de Pythagore : si dans un triangle le carré de la longueur du plus grand côté est égal à la somme des carrés des longueurs des deux autres côtés, alors ce triangle est rectangle. Le théorème de Thalès permet de calculer des longueurs proportionnelles lorsque deux droites parallèles coupent deux sécantes.',
      'Trigonométrie dans le triangle rectangle (SOH CAH TOA) : sin(angle) = côté opposé / hypoténuse ; cos(angle) = côté adjacent / hypoténuse ; tan(angle) = côté opposé / côté adjacent, avec sin²(x) + cos²(x) = 1.',
      'Pour résoudre une équation du second degré ax² + bx + c = 0 (avec a non nul), on calcule le discriminant delta égal à b² - 4ac : si delta > 0 il existe deux racines réelles distinctes x1 = (-b - sqrt(delta))/(2a) et x2 = (-b + sqrt(delta))/(2a) ; si delta = 0 une racine double -b/(2a) ; si delta < 0 aucune racine réelle.',
      'Analyse et fonctions (NS3–NS4 SMP/SVT) : la dérivée f’(x) indique le sens de variation d’une fonction dérivable (f croissante si f’(x) >= 0, décroissante si f’(x) <= 0). Une suite arithmétique progresse par addition constante (u_n = u_0 + n·r) tandis qu’une suite géométrique progresse par multiplication constante (u_n = u_0 · q^n).',
      'Probabilités de base (Bac NS4) : la probabilité d’un événement équiprobable A vaut P(A) = nombre de cas favorables / nombre de cas possibles, toujours comprise entre 0 et 1, avec P(A barre) = 1 - P(A).',
    ],
  },
  {
    doc_code: 'BAC-NS4-PHYS',
    title: 'Cours Physique SMP/SVT — Optique, électricité et mécanique',
    path: 'cours/smp/optique_electricite.md',
    category: 'matiere_bac',
    source: 'Programme officiel MENFP — Physique NS3–NS4',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2025-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'En optique géométrique, un rayon lumineux incident se réfléchit sur un miroir plan dans le plan d’incidence avec un angle de réflexion égal à l’angle d’incidence par rapport à la normale (loi de Descartes). Pour une lentille convergente de distance focale f’, la vergence vaut C = 1/f’ en dioptries.',
      'En électricité, la loi d’Ohm relie la tension U aux bornes d’un conducteur ohmique de résistance R à l’intensité I qui le traverse : U = R × I (avec U en volts, R en ohms et I en ampères). La puissance électrique reçue vaut P = U × I (en watts) et l’énergie E = P × t (en joules).',
      'En mécanique (lois de Newton) : le principe d’inertie stipule qu’un solide isolé ou pseudo-isolé reste au repos ou en mouvement rectiligne uniforme ; la relation fondamentale donne Somme des Forces = m × a ; l’énergie cinétique vaut Ec = (1/2)·m·v² et l’énergie potentielle de pesanteur Ep = m·g·h.',
    ],
  },
  {
    doc_code: 'BAC-NS4-SVT',
    title: 'Cours SVT NS4 — Biologie cellulaire, génétique et physiologie',
    path: 'cours/svt/genetique_biologie.md',
    category: 'matiere_bac',
    source: 'Programme officiel MENFP — SVT NS3–NS4',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2025-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'La mitose assure la division et la reproduction conforme des cellules somatiques : chaque cellule fille reçoit exactement le même patrimoine chromosomique que la cellule mère. À l’inverse, la méiose réduit de moitié le nombre de chromosomes (de 2n à n) pour produire les gamètes reproducteurs.',
      'En génétique mendélienne, un gène porté par l’ADN possède plusieurs versions appelées allèles (dominant ou récessif). Le génotype désigne l’ensemble des allèles d’un individu, tandis que le phénotype correspond aux caractères observables.',
      'La photosynthèse permet aux plantes chlorophylliennes de produire du glucose (matière organique) et du dioxygène à partir du dioxyde de carbone (CO2), de l’eau et de l’énergie lumineuse. La respiration cellulaire dans les mitochondries oxyde le glucose pour libérer l’énergie chimique (ATP) nécessaire à la cellule.',
    ],
  },
  {
    doc_code: 'BAC-NS4-CHIM',
    title: 'Cours Chimie — Solutions aqueuses, pH, mole et réactions',
    path: 'cours/chimie/solutions_ph.md',
    category: 'matiere_bac',
    source: 'Programme officiel MENFP — Chimie NS3–NS4',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2025-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'À 25 degrés Celsius, une solution aqueuse acide possède un pH strictement inférieur à 7, une solution neutre a un pH égal à 7 et une solution basique possède un pH strictement supérieur à 7. Lors d’une dilution d’acide fort ou de base, le pH se rapproche progressivement de 7 sans jamais le dépasser.',
      'Quantité de matière et stœchiométrie : le nombre de moles n (en mol) d’un échantillon de masse m et de masse molaire M vaut n = m / M. Pour une solution aqueuse de volume V (en litres), la concentration molaire s’écrit C = n / V (en mol/L).',
    ],
  },
  {
    doc_code: 'BAC-NS4-SES',
    title: 'Bac SES & Méthodologie — Économie, Philosophie, Français et Histoire-Géo d’Haïti',
    path: 'bac/ses/economie_haiti.md',
    category: 'matiere_bac',
    source: 'Programme officiel MENFP — SES, Philosophie & Histoire-Géo NS4',
    url: 'https://menfp.gouv.ht/',
    organism: 'MENFP / BUNEXE',
    published_at: '2025-01-10',
    reliability: 'officiel',
    validation_status: 'confirmed',
    chunks: [
      'En sciences économiques et sociales, la croissance économique mesure l’augmentation quantitative durable de la production de biens et services (PIB), tandis que le développement intègre aussi l’éducation, la santé et les conditions de vie. Sur un marché concurrentiel, le prix d’équilibre résulte de la rencontre entre l’offre et la demande.',
      'La Constitution de la République d’Haïti structure l’organisation territoriale autour des 10 départements (Ouest, Nord, Nord-Est, Nord-Ouest, Artibonite, Centre, Sud, Sud-Est, Grand’Anse, Nippes), subdivisés en arrondissements, communes et sections communales.',
      'Histoire d’Haïti : après la victoire décisive de Vertières le 18 novembre 1803, Jean-Jacques Dessalines proclame l’indépendance d’Haïti le 1er janvier 1804 aux Gonaïves, faisant d’Haïti la première république noire indépendante du monde et la première nation à abolir définitivement l’esclavage.',
      'Méthodologie de la dissertation (Français & Philosophie au Bac NS4) : une dissertation structurée comporte une introduction (accroche, définition des termes, problématique, annonce du plan), un développement dialectique organisé en parties équilibrées (thèse argumentée avec exemples/auteurs, antithèse nuancée, synthèse dépassant l’opposition) et une conclusion répondant clairement à la problématique.',
    ],
  },
]

if (fs.existsSync(OUTPUT_PATH)) {
  fs.unlinkSync(OUTPUT_PATH)
}

const db = new DatabaseSync(OUTPUT_PATH)
db.exec(`
  CREATE TABLE documents (
    id INTEGER PRIMARY KEY,
    doc_code TEXT NOT NULL,
    title TEXT NOT NULL,
    path TEXT NOT NULL,
    category TEXT NOT NULL,
    source TEXT NOT NULL,
    url TEXT,
    organism TEXT NOT NULL,
    published_at TEXT,
    verified_at TEXT,
    reliability TEXT NOT NULL,
    validation_status TEXT NOT NULL
  );
  CREATE TABLE chunks (
    id INTEGER PRIMARY KEY,
    document_id INTEGER NOT NULL,
    content TEXT NOT NULL
  );
  CREATE VIRTUAL TABLE chunks_fts USING fts5(content, content='chunks', content_rowid='id');
`)

const insertDoc = db.prepare(`
  INSERT INTO documents (
    id, doc_code, title, path, category, source, url, organism, published_at, verified_at, reliability, validation_status
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)
const insertChunk = db.prepare('INSERT INTO chunks (id, document_id, content) VALUES (?, ?, ?)')

let docId = 1
let chunkId = 1
for (const doc of BRAIN_DOCUMENTS) {
  insertDoc.run(
    docId,
    doc.doc_code,
    doc.title,
    doc.path,
    doc.category,
    doc.source,
    doc.url || null,
    doc.organism,
    doc.published_at || null,
    VERIFIED_DATE,
    doc.reliability,
    doc.validation_status,
  )
  for (const chunkText of doc.chunks) {
    insertChunk.run(chunkId, docId, chunkText)
    chunkId += 1
  }
  docId += 1
}

db.exec(`INSERT INTO chunks_fts(chunks_fts) VALUES ('rebuild');`)
db.close()

console.log(`brain.db généré avec succès (${docId - 1} documents, ${chunkId - 1} passages).`)
