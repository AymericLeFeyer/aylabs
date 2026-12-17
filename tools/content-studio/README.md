<div align="center">

<img src="public/logo.svg" alt="" width="72" />

# AyLabs Content Studio

**Les fiches du site AyLabs, sans ouvrir d’éditeur.**<br/>
Créer, modifier et dupliquer les fiches vidéos et produits, puis tout publier en un seul commit sur `main`.

[![Image Docker](https://github.com/AymericLeFeyer/aylabs/actions/workflows/content-studio-image.yml/badge.svg?branch=main)](https://github.com/AymericLeFeyer/aylabs/actions/workflows/content-studio-image.yml)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-2b4593?logo=typescript&logoColor=white)
![OAuth GitHub](https://img.shields.io/badge/acc%C3%A8s-OAuth%20GitHub-24292f?logo=github&logoColor=white)
[![Vibe Design](https://img.shields.io/badge/Vibe%20Design-1.9.0-0ea5e9)](https://github.com/AymericLeFeyer/vibe-design)

<br/>

<img src=".github/assets/controle.png" alt="Centre de contrôle : banc de montage (moniteur, timeline vidéos, audience et produits), pastilles « En bref », indices et tendances" width="900" />

</div>

## Ce que ça fait

« Enregistrer » met une fiche **en attente** ; la page **En attente** (menu de gauche, ou
l’icône de commit en haut sur téléphone) commite toutes les modifications d’un coup sur
`main` : un seul commit, donc un seul déploiement du site.

> Les tutoriels ne sont pas gérés par cet outil.

## En images

<table>
<tr>
<td width="50%"><img src=".github/assets/hud.png" alt="Fenêtre HUD « Audience » ouverte depuis le banc de montage : abonnés, moyenne récente, médiane et vues des dernières vidéos" /></td>
<td width="50%"><img src=".github/assets/indice.png" alt="Carte de l’indice de complétude : score, calcul et manques les plus fréquents" /></td>
</tr>
<tr>
<td><img src=".github/assets/videos.png" alt="Liste des vidéos : recherche, filtres, miniatures, tags et fiches en attente de commit" /></td>
<td><img src=".github/assets/produits.png" alt="Liste des produits : prix, sites d’achat, codes promo et fiches à compléter" /></td>
</tr>
<tr>
<td><img src=".github/assets/video-edit.png" alt="Éditeur de vidéo : titre, slug, description, code YouTube avec aperçu, date, heure et durée" /></td>
<td><img src=".github/assets/produit-edit.png" alt="Éditeur de produit : identité, image avec aperçu, description, catégorie, prix et date du test" /></td>
</tr>
<tr>
<td><img src=".github/assets/video-new.png" alt="Nouvelle vidéo : champs manquants listés et import des dernières vidéos de la chaîne YouTube" /></td>
<td><img src=".github/assets/masquees.png" alt="Vidéos masquées : vidéos comptées ou écartées des statistiques du Media Kit et aperçu de ce que verra le site" /></td>
</tr>
<tr>
<td><img src=".github/assets/en-attente.png" alt="Page En attente : modifications à commiter en un seul commit" /></td>
<td><img src=".github/assets/controle-clair.png" alt="Centre de contrôle en thème clair" /></td>
</tr>
</table>

<p align="center"><img src=".github/assets/mobile-controle.png" alt="Centre de contrôle sur téléphone, navigation en bas de l’écran" width="300" /></p>

Thème sombre, clair ou celui du système ; sur téléphone, la navigation passe en bas de l’écran.
Captures prises sur une API GitHub simulée et le contenu public du site.

## Le centre de contrôle

### Le banc de montage (le scan)

Un moniteur de programme montre la prochaine vidéo programmée, sinon la dernière sortie ;
dessous, une timeline de montage sur environ trois mois :

- **V1** : une fiche vidéo par sortie (en pointillés à droite de la tête de lecture :
  les vidéos programmées, « Bientôt ») ;
- **A1** : les vues YouTube de chaque vidéo, en forme d’onde sous son clip ;
- **P1** : un losange par test produit, relié à la vidéo du test.

Drapeaux orange : fiches en attente de commit ; point jaune : fiche incomplète. Les
étiquettes (Publiées, À l’antenne, Bientôt, Audience, Produits, À compléter, En attente)
s’allument au survol et ouvrent au clic une fenêtre HUD avec le détail ; un clic sur un
clip ouvre la fiche.

### En bref

Une pastille par zone du scan, avec un état (Bien, Normal, À surveiller, Alerte) :

| Pastille | Ce qu’elle dit | État |
|---|---|---|
| Rythme de publication | sorties des 4 et 12 dernières semaines, date de la dernière | Bien jusqu’à 8 jours sans sortie, Normal jusqu’à 14, À surveiller jusqu’à 21, Alerte au-delà |
| Programmées | vidéos à venir (et celles sans heure de mise en ligne) | Bien s’il y en a une, sinon À surveiller |
| Audience | moyenne des vues des 5 dernières vidéos, en % de la médiane | Bien ≥ 120 %, Normal ≥ 80 %, À surveiller ≥ 50 %, Alerte en dessous |
| Fiches à compléter | fiches incomplètes, dont celles de moins de 90 jours | Bien à zéro, À surveiller si une fiche récente est incomplète |
| Catalogue produits | produits testés il y a moins d’un an, codes promo expirés encore affichés | À surveiller dès qu’un code promo a expiré |
| En attente de commit | fichiers enregistrés pas encore commités | À surveiller si le plus ancien a plus d’un jour |

### Indices

Trois jauges de 0 à 100 ; un clic affiche la carte avec le calcul :

- **Régularité** : part des 12 dernières semaines glissantes avec au moins une sortie ;
- **Complétude** : moyenne, sur toutes les fiches, de la part des critères remplis
  (vidéo : code YouTube valide, description ≥ 80 caractères, tag, durée ; produit :
  image, description, vidéo du test liée, lien d’achat reconnu, points positifs et
  négatifs, verdict). La carte liste aussi les manques les plus fréquents ;
- **Élan** : 50 × moyenne des vues des 5 dernières vidéos (sorties depuis 7 jours au
  moins) ÷ médiane du fichier de stats, sur les mêmes vidéos que le Media Kit.

Dessous, quatre tendances : sorties par semaine, vues des dernières vidéos, chaîne
(abonnés et vues totales), produits testés depuis moins d’un an.

Les chiffres YouTube viennent de `public/youtube-stats.json` (lu via le relais GitHub) ;
la date du dernier relevé est celle du dernier commit de ce fichier (`GET commits?path=`,
lecture seule déjà permise par le relais). Aucune route serveur n’est dédiée au centre
de contrôle.

## Interface

React 19, react-router, TanStack Query, Tailwind 4 et **Vibe Design** (le design system
commun des apps : thème « salle de contrôle », sombre et clair). Architecture :
`domain/` (règles pures), `application/` (cas d’usage), `infrastructure/` (GitHub, YouTube,
localStorage), `presentation/` (pages, composants, hooks). Couleurs de données propres au
Studio dans `src/index.css` : vidéos (bleu), produits (vert d’eau), audience (rose),
modifications en attente (orange).

| Route | Page |
|---|---|
| `/` | **Centre de contrôle** |
| `/videos`, `/produits` | listes des fiches (recherche, filtres `?filtre=en-ligne\|bientot\|en-attente\|a-completer`) |
| `/videos/nouvelle`, `/videos/<slug>`, `/videos/<slug>/copie` | éditeur vidéo (création, édition, duplication) ; idem `/produits/nouveau`… |
| `/en-attente` | modifications en attente et commit groupé |
| `/masquees` | vidéos masquées des statistiques du Media Kit |

⌘S / Ctrl+S enregistre la fiche ouverte.

Le favicon `public/logo.svg` (clap et page) est servi sans authentification à
`/logo.svg`, comme tous les fichiers statiques ; `apple-touch-icon.png` en est le rendu
180 × 180.

## Démarrer en local

```bash
cd tools/content-studio
npm install
cp .env.example .env.local     # compléter les 3 secrets, voir ci-dessous
npm run dev                    # http://127.0.0.1:5180
```

Le serveur de développement Vite monte le **même code serveur** que la production
(`server/handler.ts`, branché dans `vite.config.ts`) : l’authentification et le
relais GitHub sont donc exercés à l’identique en local.

## Authentification

OAuth App GitHub, *Web Application Flow*. L’accès est réservé aux comptes
disposant du **droit d’écriture** sur `AymericLeFeyer/aylabs` — un compte sans ce
droit peut se connecter, mais l’outil affiche un refus explicite et ne relaie
aucune requête.

Le contrôle d’accès n’est pas une liste d’utilisateurs à maintenir : on demande à
GitHub si le compte connecté a la permission `push` sur le dépôt.

### Créer l’OAuth App

Sur <https://github.com/settings/developers> → **New OAuth App** :

- **Homepage URL** : la valeur d’`APP_URL`
- **Authorization callback URL** : `<APP_URL>/api/auth/callback`

En local : `http://127.0.0.1:5180` et `http://127.0.0.1:5180/api/auth/callback`.
Une OAuth App n’accepte qu’un seul callback : prévois-en une pour le
développement et une pour l’instance déployée.

### Où vit le jeton

Le jeton GitHub **ne quitte jamais le serveur**. Il est stocké dans un cookie de
session `HttpOnly` **chiffré en AES-256-GCM** (pas seulement signé : un cookie
signé resterait lisible côté navigateur, exposant un jeton capable d’écrire sur le
dépôt). Le navigateur n’appelle jamais `api.github.com` directement — tout passe
par le relais `/api/github/*`, qui ajoute l’en-tête `Authorization` côté serveur.

Le relais n’accepte que ce dont l’interface a besoin : `GET` et `PUT` sous
`/repos/<owner>/<name>/`. Tout autre chemin ou méthode est refusé en 403, même
avec une session valide.

Le flux OAuth est protégé contre le CSRF par un `state` aléatoire mémorisé dans un
cookie éphémère et vérifié en temps constant. Session valable 8 h.

## Variables d’environnement

Toutes sont lues **à l’exécution**, jamais au build : la même image sert partout,
et aucun secret n’y est embarqué.

| Variable | Obligatoire | Défaut | Rôle |
|---|---|---|---|
| `APP_URL` | oui | — | URL publique, sans slash final. Doit correspondre au callback déclaré sur GitHub |
| `GITHUB_CLIENT_ID` | oui | — | OAuth App GitHub |
| `GITHUB_CLIENT_SECRET` | oui | — | OAuth App GitHub |
| `SESSION_SECRET` | oui | — | Clé de chiffrement du cookie (`openssl rand -base64 48`) |
| `GITHUB_REPO` | non | `AymericLeFeyer/aylabs` | Dépôt cible, format `owner/nom` |
| `GITHUB_BRANCH` | non | `main` | Branche sur laquelle commiter |
| `YOUTUBE_CHANNEL_ID` | non | `UClCAe7FyrIwpkt9H56XRndA` | Chaîne dont les dernières vidéos sont proposées à l’import |
| `YOUTUBE_API_KEY` | non | — | Clé YouTube Data API v3 pour l’import par code. Sans elle, le serveur lit la page de la vidéo, que YouTube bloque souvent depuis l’IP d’un serveur (« confirmez que vous n’êtes pas un robot ») : l’import se réduit alors au titre |
| `PORT` | non | `8080` | Port d’écoute |

Sans une variable obligatoire, le conteneur **refuse de démarrer** avec un message
explicite plutôt que de tomber en marche dégradée.

Changer `SESSION_SECRET` déconnecte tout le monde — c’est le geste à faire en cas
de doute.

## Comment les données circulent

| Étape | Source |
|---|---|
| Affichage immédiat de la liste | fichiers `src/content/**/*.md` compilés dans le bundle (`import.meta.glob`) |
| Réconciliation au chargement | arbre GitHub de la branche : seules les fiches dont le SHA diffère sont téléchargées |
| Enregistrement | modification en attente, gardée dans le `localStorage` du navigateur avec le SHA distant du moment |
| Commit | Git Data API : `git/trees` + `git/commits` + `PATCH git/refs/heads/<branche>`, un commit pour tout |

Avant de commiter, le SHA de chaque fichier est relu : si l’un d’eux a bougé sur
GitHub depuis son enregistrement, rien n’est commité et les fichiers en conflit
sont nommés. La branche avance sans `force` : si elle a bougé pendant le commit,
il est refusé. Si des fiches diffèrent de l’instantané, un bandeau le signale sur
le tableau de bord.

Les modifications en attente sont propres au navigateur : elles survivent à un
rechargement, pas à un changement de poste. Une fiche en attente apparaît dans le
tableau de bord (badge « En attente de commit ») et s’édite comme les autres ; la
croix du panneau l’abandonne.

Messages de commit générés : `content(video): add <slug>`, `content(product): update <slug>`,
`data(stats): hide N videos` ; à plusieurs, `content: N changes` avec la liste
dans le corps du message.

## Vidéos masquées (statistiques du Media Kit)

La page **Vidéos masquées** (menu de gauche, « Plus » sur téléphone) ouvre la banlist des
statistiques. Elle sert à écarter des Shorts, des rediffusions de live ou toute
vidéo qui fausserait la moyenne affichée sur le Media Kit du site.

- La liste montre les vidéos de `public/youtube-stats.json` (les 50 dernières,
  alimentées par aylabs-fetcher), miniature et vues à l’appui.
- Cocher une vidéo la masque ; le panneau de droite recalcule aussitôt ce que le
  site affichera. **Enregistrer** met la banlist en attente, avec le reste.
- Le site retire les vidéos cochées, puis garde les **10 plus récentes** de ce
  qui reste. Les vidéos au-delà de cette fenêtre sont marquées « hors fenêtre ».
- Le commit écrit `public/hidden-videos.json` sur la branche. Comme tout
  ce qui vit dans `public/`, le changement n’est visible **qu’après la
  reconstruction de l’image du site**.

## Confort de saisie

- **Import YouTube** — sur une nouvelle vidéo, les dernières vidéos longues de la
  chaîne sont proposées en haut du formulaire. Un clic remplit titre, slug,
  description, code, date, heure (de Paris) et durée : il ne reste que les tags.
  Le serveur lit le flux RSS public de la chaîne (15 dernières publications, shorts
  exclus) et la durée sur la page de chaque vidéo, sans clé d’API. La description
  reprend le premier paragraphe de la section `▶ VIDÉO` si elle existe, sinon le
  premier paragraphe sans lien ni hashtag. Les vidéos privées ou programmées
  n’apparaissent pas dans le flux.
  Une vidéo absente de la liste (non répertoriée, plus ancienne, flux en retard)
  s’importe en collant son code ou son lien dans le champ sous la grille : le
  serveur interroge l’API YouTube Data si `YOUTUBE_API_KEY` est définie, sinon la
  page de la vidéo puis oEmbed. Les champs que YouTube n’a pas transmis sont
  signalés en orange, à compléter à la main.

- **Duplication** — l’icône *Dupliquer* d’une fiche pré-remplit un nouveau
  formulaire en conservant la structure (tags, protocoles, catégorie) et en
  repartant à neuf sur l’identité (slug, image, vidéo, liens, date).
- **Tags, protocoles, compatibilités** — les listes proposées sont extraites du
  contenu réel, les valeurs les plus utilisées en tête, pour éviter les doublons
  du type « Mini PC » / « Mini-PC ». Création libre possible.
- **Image produit** — aperçu dès la saisie de l’URL, avec dimensions réelles et
  détection des liens morts.
- **Code vidéo** — bouton *Parcourir* pour choisir parmi les vidéos déjà publiées
  sur le site, miniature YouTube en aperçu, et extraction automatique de
  l’identifiant si une URL complète est collée.
- **Liens d’achat** — la plateforme est détectée et signalée quand le site ne sait
  pas la router vers un bouton dédié.
- **Slug** — dérivé du titre, vérifié contre les fiches existantes.
- **Aperçu du fichier** — le `.md` exact qui sera commité est consultable avant
  d’enregistrer.

## Image Docker

Node 22 Alpine, utilisateur `node` de l’image officielle, écoute sur `8080`. Le serveur
est bundlé par esbuild : aucun `node_modules` dans l’image finale.

Le workflow `.github/workflows/content-studio-image.yml` publie sur GHCR à chaque
push `main` touchant `tools/content-studio/**` ou `src/content/**`, ainsi qu’à la
demande (`workflow_dispatch`).

```bash
docker run -d -p 8081:8080 \
  -e APP_URL=https://studio.exemple.fr \
  -e GITHUB_CLIENT_ID=... \
  -e GITHUB_CLIENT_SECRET=... \
  -e SESSION_SECRET="$(openssl rand -base64 48)" \
  ghcr.io/aymericlefeyer/aylabs-content-studio:latest
```

Ou via la stack `docker-compose.yml` fournie, prévue pour Portainer : les valeurs
sont saisies dans l’onglet « Environment variables », rien à éditer en SSH.

Build local — **le contexte est la racine du dépôt**, car l’image embarque un
instantané de `src/content` :

```bash
docker build -f tools/content-studio/Dockerfile -t aylabs-content-studio .
```

Le conteneur est sans état : aucun volume, tout vit dans le dépôt Git et dans le
cookie de session. Il s’expose derrière un reverse proxy qui assure le TLS —
`APP_URL` en `https://` suffit à passer les cookies en `Secure`.

> L’image contient un instantané du contenu figé au build. Ce n’est qu’un cache
> d’affichage : la réconciliation GitHub au chargement corrige tout écart. Une
> image ancienne se traduit seulement par plus de fiches à retélécharger.

## Garde-fou

```bash
npm run check
```

Rejoue toutes les fiches existantes (201 aujourd’hui) dans le sérialiseur du Studio et vérifie qu’aucune
donnée n’est perdue au passage. À exécuter après toute modification de
`domain/content/services/frontmatter.ts` ou `mappers.ts`.

Normalisations assumées par l’outil : `pubDate` reformaté en `Nov 29 2025`, espaces
de fin de valeur supprimés, clé `slug` redondante en frontmatter abandonnée (le site
dérive le slug du nom de fichier).

## Contraintes de format

Le frontmatter doit rester lisible par `src/utils/markdownLoader.ts`, qui
implémente un sous-ensemble de YAML : scalaires, listes de scalaires, et **un seul
niveau** d’objet imbriqué (`promoCode`). Pas de bloc multiligne, pas de liste
d’objets. Le sérialiseur écrit en LF, comme le dépôt.
