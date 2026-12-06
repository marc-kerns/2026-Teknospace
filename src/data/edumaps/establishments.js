/* ==========================================================================
   Base EduMaps — Établissements éducatifs réels d'Haïti (10 départements,
   10 catégories).
   RÈGLE STRICTE ANTI-INVENTION :
   - Aucun établissement fictif.
   - Chaque fiche indique explicitement son statut (`confirmed`, `partial`,
     `to_verify`), la source, la date de dernière vérification et la précision
     des coordonnées (`campus`, `quartier`, `commune`).
   - Les frais, téléphones et sites web non vérifiés restent à `null` (jamais
     inventés) et s'affichent comme « À confirmer ».
   ========================================================================== */

export const EDUMAPS_ESTABLISHMENTS = [
  {
    "id": "edu-ueh-rectorat",
    "resourceId": "res-003",
    "name": "Université d’État d’Haïti (UEH) — Rectorat & Port-au-Prince",
    "shortName": "UEH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Centre-ville / Rue Rivière",
    "address": "21, Rue Rivière, Port-au-Prince",
    "coordinates": [
      -72.3335,
      18.5392
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Université publique d’État",
    "referenceBody": "MENFP / UEH",
    "website": "https://ueh.edu.ht/ueh/programmes?cycle=C1",
    "phone": null,
    "programs": [
      "Sciences, Génie & Architecture (FDS)",
      "Médecine & Pharmacie (FMP)",
      "Droit & Sciences économiques (FDSE)",
      "Sciences humaines, Agronomie, Ethnologie, Linguistique"
    ],
    "admissionConditions": "Certificat de fin d’études secondaires (ou fiche NS4 sous réserve), inscription au concours d’entrée distinct par faculté.",
    "duration": "3 à 6 ans selon la faculté (Licence, Doctorat en médecine)",
    "tuition": "Université publique — frais d’inscription et de concours publiés annuellement par entité (à confirmer).",
    "summary": "Principale université publique d’Haïti regroupant plusieurs facultés et écoles supérieures à Port-au-Prince et en régions.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-ueh-fmp",
    "resourceId": "res-002",
    "name": "UEH — Faculté de Médecine et de Pharmacie (FMP)",
    "shortName": "FMP-UEH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Rue Oswald Durand",
    "address": "Rue Oswald Durand, Port-au-Prince",
    "coordinates": [
      -72.3368,
      18.5409
    ],
    "coordPrecision": "campus",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / MSPP",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement public reconnu",
    "referenceBody": "UEH / MSPP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Médecine",
      "Pharmacie",
      "Biologie médicale / Sciences de la santé"
    ],
    "admissionConditions": "Baccalauréat complet (série SVT recommandée) et concours d’entrée très sélectif.",
    "duration": "4 à 7 ans selon la filière",
    "tuition": null,
    "summary": "Faculté publique de référence pour les études médicales et pharmaceutiques en Haïti.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-ueh-enip",
    "resourceId": "res-019",
    "name": "UEH — École nationale d’infirmières de Port-au-Prince",
    "shortName": "ENIP-UEH",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Rue Monseigneur Guilloux",
    "address": "Rue Monseigneur Guilloux, Port-au-Prince",
    "coordinates": [
      -72.3381,
      18.5387
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / MSPP",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "École publique reconnue en sciences infirmières",
    "referenceBody": "UEH / MSPP",
    "website": "https://admission.ueh.edu.ht/entites/details/25",
    "phone": null,
    "programs": [
      "Sciences infirmières (Diplôme / Licence)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée annuel (biologie, chimie, mathématiques, français).",
    "duration": "4 ans (à confirmer selon programme)",
    "tuition": null,
    "summary": "Formation publique en sciences infirmières rattachée au réseau institutionnel de santé et de l’UEH.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-ueh-famv",
    "resourceId": "res-003",
    "name": "UEH — Faculté d’Agronomie et de Médecine Vétérinaire (FAMV)",
    "shortName": "FAMV",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Croix-des-Bouquets",
    "neighborhood": "Damien",
    "address": "Route Nationale 1, Damien, Croix-des-Bouquets",
    "coordinates": [
      -72.2882,
      18.6004
    ],
    "coordPrecision": "campus",
    "verificationStatus": "partial",
    "verificationSource": "UEH",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Faculté publique de l’UEH",
    "referenceBody": "UEH / MARNDR",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Agronomie générale",
      "Génie rural",
      "Production animale & Médecine vétérinaire",
      "Agroéconomie"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée UEH.",
    "duration": "5 ans (Ingénieur agronome — à confirmer)",
    "tuition": null,
    "summary": "Campus historique de Damien dédié aux sciences agronomiques, environnementales et vétérinaires.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-uniq",
    "resourceId": "res-005",
    "name": "Université Quisqueya (UniQ)",
    "shortName": "UniQ",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Haut de Turgeau",
    "address": "218, Avenue Jean-Paul II, Haut de Turgeau, Port-au-Prince",
    "coordinates": [
      -72.3237,
      18.5326
    ],
    "coordPrecision": "campus",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UniQ / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Université privée reconnue",
    "referenceBody": "MENFP",
    "website": "https://uniq.edu.ht/admission-et-inscription",
    "phone": null,
    "programs": [
      "Sciences juridiques & politiques",
      "Sciences économiques & administratives",
      "Génie & Architecture",
      "Sciences de la santé & Agronomie",
      "Sciences de l’éducation & Informatique"
    ],
    "admissionConditions": "Demande de premier cycle ou certificat de cycle court déposée initialement en ligne, dossier et test selon programme.",
    "duration": "4 à 5 ans (Licence) / Certificats courts",
    "tuition": null,
    "summary": "Université pluridisciplinaire à Turgeau offrant premier cycle, certificats courts et formation continue.",
    "logoBg": "#5141DF"
  },
  {
    "id": "edu-esih",
    "resourceId": "res-007",
    "name": "ESIH — École supérieure d’infotronique d’Haïti",
    "shortName": "ESIH",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Pétion-Ville / Bourdon",
    "address": "29, Rue 2, Pétion-Ville / Port-au-Prince (vérifier le campus actif)",
    "coordinates": [
      -72.3095,
      18.5318
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel ESIH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement supérieur spécialisé",
    "referenceBody": "MENFP (à confirmer par programme)",
    "website": "https://www.esih.edu/",
    "phone": null,
    "programs": [
      "Sciences informatiques",
      "Systèmes & Réseaux",
      "Gestion & Entrepreneuriat",
      "Multimédia"
    ],
    "admissionConditions": "Baccalauréat complet, étude de dossier et évaluation selon le cursus.",
    "duration": "3 à 4 ans (Licence) + cours en ligne d’algorithmique",
    "tuition": null,
    "summary": "Établissement reconnu pour ses cursus en informatique, infotronique, gestion et multimédia.",
    "logoBg": "#5141DF"
  },
  {
    "id": "edu-inuka",
    "resourceId": "res-010",
    "name": "Université INUKA",
    "shortName": "INUKA",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Tabarre",
    "neighborhood": "Tabarre 43",
    "address": "Boulevard 15 Octobre, Tabarre 43, Tabarre",
    "coordinates": [
      -72.2562,
      18.5794
    ],
    "coordPrecision": "campus",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel INUKA / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement privé d’enseignement supérieur",
    "referenceBody": "MENFP (à confirmer par filière)",
    "website": "https://www.inuka.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences informatiques",
      "Génie civil",
      "Sciences de gestion",
      "Sciences de l’éducation"
    ],
    "admissionConditions": "Dépôt de dossier académique et modalités publiées sur la page d’admission.",
    "duration": "4 ans (Licence — à confirmer)",
    "tuition": null,
    "summary": "Université située à Tabarre proposant génie civil, informatique, gestion, sciences de l’éducation et modules numériques.",
    "logoBg": "#5141DF"
  },
  {
    "id": "edu-unitech",
    "resourceId": "res-016",
    "name": "Université de Technologie d’Haïti (UNITECH)",
    "shortName": "UNITECH",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Ouest",
    "commune": "Pétion-Ville",
    "neighborhood": "Pétion-Ville",
    "address": "Pétion-Ville, Ouest",
    "coordinates": [
      -72.2869,
      18.5146
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UNITECH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement supérieur privé",
    "referenceBody": "MENFP / MSPP (selon filière)",
    "website": "https://www.unitech.edu.ht/",
    "phone": null,
    "programs": [
      "Génie & Architecture",
      "Sciences informatiques",
      "Sciences de la santé",
      "Sciences administratives & juridiques"
    ],
    "admissionConditions": "Baccalauréat et inscription selon calendrier de session.",
    "duration": "4 à 5 ans (selon faculté)",
    "tuition": null,
    "summary": "Université axée sur les technologies, l’architecture, le génie, la gestion et la santé à Pétion-Ville.",
    "logoBg": "#5141DF"
  },
  {
    "id": "edu-undh-pap",
    "resourceId": "res-006",
    "name": "Université Notre-Dame d’Haïti (UNDH) — Campus Port-au-Prince",
    "shortName": "UNDH Ouest",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Pacot / Bois-Verna",
    "address": "Port-au-Prince, Ouest (plusieurs facultés)",
    "coordinates": [
      -72.3264,
      18.5356
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UNDH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Université catholique reconnue",
    "referenceBody": "MENFP / MSPP",
    "website": "https://undh.edu.ht/",
    "phone": null,
    "programs": [
      "Médecine",
      "Sciences infirmières",
      "Sciences de l’éducation",
      "Sciences économiques, sociales & politiques"
    ],
    "admissionConditions": "Concours d’admission pour médecine, sciences infirmières et droit ; dossier pour d’autres facultés.",
    "duration": "4 à 7 ans selon faculté",
    "tuition": null,
    "summary": "Réseau universitaire présent dans plusieurs départements avec facultés de santé, gestion et éducation.",
    "logoBg": "#B45309"
  },
  {
    "id": "edu-unifa",
    "resourceId": "res-014",
    "name": "Université de la Fondation Dr Aristide (UNIFA)",
    "shortName": "UNIFA",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Tabarre",
    "neighborhood": "Tabarre",
    "address": "Tabarre, Ouest",
    "coordinates": [
      -72.2498,
      18.5731
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UNIFA / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement privé d’enseignement supérieur",
    "referenceBody": "MENFP / MSPP",
    "website": "https://unifa-edu.info/contenu/",
    "phone": null,
    "programs": [
      "Médecine",
      "Odontologie",
      "Génie",
      "Agronomie",
      "Sciences infirmières"
    ],
    "admissionConditions": "Admission en première année sur concours d’entrée.",
    "duration": "4 à 6 ans selon faculté",
    "tuition": null,
    "summary": "Campus universitaire à Tabarre offrant médecine, odontologie, génie et agronomie.",
    "logoBg": "#D97706"
  },
  {
    "id": "edu-unasmoh",
    "resourceId": "res-008",
    "name": "UNASMOH — Université américaine des sciences modernes d’Haïti",
    "shortName": "UNASMOH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Christ-Roi / Bourdon",
    "address": "Port-au-Prince, Ouest",
    "coordinates": [
      -72.3204,
      18.5364
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UNASMOH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement supérieur privé",
    "referenceBody": "MENFP (à confirmer)",
    "website": "https://unasmoh.edu.ht/inscription.html",
    "phone": null,
    "programs": [
      "Diplômes & Licences en sciences administratives, informatique, génie, droit"
    ],
    "admissionConditions": "Copie du Bac II et relevé de notes exigés lors du dépôt.",
    "duration": "3 à 4 ans",
    "tuition": "Frais d’inscription affichés : 2 500 HTG (+ frais d’entrée et de session non datés — à confirmer).",
    "summary": "Université proposant diplômes et licences dans plusieurs campus.",
    "logoBg": "#D97706"
  },
  {
    "id": "edu-cedi",
    "resourceId": "res-017",
    "name": "CEDI — Centre d’études diplomatiques et internationales",
    "shortName": "CEDI",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Port-au-Prince",
    "address": "Port-au-Prince, Ouest",
    "coordinates": [
      -72.3279,
      18.5295
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel CEDI / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre d’études supérieures spécialisées",
    "referenceBody": "MENFP (à confirmer par programme)",
    "website": "https://www.cedihaiti.edu.ht/",
    "phone": null,
    "programs": [
      "Diplomatie & Relations internationales",
      "Sciences politiques & Gouvernance publique",
      "Marketing & Relations publiques"
    ],
    "admissionConditions": "Fin d’études secondaires et dossier selon calendrier du centre.",
    "duration": "3 à 4 ans (Diplôme / Licence)",
    "tuition": null,
    "summary": "Établissement spécialisé en diplomatie, gouvernance publique et relations internationales.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-canado-tech",
    "resourceId": "res-026",
    "name": "Canado-Technique — Centre de formation professionnelle d’Haïti",
    "shortName": "Canado-Tech",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Route de Delmas / Nazon",
    "address": "Port-au-Prince, Ouest (Route de Delmas)",
    "coordinates": [
      -72.3132,
      18.5458
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel Canado-Technique / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre technique de référence",
    "referenceBody": "INFP / MENFP",
    "website": "https://canadotechnique.tech/webcfph/web/index.php",
    "phone": null,
    "programs": [
      "Réseaux informatiques",
      "Télécommunications",
      "Électromécanique",
      "Mécanique d’entretien industrielle"
    ],
    "admissionConditions": "Niveau secondaire requis selon le programme technique ; concours/test d’admission à confirmer.",
    "duration": "2 à 3 ans selon spécialité",
    "tuition": null,
    "summary": "Centre historique de formation technique et professionnelle en électromécanique, réseaux et télécoms.",
    "logoBg": "#EA580C"
  },
  {
    "id": "edu-cfp-haiti",
    "resourceId": "res-027",
    "name": "Centre de formation professionnelle — CFP Haïti",
    "shortName": "CFP Haïti",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Pétion-Ville",
    "neighborhood": "Pétion-Ville",
    "address": "Pétion-Ville, Ouest",
    "coordinates": [
      -72.2815,
      18.5101
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel CFP Haïti / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre de formation professionnelle (à confirmer auprès de l’INFP)",
    "referenceBody": "INFP",
    "website": "https://www.cfphaiti.com/",
    "phone": null,
    "programs": [
      "Cuisine & Pâtisserie",
      "Service de table",
      "Coiffure",
      "Manucure-pédicure"
    ],
    "admissionConditions": "Programme dédié notamment à l’insertion professionnelle des femmes ; prérequis à confirmer.",
    "duration": "Formations courtes modulaires (à confirmer)",
    "tuition": null,
    "summary": "Centre à Pétion-Ville proposant des modules pratiques d’hôtellerie, cuisine et esthétique.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-camedyc",
    "resourceId": "res-028",
    "name": "CAMEDYC — Formations santé & premiers secours",
    "shortName": "CAMEDYC",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Ouest",
    "commune": "Delmas",
    "neighborhood": "Delmas",
    "address": "Delmas, Ouest",
    "coordinates": [
      -72.2995,
      18.5489
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel CAMEDYC / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre hospitalier proposant des modules de formation",
    "referenceBody": "MSPP (à confirmer)",
    "website": "https://camedyc.com/?page=training&lang=ht",
    "phone": null,
    "programs": [
      "Premiers secours psychologiques",
      "Formations continues santé (selon ouverture)"
    ],
    "admissionConditions": "Vérifier l’ouverture des sessions et le public admissible auprès du centre.",
    "duration": "Formations courtes (sessions ponctuelles)",
    "tuition": null,
    "summary": "Structure médicale à Delmas disposant d’une rubrique de formation courte (sessions ponctuelles).",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-caribbean-english",
    "resourceId": "res-029",
    "name": "Caribbean English School",
    "shortName": "CES",
    "category": "langues",
    "categories": [
      "langues"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Port-au-Prince / Pétion-Ville",
    "address": "Port-au-Prince, Ouest (vérifier le centre actif)",
    "coordinates": [
      -72.3189,
      18.5322
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "École de langues privée",
    "referenceBody": "Établissement privé (vérification directe)",
    "website": "https://www.caribbeanenglishschool.com/",
    "phone": null,
    "programs": [
      "Anglais général",
      "Anglais des affaires",
      "Préparation au TOEFL"
    ],
    "admissionConditions": "Test de placement / niveau requis selon le programme.",
    "duration": "Cycles modulaires (à confirmer)",
    "tuition": null,
    "summary": "École spécialisée dans l’apprentissage de l’anglais et la préparation aux tests internationaux.",
    "logoBg": "#DB2777"
  },
  {
    "id": "edu-union-school",
    "resourceId": "res-030",
    "name": "Union School Haiti — École & Programmes de langues",
    "shortName": "Union School",
    "category": "langues",
    "categories": [
      "langues"
    ],
    "department": "Ouest",
    "commune": "Pétion-Ville",
    "neighborhood": "Juvénat, Pétion-Ville",
    "address": "Juvénat, Pétion-Ville, Ouest",
    "coordinates": [
      -72.2974,
      18.5162
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "partial",
    "verificationSource": "Site officiel Union School / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Établissement scolaire & centre de langues",
    "referenceBody": "MENFP / Accréditation internationale (à confirmer)",
    "website": "https://unionschool.edu.ht/?page_id=1191",
    "phone": null,
    "programs": [
      "Préscolaire, Fondamental & Secondaire",
      "Cours de langues adultes : anglais, français, créole, espagnol"
    ],
    "admissionConditions": "Dossier et test d’évaluation ; confirmer les coordonnées par un canal officiel indépendant.",
    "duration": "Cursus scolaire annuel / Modules de langues",
    "tuition": null,
    "summary": "Établissement scolaire à Pétion-Ville proposant également des cours de langues pour adultes.",
    "logoBg": "#DB2777"
  },
  {
    "id": "edu-institut-francais",
    "name": "Institut Français en Haïti (IFH)",
    "shortName": "IFH",
    "category": "langues",
    "categories": [
      "langues",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Bois-Verna",
    "address": "99, Avenue Lamartinière, Bois-Verna, Port-au-Prince",
    "coordinates": [
      -72.3282,
      18.5382
    ],
    "coordPrecision": "campus",
    "verificationStatus": "partial",
    "verificationSource": "Données publiques culturelles (horaires/ouverture à confirmer)",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Centre culturel et linguistique officiel",
    "referenceBody": "Réseau culturel français / DELF-DALF",
    "website": null,
    "phone": null,
    "programs": [
      "Français langue étrangère / perfectionnement",
      "Certifications DELF / DALF",
      "Médiathèque & ateliers"
    ],
    "admissionConditions": "Test de positionnement linguistique — vérifier les modalités actuelles d’ouverture.",
    "duration": "Sessions trimestrielles / Examens ponctuels",
    "tuition": null,
    "summary": "Institution de référence à Bois-Verna pour les cours de français, certifications DELF/DALF et ressources documentaires.",
    "logoBg": "#DB2777"
  },
  {
    "id": "edu-ecole-hoteliere",
    "name": "École Hôtelière d’Haïti (EHH)",
    "shortName": "EHH",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Pétion-Ville",
    "neighborhood": "Pétion-Ville",
    "address": "Pétion-Ville, Ouest",
    "coordinates": [
      -72.2861,
      18.5142
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Ministère du Tourisme / INFP (à confirmer)",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "École hôtelière spécialisée",
    "referenceBody": "INFP / Ministère du Tourisme",
    "website": null,
    "phone": null,
    "programs": [
      "Arts culinaires",
      "Gestion hôtelière & restauration",
      "Accueil & Tourisme"
    ],
    "admissionConditions": "À confirmer auprès de l’établissement selon le niveau visé.",
    "duration": "1 à 3 ans selon filière",
    "tuition": null,
    "summary": "Centre de référence pour les métiers de la cuisine, de la restauration et de l’hôtellerie.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-enarts",
    "name": "ENARTS — École Nationale des Arts",
    "shortName": "ENARTS",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Centre-ville",
    "address": "Rue Monseigneur Guilloux, Port-au-Prince",
    "coordinates": [
      -72.3375,
      18.5378
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "partial",
    "verificationSource": "Ministère de la Culture / UEH (à confirmer)",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "École nationale publique des arts",
    "referenceBody": "MCC / MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Arts plastiques",
      "Musique",
      "Théâtre",
      "Danse"
    ],
    "admissionConditions": "Concours / audition artistique et dossier scolaire (à confirmer).",
    "duration": "3 à 4 ans",
    "tuition": null,
    "summary": "Institution publique dédiée à l’enseignement supérieur artistique en Haïti.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-ueh-chcl",
    "resourceId": "res-004",
    "name": "UEH — Campus Henry Christophe de Limonade (CHCL)",
    "shortName": "CHCL-UEH",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Nord",
    "commune": "Limonade",
    "neighborhood": "Route Nationale 6, Limonade",
    "address": "Route Nationale 6, Limonade, Nord",
    "coordinates": [
      -72.1235,
      19.6698
    ],
    "coordPrecision": "campus",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Campus universitaire public d’État",
    "referenceBody": "UEH / MENFP",
    "website": "https://admission.ueh.edu.ht/entites/details/23",
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Arts",
      "Sciences informatiques & Génie",
      "Sciences économiques & juridiques"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée annuel UEH-CHCL.",
    "duration": "4 ans (Licence — selon faculté)",
    "tuition": "Public — frais d’inscription et de concours publiés par l’UEH avant chaque session.",
    "summary": "Grand campus moderne de l’Université d’État d’Haïti dans le département du Nord.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-unaf-cap",
    "resourceId": "res-015",
    "name": "Université Anténor Firmin (UNAF)",
    "shortName": "UNAF",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Cap-Haïtien",
    "address": "Cap-Haïtien, Nord",
    "coordinates": [
      -72.2038,
      19.7545
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel UNAF / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Université privée dans le Nord",
    "referenceBody": "MENFP / MSPP (selon filière)",
    "website": "https://unafhaiti.edu.ht/",
    "phone": null,
    "programs": [
      "Agronomie",
      "Génie civil",
      "Sciences informatiques",
      "Sciences infirmières",
      "Médecine"
    ],
    "admissionConditions": "Brochure et concours d’entrée publiés par l’université pour chaque rentrée.",
    "duration": "4 à 6 ans selon faculté",
    "tuition": null,
    "summary": "Université basée au Cap-Haïtien offrant génie, agronomie, informatique et sciences de la santé.",
    "logoBg": "#D97706"
  },
  {
    "id": "edu-ueh-inf-cap",
    "resourceId": "res-020",
    "name": "UEH — École d’infirmières Notre-Dame de la Sagesse du Cap-Haïtien",
    "shortName": "ENIC-UEH",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Centre-ville Cap-Haïtien",
    "address": "Cap-Haïtien, Nord",
    "coordinates": [
      -72.1986,
      19.7602
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / MSPP / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "École publique en sciences infirmières",
    "referenceBody": "UEH / MSPP",
    "website": "https://admission.ueh.edu.ht/entites/details/27",
    "phone": null,
    "programs": [
      "Sciences infirmières"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée — confirmer les dates actuelles auprès de l’école.",
    "duration": "4 ans (à confirmer)",
    "tuition": null,
    "summary": "Établissement public formant les professionnel(le)s en soins infirmiers dans le Grand Nord.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-upnch",
    "name": "Université Publique du Nord au Cap-Haïtien (UPNCH)",
    "shortName": "UPNCH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Cap-Haïtien",
    "address": "Cap-Haïtien, Nord",
    "coordinates": [
      -72.2082,
      19.7495
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau des Universités Publiques en Régions (UPR / MENFP)",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Sciences administratives & comptables",
      "Sciences juridiques",
      "Sciences du développement (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat et concours d’admission UPNCH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale desservant les bacheliers du département du Nord.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-st-jean-bosco-cap",
    "name": "École Technique & Professionnelle Saint-Jean Bosco (Cap-Haïtien)",
    "shortName": "St-Jean Bosco",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Cap-Haïtien",
    "address": "Cap-Haïtien, Nord",
    "coordinates": [
      -72.2102,
      19.7521
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire formation professionnelle (détails à confirmer)",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Centre technique (statut INFP à confirmer)",
    "referenceBody": "INFP",
    "website": null,
    "phone": null,
    "programs": [
      "Électricité bâtiment & industrielle",
      "Mécanique",
      "Menuiserie / Plomberie (à confirmer)"
    ],
    "admissionConditions": "À confirmer directement auprès du centre.",
    "duration": "1 à 3 ans (à confirmer)",
    "tuition": null,
    "summary": "Centre de métiers et d’apprentissage technique dans le Nord (informations détaillées à confirmer).",
    "logoBg": "#EA580C"
  },
  {
    "id": "edu-upg-artibonite",
    "name": "Université Publique de l’Artibonite aux Gonaïves (UPAG)",
    "shortName": "UPAG",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Artibonite",
    "commune": "Gonaïves",
    "neighborhood": "Gonaïves",
    "address": "Gonaïves, Artibonite",
    "coordinates": [
      -72.6875,
      19.4488
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences administratives",
      "Sciences de l’éducation",
      "Agronomie / Droit (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale desservant le département de l’Artibonite.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-upsac",
    "name": "Université Publique du Sud aux Cayes (UPSAC)",
    "shortName": "UPSAC",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud",
    "commune": "Les Cayes",
    "neighborhood": "Les Cayes",
    "address": "Les Cayes, Sud",
    "coordinates": [
      -73.7478,
      18.1972
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences agronomiques",
      "Sciences de l’éducation",
      "Sciences administratives & comptables",
      "Sciences juridiques"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale desservant la presqu’île du Sud.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-undh-cayes",
    "resourceId": "res-006",
    "name": "UNDH — Campus des Cayes",
    "shortName": "UNDH Sud",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud",
    "commune": "Les Cayes",
    "neighborhood": "Les Cayes",
    "address": "Les Cayes, Sud",
    "coordinates": [
      -73.7534,
      18.1941
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UNDH / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Campus universitaire reconnu",
    "referenceBody": "MENFP / MSPP",
    "website": "https://undh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences infirmières",
      "Sciences agronomiques",
      "Gestion & Administration (à confirmer par campus)"
    ],
    "admissionConditions": "Concours / dossier selon la faculté visée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Campus régional de l’Université Notre-Dame d’Haïti dans le Sud.",
    "logoBg": "#B45309"
  },
  {
    "id": "edu-upsej",
    "name": "Université Publique du Sud-Est à Jacmel (UPSEJ)",
    "shortName": "UPSEJ",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud-Est",
    "commune": "Jacmel",
    "neighborhood": "Jacmel",
    "address": "Jacmel, Sud-Est",
    "coordinates": [
      -72.5335,
      18.2368
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Tourisme & Patrimoine",
      "Sciences de l’éducation",
      "Gestion & Administration (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale du Sud-Est implantée à Jacmel.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-upc-hinche",
    "name": "Université Publique du Centre (UPC)",
    "shortName": "UPC",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Centre",
    "commune": "Hinche",
    "neighborhood": "Hinche",
    "address": "Hinche, Plateau Central",
    "coordinates": [
      -72.0112,
      19.1476
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Agronomie / Développement local",
      "Sciences administratives (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Établissement public d’enseignement supérieur desservant le Plateau Central.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-infp-mirebalais",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle INFP — Secteur Centre (Mirebalais)",
    "shortName": "CFP Mirebalais",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Centre",
    "commune": "Mirebalais",
    "neighborhood": "Mirebalais",
    "address": "Mirebalais, Centre (répertoire INFP)",
    "coordinates": [
      -72.1048,
      18.8339
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP (centres par département — session à confirmer)",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Techniques agricoles",
      "Métiers pratiques / Bureautique (selon sessions ouvertes INFP)"
    ],
    "admissionConditions": "À confirmer directement auprès du centre et sur infp.gouv.ht/centres.",
    "duration": "Formations modulaires 6 mois à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Point d’accès aux centres professionnels du Plateau Central répertoriés par l’INFP.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-upga",
    "name": "Université Publique de la Grand’Anse (UPGA)",
    "shortName": "UPGA",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Grand'Anse",
    "commune": "Jérémie",
    "neighborhood": "Jérémie",
    "address": "Jérémie, Grand'Anse",
    "coordinates": [
      -74.1172,
      18.6438
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences administratives",
      "Sciences de l’éducation",
      "Agroforesterie / Droit (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale pour les étudiants du département de la Grand'Anse.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-upnip",
    "name": "Université Publique des Nippes (UPNIP)",
    "shortName": "UPNIP",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Nippes",
    "commune": "Miragoâne",
    "neighborhood": "Miragoâne",
    "address": "Miragoâne, Nippes",
    "coordinates": [
      -73.0875,
      18.4435
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences administratives",
      "Sciences de l’éducation",
      "Sciences juridiques (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale desservant le département des Nippes.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-upno",
    "name": "Université Publique du Nord-Ouest (UPNO)",
    "shortName": "UPNO",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Nord-Ouest",
    "commune": "Port-de-Paix",
    "neighborhood": "Port-de-Paix",
    "address": "Port-de-Paix, Nord-Ouest",
    "coordinates": [
      -72.8318,
      19.9382
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Sciences administratives",
      "Sciences juridiques (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale du Nord-Ouest implantée à Port-de-Paix.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-upne",
    "name": "Université Publique du Nord-Est (UPNE)",
    "shortName": "UPNE",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Nord-Est",
    "commune": "Fort-Liberté",
    "neighborhood": "Fort-Liberté",
    "address": "Fort-Liberté, Nord-Est",
    "coordinates": [
      -71.8369,
      19.6612
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Réseau UPR / MENFP",
    "verifiedAt": "2026-12-04",
    "recognitionLevel": "Université publique régionale (UPR)",
    "referenceBody": "MENFP",
    "website": null,
    "phone": null,
    "programs": [
      "Sciences administratives",
      "Sciences de l’éducation",
      "Agronomie / Développement (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’admission.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Université publique régionale desservant Fort-Liberté et Ouanaminthe.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-alliance-ouanaminthe",
    "resourceId": "res-025",
    "name": "Alliance — Centre universitaire et technique (Réseau national)",
    "shortName": "Alliance",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Delmas",
    "neighborhood": "Delmas / Campus multiples en Haïti",
    "address": "Delmas, Ouest (plusieurs campus en Haïti — vérifier le site officiel)",
    "coordinates": [
      -72.2952,
      18.5461
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "Site officiel Alliance / Répertoire TeknoSpace",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Indique une accréditation INFP (à confirmer par programme)",
    "referenceBody": "INFP",
    "website": "https://www.allianceinstitut.online/",
    "phone": null,
    "programs": [
      "Informatique & Bureautique",
      "Gestion & Comptabilité",
      "Communication",
      "Métiers du bâtiment"
    ],
    "admissionConditions": "Pré-inscription possible en ligne ; vérifier les pièces demandées et modalités sur place.",
    "duration": "Formations modulaires & diplômes techniques (à confirmer)",
    "tuition": "Frais d’inscription affichés : 3 000 HTG (coût total selon programme à confirmer).",
    "summary": "Centre technique et universitaire présent dans plusieurs villes avec informatique, gestion et métiers du bâtiment.",
    "logoBg": "#5141DF"
  },
  {
    "id": "edu-ecole-pro-ouanaminthe",
    "name": "Centre INFP / Formation professionnelle du Nord-Est (Ouanaminthe)",
    "shortName": "CFP Ouanaminthe",
    "category": "techniques",
    "categories": [
      "techniques",
      "langues"
    ],
    "department": "Nord-Est",
    "commune": "Ouanaminthe",
    "neighborhood": "Ouanaminthe",
    "address": "Ouanaminthe, Nord-Est (répertoire INFP)",
    "coordinates": [
      -71.7245,
      19.5498
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — centres par département",
    "verifiedAt": "2026-11-08",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Métiers pratiques, bureautique & langues (selon sessions INFP ouvertes)"
    ],
    "admissionConditions": "Confirmer directement les sessions ouvertes et prérequis sur place.",
    "duration": "Formations courtes (à confirmer)",
    "tuition": null,
    "summary": "Point de repère pour les formations professionnelles et courtes dans la zone frontalière de Ouanaminthe.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-ueh-ens",
    "resourceId": "res-003",
    "name": "UEH — École Normale Supérieure (ENS)",
    "shortName": "ENS-UEH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Canapé-Vert / Port-au-Prince",
    "address": "Port-au-Prince, Ouest",
    "coordinates": [
      -72.3175,
      18.5328
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités académiques",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "École supérieure publique de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences de l’éducation & Formation des enseignants du secondaire",
      "Mathématiques & Physique",
      "Sciences naturelles / Chimie",
      "Lettres, Philosophie & Sciences sociales"
    ],
    "admissionConditions": "Baccalauréat complet et concours annuel de l’UEH.",
    "duration": "4 ans (Licence d’enseignement — à confirmer)",
    "tuition": null,
    "summary": "Institution publique de référence pour la formation des professeurs du secondaire en Haïti.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-ueh-fds",
    "resourceId": "res-003",
    "name": "UEH — Faculté des Sciences (FDS)",
    "shortName": "FDS-UEH",
    "category": "universites",
    "categories": [
      "universites",
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Angle rues Joseph Janvier et Monseigneur Guilloux",
    "address": "Port-au-Prince, Ouest",
    "coordinates": [
      -72.3392,
      18.5396
    ],
    "coordPrecision": "quartier",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités académiques",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Faculté publique de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Génie civil & Architecture",
      "Génie électromécanique & électronique",
      "Mathématiques, Physique & Chimie",
      "Informatique fondamentale (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat (SMP recommandé) et concours d’entrée très sélectif.",
    "duration": "4 à 5 ans (Licence / Diplôme d’ingénieur)",
    "tuition": null,
    "summary": "Faculté publique historique formant les ingénieurs et scientifiques de l’UEH.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-cpfp-pap",
    "resourceId": "res-024",
    "name": "Centre Pilote de Formation Professionnelle (CPFP — INFP)",
    "shortName": "CPFP-INFP",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Route de Delmas / Centre-ville",
    "address": "Port-au-Prince, Ouest (réseau INFP)",
    "coordinates": [
      -72.3168,
      18.5472
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "Répertoire INFP / MENFP",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre public de formation professionnelle (INFP)",
    "referenceBody": "INFP / MENFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Électricité & Électronique",
      "Mécanique automobile & générale",
      "Réfrigération & Climatisation",
      "Soudure & Construction métallique"
    ],
    "admissionConditions": "9e AF à secondaire selon la filière et test d’admission INFP (à confirmer).",
    "duration": "1 à 3 ans (CAP / DT / Certificat — à confirmer)",
    "tuition": null,
    "summary": "Centre technique public de référence sous tutelle de l’INFP dans l’Ouest.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-eni-pap",
    "name": "École Normale d’Instituteurs (ENI) de Port-au-Prince",
    "shortName": "ENI-PaP",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Ouest",
    "commune": "Port-au-Prince",
    "neighborhood": "Martissant / Port-au-Prince",
    "address": "Port-au-Prince, Ouest (vérifier le site actif)",
    "coordinates": [
      -72.3562,
      18.5268
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "MENFP — Réseau des Écoles Normales d’Instituteurs",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "École normale publique (MENFP)",
    "referenceBody": "MENFP",
    "website": "https://menfp.gouv.ht/",
    "phone": null,
    "programs": [
      "Formation professionnelle des maîtres du fondamental (1er & 2e cycles)",
      "Pédagogie & Didactique"
    ],
    "admissionConditions": "Baccalauréat ou niveau secondaire requis selon circulaire MENFP et concours d’entrée.",
    "duration": "2 à 3 ans",
    "tuition": null,
    "summary": "Établissement professionnel public dédié à la formation des enseignants du cycle fondamental.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-semi-carrefour",
    "resourceId": "res-024",
    "name": "Centre de formation pratique & bureautique INFP — Carrefour",
    "shortName": "CFP Carrefour",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Ouest",
    "commune": "Carrefour",
    "neighborhood": "Carrefour",
    "address": "Carrefour, Ouest (répertoire INFP)",
    "coordinates": [
      -72.4015,
      18.5418
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — centres de l’Ouest",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formation courte (statut INFP à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Bureautique & secrétariat",
      "Coupe, couture & artisanat",
      "Dépannage & ateliers pratiques"
    ],
    "admissionConditions": "À confirmer directement auprès du centre (formations courtes modulaires).",
    "duration": "3 à 12 mois selon module (à confirmer)",
    "tuition": null,
    "summary": "Point de formation semi-professionnelle et pratique accessible aux jeunes de Carrefour.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-edsec-cap",
    "resourceId": "res-003",
    "name": "UEH — Faculté de Droit, d’Économie et de Gestion du Cap-Haïtien (EDSEC)",
    "shortName": "EDSEC-Cap",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Cap-Haïtien",
    "address": "Cap-Haïtien, Nord",
    "coordinates": [
      -72.2055,
      19.7575
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités régionales",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Entité régionale de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences juridiques (Droit)",
      "Sciences économiques",
      "Sciences administratives & Gestion"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée UEH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "École publique de droit et de sciences économiques rattachée à l’UEH dans le Grand Nord.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-cfp-nord-infp",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle & semi-pro INFP du Nord (Cap-Haïtien)",
    "shortName": "CFP Nord",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nord",
    "commune": "Cap-Haïtien",
    "neighborhood": "Cap-Haïtien",
    "address": "Cap-Haïtien, Nord (répertoire INFP)",
    "coordinates": [
      -72.2121,
      19.7549
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — département du Nord",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Informatique bureautique",
      "Hôtellerie & cuisine",
      "Couture & métiers pratiques"
    ],
    "admissionConditions": "Confirmer les sessions modulaires ouvertes sur place.",
    "duration": "3 à 18 mois selon parcours",
    "tuition": null,
    "summary": "Formations professionnelles et ateliers semi-professionnels courts dans le département du Nord.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-cfp-fortliberte",
    "resourceId": "res-024",
    "name": "Centre de formation technique & professionnelle INFP de Fort-Liberté",
    "shortName": "CFP Fort-Liberté",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nord-Est",
    "commune": "Fort-Liberté",
    "neighborhood": "Fort-Liberté",
    "address": "Fort-Liberté, Nord-Est (répertoire INFP)",
    "coordinates": [
      -71.8412,
      19.6602
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — département du Nord-Est",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre technique INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Électricité & bâtiment",
      "Techniques agricoles",
      "Mécanique & artisanat (selon sessions INFP)"
    ],
    "admissionConditions": "À confirmer directement auprès du centre et de l’INFP.",
    "duration": "1 à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Pôle technique et professionnel du Nord-Est rattaché au réseau INFP.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-cfp-portdepaix",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle INFP du Nord-Ouest (Port-de-Paix)",
    "shortName": "CFP Port-de-Paix",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nord-Ouest",
    "commune": "Port-de-Paix",
    "neighborhood": "Port-de-Paix",
    "address": "Port-de-Paix, Nord-Ouest (répertoire INFP)",
    "coordinates": [
      -72.8368,
      19.9371
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — département du Nord-Ouest",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre technique INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Métiers du bâtiment & menuiserie",
      "Électricité & mécanique",
      "Techniques agricoles"
    ],
    "admissionConditions": "9e AF ou équivalent selon la filière ; confirmer les dates sur place.",
    "duration": "1 à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Centre de formation professionnelle qualifiante pour le département du Nord-Ouest.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-semi-portdepaix",
    "resourceId": "res-024",
    "name": "Centre d’apprentissage pratique & bureautique de Port-de-Paix",
    "shortName": "Atelier Port-de-Paix",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nord-Ouest",
    "commune": "Port-de-Paix",
    "neighborhood": "Port-de-Paix",
    "address": "Port-de-Paix, Nord-Ouest",
    "coordinates": [
      -72.8294,
      19.9412
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire local formation courte (à confirmer)",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formation courte / semi-professionnelle",
    "referenceBody": "INFP (à confirmer)",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Bureautique & secrétariat",
      "Coupe, couture & pâtisserie",
      "Dépannage informatique"
    ],
    "admissionConditions": "Modules courts ouverts selon session (à confirmer sur place).",
    "duration": "3 à 9 mois (à confirmer)",
    "tuition": null,
    "summary": "Formations semi-professionnelles courtes orientées vers l’emploi local dans le Nord-Ouest.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-edseg-gonaives",
    "resourceId": "res-003",
    "name": "UEH — École de Droit et des Sciences Économiques des Gonaïves (EDSEG)",
    "shortName": "EDSEG-UEH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Artibonite",
    "commune": "Gonaïves",
    "neighborhood": "Gonaïves",
    "address": "Gonaïves, Artibonite",
    "coordinates": [
      -72.6852,
      19.4472
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités régionales",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Entité régionale de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences juridiques (Droit)",
      "Sciences économiques"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée UEH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "École publique de droit et d’économie de l’UEH desservant l’Artibonite.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-cfp-gonaives",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle INFP des Gonaïves",
    "shortName": "CFP Gonaïves",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Artibonite",
    "commune": "Gonaïves",
    "neighborhood": "Gonaïves",
    "address": "Gonaïves, Artibonite (répertoire INFP)",
    "coordinates": [
      -72.6838,
      19.4441
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — Artibonite",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre technique INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Électricité bâtiment",
      "Mécanique automobile",
      "Plomberie & soudure",
      "Informatique"
    ],
    "admissionConditions": "9e AF ou équivalent selon spécialité (à confirmer sur place).",
    "duration": "1 à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Centre de formation professionnelle et technique de l’Artibonite.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-semi-saintmarc",
    "resourceId": "res-024",
    "name": "Centre semi-professionnel & bureautique de Saint-Marc",
    "shortName": "CFP Saint-Marc",
    "category": "techniques",
    "categories": [
      "techniques",
      "langues"
    ],
    "department": "Artibonite",
    "commune": "Saint-Marc",
    "neighborhood": "Saint-Marc",
    "address": "Saint-Marc, Artibonite",
    "coordinates": [
      -72.6921,
      19.1072
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP / Bas-Artibonite (à confirmer)",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formations courtes pratiques",
    "referenceBody": "INFP (à confirmer)",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Bureautique & gestion commerciale",
      "Anglais & espagnol pratique",
      "Couture & hôtellerie"
    ],
    "admissionConditions": "Formations modulaires courtes ; modalités à vérifier auprès du centre.",
    "duration": "3 à 12 mois (à confirmer)",
    "tuition": null,
    "summary": "Ateliers semi-professionnels courts en informatique, langues et métiers de services à Saint-Marc.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-undh-hinche",
    "resourceId": "res-006",
    "name": "UNDH — UDERS de Hinche (Éducation & Santé)",
    "shortName": "UNDH Hinche",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Centre",
    "commune": "Hinche",
    "neighborhood": "Hinche",
    "address": "Hinche, Centre",
    "coordinates": [
      -72.0094,
      19.1449
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UNDH — réseau des UDERS",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Campus universitaire catholique reconnu",
    "referenceBody": "MENFP / MSPP",
    "website": "https://undh.edu.ht/les-uders/",
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Sciences infirmières / Santé (à confirmer par campus)",
      "Gestion"
    ],
    "admissionConditions": "Baccalauréat complet et concours / dossier UNDH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Campus régional de l’Université Notre-Dame d’Haïti dans le département du Centre.",
    "logoBg": "#B45309"
  },
  {
    "id": "edu-semi-hinche",
    "resourceId": "res-024",
    "name": "Centre semi-professionnel & agro-artisanal de Hinche",
    "shortName": "Atelier Hinche",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Centre",
    "commune": "Hinche",
    "neighborhood": "Hinche",
    "address": "Hinche, Centre",
    "coordinates": [
      -72.0156,
      19.1482
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP / Plateau Central",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formations courtes (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Transformation agroalimentaire",
      "Bureautique pratique",
      "Coupe et couture"
    ],
    "admissionConditions": "Sessions modulaires courtes à confirmer sur place.",
    "duration": "3 à 12 mois",
    "tuition": null,
    "summary": "Formations pratiques courtes adaptées aux filières rurales et artisanales du Centre.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-enic-cayes",
    "resourceId": "res-002",
    "name": "UEH / MSPP — École Nationale d’Infirmières des Cayes",
    "shortName": "ENI Cayes",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Sud",
    "commune": "Les Cayes",
    "neighborhood": "Les Cayes",
    "address": "Les Cayes, Sud",
    "coordinates": [
      -73.7518,
      18.1965
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / MSPP — écoles nationales d’infirmières",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "École publique reconnue en sciences infirmières",
    "referenceBody": "MSPP / UEH",
    "website": "https://mspp.gouv.ht/universites-ecoles-reconnues",
    "phone": null,
    "programs": [
      "Sciences infirmières",
      "Soins hospitaliers & communautaires"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée MSPP/UEH.",
    "duration": "4 ans (à confirmer)",
    "tuition": null,
    "summary": "Institution publique phare de formation professionnelle en soins infirmiers dans le Grand Sud.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-edsec-cayes",
    "resourceId": "res-003",
    "name": "UEH — École de Droit et des Sciences Économiques des Cayes (EDSEC)",
    "shortName": "EDSEC-Cayes",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud",
    "commune": "Les Cayes",
    "neighborhood": "Les Cayes",
    "address": "Les Cayes, Sud",
    "coordinates": [
      -73.7465,
      18.1951
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités régionales",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Entité régionale de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences juridiques (Droit)",
      "Sciences économiques & administratives"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée UEH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "École publique universitaire de droit et d’économie desservant le Sud.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-ema-campperrin",
    "name": "École Moyenne d’Agriculture de Camp-Perrin (EMA)",
    "shortName": "EMA Camp-Perrin",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Sud",
    "commune": "Camp-Perrin",
    "neighborhood": "Camp-Perrin",
    "address": "Camp-Perrin, Sud",
    "coordinates": [
      -73.8589,
      18.3282
    ],
    "coordPrecision": "commune",
    "verificationStatus": "partial",
    "verificationSource": "MARNDR / INFP — écoles agricoles",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "École technique agricole reconnue",
    "referenceBody": "MARNDR / MENFP / INFP",
    "website": null,
    "phone": null,
    "programs": [
      "Technicien agricole & agroforesterie",
      "Élevage & gestion des eaux",
      "Transformation agricole"
    ],
    "admissionConditions": "Niveau secondaire requis et concours / dossier (à confirmer auprès de l’école).",
    "duration": "2 à 3 ans",
    "tuition": null,
    "summary": "Institution technique et professionnelle majeure du Sud dédiée aux métiers de l’agriculture.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-semi-cayes",
    "resourceId": "res-024",
    "name": "Centre semi-professionnel & informatique des Cayes (réseau INFP)",
    "shortName": "CFP Cayes",
    "category": "techniques",
    "categories": [
      "techniques",
      "langues"
    ],
    "department": "Sud",
    "commune": "Les Cayes",
    "neighborhood": "Les Cayes",
    "address": "Les Cayes, Sud",
    "coordinates": [
      -73.7524,
      18.1922
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — Sud",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formation courte / INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Bureautique & secrétariat",
      "Langues appliquées",
      "Couture, pâtisserie & métiers courts"
    ],
    "admissionConditions": "Formations modulaires courtes ; confirmer sur place.",
    "duration": "3 à 12 mois",
    "tuition": null,
    "summary": "Centre de formations semi-professionnelles courtes et pratiques aux Cayes.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-undh-jacmel",
    "resourceId": "res-006",
    "name": "UNDH — UDERS de Jacmel",
    "shortName": "UNDH Jacmel",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud-Est",
    "commune": "Jacmel",
    "neighborhood": "Jacmel",
    "address": "Jacmel, Sud-Est",
    "coordinates": [
      -72.5349,
      18.2335
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UNDH — réseau des UDERS",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Campus universitaire catholique reconnu",
    "referenceBody": "MENFP / MSPP",
    "website": "https://undh.edu.ht/les-uders/",
    "phone": null,
    "programs": [
      "Sciences infirmières",
      "Sciences de l’éducation",
      "Gestion & Administration (à confirmer par campus)"
    ],
    "admissionConditions": "Baccalauréat complet et concours / dossier UNDH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Campus universitaire de l’UNDH implanté à Jacmel pour le département du Sud-Est.",
    "logoBg": "#B45309"
  },
  {
    "id": "edu-edsej-jacmel",
    "resourceId": "res-003",
    "name": "UEH — École de Droit et des Sciences Économiques de Jacmel (EDSEJ)",
    "shortName": "EDSEJ-UEH",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Sud-Est",
    "commune": "Jacmel",
    "neighborhood": "Jacmel",
    "address": "Jacmel, Sud-Est",
    "coordinates": [
      -72.5369,
      18.2358
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH — entités régionales",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Entité régionale de l’UEH",
    "referenceBody": "UEH / MENFP",
    "website": "https://ueh.edu.ht/",
    "phone": null,
    "programs": [
      "Sciences juridiques (Droit)",
      "Sciences économiques"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée UEH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "École publique universitaire de droit et d’économie de l’UEH dans le Sud-Est.",
    "logoBg": "#21165F"
  },
  {
    "id": "edu-cfp-jacmel",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle INFP & Arts pratiques de Jacmel",
    "shortName": "CFP Jacmel",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Sud-Est",
    "commune": "Jacmel",
    "neighborhood": "Jacmel",
    "address": "Jacmel, Sud-Est (répertoire INFP)",
    "coordinates": [
      -72.5322,
      18.2345
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — Sud-Est",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Artisanat d’art & menuiserie",
      "Hôtellerie & tourisme pratique",
      "Bureautique & électricité"
    ],
    "admissionConditions": "À confirmer directement auprès du centre et sur infp.gouv.ht/centres.",
    "duration": "6 mois à 2 ans selon module",
    "tuition": null,
    "summary": "Formations professionnelles et ateliers semi-professionnels courts à Jacmel.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-eni-jeremie",
    "resourceId": "res-002",
    "name": "UEH / MSPP — École Nationale d’Infirmières de Jérémie",
    "shortName": "ENI Jérémie",
    "category": "techniques",
    "categories": [
      "techniques",
      "universites"
    ],
    "department": "Grand'Anse",
    "commune": "Jérémie",
    "neighborhood": "Jérémie",
    "address": "Jérémie, Grand'Anse",
    "coordinates": [
      -74.1161,
      18.6458
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UEH / MSPP — écoles nationales d’infirmières",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "École publique en sciences infirmières",
    "referenceBody": "MSPP / UEH",
    "website": "https://mspp.gouv.ht/universites-ecoles-reconnues",
    "phone": null,
    "programs": [
      "Sciences infirmières",
      "Soins de santé communautaire"
    ],
    "admissionConditions": "Baccalauréat complet et concours d’entrée MSPP/UEH.",
    "duration": "4 ans (à confirmer)",
    "tuition": null,
    "summary": "École publique formant les professionnel(le)s en soins infirmiers dans la Grand'Anse.",
    "logoBg": "#7C3AED"
  },
  {
    "id": "edu-undh-jeremie",
    "resourceId": "res-006",
    "name": "UNDH — UDERS de Jérémie",
    "shortName": "UNDH Jérémie",
    "category": "universites",
    "categories": [
      "universites"
    ],
    "department": "Grand'Anse",
    "commune": "Jérémie",
    "neighborhood": "Jérémie",
    "address": "Jérémie, Grand'Anse",
    "coordinates": [
      -74.1194,
      18.6442
    ],
    "coordPrecision": "commune",
    "verificationStatus": "confirmed",
    "verificationSource": "UNDH — réseau des UDERS",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Campus universitaire catholique reconnu",
    "referenceBody": "MENFP / MSPP",
    "website": "https://undh.edu.ht/les-uders/",
    "phone": null,
    "programs": [
      "Sciences de l’éducation",
      "Sciences administratives",
      "Sciences de la santé (à confirmer)"
    ],
    "admissionConditions": "Baccalauréat complet et concours / dossier UNDH.",
    "duration": "4 ans (Licence)",
    "tuition": null,
    "summary": "Campus régional de l'Université Notre-Dame d'Haïti en Grand'Anse.",
    "logoBg": "#B45309"
  },
  {
    "id": "edu-cfp-jeremie",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle & semi-pro INFP de Jérémie",
    "shortName": "CFP Jérémie",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Grand'Anse",
    "commune": "Jérémie",
    "neighborhood": "Jérémie",
    "address": "Jérémie, Grand'Anse (répertoire INFP)",
    "coordinates": [
      -74.1149,
      18.6431
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — Grand'Anse",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Métiers agricoles & agroforesterie",
      "Menuiserie & bâtiment",
      "Bureautique & coupe-couture"
    ],
    "admissionConditions": "Confirmer les sessions ouvertes et prérequis sur place.",
    "duration": "Formations courtes 6 mois à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Point de formation professionnelle et semi-professionnelle de la Grand'Anse.",
    "logoBg": "#0D9488"
  },
  {
    "id": "edu-cfp-miragoane",
    "resourceId": "res-024",
    "name": "Centre de formation professionnelle INFP des Nippes (Miragoâne)",
    "shortName": "CFP Nippes",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nippes",
    "commune": "Miragoâne",
    "neighborhood": "Miragoâne",
    "address": "Miragoâne, Nippes (répertoire INFP)",
    "coordinates": [
      -73.0861,
      18.4426
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire INFP — Nippes",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre répertorié INFP (à confirmer)",
    "referenceBody": "INFP",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Électricité & mécanique",
      "Agriculture & pêche côtière",
      "Plomberie & construction"
    ],
    "admissionConditions": "À confirmer directement auprès du centre et sur infp.gouv.ht/centres.",
    "duration": "1 à 2 ans (à confirmer)",
    "tuition": null,
    "summary": "Centre de formation professionnelle technique pour les jeunes du département des Nippes.",
    "logoBg": "#059669"
  },
  {
    "id": "edu-semi-miragoane",
    "resourceId": "res-024",
    "name": "Centre semi-professionnel & bureautique de Miragoâne",
    "shortName": "Atelier Nippes",
    "category": "techniques",
    "categories": [
      "techniques"
    ],
    "department": "Nippes",
    "commune": "Miragoâne",
    "neighborhood": "Miragoâne",
    "address": "Miragoâne, Nippes",
    "coordinates": [
      -73.0921,
      18.4429
    ],
    "coordPrecision": "commune",
    "verificationStatus": "to_verify",
    "verificationSource": "Répertoire local formation courte (à confirmer)",
    "verifiedAt": "2026-12-05",
    "recognitionLevel": "Centre de formation courte / semi-professionnelle",
    "referenceBody": "INFP (à confirmer)",
    "website": "https://infp.gouv.ht/centres",
    "phone": null,
    "programs": [
      "Bureautique & secrétariat",
      "Coupe, couture & pâtisserie",
      "Initiation informatique"
    ],
    "admissionConditions": "Formations modulaires courtes ; modalités à confirmer sur place.",
    "duration": "3 à 12 mois (à confirmer)",
    "tuition": null,
    "summary": "Formations semi-professionnelles courtes orientées vers l’insertion rapide dans les Nippes.",
    "logoBg": "#0D9488"
  }
]
