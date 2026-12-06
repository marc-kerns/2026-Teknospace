# TeknoSpace — orientation scolaire en Haïti

> **Frontier (Ayiti AI 2026) : « Agents pour l'économie réelle »**
> **Thème : « L'IA au-delà des conditions idéales »**

TeknoSpace accompagne les élèves du Nouveau Secondaire (choix des quatre filières
SMP, SVT, SES, LLA) **et les personnes qui ont déjà terminé le secondaire** :
étudiants, diplômés et personnes souhaitant apprendre ou se perfectionner. La
plateforme s'adapte à la situation académique de chacun — filières, universités,
écoles techniques et professionnelles, écoles de langues, formations et bourses —
pour préparer son avenir **même sans connexion stable ni courant**. Notre réponse au
thème est la résilience : le site fonctionne hors ligne (PWA), se resynchronise au
retour du réseau, et reste léger pour les petits téléphones.

---

## Stack

- **Frontend** : React 18 + Vite + Tailwind (`.jsx`), PWA (service worker), 4 langues.
- **Cartographie (EduMaps)** : MapLibre GL JS (`maplibre-gl`) 2D/3D, géocodage Nominatim, découverte OSM Overpass et itinéraires OSRM.
- **Backend** : fonctions serverless Vercel (`api/`) — Node (également servies en local via le middleware Vite sur `/api/*`).
- **Conseiller IA** : DeepSeek (`deepseek-chat`, compatible OpenAI) pour une orientation adaptative selon le profil ; recherche Web **Tavily** (clé côté serveur) pour retrouver des ressources réelles (cours, documentations, livres, vidéos).
- **Base de données** : Neon PostgreSQL (via `@neondatabase/serverless`).
- **Auth admin** : cookie httpOnly signé (HMAC-SHA256) + mot de passe haché (`bcryptjs`).

## Comptes

Le compte administrateur initial est créé par le seed avec `ADMIN_USERNAME` et
`ADMIN_PASSWORD`. Aucun mot de passe administrateur par défaut n’est fourni.
Définissez un mot de passe aléatoire d’au moins 12 caractères dans l’environnement
avant d’exécuter le seed; son empreinte est enregistrée dans la base.

---

## Démarrer en local (sans base de données)

Le site fonctionne en **mode démo** (données embarquées + `localStorage`) sans backend :

```bash
npm install
npm run dev
```

Accédez à <http://localhost:3000>. L’espace administrateur est disponible à
<http://localhost:3000/admin> et la carte interactive à <http://localhost:3000/edumaps> (ou `/carte`).
En mode démo, les modifications restent locales au navigateur et ne sont pas enregistrées
dans une base de données.

## Brancher la base de données (persistance réelle)

### 1. Créer la base Neon

1. Dans Vercel, ouvrez le projet, puis **Storage** → **Create Database** → **Neon**.
2. Vérifiez que la variable `DATABASE_URL` est disponible pour le projet.
3. Récupérez sa valeur avec `vercel env pull` ou depuis le tableau de bord Vercel.

### 2. Configurer l'environnement local

```bash
Copy-Item .env.example .env
# renseignez DATABASE_URL, SESSION_SECRET, ADMIN_USERNAME et ADMIN_PASSWORD
```

### 3. Exécuter le seed

Le seed crée les tables, initialise le compte administrateur avec les variables
`ADMIN_USERNAME` et `ADMIN_PASSWORD`, puis insère les filières et les ressources
depuis `src/data/demo/*.json`. Le mot de passe doit comporter au moins 12 caractères
et est haché avant son enregistrement. Le seed est **idempotent** : le contenu est
actualisé, mais le mot de passe d’un compte déjà existant n’est pas écrasé.

```bash
npm run seed
# ou définissez DATABASE_URL et ADMIN_PASSWORD avant d'exécuter le script
```

### 4. Relancer

```bash
vercel dev   # exécute les fonctions api/ en local avec ton .env
```

Quand `/api/health` renvoie `{ "ok": true }`, le frontend bascule automatiquement du
mode démo vers le backend réel : les données viennent de la base et les modifications
admin sont persistantes.

> **Basculer vers Turso** (SQLite compatible) est possible en remplaçant l'adaptateur
> `server/db.js` par `@libsql/client` ; la logique reste identique. Neon est retenu ici
> car c'est l'intégration Vercel la plus documentée.

---

## Déployer sur Vercel

1. Poussez la branche du projet sur GitHub.
2. Dans Vercel, sélectionnez **Add New Project**, puis importez le dépôt.
3. Vérifiez que le framework **Vite** est détecté; `vercel.json` configure le build.
4. Configurez les variables d’environnement :
   - `DATABASE_URL` (créée par l'intégration Neon)
   - `SESSION_SECRET` (valeur aléatoire d’au moins 32 caractères)
   - `DEEPSEEK_API_KEY` (conseiller IA, fournisseur DeepSeek `deepseek-chat`)
   - `TAVILY_API_KEY` et `WEB_SEARCH_PROVIDER=tavily` (recherche Web réelle du conseiller)
5. Définissez `ADMIN_USERNAME` et un `ADMIN_PASSWORD` aléatoire d’au moins 12 caractères
   dans l’environnement utilisé pour le seed.
6. Déployez, puis exécutez le seed **une fois** avec `DATABASE_URL` et `ADMIN_PASSWORD`
   configurés : `npm run seed`.
7. Vérifiez `/api/health` sur le domaine du projet; la réponse doit indiquer `"ok": true`.

> 💡 Le seed peut être relancé pour actualiser le contenu de départ sans écraser un mot de passe existant.
> Pour la démonstration, conservez également une version locale (`npm run dev`) comme solution de secours.

---

## Structure du projet

```
api/                     # Fonctions serverless Vercel (backend)
  health.js              #   état de la base (public)
  auth/                  #   login, logout, me, change-password
  filieres.js            #   GET public + PUT admin (document complet)
  resources.js           #   GET catalogue + POST admin
  resources/[id].js      #   GET/PUT/DELETE d'une ressource
  resources/categories.js
  team.js                #   équipe (GET public + CRUD admin)
  admin/                 #   stats, audit, users
  chat.js                #   assistant IA (héritage Gemini, clé côté serveur)
ts-agent-01/             # Conseiller IA adaptatif (DeepSeek + recherche Tavily)
  agent/                 #   orchestration, prompt système, garde-fous (anti-fuite)
  tools/                 #   searchWeb.ts (recherche Tavily), outils du brain
  api/agent.ts           #   route /api/agent (profil anonymisé + validation)
  tests/                 #   tests unitaires (node --test)
server/                  # Code partagé (non servi)
  db.js                  #   adaptateur Neon (pool)
  auth.js                #   session HMAC + bcrypt
  content.js             #   lecture/écriture des documents JSONB
  schema.sql             #   schéma PostgreSQL
  audit.js, http.js, config.js
scripts/
  seed.mjs               # Crée tables + seed (admin + contenu)
src/
  components/
    edumaps/             # EduMapsCanvas, Sidebar, Search, Sheet, CompareModal, NavigationHud
  data/
    demo/*.json          # données de seed (filières + ressources)
    edumaps/             # départements, 3 catégories, 64 établissements en Haïti
  lib/
    api.js               # bascule auto online/offline
    httpApi.js           # client HTTP réel (avec repli démo)
    demoApi.js           # mode hors ligne (localStorage)
    resourceShape.js     # forme canonique d'une ressource (partagée)
    edumaps/             # géocodage Nominatim, style MapLibre, routage OSRM, favoris
  pages/
    Home.jsx             # page d'atterrissage (Horizon IA)
    EduMaps.jsx          # carte interactive 2D/3D des établissements (Haïti)
    Roadmap.jsx          # « Ma feuille de route » (objectif + étapes, persistance locale)
    Admin.jsx            # espace administrateur
```

## Origine et évolution du projet

> **TeknoSpace est issu d’un travail préparatoire d’environ un mois autour d’une première application d’orientation scolaire appelée Edupath AI.** Avant le hackathon, notre équipe avait déjà conçu et développé une première version fonctionnelle de cette application, destinée à accompagner les élèves du secondaire en Haïti dans leurs choix académiques et professionnels.
>
> Initialement, le concours prévoyait une période de développement limitée à 48 heures. Les organisateurs ayant finalement autorisé la prise en compte des préparatifs réalisés avant le concours, notre équipe a pu s’appuyer sur le travail déjà accompli pour poursuivre et accélérer le développement durant les 48 heures du hackathon.
>
> Cette période a été consacrée à faire évoluer la première version : amélioration de l’interface et de l’expérience utilisateur, enrichissement des fonctionnalités, développement des outils d’orientation, adaptation des recommandations, intégration de nouvelles possibilités et transformation progressive de l’identité du projet pour aboutir à TeknoSpace.
>
> La première version d’Edupath AI, telle qu’elle existait avant le concours, reste consultable à titre de référence : https://edupath-ai-wine.vercel.app/
>
> **Le projet actuel est ainsi le résultat de deux étapes complémentaires : un mois de préparation et de développement en amont, suivi de 48 heures d’amélioration et d’évolution pendant le hackathon, conformément à l’autorisation accordée par les organisateurs.**

---

## Réutilisation du code et inventaire Edupath AI

L’inventaire ci-dessous recense **tous les fichiers suivis par Git dans la base
Edupath AI au moment de la reprise**. Il décrit le projet source, pas une promesse
que chaque fichier a été intégré tel quel : le frontend a servi de base, tandis
que les éléments liés à l’ancien serveur et à ses comptes ont été remplacés ou
adaptés à l’architecture actuelle de TeknoSpace. Les dépendances installées
(`node_modules`), les fichiers compilés (`dist`) et les fichiers locaux non suivis
par Git ne font pas partie de cet inventaire.

```text
.
├── .env.demo
├── .env.example
├── .env.production
├── .gitignore
├── README.md
├── index.html
├── knowledge_repertoire.md
├── package-lock.json
├── package.json
├── postcss.config.js
├── system_prompt.md
├── tailwind.config.js
├── vercel.json
├── vite.config.js
├── api/
│   └── chat.js
├── public/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon.svg
│   ├── manifest.webmanifest
│   ├── robots.txt
│   └── sw.js
├── scripts/
│   ├── knowledge-add.mjs
│   └── knowledge-check.mjs
├── server/
│   ├── agent/
│   │   ├── index.js
│   │   ├── llm.js
│   │   ├── systemPrompt.js
│   │   └── tools.js
│   ├── app.js
│   ├── config.js
│   ├── data/
│   │   ├── filieres.json
│   │   └── resources.json
│   ├── db.js
│   ├── index.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── validation.js
│   ├── routes/
│   │   ├── admin.js
│   │   ├── auth.js
│   │   ├── chat.js
│   │   ├── documents.js
│   │   ├── filieres.js
│   │   ├── resources.js
│   │   └── test.js
│   ├── seed.js
│   ├── services/
│   │   ├── documents.js
│   │   ├── importExport.js
│   │   ├── resources.js
│   │   ├── searchIndex.js
│   │   ├── seed.js
│   │   ├── series.js
│   │   ├── sessions.js
│   │   └── users.js
│   ├── storage/
│   │   └── .gitkeep
│   └── tests/
│       ├── access.test.js
│       └── test-mode-off.test.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── components/
    │   ├── Badge.jsx
    │   ├── ChatWidget.jsx
    │   ├── CollapsibleSection.jsx
    │   ├── DisclaimerBanner.jsx
    │   ├── EmptyState.jsx
    │   ├── ErrorBoundary.jsx
    │   ├── FilieresSubnav.jsx
    │   ├── LanguageSwitcher.jsx
    │   ├── Layout.jsx
    │   ├── LoadingState.jsx
    │   ├── Logo.jsx
    │   ├── Modal.jsx
    │   ├── PageHeader.jsx
    │   ├── ProgressRing.jsx
    │   ├── ResourceCard.jsx
    │   ├── SeriesCard.jsx
    │   ├── TestModeBanner.jsx
    │   ├── TestModeEntry.jsx
    │   ├── admin/
    │   │   ├── ResourceFormModal.jsx
    │   │   └── SeriesFormModal.jsx
    │   └── chat/
    │       ├── ChatPanel.jsx
    │       └── MarkdownLite.jsx
    ├── context/
    │   └── AppContext.jsx
    ├── data/
    │   ├── demo.js
    │   ├── demo/
    │   │   ├── filieres.json
    │   │   └── resources.json
    │   └── scoring.js
    ├── i18n/
    │   ├── en.js
    │   ├── es.js
    │   ├── fr.js
    │   └── ht.js
    ├── lib/
    │   ├── api.js
    │   ├── chatAgentClient.js
    │   ├── chatClient.js
    │   ├── demoApi.js
    │   ├── demoChat.js
    │   ├── demoDocuments.js
    │   ├── demoStore.js
    │   ├── display.js
    │   ├── journey.js
    │   ├── search.js
    │   └── storage.js
    ├── pages/
    │   ├── AdminResources.jsx
    │   ├── Assessment.jsx
    │   ├── Assistant.jsx
    │   ├── Auth.jsx
    │   ├── BeforeStart.jsx
    │   ├── ChangePassword.jsx
    │   ├── Chat.jsx
    │   ├── Dashboard.jsx
    │   ├── FiliereChooser.jsx
    │   ├── FiliereComparator.jsx
    │   ├── FiliereDetail.jsx
    │   ├── FiliereGuide.jsx
    │   ├── FiliereGuideSummary.jsx
    │   ├── FiliereOldNew.jsx
    │   ├── FiliereOverview.jsx
    │   ├── FilierePedagogique.jsx
    │   ├── FiliereSources.jsx
    │   ├── FiliereTech.jsx
    │   ├── Help.jsx
    │   ├── Home.jsx
    │   ├── MesPistes.jsx
    │   ├── MyDocuments.jsx
    │   ├── MyPath.jsx
    │   ├── NotFound.jsx
    │   ├── Onboarding.jsx
    │   ├── Privacy.jsx
    │   ├── Profile.jsx
    │   ├── Progress.jsx
    │   ├── ResourceDetail.jsx
    │   └── Resources.jsx
    └── theme/
        └── theme.css
```

## EduMaps Haïti (`/edumaps` et `/carte`)

- **Carte 2D/3D** : propulsée par MapLibre GL JS avec verrouillage géographique sur Haïti et worker local compatible Vite dev/build.
- **Catalogue & filtres** : 10 départements, 3 catégories (universités, écoles techniques & professionnelles, écoles de langues) et 64 établissements (statut vérifié, partiel ou à vérifier).
- **Découverte & navigation** : recherche Nominatim, points d'intérêt OSM Overpass, calcul d'itinéraires multi-modes OSRM avec guidage pas à pas, comparateur, favoris locaux et partage.

## Profils & parcours d'orientation

La situation académique de l'utilisateur (`ns3`, `ns4`, `fini_secondaire`,
`universite`, `diplome`, `apprentissage`) est la **source de vérité** du profil :
toute modification se propage immédiatement (sans rechargement) vers l'accueil,
Explorer (`/explorer`), le tableau de bord, le comparateur et le conseiller IA.

- **Explorer adaptatif** : les élèves du Nouveau Secondaire découvrent les quatre
  filières (SMP, SVT, SES, LLA) ; les profils post-secondaires voient directement
  les universités, écoles techniques et écoles de langues.
- **Tableau de bord personnalisé** : bienvenue, résumé, objectifs, recommandations,
  progression, ressources enregistrées et prochaine action — adaptés à la situation.
- **Ma feuille de route** (`/feuille-de-route`) : objectif, étapes, compétences,
  formations et ressources ; progression enregistrée localement et reprise après
  reconnexion.
- **Comparateur** : les quatre filières pour le secondaire, plus un accès EduMaps /
  conseiller pour les profils post-secondaires.
- **Questionnaire d'intérêts** : enrichit le profil et alimente les recommandations
  du conseiller, sans jamais imposer une orientation.

## Sources des données

- **Filières** : les quatre séries générales **SVT, SMP, SES, LLA** sont présentées
  dans l'expérience utilisateur (les séries technologiques STI, STT, STDR, STMS, SI,
  annoncées par le MENFP en sept. 2024, restent conservées dans les données sans être
  mises en avant). Source : MENFP <https://menfp.gouv.ht/>.
- **Ressources** : universités, formations, bourses, emploi — datées et sourcées
  (vérifiées le 08/11/2026).

Règle de transparence : on n'invente ni frais, ni dates, ni promesses d'admission.
Chaque ressource affiche sa source et sa date de vérification ; en cas de doute, le
site renvoie vers le MENFP et les établissements.
