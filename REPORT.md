# Rapport TP4 — Mini-projet Guitar Practice Cloud

**Auteur :** JUNGERS Enzo — M1 MIAGE 2026-2027
**Branche :** `tp456`

## Résumé

Le prototype des TP1 à TP3 est devenu un **petit réseau social de partage de backing tracks de guitare**. Chaque piste porte des métadonnées musicales : BPM, tonalité, genre et tags. Elle peut être **privée**, visible par **mes amis** ou **publique**, et une piste privée peut être **partagée nommément** avec certains amis.

L'application propose :

- une page Explorer, avec les **pistes récemment ajoutées** et une **recherche** multicritère ;
- la gestion des **amis** : invitation, acceptation, refus, retrait ;
- le **partage** d'une piste et son **arrêt** ;
- une page **Partagés avec moi** ;
- un **fil d'activité** des amis ;
- le **téléchargement** des pistes lisibles ;
- une identité visuelle « pédalier » et un **lecteur de travail** : vitesse, boucle A-B, métronome, gammes sur un manche, forme d'onde ;
- un **journal de pratique** : séances notées depuis le lecteur, statistiques et séries de jours.

| | Avant TP4 | Fin du projet |
|---|---|---|
| Tests backend (`node --test`) | 7 | **94** ✅ |
| Tests frontend (Vitest) | 13 | **208** ✅ |
| Routes API | 9 | **26** |
| Pages Angular | 4 | **9** |

Le travail a été mené en 6 étapes, puis complété par une phase « identité, lecteur de travail et journal de pratique ». Chaque étape a été livrée avec ses tests, sa documentation et une vérification de bout en bout dans le navigateur. Ce rapport a été complété à chaque étape. La section 10 en fait le bilan.

**Sommaire**

1. [Cadrage](#1-cadrage)
2. [Étape 1 — Visibilité, métadonnées et Explorer](#2-étape-1--visibilité-métadonnées-et-explorer)
3. [Étape 2 — Recherche](#3-étape-2--recherche)
4. [Étape 3 — Amis](#4-étape-3--amis)
5. [Étape 4 — Partage nominatif et « Partagés avec moi »](#5-étape-4--partage-nominatif-et--partagés-avec-moi-)
6. [Étape 5 — Fil d'activité des amis](#6-étape-5--fil-dactivité-des-amis)
7. [Étape 6 — Finitions](#7-étape-6--finitions)
8. [Identité et lecteur de travail](#8-identité-et-lecteur-de-travail)
9. [Journal de pratique](#9-journal-de-pratique)
10. [Bilan final](#10-bilan-final)

Les sections 2 à 6 décrivent l'état du projet **à la fin de chaque étape**. Leurs paragraphes « Limites connues » ont pu être traités ensuite, ce qui est alors signalé en italique.

---

## 1. Cadrage

### Orientation retenue

Le prototype des TP1 à TP3 (comptes, bibliothèque audio, upload et lecture)
devient une **application musicale de partage de backing tracks de guitare**.
Elle reprend les exigences du sujet sur les fichiers publics et privés :

- une piste publique peut être trouvée par tout le monde, et une page affiche les pistes récemment ajoutées ;
- une piste privée peut être partagée avec des amis, et le partage peut être arrêté ;
- il faut des fonctions de réseau social : invitations, ajout et suppression d'amis, activité des amis ;
- il faut une recherche de fichiers.

### Décisions prises avec l'assistant IA

| Sujet | Décision |
|---|---|
| Thème | Rester dans l'univers des backing tracks. Ajouter des métadonnées musicales : BPM, tonalité, genre et tags. |
| Visibilité | Trois niveaux : `private` (défaut), `friends` (tous mes amis), `public`. S'y ajoute un partage nominatif d'une piste privée avec certains amis. |
| Modèle de partage | Un tableau `sharedWith` dans la piste, plutôt qu'une collection séparée : le contrôle d'accès reste simple à notre échelle. |
| Tests backend | Règles métier écrites en **fonctions pures**, testées sans MongoDB. S'y ajoutent des tests HTTP sur les cas qui répondent avant toute requête en base. |
| Git | Travail sur `tp456`. Les commits sont faits par l'étudiant, pas par l'assistant. |

### Interfaces proposées

Navigation : **Ma bibliothèque** · **Explorer** · **Partagés avec moi** · **Amis** · **Activité** · Profil.
Amis existe depuis l'étape 3, Partagés avec moi depuis l'étape 4 et Activité depuis l'étape 5.

- Chaque carte de piste affiche les métadonnées musicales et la visibilité. Pour le propriétaire, elle propose aussi un sélecteur de visibilité, l'édition et la suppression.
- Explorer liste les pistes publiques les plus récentes avec le nom de leur auteur. Depuis l'étape 2, une barre de recherche avec filtres permet aussi d'y chercher une piste.
- La page Amis présente les invitations reçues et envoyées, ainsi que la liste d'amis.
- La page Partagés avec moi regroupe les pistes que mes amis me rendent accessibles.
- La page Activité présente ce que mes amis ont fait récemment.

### Découpage

| Étape | Contenu | État |
|---|---|---|
| 1 | Visibilité, métadonnées musicales, Explorer, contrôle d'accès à l'audio, découpage du backend | ✅ terminée |
| 2 | Recherche (titre, tags, genre, tonalité, BPM) | ✅ terminée |
| 3 | Amis : invitation, acceptation, refus, suppression | ✅ terminée |
| 4 | Partage nominatif, arrêt du partage, page « Partagés avec moi » | ✅ terminée |
| 5 | Fil d'activité des amis | ✅ terminée |
| 6 | Finitions et rapport final | ✅ terminée |

---

## 2. Étape 1 — Visibilité, métadonnées et Explorer

### Fonctionnalités implémentées

- **Visibilité** : à l'upload, l'utilisateur choisit Privé, Amis ou Public. Il peut la changer à tout moment depuis la carte de la piste.
- **Métadonnées musicales** : BPM (20 à 300), tonalité parmi 24 valeurs (12 notes en majeur et en mineur), genre et tags. Elles sont saisies à l'upload, modifiables ensuite, et affichées sous forme de pastilles.
- **Édition** : le bouton ✏️ ouvre un formulaire pré-rempli dans la carte. L'enregistrement envoie un `PATCH`, et la piste renvoyée par le serveur remplace celle affichée.
- **Explorer** (`/explore`) : pistes publiques de tous les utilisateurs, les plus récentes d'abord. La page est paginée, affiche le nom de l'auteur et un badge « Vous » sur ses propres pistes, et permet d'écouter chaque piste.
- **Contrôle d'accès à l'audio** : on peut écouter une piste publique d'un autre utilisateur. Une piste privée d'un autre utilisateur renvoie `404`.

### Choix techniques — backend

- **Découpage de `app.js`** (environ 450 lignes) en modules, sans changer les routes existantes :

  ```text
  src/
  ├── app.js                 # middlewares globaux, montage des routers, gestion d'erreurs
  ├── middlewares/auth.js    # création et vérification du JWT
  ├── middlewares/upload.js  # configuration Multer + nettoyage des fichiers orphelins
  ├── routes/auth.routes.js, users.routes.js, tracks.routes.js
  └── rules/tracks.js        # règles métier pures (aucune dépendance Express/MongoDB)
  ```

- **Fonctions pures dans `rules/tracks.js`** :
  - `canReadTrack(track, userId, friendIds)` décide qui peut écouter une piste. Le cas « ami » est déjà traité, ainsi que le partage nominatif, qui n'est valable que tant que l'amitié existe. Jusqu'à l'étape 3, `friendIds` est une liste vide.
  - `parseTrackMetadata(input)` valide et normalise uniquement les champs présents. La même fonction sert donc à la création et au `PATCH` partiel. Une valeur vide efface un champ optionnel.
  - `parseTags`, `parsePagination` et `toPublicTrack` normalisent les tags, bornent la pagination et construisent la réponse JSON.
  - `toPublicTrack` n'expose jamais `storedName` ni `sharedWith`. Le `GET /api/tracks` existant faisait un `...track` qui aurait renvoyé tous les nouveaux champs : il passe désormais par cette fonction.
- **Double validation** : les routes valident avec `parseTrackMetadata`, puis le schéma Mongoose (`enum`, `min`/`max`, `maxlength`) sert de seconde barrière.
- **Upload refusé ⇒ fichier supprimé** : Multer écrit le fichier avant que les champs texte puissent être validés. Si les métadonnées sont invalides, ou si MongoDB échoue, `removeUploadedFile` supprime le fichier pour ne laisser aucun orphelin.
- **Identifiants** : `mongoose.isValidObjectId` est vérifié avant toute requête, comme le recommande `best-practices.md`. Un identifiant mal formé renvoie `404` directement.
- **Pas de fuite d'information** : une piste existante mais inaccessible renvoie `404`, exactement comme une piste inexistante.
- **Index** : `{ visibility: 1, createdAt: -1 }` sert la page Explorer.

### Choix techniques — frontend

- **`TrackCardComponent`** (`shared/components/track-card`) : composant de présentation réutilisé par la bibliothèque et l'Explorer, et plus tard par les pages Partages et Activité. Il n'appelle pas l'API : il émet `play`, `remove`, `save`, `editStart` et `editCancel`, et la page parente décide. Les commandes de modification n'apparaissent qu'avec `[owned]="true"`.
- **`AudioPlayerComponent`** (`shared/components/audio-player`) : la logique Blob → ObjectURL → `<audio>` est sortie de `tracks-page` pour être partagée. Un `effect` recharge le flux à chaque changement de piste et annule la requête précédente. `DestroyRef` révoque l'ObjectURL à la fermeture du lecteur.
- **`shared/utils/track-format.ts`** : fonctions pures pour l'affichage (taille, date, format) et pour convertir le formulaire en métadonnées (`toTrackMetadata`, `parseTags`).
- **`TrackService`** : `upload(file, metadata)` n'ajoute au `FormData` que les champs renseignés. Deux méthodes sont ajoutées : `update(id, changes)` (PATCH) et `listPublic(page, limit)`.
- **Formulaires réactifs** : validateurs `min`/`max` sur le BPM. Les tonalités viennent d'une liste fermée, identique à celle du backend. Le bouton d'envoi est désactivé si le formulaire est invalide.
- La navigation met en évidence la page active (`routerLinkActive`).

### Contrat HTTP

`API_CONTRACT.md` est mis à jour :

- `GET /api/tracks/public` et `PATCH /api/tracks/:id` sont ajoutés ;
- `POST /api/tracks` accepte de nouveaux champs ;
- l'objet `Track` est enrichi ;
- les règles de validation et d'accès à l'audio sont documentées.

### Tests

| Suite | Avant TP4 | Après étape 1 |
|---|---|---|
| Backend (`node --test`) | 7 | **29** ✅ |
| Frontend (Vitest) | 13 | **38** ✅ |

**Backend** :
- `test/tracks-rules.test.js` (16 tests, fonctions pures) :
  - `canReadTrack` : propriétaire, piste publique, piste privée refusée même à un ami, visibilité `friends` réservée aux amis du propriétaire, partage nominatif révoqué si l'amitié disparaît, propriétaire peuplé ;
  - normalisation des tags ;
  - validation de chaque métadonnée, valeurs limites comprises (BPM 20/300 acceptés, 19, 301 et 92,5 refusés) ;
  - bornes de pagination ;
  - absence de `storedName` et `sharedWith` dans la réponse JSON.
- `test/api.test.js` (6 tests ajoutés) :
  - valeurs par défaut et validation du schéma `Track` ;
  - `401` sur les nouvelles routes sans jeton ;
  - `400` sur un `PATCH` invalide ou vide ;
  - `404` sur un identifiant mal formé ;
  - upload avec un BPM invalide refusé, en vérifiant qu'aucun fichier ne reste dans `data/uploads`.

**Frontend** :
- `track.service.spec.ts` : `FormData` avec métadonnées, champs vides non envoyés, `PATCH` et `GET /public`.
- `track-format.spec.ts` : conversion formulaire → API, tags, libellés de visibilité.
- `track-card.component.spec.ts` (rendu réel du composant) :
  - affichage des métadonnées et de l'auteur ;
  - commandes masquées si la piste n'appartient pas à l'utilisateur ;
  - émission lors d'un changement de visibilité, et aucune émission si la valeur ne change pas ;
  - formulaire pré-rempli ;
  - BPM invalide bloqué.
- `tracks-page.spec.ts` :
  - upload avec métadonnées, et upload bloqué si le BPM est invalide ;
  - `updateTrack` : succès, message dédié au changement de visibilité, erreur `400` qui garde le formulaire ouvert, `404` qui recharge la liste.
- `explore-page.spec.ts` : chargement initial, pagination, erreur, badge « Vous », sélection pour le lecteur.

**Vérification manuelle**, avec le backend connecté à MongoDB Atlas et le compte de démonstration :
- upload d'une piste publique avec métadonnées ;
- upload refusé avec une tonalité invalide (`400 Tonalité inconnue`) ;
- affichage de la carte ;
- édition du titre et du BPM, avec notification ;
- lecture audio ;
- piste visible dans l'Explorer avec le badge « Vous » ;
- passage en privé, après quoi la liste publique est vide ;
- suppression de la piste de test, sans fichier orphelin.

### Limites connues et suite

- La visibilité `friends` est déjà enregistrée et vérifiée par `canReadTrack`. Elle ne donnera réellement accès à des amis qu'à partir de l'étape 3.
- `sharedWith` existe dans le schéma mais n'est pas encore modifiable : ce sera l'étape 4.
- Étape suivante réalisée : la recherche (voir section 3).

---

## 3. Étape 2 — Recherche

### Fonctionnalités implémentées

- **Barre de recherche** en haut de l'Explorer. Le texte libre est cherché dans le titre, les tags, le genre, le nom du fichier **et le nom de l'auteur**.
- **Périmètre** au choix : « Tout ce que je peux écouter » (par défaut), « Pistes publiques » ou « Mes pistes ».
- **Filtres** dans un panneau repliable « ⚙ Filtres » : genre exact, tonalité, BPM minimum et maximum.
- **Recherche au fil de la frappe** : elle part 300 ms après la dernière saisie. Une recherche identique à la précédente n'est pas relancée.
- **Tags cliquables** : dans l'Explorer, cliquer sur `#shuffle` lance la recherche de ce tag, en gardant les autres filtres.
- **États d'affichage** : sans critère, la page affiche « Récemment ajoutés ». Avec des critères, elle affiche « Résultats de recherche (N) » et un bouton « Effacer la recherche ». Un message dédié s'affiche quand rien ne correspond.

### Choix techniques — backend

- **Nouvelle route `GET /api/tracks/search`**, construite avec trois fonctions pures ajoutées à `rules/tracks.js` :
  - `parseSearchQuery(query)` valide chaque paramètre. Elle refuse un paramètre répété (`?q=a&q=b`, qu'Express transmet sous forme de tableau), un BPM hors bornes ou `bpmMin > bpmMax`, une tonalité ou un périmètre inconnus. Toutes les erreurs sont renvoyées ensemble.
  - `readableTracksFilter(userId, friendIds)` traduit `canReadTrack` en filtre MongoDB : mes pistes, OU les pistes publiques, OU (quand j'aurai des amis) leurs pistes `friends` et celles qu'ils m'ont partagées.
  - `buildSearchFilter(criteria, userId, { friendIds, ownerIds })` combine ce filtre d'accès avec les critères dans un `$and`.
- **Le périmètre ne remplace jamais le contrôle d'accès.** `scope=public` et `scope=mine` sont des sous-ensembles des pistes lisibles. Une piste privée d'un autre utilisateur ne peut donc pas sortir d'une recherche.
- **Sécurité des expressions régulières** : la saisie passe par `escapeRegex` avant de devenir une regex. Chercher `(.*` cherche ce texte littéral, et l'utilisateur ne peut pas envoyer à MongoDB un motif coûteux ou inattendu. Le genre utilise une regex ancrée (`^…$`) : chercher « Blu » ne trouve pas « Blues ».
- **Recherche par auteur** : si `q` est renseigné, la route cherche d'abord les utilisateurs dont le nom contient `q` (50 au maximum), puis ajoute `ownerId ∈ {ces utilisateurs}` aux alternatives du texte libre.
- **Pas d'index texte MongoDB** : la recherche « contient » par regex ne peut pas utiliser d'index. Un `$text` serait plus rapide sur de gros volumes, mais il ne cherche que des mots entiers, pas des fragments comme « shuf ». À l'échelle du projet, la regex est un meilleur compromis ; la limite est notée plus bas.

### Choix techniques — frontend

- **`TrackService.search(criteria, page, limit)`** n'envoie que les critères renseignés.
- **Formulaire réactif** avec validateurs `min`/`max` sur chaque BPM, plus un validateur de groupe `bpmRange` (min ≤ max). Tant que le formulaire est invalide, aucune requête ne part et un message explique pourquoi.
- **`valueChanges` + `debounceTime(300)` + `takeUntilDestroyed()`** pour la recherche automatique.
- **Annulation des requêtes obsolètes** : chaque nouveau chargement désabonne la requête HTTP précédente, ce qui annule l'appel côté navigateur. Une réponse lente d'une ancienne recherche ne peut donc pas écraser les résultats récents.
- **Fonctions pures** dans `track-format.ts` : `toSearchCriteria` nettoie le formulaire et retire les champs vides ainsi que le périmètre par défaut ; `hasSearchCriteria` et `sameSearchCriteria` décident s'il faut chercher ou relancer.
- **`TrackCardComponent`** reçoit une entrée `clickableTags` et une sortie `tagClick`. Les tags ne deviennent des boutons que là où la page parente le demande.

### Tests

| Suite | Après étape 1 | Après étape 2 |
|---|---|---|
| Backend (`node --test`) | 29 | **43** ✅ |
| Frontend (Vitest) | 38 | **50** ✅ |

**Backend** :
- `test/search-rules.test.js` (12 tests). Un mini-évaluateur des opérateurs MongoDB utilisés (`$and`, `$or`, `$in`, `$gte`, `$lte`, regex, champs tableaux) applique les filtres à un jeu de pistes en mémoire. Il vérifie :
  - que **`readableTracksFilter` sélectionne exactement les pistes autorisées par `canReadTrack`**, pour toutes les combinaisons d'utilisateurs et de listes d'amis. Les deux règles ne peuvent donc pas diverger ;
  - les périmètres, la recherche insensible à la casse, la recherche par auteur, les caractères spéciaux cherchés littéralement, le genre exact, la tonalité, l'intervalle de BPM et les critères combinés ;
  - qu'une piste correspondante mais non lisible n'est jamais renvoyée ;
  - toutes les erreurs de `parseSearchQuery`, y compris le paramètre répété.
- `test/api.test.js` (2 tests ajoutés) : `401` sans jeton, `400` avec un intervalle de BPM inversé, une tonalité et un périmètre invalides, ou un paramètre répété.

**Frontend** :
- `explore-page.spec.ts` (8 tests ajoutés) :
  - critères nettoyés et retour en page 1 ;
  - recherche identique non relancée ;
  - formulaire invalide ignoré ;
  - **recherche lancée seulement après 300 ms**, vérifié avec les faux timers de Vitest ;
  - clic sur un tag ;
  - réinitialisation vers les pistes récentes ;
  - périmètre « Mes pistes » seul ;
  - **annulation de la requête précédente encore en cours**.
- `track.service.spec.ts` : `GET /api/tracks/search`, sans les critères vides.
- `track-format.spec.ts` : `toSearchCriteria`, `hasSearchCriteria` et `sameSearchCriteria`.
- `track-card.component.spec.ts` : tags cliquables seulement quand `clickableTags` est vrai, et émission de `tagClick`.

**Vérification manuelle**, avec le backend connecté à MongoDB Atlas et deux pistes de test (une publique, une privée) supprimées ensuite.

Via l'API :

| Requête | Résultat |
|---|---|
| `q=shuffle` | la piste publique |
| `q=demo` | les deux pistes (recherche par auteur) |
| `q=funk` | la piste privée (c'est la mienne) |
| `q=funk&scope=public` | aucun résultat |
| `bpmMin=100&bpmMax=120` | la piste à 112 BPM |
| `genre=blu` | aucun résultat (égalité stricte) |
| `q=(.*` | aucun résultat, sans erreur |

Dans le navigateur :
- recherche au fil de la frappe ;
- badge « Privé » sur ma piste privée dans les résultats ;
- panneau de filtres et message d'erreur pour BPM min > BPM max ;
- clic sur un tag combiné aux filtres de BPM ;
- retour à « Récemment ajoutés » après effacement.

### Limites connues et suite

- La recherche par regex parcourt toute la collection. Sur un gros volume, il faudrait passer à un index texte, ou à Atlas Search, qui accepte aussi les fragments de mots.
- Dans la recherche par auteur, `q` porte sur le nom affiché, pas sur l'email : on ne peut pas découvrir l'email d'un utilisateur par recherche.
- Les résultats « amis » apparaissent depuis l'étape 3 sans modification de la route de recherche (voir section 4).
- Étape suivante réalisée : la gestion des amis (voir section 4).

---

## 4. Étape 3 — Amis

### Fonctionnalités implémentées

- **Page Amis** (`/friends`), en deux colonnes :
  - à gauche, « Ajouter un ami », « Invitations reçues » et « Invitations envoyées » ;
  - à droite, « Mes amis ».
- **Recherche d'utilisateurs** au fil de la frappe, à partir de 2 caractères, par nom ou par email exact. Le bouton de chaque résultat s'adapte à la relation : « + Inviter », « Accepter », « Invitation envoyée » ou « ✓ Ami ».
- **Actions** : accepter ou refuser une invitation reçue, annuler une invitation envoyée, retirer un ami (après confirmation). Chaque action affiche une notification, puis la page se resynchronise avec le serveur.
- **Invitation croisée** : si j'invite quelqu'un qui m'avait déjà invité, nous devenons amis immédiatement.
- **Badge dans la navigation** : « Amis ① » indique le nombre d'invitations reçues. Il se charge dès la connexion et s'efface à la déconnexion.
- **Effet sur les pistes** : la visibilité « Amis » devient réellement utile. Les pistes `friends` de mes amis sont lisibles et apparaissent dans la recherche. Retirer un ami coupe cet accès immédiatement, dans les deux sens.
- **Navigation** : l'en-tête passe désormais à la ligne proprement sur un écran étroit, sans couper un lien en deux mots.

### Choix techniques — backend

- **Modèle `Friendship`** `{ requester, recipient, status: pending|accepted, acceptedAt, pairKey }`. Une invitation refusée ou annulée et un ami retiré **suppriment** le document : on ne garde pas d'historique de refus, inutile ici.
- **Un seul document par paire** : `pairKey` contient les deux identifiants triés (`friendshipPairKey`) et porte un **index unique**.
  - A→B et B→A tombent donc sur la même clé : il est impossible d'avoir deux invitations croisées, même envoyées au même instant.
  - En cas de course, l'erreur MongoDB `11000` est convertie en `409` par le gestionnaire central.
  - `pairKey` est recalculée par un hook `pre("validate")` : une valeur envoyée par le client est ignorée.
- **Fonctions pures dans `rules/friends.js`** :

  | Fonction | Rôle |
  |---|---|
  | `decideInvitation(existing, moi, lui)` | Renvoie `create`, `accept` (invitation croisée) ou `reject`, avec le statut `400`/`409` et le message. |
  | `canAccept` | Seul le destinataire d'une invitation en attente peut l'accepter. |
  | `canDeleteRequest` | Le destinataire peut refuser une invitation en attente, l'expéditeur peut l'annuler. |
  | `friendIdsFrom` | Liste des amis confirmés, utilisée par le contrôle d'accès des pistes. |
  | `classifyFriendships` | Répartit les amitiés en amis, invitations reçues et envoyées, sans aucun email. |
  | `parseUserSearch` | Valide le texte de recherche d'utilisateurs. |

- **`services/friendships.js` → `friendIdsOf(userId)`** remplace la fonction provisoire de l'étape 1. Elle lit uniquement les amitiés acceptées. Les routes `GET /tracks/:id/audio` et `GET /tracks/search` l'utilisaient déjà : `canReadTrack` et `readableTracksFilter` prennent en compte les amis sans aucune modification.
- **Confidentialité** : les listes d'amis et la recherche d'utilisateurs ne renvoient que `{ id, name }`. L'email n'est comparé que par **égalité exacte**, ce qui permet d'inviter quelqu'un dont on connaît l'adresse sans pouvoir découvrir celle des autres.
- **Réponses `404` uniformes** : une invitation qui ne me concerne pas, déjà traitée ou inexistante renvoie la même réponse.
- **Pas de requête inutile** : s'inviter soi-même est refusé avant toute lecture en base. Les identifiants mal formés sont rejetés avec `isValidObjectId`.

### Choix techniques — frontend

- **`FriendService`** garde la dernière vue d'ensemble dans un Signal `overview`, avec un `computed` `incomingCount`. La page Amis et la barre de navigation partagent ainsi la même donnée, sans état dupliqué.
- **`AppComponent`** : un `effect` sur `auth.token()` charge les amitiés à la connexion, ce qui alimente le badge, et vide le cache à la déconnexion.
- **`relationOf(userId, overview)`** est une fonction pure qui choisit le bouton affiché pour chaque résultat de recherche.
- **`FriendsPageComponent`** :
  - recherche avec `debounceTime(300)` et annulation de la requête précédente ;
  - toutes les actions passent par une méthode `run()` qui protège contre le double clic (`busyId`), notifie, puis recharge la vue, même en cas d'erreur, pour se resynchroniser si l'invitation a été traitée ailleurs ;
  - `run()` reçoit une **fabrique** d'Observable : aucun appel au service n'est préparé tant qu'une autre action est en cours. Un test a révélé que l'appel était construit avant la vérification de `busyId`. Ce n'était pas un bug réel, car l'Observable HTTP n'était jamais souscrit, mais le code est plus clair ainsi.

### Tests

| Suite | Après étape 2 | Après étape 3 |
|---|---|---|
| Backend (`node --test`) | 43 | **58** ✅ |
| Frontend (Vitest) | 50 | **68** ✅ |

**Backend** :
- `test/friends-rules.test.js` (11 tests) :
  - clé de paire symétrique ;
  - schéma `Friendship` : `pairKey` imposée par le serveur, statut par défaut, statut invalide refusé ;
  - `otherMember` et `friendIdsFrom` (seulement les amitiés acceptées dont je suis membre) ;
  - `decideInvitation` dans les 5 situations : nouvelle invitation, soi-même, déjà amis, déjà envoyée, invitation croisée ;
  - droits de `canAccept` et `canDeleteRequest` ;
  - classement et tri par `classifyFriendships`, en vérifiant qu'aucun email n'apparaît ;
  - bornes de `parseUserSearch`.
- `test/api.test.js` (4 tests ajoutés) :
  - `401` sur les 6 nouvelles routes sans jeton ;
  - `400` si `userId` est absent ou si l'on s'invite soi-même ;
  - `404` sur les identifiants mal formés ;
  - `400` sur une recherche d'utilisateurs trop courte.

**Frontend** :
- `friend.service.spec.ts` (5 tests) : chaque route HTTP, ainsi que la mise à jour et l'effacement du compteur partagé.
- `friend-relation.spec.ts` : les 4 relations possibles.
- `friends-page.spec.ts` (12 tests) :
  - chargement et erreur ;
  - recherche à partir de 2 caractères, après 300 ms (faux timers), avec annulation de la recherche précédente ;
  - bouton adapté à chaque relation ;
  - invitation, avec le message spécifique de l'invitation croisée ;
  - accepter, refuser et accepter depuis un résultat de recherche ;
  - confirmation avant de retirer un ami ;
  - protection contre le double clic ;
  - affichage de l'erreur du backend, suivi d'une resynchronisation.

**Vérification de bout en bout**, avec MongoDB Atlas, le compte Demo et un compte de test `ami-test-tp4@example.test` créé pour l'occasion :
1. Le compte de test trouve Demo par son email exact. Seuls `id` et `name` sont renvoyés.
2. Il invite Demo ; une seconde invitation identique renvoie `409 Invitation déjà envoyée`.
3. Il publie une piste en visibilité « Amis ». Demo reçoit `404` en essayant de l'écouter.
4. Dans le navigateur, Demo voit le badge « Amis 1 », puis accepte l'invitation. Une notification s'affiche et l'ami apparaît dans la liste.
5. Dans l'Explorer, la recherche « amis » trouve la piste de l'ami, avec le badge « Amis » et son auteur. Elle se lit (`200`).
6. Demo retire son ami (`204`). L'audio renvoie de nouveau `404`, la recherche ne trouve plus rien, et une seconde suppression renvoie `404`.
7. Invitation croisée : Demo invite, puis l'autre compte invite à son tour. La réponse est `accepted`, et les deux comptes sont amis.
8. Nettoyage : l'amitié et la piste de test sont supprimées, et aucun fichier ne reste sur le disque.

### Limites connues et suite

- **Compte de test** : `ami-test-tp4@example.test` reste en base, car l'API n'a pas de route de suppression de compte. Il n'a plus ni ami ni piste.
- **Pas de blocage d'utilisateur** : un utilisateur dont l'invitation a été refusée peut inviter de nouveau. Un statut `blocked` serait une extension possible.
- **Partages nominatifs** : `sharedWith` n'est pas nettoyé quand on retire un ami. Ce n'est pas une faille, car `canReadTrack` exige une amitié active, mais un ancien partage redeviendrait valable si l'amitié reprenait. L'étape 4 décidera s'il faut retirer ces partages au moment du retrait d'un ami. *(Décidé à l'étape 4 : ils sont retirés, voir section 5.)*
- **Étape suivante réalisée : le partage nominatif (voir section 5).**
  - choisir les amis avec qui partager une piste privée ;
  - arrêter un partage ;
  - ajouter une page « Partagés avec moi ».

---

## 5. Étape 4 — Partage nominatif et « Partagés avec moi »

### Fonctionnalités implémentées

- **Partager une piste privée** : sur chaque piste privée de ma bibliothèque, le bouton 🔗 ouvre une fenêtre qui liste mes amis, chacun avec une case à cocher. Les amis qui ont déjà accès sont pré-cochés. « Enregistrer » reste désactivé tant que rien n'a changé.
- **Voir et arrêter un partage** : sous la piste, une ligne « 🔗 Partagée avec : Bob ✕ Carol ✕ » montre les destinataires. Le ✕ arrête le partage avec une seule personne. Tout décocher dans la fenêtre arrête tous les partages.
- **Page « Partagés avec moi »** (`/shared`, nouveau lien de navigation) : elle liste les pistes de mes amis que je peux écouter, avec leur auteur, un lecteur et une pagination. On y trouve :
  - leurs pistes en visibilité « Amis » ;
  - les pistes privées qu'ils m'ont partagées nommément, marquées du badge « 🔗 Partagée avec vous ».
- **Retirer un ami supprime les partages** entre les deux personnes, dans les deux sens. Redevenir amis ne les rétablit pas : il faut repartager volontairement.

### Choix techniques — backend

- **Pas de nouveau modèle** : le tableau `sharedWith`, prévu dès l'étape 1 dans `Track`, suffit. Le contrôle d'accès (`canReadTrack`) et la recherche (`readableTracksFilter`) le prenaient déjà en compte et n'ont pas changé.
- **`PUT /tracks/:id/shares` remplace la liste complète** au lieu d'ajouter une personne à la fois. Le client envoie l'état des cases cochées : c'est simple et idempotent, car renvoyer la même requête donne le même résultat. `DELETE /tracks/:id/shares/:userId` couvre le ✕ d'un seul destinataire.
- **Nouvelles fonctions pures dans `rules/tracks.js`** :

  | Fonction | Rôle |
  |---|---|
  | `validateShareTargets(userIds, ownerId, friendIds)` | N'accepte que des amis confirmés, refuse de se désigner soi-même et de dépasser 50 destinataires, retire les doublons. |
  | `sharedWithMeFilter(userId, friendIds)` | Filtre MongoDB de la page « Partagés avec moi » : pistes de mes amis en visibilité `friends` ou partagées avec moi. Il vaut `null` quand je n'ai pas d'ami, ce qui évite une requête inutile. |
  | `toTrackForViewer(track, viewerId)` | Adapte la réponse à la personne qui regarde : le propriétaire reçoit `sharedWith`, les autres seulement `sharedWithMe`. Personne ne découvre ainsi les autres destinataires. |

- **Ordre des vérifications** :
  1. la forme du corps (un tableau d'identifiants valides) est contrôlée avant toute requête en base ;
  2. la liste des amis est ensuite lue ;
  3. la mise à jour filtre sur `{ _id, ownerId }` : la piste d'un autre utilisateur renvoie `404`, comme partout ailleurs.
- **`services/friendships.js` → `removeSharesBetween(a, b)`** : deux `updateMany` avec `$pull`, appelés par `DELETE /friends/:userId`.
- **Organisation des tests** : l'évaluateur de filtres MongoDB utilisé par les tests a été déplacé de `test/helpers/` vers `test-support/`. `node --test` exécute tout fichier `.js` situé sous `test/` et le comptait comme une suite de tests vide.

### Choix techniques — frontend

- **`ShareDialogComponent`** (`shared/components/share-dialog`) est un composant de présentation : entrées `track`, `friends` et `busy` (`input()`), sorties `save` et `cancel` (`output()`).
  - La sélection est un Signal qui contient un `Set`.
  - Un `computed` nommé `changed` la compare aux partages actuels.
  - À l'envoi, un identifiant qui n'est plus un ami est ignoré, pour éviter un `400` si l'amitié a été retirée dans un autre onglet.
- **`TrackCardComponent`** gagne l'entrée `shareTargets` (destinataires avec leur nom) et les sorties `share` et `unshare`. Le bouton 🔗 n'apparaît que sur une piste **privée** : une piste « Amis » ou « Publique » est déjà visible par tous les amis.
- **`TracksPageComponent`** :
  - il réutilise le Signal `overview` de `FriendService` pour connaître le nom des amis, sans nouvelle route ;
  - un destinataire qui n'est plus un ami s'affiche « Ancien ami » ;
  - `saveShares` et `unshare` passent par `applyShareChange`, qui reçoit une **fabrique** d'Observable et réutilise `savingId` contre le double clic.
- **`SharedPageComponent`** reprend la structure de l'Explorer : Signals de pagination, annulation de la requête précédente et lecteur partagé.

### Tests

| Suite | Après étape 3 | Après étape 4 |
|---|---|---|
| Backend (`node --test`) | 58 | **67** ✅ |
| Frontend (Vitest) | 68 | **92** ✅ |

**Backend** :
- `test/share-rules.test.js` (6 tests) :
  - `validateShareTargets` : amis acceptés et doublons retirés ; liste vide acceptée ; non-ami et soi-même refusés ; corps mal formé ou trop long refusé ;
  - `sharedWithMeFilter` : vaut `null` sans ami, et sélectionne exactement les bonnes pistes d'un jeu d'essai. Le test vérifie aussi que **chaque** piste retenue est bien lisible selon `canReadTrack` ;
  - `toTrackForViewer` : le propriétaire voit `sharedWith`, un destinataire ne voit que `sharedWithMe`.
- `test/api.test.js` (3 tests ajoutés) :
  - `401` sans jeton sur les 3 nouvelles routes ;
  - `400` si `userIds` n'est pas un tableau d'identifiants ;
  - `404` sur les identifiants mal formés.

**Frontend** :
- `track.service.spec.ts` (3 tests) : `listSharedWithMe`, `setShares` (PUT avec la liste complète) et `unshare` (DELETE).
- `share-dialog.component.spec.ts` (6 tests) :
  - pré-cochage des destinataires actuels ;
  - envoi de la liste complète, ou d'une liste vide quand tout est décoché ;
  - ancien ami ignoré ;
  - message quand il n'y a pas d'ami ;
  - aucun envoi pendant un enregistrement.
- `track-card.component.spec.ts` (3 tests) : bouton 🔗 réservé à une piste privée du propriétaire ; chips avec `unshare` au clic sur ✕ ; badge « Partagée avec vous ».
- `tracks-page.spec.ts` (7 tests) :
  - noms des amis, et « Ancien ami » pour un ancien destinataire ;
  - enregistrement, avec mise à jour de la carte et fermeture de la fenêtre ;
  - message d'arrêt de tous les partages ;
  - erreur `400` affichée, fenêtre laissée ouverte ;
  - double clic ignoré ;
  - rechargement sur `404`.
- `shared-page.spec.ts` (5 tests) : chargement, erreur, pagination, annulation de la requête précédente et lecteur.

**Bug trouvé par les tests** : comme à l'étape 3, un test de double clic a montré que l'appel HTTP de `unshare` était préparé avant la vérification de `savingId`. Il n'était pas envoyé, car l'Observable n'était pas souscrit. `applyShareChange` reçoit désormais une fabrique.

**Vérification de bout en bout**, avec MongoDB Atlas, le compte Demo et un compte de test « Bob Test Partage » (`partage-…@example.test`, mot de passe aléatoire jamais affiché) :
1. Bob devient ami de Demo. Il publie deux pistes privées et n'en partage qu'une avec Demo.
2. Dans le navigateur, Demo voit le lien « Partagés avec moi ». La page indique « 1 piste » : la piste partagée, avec son auteur et le badge « 🔗 Partagée avec vous ». La piste non partagée est absente, et la lecture fonctionne.
3. Demo ouvre la fenêtre de partage d'une de ses pistes privées : Bob est listé, non coché, et « Enregistrer » est désactivé. Demo coche Bob et enregistre. La notification annonce « partagée avec 1 ami » et la chip « Bob Test Partage ✕ » apparaît.
4. Côté Bob (vérifié par l'API) : la piste figure dans `shared-with-me` avec `sharedWithMe: true` mais **sans** `sharedWith`, et l'audio renvoie `200`.
5. Demo clique sur ✕ : une notification s'affiche, la chip disparaît et la liste de Bob redevient vide.
6. Demo retire Bob de ses amis (`204`). L'audio de la piste de Bob renvoie `404`, et Demo ne figure plus dans le `sharedWith` de cette piste.
7. Nettoyage : les 3 pistes de test sont supprimées, et Demo n'a plus ni ami ni invitation.

### Limites connues et suite

- **Compte de test** : « Bob Test Partage » reste en base, comme celui de l'étape 3, faute de route de suppression de compte. Il n'a plus ni ami ni piste.
- **Partage conservé quand la visibilité change** : une piste partagée puis passée en « Amis » garde sa liste `sharedWith`. Cette liste est sans effet tant que la piste n'est pas privée, et redevient active si elle repasse en privé. Les chips restent affichées pour que ce soit visible.
- **Pas de notification au destinataire** : on découvre un partage en ouvrant « Partagés avec moi ». *(Depuis l'étape 5, le partage apparaît aussi dans le fil d'activité.)*
- **Étape suivante réalisée : le fil d'activité des amis (voir section 6).**

---

## 6. Étape 5 — Fil d'activité des amis

### Fonctionnalités implémentées

- **Page Activité** (`/activity`, lien de navigation « Activité »). Elle raconte ce que mes amis ont fait, du plus récent au plus ancien :
  - 🎸 « Carol a publié « Groove » pour ses amis » (ou « pour tout le monde ») ;
  - 🔗 « Carol vous a partagé « Solo » » ;
  - 🤝 « Carol a accepté votre invitation, vous êtes maintenant amis ».
- Chaque événement lié à une piste affiche la carte de la piste, que l'on peut **écouter directement** depuis le fil.
- Les dates sont relatives : « à l'instant », « il y a 5 min », « il y a 3 h », « hier », « il y a 4 j », puis la date.
- **« Voir plus »** charge les événements plus anciens. « Vous êtes à jour 🎶 » marque la fin du fil.
- Le message affiché quand le fil est vide dépend de la situation : sans ami, il invite à passer par la page Amis.
- **Le fil reste juste dans le temps** : si une piste repasse en privé, est supprimée, si un partage est arrêté ou si un ami est retiré, l'événement disparaît du fil.

### Choix techniques — backend

- **Une collection `Activity` plutôt qu'un fil reconstruit à partir des pistes.** Les pistes ne mémorisent ni la date d'un partage ni celle d'un passage en public. Un fil reconstruit les placerait donc à leur date de création, voire pas du tout. L'événement enregistre `{ actorId, type, trackId | targetId, recipients, createdAt }`, sans copier la piste.
- **Contrôle d'accès à la lecture, pas à l'écriture.** `GET /activity` :
  1. sélectionne les événements candidats en une requête (`activityCandidatesFilter`) : auteurs parmi mes amis actuels, partages qui me sont destinés, invitations que j'avais envoyées ;
  2. relit les pistes concernées en **une seule** requête `$in` ;
  3. applique à chaque événement `isActivityVisible`, qui réutilise `canReadTrack`.

  Un événement ne peut donc jamais révéler une piste que je ne pourrais pas écouter. Il n'y a rien à nettoyer quand une visibilité change ou qu'un ami est retiré. Seule la suppression d'une piste efface ses événements (`removeTrackActivities`).
- **Pagination par curseur `before`** plutôt que par numéro de page. Le filtrage final peut retirer des événements, ce qui rend un total et un nombre de pages faux. De plus, un événement ajouté pendant la lecture décalerait les pages. Le curseur est la date du dernier événement **lu**, et non du dernier affiché, pour ne jamais relire les mêmes événements.
- **Événements enregistrés sans fragiliser les routes existantes** :
  - `POST /tracks` : publication si la piste est créée en `friends` ou `public` ;
  - `PATCH /tracks/:id` et `PUT /tracks/:id/shares` lisent la piste, notent l'ancienne visibilité ou l'ancienne liste de destinataires, appliquent la modification puis l'enregistrent (`save()`). Seule une sortie de l'état privé (`isPublication`) ou de **nouveaux** destinataires (`addedRecipients`) créent un événement. La réponse HTTP est inchangée. *(Une première version utilisait `findOneAndUpdate` avec `returnDocument: "before"` ; elle a été remplacée à l'étape 6 par cette forme « lire → modifier → enregistrer », plus facile à expliquer.)*
  - acceptation d'une invitation, y compris une invitation croisée : `friend_accepted` vers l'expéditeur ;
  - `recordActivity` journalise une erreur sans faire échouer l'action principale, déjà enregistrée : le fil est secondaire.
- **Fonctions pures dans `rules/activity.js`** :

  | Fonction | Rôle |
  |---|---|
  | `parseActivityQuery` | Valide `limit` (1 à 30) et `before` (date ISO). |
  | `isPublication` / `addedRecipients` | Décident si une modification mérite un événement. |
  | `activityCandidatesFilter` | Filtre MongoDB des événements qui me concernent ; `null` sans ami. |
  | `isActivityVisible` | Contrôle final : auteur toujours ami, piste existante et lisible. |
  | `toActivityView` | Format client : auteur `{ id, name }` et piste vue par le lecteur, sans la liste des autres destinataires. |
  | `nextActivityCursor` | Curseur de la page suivante. |

- **Schéma** : `trackId` est obligatoire pour les événements de piste, `targetId` pour `friend_accepted`. Les index `{ actorId, createdAt }` et `{ trackId }` servent la lecture du fil et le nettoyage.

### Choix techniques — frontend

- **`ActivityService.feed(before, limit)`** et le modèle `Activity` / `ActivityFeed`.
- **`activity-format.ts`** contient des fonctions pures testées : `describeActivity` (phrase de chaque type), `activityIcon` et `relativeTime`, qui accepte `now` en paramètre pour être testable.
- **`ActivityPageComponent`** :
  - Signals `items`, `nextBefore`, `loading` et `loadingMore` ;
  - `load()` annule la requête précédente ;
  - `loadMore()` est ignoré à la fin du fil ou pendant un chargement, et ne duplique pas un événement déjà affiché ;
  - la carte de piste et le lecteur sont réutilisés tels quels.
- **Bug trouvé en vérification navigateur** : après le retrait d'un ami hors de l'application, le fil vide affichait « Rien de nouveau » au lieu d'inviter à ajouter des amis. La page utilisait la liste d'amis mise en cache à la connexion. Elle la rafraîchit désormais à l'ouverture, comme la bibliothèque, et un test le vérifie.

### Tests

| Suite | Après étape 4 | Après étape 5 |
|---|---|---|
| Backend (`node --test`) | 67 | **80** ✅ |
| Frontend (Vitest) | 92 | **103** ✅ |

**Backend** :
- `test/activity-rules.test.js` (11 tests) :
  - `parseActivityQuery` : valeurs par défaut, et valeurs invalides ou répétées ;
  - `isPublication` dans les 6 transitions ; `addedRecipients` (ajout, retrait, doublons) ;
  - `activityCandidatesFilter` sur un jeu d'événements : ceux de mes amis seulement, partages et invitations qui me concernent, curseur exclusif ;
  - `isActivityVisible` :
    - piste `friends`, `public`, repassée en privé ou supprimée ;
    - ancien ami, ou auteur supprimé ;
    - partage arrêté, ou destiné à quelqu'un d'autre ;
    - invitation acceptée ;
  - `toActivityView` : `sharedWithMe` présent, autres destinataires jamais exposés ;
  - `nextActivityCursor` ;
  - schéma `Activity` (champs requis selon le type, type inconnu refusé).
- `test/api.test.js` (2 tests ajoutés) : `401` sans jeton ; `400` sur `limit` ou `before` invalides.
- L'évaluateur `test-support/mongo-match.js` prend désormais en charge `$lt`, utilisé par le curseur.

**Frontend** :
- `activity.service.spec.ts` (2 tests) : requête sans curseur, puis avec `before` et `limit`.
- `activity-format.spec.ts` (3 tests) : phrases, icônes, et toutes les tranches de `relativeTime`, dont une date invalide.
- `activity-page.spec.ts` (6 tests) :
  - chargement et erreur ;
  - « Voir plus » avec curseur et sans doublon ;
  - rien après la fin du fil, et double clic ignoré ;
  - actualisation qui annule la requête précédente ;
  - liste d'amis rafraîchie à l'ouverture.

**Vérification de bout en bout**, avec MongoDB Atlas, le compte Demo et un compte de test « Carol Test Activite » (`activite-…@example.test`, mot de passe aléatoire jamais affiché) :
1. Avant toute amitié, le fil de Demo est vide.
2. Demo invite Carol, qui accepte. Carol crée ensuite 4 pistes :
   - une en « Amis » ;
   - une privée qu'elle ne partage pas ;
   - une privée qu'elle passe en public par `PATCH` ;
   - une privée qu'elle partage avec Demo, deux fois avec la même liste.
   Les réponses de `PATCH` et `PUT` sont correctes.
3. Le fil de Demo contient exactement 4 événements, du plus récent au plus ancien : partage, publication publique, publication « Amis », invitation acceptée. Il ne contient ni la piste privée ni de doublon pour le second partage. Le fil de Carol reste vide, car Demo n'a rien fait.
4. Pagination avec `limit=2` : 2 événements, puis 2 autres, puis une page vide avec `nextBefore: null`.
5. Dans le navigateur, le lien « Activité » affiche les 4 événements avec leur carte et « Vous êtes à jour 🎶 ». La piste « Amis » se lit depuis le fil.
6. Carol repasse la piste « Amis » en privé. Après « Actualiser », l'événement a disparu.
7. Nettoyage : les 4 pistes sont supprimées, ce qui supprime aussi leurs événements, puis Demo retire Carol. Le fil est vide et affiche « Votre fil est vide… page Amis ».

### Limites connues et suite

- **Compte de test** : « Carol Test Activite » reste en base, sans ami ni piste. Son événement `friend_accepted` y reste aussi. Il est invisible tant qu'elle n'est pas amie de Demo, mais réapparaîtrait si elle le redevenait.
- **Pas de compteur de nouveautés** dans la navigation : il faudrait mémoriser, côté serveur, la date de dernière consultation du fil.
- **Curseur sur la date seule** : deux événements créés à la même milliseconde de part et d'autre d'une page pourraient être sautés. Un curseur composé `(createdAt, _id)` corrigerait ce cas, très improbable à notre échelle.
- **Étape suivante réalisée : finitions et rapport final (voir sections 7 et 10).**

---

## 7. Étape 6 — Finitions

### Fonctionnalité ajoutée : téléchargement

Le sujet rappelle que le prototype doit gérer l'upload **et le download** de fichiers, mais aucun bouton de téléchargement n'existait. Le lecteur audio propose désormais **« ⬇ Télécharger »** :

- le lien pointe vers le flux déjà reçu (ObjectURL du Blob), avec le nom de fichier d'origine dans l'attribut `download` ;
- aucune nouvelle route n'est nécessaire et il n'y a aucune requête supplémentaire ;
- les droits sont exactement ceux de l'écoute : on ne peut télécharger que ce que l'on peut lire ;
- le lien n'apparaît qu'une fois le flux chargé, et jamais si la piste est inaccessible.

Le lecteur n'avait pas de test : `audio-player.component.spec.ts` (3 tests) vérifie le chargement authentifié, le lien de téléchargement et son nom, l'absence de lecteur et de lien en cas de `404`, et la révocation de l'ObjectURL à la destruction.

### Qualité du code

- **Plus de `as any`** dans `TracksPageComponent` : ses 7 conversions sont remplacées par un type `ApiError` (statut et message du backend), dérivé de `HttpErrorResponse`.
- **Revue des fichiers modifiés** : il ne reste ni `TODO`, ni code de débogage.

### Passe de simplification (préparation de la soutenance)

Objectif : un code que l'on peut expliquer ligne par ligne, **sans changer le comportement ni le contrat HTTP**.

Backend :

- **Plus de `try/catch` dans les routes** : Express 5 transmet seul les erreurs des handlers `async` au gestionnaire central de `app.js` (400 Multer/validation, 404 id mal formé, 409 doublon, 500 sinon). Deux exceptions volontaires : effacer le fichier si `Track.create` échoue après l'upload, et signaler un fichier audio non supprimé.
- **Middleware `validId(param, message)`** dans `middlewares/auth.js` : remplace les vérifications `isValidObjectId` recopiées dans chaque route (404 direct).
- **Journaux réduits** : la ligne `[http]` montre déjà méthode, URL, statut et durée de chaque requête. On ne garde que les avertissements et les erreurs utiles (token invalide, connexion refusée, fichier non supprimé, événement non enregistré, gestionnaire d'erreurs).
- **`rules/ids.js`** : `idOf` et `sameId`, auparavant recopiés dans les trois fichiers de règles ; `isValidBpm` partagé ; suppression de `Track.toPublic` (code mort).
- **PATCH et partage** : forme « lire → modifier → enregistrer » (voir étape 5).

Frontend :

- **Upload** : un seul état `uploadState` (+ `uploading` calculé) au lieu de cinq signaux redondants ; le message de succès/erreur passe uniquement par la notification.
- **Un seul assistant d'erreur** (`showError`) dans la bibliothèque au lieu de quatre blocs identiques.
- Suppression des ~40 `console.debug` ; validateur d'intervalle BPM sans conversions de type ; intercepteur simplifié (`logout()` redirige déjà vers `/login`).

Commentaires : réécrits partout en français, courts, sous forme de notes (« pourquoi » plutôt que « quoi »), sans références périmées aux étapes.

Vérification :

- 80 tests backend et 106 tests frontend passent, le build Angular passe.
- Scénario de bout en bout sur MongoDB Atlas, avec un compte de test jetable ami de Demo : upload privé, PATCH (visibilité, genre, BPM invalide → 400, piste d'un autre → 404), partage puis même partage renvoyé (un seul événement `track_shared`), « Partagés avec moi », écoute, recherche, arrêt du partage (accès perdu → 404), retrait de l'ami, suppression (fil de Demo nettoyé).
- Dans le navigateur avec le compte Demo : upload avec progression et notification, passage en « Amis », écoute, suppression. Les données de test ont été supprimées.

### Vérification visuelle

Les six pages connectées ont été parcourues : bibliothèque, Explorer, Partagés avec moi, Amis, Activité et Profil.

- Aucune page ne déborde horizontalement, ni à 1280 px ni à 375 px (mesure automatique de `scrollWidth` et des éléments qui dépassent).
- Aucun message d'erreur n'apparaît.
- Sur mobile, le lecteur et son bouton « Télécharger » s'affichent correctement.

---

## 8. Identité et lecteur de travail

Le prototype ressemblait encore à l'interface fournie avec le sujet. Cette étape lui donne une identité visuelle (« pédalier » de guitariste) et transforme le lecteur en outil pour travailler un morceau. **Aucune route ni aucun format de l'API ne change.**

### Identité visuelle « pédalier »

- **Thème centralisé** : toutes les couleurs sont des variables CSS dans `styles.css` (fonds, textes, accent ambre, LED). Les composants n'utilisent plus de couleurs en dur.
- **Menu latéral** à la place de la barre du haut :
  - repliable en icônes, avec le choix mémorisé dans `localStorage` ;
  - sur mobile (moins de 820 px), il devient un tiroir avec un bouton ☰ et un fond assombri ;
  - il se ferme avec Échap et après chaque navigation ;
  - le badge d'invitations reste sur « Amis ».
- **Cartes « pédale d'effet »** :
  - la couleur du boîtier dépend du genre, via `genreColor`, une fonction pure qui comprend « Blues rock », « Jazz manouche », etc. ;
  - une LED indique la visibilité (rouge = privé, ambre = amis, vert = public) ;
  - deux potards affichent le BPM et la tonalité ;
  - l'interrupteur au pied lance l'écoute.
- **Mise en page** : les colonnes s'empilent selon la largeur de la zone de contenu (container query), donc aussi quand le menu est déplié.

### Lecteur de travail

Tout est calculé dans le navigateur, à partir du fichier déjà reçu pour l'écoute.

| Outil | Fonctionnement | Logique testée |
|---|---|---|
| **Vitesse** 50–100 % | `playbackRate` avec `preservesPitch` : le morceau ralentit sans changer de hauteur | `practice-loop.ts` |
| **Boucle A-B** | boutons « Marquer A / B », repères bornés et remis dans l'ordre, retour en A à chaque passage en B | `practice-loop.ts` |
| **Métronome** | BPM de la piste × vitesse (92 BPM à 75 % → 69), 4 LED avec temps fort, texte « Temps 2/4 » | `metronome.ts` |
| **Gammes** | 3 gammes conseillées selon la tonalité (mineure → pentatonique mineure, blues…), dessinées sur un manche SVG, notes ou degrés | `scales.ts` |
| **Forme d'onde** | décodage du Blob avec `OfflineAudioContext` ; clic = se placer, glisser = créer une boucle | `waveform.ts` |

Choix techniques :

- **Un composant par outil** (`metronome`, `scale-viewer`, `waveform`), branchés sur le lecteur par des `input`/`output`. Chaque calcul est une fonction pure testée sans Web Audio ni canvas.
- **Métronome précis** : les clics sont programmés à l'avance sur l'horloge Web Audio. `setInterval` (25 ms) sert seulement à remplir cette file, car il dérive. Les LED suivent la même horloge.
- **Notes bien nommées** : une tonalité à dièses s'écrit en dièses (Mi majeur : G#, pas Ab), les autres en bémols (la « blue note » Eb en La blues).
- **Repli** : un fichier que Web Audio ne sait pas décoder garde la barre simple de la boucle A-B. Une piste sans tonalité n'affiche pas de gammes.

### Accessibilité et mobile

- **Contrastes** : toutes les paires texte/fond du thème ont été mesurées (formule WCAG) et vont maintenant de 4,9:1 à 14,9:1 (minimum demandé : 4,5:1). Corrections : `--danger` éclairci, texte indicatif des champs, couleur « Rock », ligne d'informations des cartes sans transparence.
- **Focus clavier** : contour ambre sur tous les éléments, halo sur les champs. Avant, `outline: none` ne laissait qu'un changement de bordure d'un pixel.
- **Animations réduites** : si le système le demande (`prefers-reduced-motion`), plus de transitions ni d'animations. Les LED du métronome restent, car elles portent une information.
- **Pas d'information par la couleur seule** : chaque LED a un texte à côté (badge « Privé / Amis / Public », « En écoute », « Temps 2/4 »). Les éléments purement décoratifs (canvas, LED, potards) sont masqués aux lecteurs d'écran. Leurs actions restent possibles au clavier (lecteur natif, boutons « Marquer A / B »).
- **375 px** : aucune des six pages connectées ne déborde (mesure automatique des éléments qui dépassent). Le manche défile dans son cadre, la page ne bouge pas.

### Bugs corrigés en chemin

- **Déconnexion à chaque rechargement** (présent depuis le TP1). Au démarrage, `AuthService` appelait `/users/me` dans son constructeur. La requête passait par l'intercepteur, qui injecte `AuthService` : cette dépendance circulaire (`NG0200`) faisait échouer la restauration, et l'utilisateur était déconnecté. La restauration est maintenant différée (`queueMicrotask`). Le test ajouté branche le vrai intercepteur et échoue sans la correction.
- **Noms de fichiers accentués abîmés** : « Riff en Ré.mp3 » devenait « Riff en RÃ©.mp3 », car Multer lit ces noms en latin1 par défaut. L'option `defParamCharset: "utf8"` corrige le problème. Le test HTTP ajouté échoue sans elle.
- **Lecteur de travail** :
  - la première LED du métronome s'allumait environ 100 ms trop tôt, alors que l'horloge audio démarre avec un léger retard ;
  - le panneau débordait de 30 px sur mobile, à cause de la largeur minimale par défaut d'une grille CSS.

### Tests et vérification

- **81 tests frontend** (106 → 187) et **1 test backend** (80 → 81) de plus. Le détail par fichier est dans la section 10.
- Vérifié dans le navigateur avec de vraies données audio (un WAV généré) :
  - la boucle repart bien de A ;
  - les clics du métronome sont espacés de 650 ms à 92 BPM (attendu : 652 ms) ;
  - « glisser » de 25 % à 50 % crée la boucle 0:07 → 0:14 ;
  - les gammes en La mineur et Mi majeur sont justes.
- Les pistes de test ont été supprimées après chaque vérification.

---

## 9. Journal de pratique

Dernière fonctionnalité de la phase « identité » : garder une trace du travail. Depuis le lecteur, on note une séance (durée, note), et une page **Journal** montre le temps passé, les séries de jours et l'historique. Une séance peut aussi être partagée dans le fil de ses amis.

### Fonctionnalités implémentées

- **« Noter la séance »** dans le lecteur de travail :
  - la durée proposée suit le temps passé sur la piste (mise à jour toutes les 30 s tant qu'on ne la modifie pas) ;
  - le tempo réellement joué (BPM × vitesse) et la vitesse sont ajoutés automatiquement ;
  - une note libre et une case « Partager avec mes amis », **décochée par défaut**.
- **Page Journal** (menu latéral) :
  - quatre compteurs : temps total, nombre de séances, série en cours 🔥 (avec un rappel si l'on n'a pas encore joué aujourd'hui) et meilleure série ;
  - un graphique des 7 derniers jours ;
  - la liste des séances, avec suppression et « Voir plus ».
- **Fil d'activité** : un 4e type d'événement, `practice_logged` (« Demo a travaillé 25 min sur « Blues shuffle » »).

### Choix techniques — backend

- **Nouveau modèle `PracticeSession`** : utilisateur, piste, `trackTitle` recopié, minutes, BPM, vitesse, note, partage et date.
  - Le titre est recopié pour que le journal garde son historique même si la piste est ensuite supprimée ou n'est plus accessible.
  - Supprimer une piste ne supprime donc pas les séances.
- **4 routes** sous `/api/practice` : `POST`, `GET` (pagination par curseur, comme le fil), `GET /stats`, `DELETE /:id`. Elles sont documentées dans `API_CONTRACT.md`.
- **Mêmes règles d'accès que l'écoute** : on ne peut noter une séance que sur une piste lisible (`canReadTrack`). Sinon la réponse est `404`, comme pour une piste inexistante. Le journal est personnel : la séance d'un autre donne aussi `404`.
- **Règles pures** dans `rules/practice.js` : validation, jour local, séries, statistiques.
  - **Séries de jours** : la journée est coupée à minuit **chez l'utilisateur**. Le navigateur envoie son décalage horaire (`?tz=` = `getTimezoneOffset()`) ; sans lui, une séance à 0 h 30 à Paris compterait pour la veille.
  - **Série en cours** : elle reste valable si l'on a joué hier mais pas encore aujourd'hui, car la journée n'est pas finie.
  - **Dates** : une séance peut être notée avec une date passée (30 jours au plus), jamais dans le futur.
- **Événement `practice_logged`** : créé seulement si la séance est partagée. Il passe par la vérification habituelle du fil : un ami ne le voit que s'il peut lire la piste. Une séance partagée sur une piste **privée** n'apparaît donc chez personne.
  - Supprimer la séance supprime l'événement.
  - `ownerName` n'est ajouté que si l'auteur est le propriétaire de la piste, car on peut travailler la piste publique de quelqu'un d'autre.

### Choix techniques — frontend

- `PracticeService` (HTTP) et `practice-format.ts` (durées « 1 h 05 », jours de la semaine, hauteur des barres, libellé des séries), une fonction pure testée.
- `PracticeLoggerComponent` : formulaire réactif (`ReactiveFormsModule`) placé dans le lecteur ; il réutilise `effectiveBpm` du métronome.
- `JournalPageComponent` : graphique en CSS pur (barres en `%`), avec chaque jour aussi donné en texte pour les lecteurs d'écran.

### Tests

- **Backend : +13 tests (81 → 94).**
  - `practice-rules.test.js` (10) : validation champ par champ, `trackId` mal formé ou injection `{ $ne: null }`, fuseau horaire, séries (en cours, cassée, « pas encore joué aujourd'hui »), statistiques sur 7 jours et schéma Mongoose.
  - `activity-rules.test.js` (+1) : séance visible seulement si la piste est lisible, sans `ownerName` erroné.
  - `api.test.js` (+2) : `401` sans jeton, et `400`/`404` renvoyés avant MongoDB.
- **Frontend : +21 tests (187 → 208)** : `practice.service`, `practice-format`, `practice-logger` (durée qui suit le temps, saisie manuelle conservée, tempo × vitesse envoyé, erreurs) et `journal-page` (compteurs, graphique, suppression avec recalcul, pagination sans doublon, état vide).
- **De bout en bout sur Atlas** (script de 23 vérifications, toutes réussies), avec Demo et un compte jetable devenu son ami :
  - créations et erreurs (`400`, `404`), y compris une piste privée de Demo refusée à l'ami ;
  - pagination ;
  - statistiques (série de 2 jours avec une séance datée d'hier) ;
  - fil de l'ami : il voit la séance partagée sur la piste publique, pas celle sur la piste privée, ni la séance non partagée ;
  - suppression, qui retire aussi l'événement du fil.
- **Dans le navigateur** :
  - séance notée depuis le lecteur (74 BPM = 92 × 80 %, note conservée) ;
  - page Journal : 1 h 41, série de 3 jours, graphique ;
  - suppression avec recalcul immédiat ;
  - aucun débordement à 375 px.
- Toutes les données ont été supprimées. L'amitié de test a été retirée ; le compte jetable reste, faute de route de suppression.

### Limites connues et suite

- **Statistiques recalculées à chaque appel** à partir de toutes mes séances (2 champs seulement). C'est suffisant pour des milliers de séances. Au-delà : agrégation MongoDB (`$group` par jour) ou compteurs mis à jour à l'écriture.
- **Pas de modification d'une séance** : il faut la supprimer et la recréer.
- **Le chronomètre compte le temps passé sur la piste**, pas le temps de jeu effectif. C'est voulu (on travaille aussi lecteur arrêté), mais la durée reste modifiable.

---

## 10. Bilan final

### Couverture du sujet

| Exigence du sujet | Réalisation | Où | Tests principaux |
|---|---|---|---|
| Un fichier public peut être recherché et trouvé par tout le monde | Visibilité `public`, recherche multicritère (texte, auteur, genre, tonalité, BPM, périmètre) | Explorer, `GET /tracks/search` | `search-rules`, `explore-page`, `track.service` |
| Afficher les « fichiers récemment ajoutés » | Explorer sans critère : pistes publiques, les plus récentes d'abord | Explorer, `GET /tracks/public` | `tracks-rules`, `explore-page` |
| Un fichier peut être privé | `private` par défaut ; audio en `404` pour les autres | Bibliothèque, `GET /tracks/:id/audio` | `tracks-rules` (`canReadTrack`), `api` |
| … et partagé avec des amis | Visibilité `friends`, ou partage nominatif d'une piste privée | Bouton 🔗, `PUT /tracks/:id/shares` | `share-rules`, `share-dialog`, `tracks-page` |
| Inviter, ajouter, supprimer des amis | Invitations, acceptation (et invitation croisée), refus, annulation, retrait | Page Amis, `/friends` | `friends-rules`, `friends-page`, `friend.service` |
| Voir l'activité des amis | Fil : publications, partages reçus, invitations acceptées | Page Activité, `GET /activity` | `activity-rules`, `activity-page`, `activity-format` |
| Stopper un partage | ✕ par destinataire, tout décocher, et retrait automatique avec l'ami | Carte de piste, `DELETE /tracks/:id/shares/:userId` | `share-rules`, `track-card`, `tracks-page` |
| « Search files » | Voir la première ligne | Explorer | voir la première ligne |
| Upload / download | Upload avec métadonnées (TP2, enrichi), téléchargement (étape 6) | Bibliothèque, lecteur | `api`, `tracks-page`, `audio-player` |
| Tests unitaires pour toutes les nouvelles fonctionnalités | 87 tests backend et 195 tests frontend ajoutés depuis le début du TP4 | `backend/test`, `*.spec.ts` | — |
| Rapport `REPORT.md` | Ce document | — | — |

Au-delà du sujet : métadonnées musicales, troisième niveau de visibilité « Amis », page « Partagés avec moi », pagination par curseur, réponses `404` qui ne révèlent jamais l'existence d'une ressource interdite, un lecteur de travail pour guitaristes (vitesse, boucle A-B, métronome, gammes, forme d'onde) et un journal de pratique avec séries de jours.

### Résultats des tests

Commandes : `npm test` dans `backend/` et dans `frontend-starter/`, puis `npm run build` dans `frontend-starter/`. Résultats obtenus le 30/11/2026 :

```text
backend   ℹ tests 94   ℹ pass 94   ℹ fail 0          (≈ 1,5 s, sans MongoDB)
frontend  Test Files 30 passed (30)   Tests 208 passed (208)
build     Application bundle generation complete — 451,85 kB (111,51 kB transférés)
```

**Progression**

| Étape | Backend | Frontend |
|---|---|---|
| Avant TP4 | 7 | 13 |
| 1 — Visibilité, métadonnées, Explorer | 29 | 38 |
| 2 — Recherche | 43 | 50 |
| 3 — Amis | 58 | 68 |
| 4 — Partage nominatif | 67 | 92 |
| 5 — Fil d'activité | 80 | 103 |
| 6 — Finitions | 80 | 106 |
| Identité et lecteur de travail | 81 | 187 |
| Journal de pratique | **94** | **208** |

**Répartition par fichier**

| Backend | Tests | | Frontend | Tests |
|---|---|---|---|---|
| `api.test.js` (HTTP) | 27 | | `tracks-page.spec.ts` | 17 |
| `tracks-rules.test.js` | 16 | | `track-card`, `explore-page`, `scales` | 13 chacun |
| `search-rules.test.js` | 12 | | `friends-page.spec.ts` | 12 |
| `friends-rules.test.js` | 11 | | `track.service`, `practice-loop`, `audio-player` | 10 chacun |
| `activity-rules.test.js` | 12 | | `waveform`, `metronome.component` | 9 chacun |
| `practice-rules.test.js` | 10 | | `track-format`, `scale-viewer`, `app` | 7 chacun |
| `share-rules.test.js` | 6 | | `share-dialog`, `activity-page`, `practice-format`, `journal-page` | 6 chacun |
| | | | `waveform.component`, `shared-page`, `metronome`, `friend.service`, `practice-logger` | 5 chacun |
| | | | `genre-color`, `auth.service`, `practice.service` | 4 chacun |
| | | | `activity-format.spec.ts` | 3 |
| | | | `auth.interceptor`, `auth.guard`, `activity.service` | 2 chacun |
| | | | `friend-relation.spec.ts` | 1 |
| **Total** | **94** | | **Total** | **208** |

**Stratégie de test**

- **Backend** : les règles métier sont des fonctions pures (`backend/src/rules/`), testées sans base de données.
  - Les filtres MongoDB sont vérifiés par un petit évaluateur (`test-support/mongo-match.js`) sur des jeux de documents.
  - Des tests d'équivalence garantissent que la traduction MongoDB des règles d'accès (`readableTracksFilter`, `sharedWithMeFilter`) sélectionne exactement ce que `canReadTrack` autorise.
  - Les tests HTTP couvrent tout ce qui répond avant MongoDB : authentification, validation, identifiants mal formés.
- **Frontend** : les services sont testés avec `HttpTestingController` (URL, méthode, paramètres, corps). Les composants sont testés avec des services simulés.
  - Web Audio et canvas n'existent pas dans jsdom : faux `AudioContext` dont on avance l'horloge à la main, faux `OfflineAudioContext`, faux contexte 2D qui note ce qui est dessiné.
  - Les délais de saisie sont testés avec de faux timers.
  - Les composants de présentation sont rendus avec `TestBed`.
- **De bout en bout** : chaque étape a été vérifiée dans le navigateur, sur la vraie base MongoDB Atlas, avec le compte Demo et des comptes de test. Le détail figure dans chaque section.

**Bugs détectés grâce aux tests et aux vérifications**

| Étape | Bug |
|---|---|
| 3 | Requête HTTP construite avant la protection contre le double clic. |
| 3 | Le menu de navigation se coupait au milieu des mots. |
| 4 | L'évaluateur de filtres était compté comme une suite de tests. |
| 4 | Même défaut de double clic que l'étape 3, sur l'arrêt de partage. |
| 5 | Message de fil vide faux à cause d'une liste d'amis périmée. |
| Identité | Déconnexion à chaque rechargement de page (dépendance circulaire `NG0200`, depuis le TP1). |
| Identité | Noms de fichiers accentués abîmés à l'upload (Multer lisait en latin1). |
| Identité | Première LED du métronome en avance sur le son ; panneau du lecteur qui débordait sur mobile. |
| Identité | Mi majeur écrit avec Ab au lieu de G#. |
| Identité | Contrastes insuffisants (texte d'erreur, carte « Rock », infos des cartes) et focus des champs peu visible. |

### Architecture finale

```text
backend/src
├── app.js            middlewares globaux, montage des routers, gestionnaire d'erreurs central
├── routes/           auth · users · tracks · friends · activity · practice   (HTTP uniquement)
├── rules/            tracks · friends · activity · practice · ids            (fonctions pures, testées)
├── services/         friendships (amis, nettoyage des partages) · activity (événements)
├── middlewares/      auth (JWT, validId) · upload (Multer)
└── models/           User · Track · Friendship · Activity · PracticeSession

frontend-starter/src/app
├── components/       tracks · explore · shared · friends · activity · journal · profile · login · register · app
└── shared/
    ├── components/   track-card · audio-player · share-dialog · snackbar
    │                 metronome · scale-viewer · waveform · practice-logger     (lecteur de travail)
    ├── services/     auth · track · friend · activity · practice · snackbar
    ├── utils/        track-format · friend-relation · activity-format · genre-color
    │                 practice-loop · metronome · scales · waveform · practice-format     (fonctions pures)
    └── models/       track · friend · activity · page · user
```

Le flux reste celui des TP précédents : `Composant → Service → HttpClient + JWT → proxy /api → Express → (rules) → Mongoose → MongoDB`. Les fichiers audio restent sur le disque du serveur.

### Sécurité et confidentialité

- **Une seule règle d'accès**, `canReadTrack`, utilisée par la lecture audio, la recherche, « Partagés avec moi » et le fil d'activité. Les filtres MongoDB qui la traduisent sont testés contre elle.
- **`404` uniforme** : une piste interdite, une invitation qui ne me concerne pas ou un identifiant mal formé produisent la même réponse qu'une ressource inexistante.
- **Aucun email exposé** : les autres utilisateurs n'apparaissent que sous la forme `{ id, name }`. Un email n'est cherché que par égalité exacte.
- **Destinataires d'un partage** : seul le propriétaire les voit. Un destinataire sait seulement que la piste lui est partagée.
- **Retirer un ami** coupe immédiatement tous les accès dans les deux sens, et supprime les partages nominatifs.
- **Journal de pratique personnel** : personne d'autre ne lit mes séances. Le partage dans le fil est un choix explicite (décoché par défaut), et l'événement reste soumis à l'accès à la piste.
- **Entrées validées** avant toute requête :
  - paramètres répétés refusés ;
  - expressions régulières échappées ;
  - corps JSON contrôlés, ce qui empêche l'injection d'opérateurs `$ne`.

### Limites et perspectives

| Limite | Piste d'amélioration |
|---|---|
| Pas de suppression de compte : 4 comptes de test restent dans la base Atlas (sans ami, piste ni séance) | Route `DELETE /users/me` qui supprime pistes, fichiers, amitiés et événements |
| Recherche par expressions régulières : simple, mais sans index au-delà de quelques milliers de pistes | Index texte MongoDB ou Atlas Search |
| Pas de compteur de nouveautés pour le fil d'activité ni de notification de partage | Mémoriser la dernière consultation et afficher un badge comme pour les invitations |
| Pas de blocage d'un utilisateur qui réinvite après un refus | Statut `blocked` dans `Friendship` |
| Le téléchargement charge d'abord tout le fichier en mémoire (Blob) | Route de téléchargement avec `Content-Disposition`, et jeton court en paramètre |
| Curseur du fil sur la date seule | Curseur composé `(createdAt, _id)` |
| La forme d'onde décode tout le fichier en mémoire (lent pour un très long morceau) | Calculer les pics une fois à l'upload, côté serveur, et les enregistrer avec la piste |
| Statistiques du journal recalculées à chaque appel | Agrégation MongoDB par jour, ou compteurs tenus à jour à l'écriture |

### Utilisation de l'assistant IA

Le travail a suivi la démarche demandée par le sujet :

1. **Discussion préalable**, sans code : fonctionnalités, interfaces, choix techniques et découpage (section 1). Les décisions ont été prises par l'étudiant : thème musical, trois niveaux de visibilité, tests en fonctions pures, branche `tp456`.
2. **Une étape à la fois**. Chaque étape commence sur demande explicite (« Oui, étape N ») et comprend le code, les tests, le contrat HTTP, le rapport, le README et la vérification de bout en bout.
3. **Les commits sont faits par l'étudiant**, jamais par l'assistant. Le PDF du sujet reste hors du dépôt.
4. **Les comptes et les données de test** créés dans la base pour les vérifications ont été nettoyés à chaque étape. Seuls les comptes restent, faute de route de suppression.
