# 🎸 Guitar Practice Cloud

**Le cloud qui manque à votre ampli** : un petit réseau social de guitaristes
pour stocker ses backing tracks, les travailler avec un vrai lecteur de
musicien et les partager avec ses amis.

On importe une piste avec son tempo, sa tonalité et son genre, on choisit qui
peut l'écouter (moi seul, mes amis, tout le monde, ou quelques amis choisis),
puis on la travaille : ralentie sans changer la hauteur, en boucle sur un
passage difficile, avec métronome et gammes conseillées. Chaque séance peut
être notée dans un journal de pratique et partagée dans le fil de ses amis.

**Auteur :** JUNGERS Enzo — M1 MIAGE 2026-2027 (travail individuel)
Projet commencé avec les TP1 à TP3 d'Angular, puis étendu en mini-projet
à partir du TP4 (rapport détaillé : [REPORT.md](REPORT.md)).

## 🎬 Vidéo de démonstration

La vidéo de démonstration est jointe à la release du tag
**[`TP456`](https://github.com/Xelovnight/AngularM1_Miage_2026_2027_TP123/releases/tag/TP456)** :
(format `.webm`, lisible dans Chrome, Edge, Firefox ou VLC).

Elle montre la connexion, l'import d'une piste avec ses métadonnées, le lecteur
de travail, la recherche, l'ajout d'une amie, l'écoute de ses pistes, le partage
nominatif d'une piste privée, le fil d'activité vu des deux côtés, le journal de
pratique et la suppression.

---

## ✨ Points originaux

### 1. Un lecteur pensé pour travailler, pas seulement pour écouter
Tout est calculé dans le navigateur à partir du fichier déjà reçu :
- **vitesse 50–100 % sans changer la hauteur** (`playbackRate` + `preservesPitch`) ;
- **boucle A-B** posée en glissant sur la **forme d'onde**, décodée avec `OfflineAudioContext` ;
- **métronome calé sur le BPM × la vitesse** (92 BPM à 75 % → 69), programmé sur
  l'horloge Web Audio pour ne pas dériver comme un simple `setInterval` ;
- **gammes conseillées selon la tonalité**, dessinées sur un manche SVG, avec les
  notes bien nommées (Mi majeur en dièses, la « blue note » Eb en La blues).

### 2. Un contrôle d'accès fin, vérifié côté serveur partout
- Trois niveaux de visibilité (🔒 privé, 👥 amis, 🌐 public) et, pour une piste
  privée, un **partage nominatif** avec certains amis, révocable à tout moment.
- Le droit d'écoute est vérifié par le backend à chaque lecture, téléchargement
  et recherche : une piste n'apparaît jamais à quelqu'un qui ne peut pas l'écouter.
- Le **fil d'activité revérifie chaque événement à l'affichage** : une piste
  redevenue privée, supprimée, ou un ami retiré disparaissent du fil.
- Retirer un ami coupe aussi les partages dans les deux sens.

### 3. Un journal de pratique qui motive
- « Noter la séance » directement depuis le lecteur : la durée est proposée selon
  le temps réellement passé sur la piste, le tempo joué est ajouté automatiquement.
- Page Journal : temps total, **série de jours en cours** 🔥 et meilleure série,
  graphique des 7 derniers jours, historique.
- Partage facultatif dans le fil des amis (décoché par défaut).

### 4. Une identité « pédalier »
- Chaque piste est une **pédale d'effet** : couleur du boîtier selon le genre,
  **LED** de visibilité (rouge, ambre, vert), **potards** BPM et tonalité,
  interrupteur au pied pour lancer l'écoute.
- Menu latéral repliable, tiroir sur mobile ; aucune page ne déborde à 375 px.
- Accessibilité mesurée : contrastes WCAG de 4,9:1 à 14,9:1, focus clavier
  visible, `prefers-reduced-motion` respecté, aucune information portée par la
  couleur seule.

### 5. Des règles métier testables sans base de données
- Les règles d'accès, de recherche, d'amitié, de partage, d'activité et de
  séries de jours sont des **fonctions pures** (`backend/src/rules/`), testées
  sans MongoDB grâce à un petit évaluateur de filtres MongoDB écrit pour les tests.
- **94 tests backend et 208 tests frontend**, tous au vert.
- Deux bugs réels trouvés et corrigés avec un test qui échoue sans la correction :
  déconnexion à chaque rechargement (dépendance circulaire `NG0200` entre
  `AuthService` et l'intercepteur) et noms de fichiers accentués abîmés par Multer.

### En chiffres

| | Fin du TP3 | Fin du projet |
|---|---|---|
| Tests backend (`node --test`) | 7 | **94** |
| Tests frontend (Vitest) | 13 | **208** |
| Routes API | 9 | **26** |
| Pages Angular | 4 | **9** |

---

## Fonctionnalités détaillées, étape par étape

### TP1 — Authentification et profil
- Inscription et connexion avec formulaires réactifs et messages de validation.
- JWT conservé dans `localStorage`, utilisateur courant exposé par le Signal `currentUser`.
- Ajout automatique du header `Authorization: Bearer …` par un intercepteur HTTP.
- Routes `/tracks` et `/profile` protégées par un guard.
- Consultation du profil (`GET /api/users/me`) et modification du nom (`PUT /api/users/me`).
- Déconnexion et retour vers `/login` en cas de `401` (token invalide ou expiré).

### TP2 — Bibliothèque, upload et lecture audio
- Pagination côté serveur (`GET /api/tracks?page=…&limit=5`) avec boutons Précédent / Suivant.
- État de la page en Signals : `tracks`, `page`, `pages`, `loading`, `error`.
- Upload multipart (`audio` + `title`) avec validation préalable du type MIME et de la taille (25 Mo max).
- Morceaux affichés en cards : titre, nom original, format, taille et date lisibles.
- Lecture authentifiée : `HttpClient` → `Blob` → `URL.createObjectURL` → `<audio>`,
  avec révocation des ObjectURL et messages d'erreur audio compréhensibles.

### TP3 — Fiabilisation
- Suppression d'une piste avec confirmation, protection contre le double clic et notifications SnackBar.
- Gestion d'une piste déjà supprimée ou appartenant à un autre utilisateur (`404`).
- Barre de progression de l'upload via les événements HTTP (`reportProgress`, `observe: 'events'`).
- Premiers tests automatisés (13 frontend avec Vitest, 7 backend avec `node:test`), sans dépendance à MongoDB — total actuel en fin de liste.

### TP4 — Mini-projet (étape 1)
- Visibilité des pistes : privée, amis ou publique, modifiable depuis la carte de la piste.
- Métadonnées musicales : BPM, tonalité, genre et tags, à l'upload et en édition.
- Page **Explorer** : pistes publiques récemment ajoutées, avec leur auteur.
- Contrôle d'accès à l'audio selon la visibilité ; backend découpé en routers et règles métier pures.

### TP4 — Mini-projet (étape 2)
- Recherche dans l'Explorer : texte libre (titre, tags, genre, auteur), périmètre, genre, tonalité et intervalle de BPM.
- Lancement automatique après une pause de saisie ; clic sur un tag = recherche de ce tag.
- Seules les pistes que l'utilisateur a le droit d'écouter peuvent apparaître dans les résultats.

### TP4 — Mini-projet (étape 3)
- Page **Amis** : rechercher un utilisateur (nom ou email exact), l'inviter, accepter ou refuser une invitation, annuler une invitation envoyée, retirer un ami.
- Nombre d'invitations reçues affiché dans la navigation.
- Les pistes « Amis » deviennent réellement accessibles aux amis ; retirer un ami coupe cet accès.

### TP4 — Mini-projet (étape 4)
- Partager une piste privée avec certains amis (bouton 🔗), voir ses destinataires et arrêter un partage (✕).
- Page **Partagés avec moi** : pistes « Amis » de mes amis et pistes qu'ils m'ont partagées nommément.
- Retirer un ami supprime les partages entre les deux personnes.

### TP4 — Mini-projet (étape 5)
- Page **Activité** : pistes publiées par mes amis, pistes qu'ils me partagent, invitations acceptées, du plus récent au plus ancien avec « Voir plus ».
- Chaque événement est revérifié à l'affichage : une piste redevenue privée, supprimée ou un ancien ami disparaissent du fil.

### TP4 — Mini-projet (étape 6, finitions)
- Bouton **⬇ Télécharger** dans le lecteur (mêmes droits que l'écoute).
- Nettoyage du typage des erreurs HTTP et vérification de toutes les pages sur ordinateur et mobile.

### Identité et lecteur de travail
- Thème « pédalier » : menu latéral repliable (tiroir sur mobile), pistes en pédales d'effet (couleur = genre, LED = visibilité).
- Lecteur de travail : **vitesse** 50–100 % sans changer la hauteur, **boucle A-B**, **métronome** calé sur le BPM × la vitesse, **gammes** conseillées selon la tonalité sur un manche, **forme d'onde** cliquable.
- Accessibilité : contrastes vérifiés, focus clavier visible, `prefers-reduced-motion` respecté.
- Corrigé : déconnexion à chaque rechargement de page, noms de fichiers accentués.

### Journal de pratique
- « Noter la séance » depuis le lecteur : durée proposée selon le temps passé sur la piste, tempo réellement joué et note libre.
- Page **Journal** : temps total, séances, série de jours en cours et meilleure série, graphique des 7 derniers jours, historique.
- Partage facultatif dans le fil des amis (décoché par défaut, visible seulement si la piste leur est accessible).
- **208 tests frontend et 94 tests backend.** Rapport complet, bilan et résultats des tests : [REPORT.md](REPORT.md).

---

## Stack technique

| Partie | Technologies |
|---|---|
| Frontend | Angular 22 (composants standalone, `inject()`, Signals, Reactive Forms, `@if` / `@for`), RxJS, Vitest |
| Backend | Node.js, Express 5, Mongoose 9, Multer 2, JWT (`jsonwebtoken`), `bcryptjs` |
| Base de données | MongoDB Atlas |

## Architecture

```text
Composant Angular → Service Angular → HttpClient → authInterceptor (JWT)
      → proxy /api (localhost:4200) → API Express (localhost:3000) → MongoDB Atlas
```

Angular ne communique jamais directement avec MongoDB. Les fichiers audio sont
stockés sur le disque du backend (`backend/data/uploads`), leurs métadonnées
dans MongoDB.

```text
.
├── backend/
│   ├── src/
│   │   ├── server.js          # connexion MongoDB et démarrage
│   │   ├── app.js             # middlewares globaux, montage des routers
│   │   ├── routes/            # auth, users, tracks, friends, activity, practice
│   │   ├── services/          # requêtes réutilisées (amis, partages, événements d'activité)
│   │   ├── middlewares/       # JWT, Multer
│   │   ├── rules/             # règles métier pures (accès, validation, journal et séries de jours)
│   │   └── models/            # schémas Mongoose (User, Track, Friendship, Activity, PracticeSession)
│   ├── test/                  # tests HTTP et tests des règles métier
│   └── test-support/          # outils des tests (évaluateur de filtres MongoDB)
├── frontend-starter/
│   ├── proxy.conf.json        # redirige /api vers le backend
│   ├── fichiers-audio-de-test/
│   └── src/app/
│       ├── components/        # app, login, register, profile, tracks, explore, friends, shared, activity, journal
│       ├── shared/
│       │   ├── services/      # AuthService, TrackService, FriendService, ActivityService, PracticeService, SnackbarService
│       │   ├── guards/        # authGuard
│       │   ├── interceptors/  # authInterceptor
│       │   ├── components/    # SnackBar, TrackCard, AudioPlayer, ShareDialog, Waveform,
│       │   │                  # Metronome, ScaleViewer, PracticeLogger
│       │   ├── utils/         # fonctions pures : formatage, couleur par genre, métronome,
│       │   │                  # gammes, forme d'onde, boucle A-B
│       │   └── models/        # User, Track, Friend, Activity, Practice, Page, AuthResponse
│       └── routes.ts
├── API_CONTRACT.md
├── REPORT.md
└── RAPPORT_IA_MODELE.md
```

---

## Installation et lancement

### Prérequis
- Node.js 22 ou plus récent (une version LTS est recommandée) ;
- un cluster MongoDB Atlas avec un utilisateur de base de données (voir [ATLAS_SETUP.md](ATLAS_SETUP.md)).

### 1. Backend

```bash
cd backend
cp .env.example .env
```

Compléter `backend/.env` :

```env
MONGODB_URI=mongodb+srv://UTILISATEUR:MOT_DE_PASSE@CLUSTER.mongodb.net/guitar-practice-cloud?retryWrites=true&w=majority
JWT_SECRET=une-longue-chaine-aleatoire
PORT=3000
```

> `node --env-file` ne remplace pas une variable par sa valeur à l'intérieur
> d'une autre : l'identifiant et le mot de passe doivent être écrits directement
> dans `MONGODB_URI` (caractères spéciaux encodés, par exemple `@` → `%40`).

```bash
npm install
npm start
```

L'API répond sur `http://localhost:3000` ; vérifier avec `GET /api/health`.

### 2. Frontend

Dans un second terminal :

```bash
cd frontend-starter
npm install
npm start
```

Ouvrir `http://localhost:4200`. Compte de démonstration : `demo@example.com` / `Demo1234!`.

### Dépannage : `querySrv ECONNREFUSED`

Sous Windows, Node peut ne pas réussir la résolution DNS SRV d'une URI
`mongodb+srv://` alors que le réseau fonctionne. Il suffit alors d'utiliser
la chaîne de connexion standard `mongodb://hôte1:27017,hôte2:27017,hôte3:27017/…?ssl=true&replicaSet=…&authSource=admin`,
qui ne dépend pas de cette résolution.

---

## Tests et build

```bash
cd frontend-starter
npm test
```

```bash
cd frontend-starter
npm run build
```

```bash
cd backend
npm test
```

Les tests frontend simulent les réponses HTTP (`HttpTestingController` ou
services mockés) : ils vérifient URL, méthodes, paramètres, headers et états
de l'interface sans backend ni base de données.

Les tests backend vérifient les règles métier (fonctions pures de
`backend/src/rules/`) sans MongoDB, ainsi que les réponses HTTP qui précèdent
tout accès à la base.

| Fichier de test | Ce qui est vérifié |
|---|---|
| `auth.service.spec.ts`, `auth.interceptor.spec.ts`, `auth.guard.spec.ts` | connexion, header `Authorization`, protection des routes |
| `track.service.spec.ts`, `friend.service.spec.ts`, `activity.service.spec.ts` | URL, méthode, paramètres et corps de chaque appel HTTP |
| `tracks-page.spec.ts` | upload, modification, partage, suppression, erreurs et double clic |
| `explore-page.spec.ts` | récemment ajoutés, recherche avec délai de saisie et filtres |
| `friends-page.spec.ts` | recherche d'utilisateurs, invitations, retrait d'un ami |
| `shared-page.spec.ts`, `activity-page.spec.ts` | listes paginées, « Voir plus », erreurs |
| `track-card`, `share-dialog`, `audio-player` (`*.component.spec.ts`) | affichage et événements des composants partagés, téléchargement |
| `track-format`, `friend-relation`, `activity-format`, `practice-format`, `genre-color` (`*.spec.ts`) | fonctions de formatage pures |
| `metronome`, `scales`, `waveform`, `practice-loop` (`*.spec.ts`) | calculs du lecteur de travail : tempo, gammes, forme d'onde, boucle A-B |
| `practice-logger`, `journal-page`, `practice.service` | séance notée depuis le lecteur, statistiques, suppression, pagination |
| `backend/test/api.test.js` | `401`, `400` et `404` de toutes les routes, upload refusé sans fichier orphelin |
| `backend/test/*-rules.test.js` | accès aux pistes, recherche, amis, partage, fil d'activité, journal et séries de jours |

Détail par fichier et résultats : section 10 de [REPORT.md](REPORT.md).

---

## API

Toutes les routes sont préfixées par `/api`. Détails complets dans [API_CONTRACT.md](API_CONTRACT.md).

| Méthode | Route | Auth | Réponse |
|---|---|---|---|
| GET | `/health` | — | `{ "status": "ok" }` |
| POST | `/auth/register` | — | `201 { token, user }` |
| POST | `/auth/login` | — | `200 { token, user }` |
| GET | `/users/me` | JWT | `200 User` |
| PUT | `/users/me` | JWT | `200 User` |
| GET | `/users/search?q=…` | JWT | `200 PublicUser[]` |
| GET | `/friends` | JWT | `200 FriendsOverview` |
| POST | `/friends/requests` (`{userId}`) | JWT | `201` / `200 {friendshipId,status}` |
| POST | `/friends/requests/:id/accept` | JWT | `200 {friendshipId,status}` |
| DELETE | `/friends/requests/:id` | JWT | `204` |
| DELETE | `/friends/:userId` | JWT | `204` |
| GET | `/activity?limit=10&before=…` | JWT | `200 { items, nextBefore }` |
| POST | `/practice` (`{trackId,minutes,bpm?,speed?,note?,shared?,practicedAt?}`) | JWT | `201 PracticeSession` |
| GET | `/practice?limit=10&before=…` | JWT | `200 { items, nextBefore }` |
| GET | `/practice/stats?tz=…` | JWT | `200 PracticeStats` |
| DELETE | `/practice/:id` | JWT | `204` |
| GET | `/tracks?page=1&limit=5` | JWT | `Page<Track>` |
| GET | `/tracks/public?page=1&limit=10` | JWT | `Page<Track>` |
| GET | `/tracks/search?q=…&scope=…&genre=…&key=…&bpmMin=…&bpmMax=…` | JWT | `Page<Track>` |
| GET | `/tracks/shared-with-me?page=1&limit=10` | JWT | `Page<Track>` |
| POST | `/tracks` (multipart `audio`, `title`, `visibility`, `bpm`, `key`, `genre`, `tags`) | JWT | `201 Track` |
| PATCH | `/tracks/:id` (JSON métadonnées) | JWT | `200 Track` |
| PUT | `/tracks/:id/shares` (`{userIds}`) | JWT | `200 Track` |
| DELETE | `/tracks/:id/shares/:userId` | JWT | `200 Track` |
| GET | `/tracks/:id/audio` | JWT | flux audio |
| DELETE | `/tracks/:id` | JWT | `204` |

Formats audio acceptés : MP3, WAV, OGG, M4A — 25 Mo maximum.

---

## Sécurité

- Le fichier `backend/.env` (URI MongoDB, secret JWT) n'est jamais commité ni copié dans Angular.
- Les mots de passe sont hachés avec `bcrypt` côté backend ; ni mot de passe ni JWT ne sont journalisés.
- Le guard et l'interface Angular améliorent l'expérience, mais c'est le backend qui vérifie
  réellement le JWT, le propriétaire de chaque piste (modification et suppression)
  et le droit d'écoute selon la visibilité.

## Documents

- [SUJET_ETUDIANT_TP1.md](SUJET_ETUDIANT_TP1.md), [SUJET_ETUDIANT_TP2.md](SUJET_ETUDIANT_TP2.md), [SUJET_ETUDIANT_TP3.md](SUJET_ETUDIANT_TP3.md) : sujets des TP ;
- [REPORT.md](REPORT.md) : rapport du mini-projet (étapes, choix, bilan et résultats des tests) ;
- [API_CONTRACT.md](API_CONTRACT.md) : contrat HTTP ;
- [ATLAS_SETUP.md](ATLAS_SETUP.md) : configuration de MongoDB Atlas ;
- [RAPPORT_IA_MODELE.md](RAPPORT_IA_MODELE.md) : rapport d'usage de l'assistant IA, réponses aux questions et preuves Network ;
- [CONSEILS_POUR_UTIISER_ASSISTANT_AI.md](CONSEILS_POUR_UTIISER_ASSISTANT_AI.md) : bonnes pratiques avec un assistant IA.
