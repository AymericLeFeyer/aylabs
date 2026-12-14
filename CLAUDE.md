# AyLabs — instructions projet

> Dernière mise à jour : 2026-12-12

Site vitrine de la chaîne AyLabs (domotique, homelab, impression 3D) : vidéos,
produits testés, tutoriels. **React 18 + Vite + TypeScript + Tailwind**, contenu en
fichiers Markdown versionnés. Déploiement par image Docker : `deploy.yml` publie
l'image sur GHCR à chaque push `main`, Portainer la tire. Le déploiement FTP
o2switch a été retiré du workflow le 2026-08-31.

## Workflows

| Workflow | Déclencheur | Effet |
|---|---|---|
| `deploy.yml` | push `main` sauf `tools/content-studio/**` et `tools/aylabs-fetcher/**`, ou manuel | build Vite + image `ghcr.io/aymericlefeyer/aylabs-site` sur GHCR |
| `content-studio-image.yml` | push `main` sur `tools/content-studio/**` ou `src/content/**`, ou manuel | publie `ghcr.io/aymericlefeyer/aylabs-content-studio` |
| `aylabs-fetcher-image.yml` | push `main` sur `tools/aylabs-fetcher/**`, ou manuel | typecheck, tests, publie `ghcr.io/aymericlefeyer/aylabs-fetcher` |

## tools/aylabs-fetcher — statistiques YouTube

Service Node 24 sans dépendance à l'exécution (TypeScript exécuté directement, donc
syntaxe effaçable et imports en `.ts`), qui remplace le workflow n8n « YouTube Stats
Fetcher ». Toutes les 4 h, calé sur l'horloge UTC (`nextRunAt`) :
`channels` + `search` (50 vidéos) + `videos` → `buildReport` → `PUT contents` de
`public/youtube-stats.json` → Discord (`@everyone` en cas d'échec).

- **Démarrer le conteneur ne lance pas de passage** : il attend le prochain créneau.
  Forcer : `docker exec aylabs-fetcher node src/index.ts --once`. Sans écriture :
  `npm run dry-run`.
- Variables : `YOUTUBE_API_KEY`, `FETCHER_GITHUB_TOKEN` obligatoires ;
  `DISCORD_WEBHOOK_URL`, `YOUTUBE_CHANNEL_ID`, `GITHUB_REPO`, `GITHUB_BRANCH`
  facultatives.
- **Jeton personnel fine-grained obligatoire** (Contents en écriture) : un push fait
  avec le `GITHUB_TOKEN` d'Actions ne déclencherait pas `deploy.yml`.
- Aucun commit si le fichier est identique. Sinon chaque commit reconstruit l'image
  du site, soit jusqu'à 6 builds par jour.
- Les vidéos sont écrites **à plat**, sans l'enveloppe n8n `{ json, pairedItem }` ;
  `normalizeVideos` et `parseChannelVideos` acceptent toujours les deux formes.
- La clé YouTube passe en en-tête `X-Goog-Api-Key`, jamais dans l'URL, pour ne pas
  fuiter dans les erreurs relayées sur Discord.
- Quota : 102 unités par passage, 612 par jour.

Les secrets FTP (`FTP_HOST`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_PATH`, `BASE_PATH`)
ne sont plus utilisés par aucun workflow ; ils restent définis dans le dépôt.
Les redirections `go.aylabs.fr` (fichier `redirections`) sont configurées dans le
cPanel o2switch, indépendamment du déploiement : elles survivent à ce changement.

### Image Docker du site

`Dockerfile` (racine) : build Vite puis `nginx:1.27-alpine` sur le port **80**,
config SPA dans `docker/nginx.conf` (fallback `index.html`, cache long sur
`/assets/`, `index.html` et `youtube-stats.json` en `expires -1`).

`docker/portainer-stack.yml` est la stack Portainer des **trois** services tirés de
GHCR : `site` sur `8080:80`, `content-studio` sur `8081:8080`, `aylabs-fetcher` sans port (TLS et domaines
gérés par le reverse proxy). `tools/content-studio/docker-compose.yml` reste le
compose du Studio seul, avec son bloc `build:` pour reconstruire depuis les
sources.

- **Ne pas publier les ports sur `127.0.0.1`** : un reverse proxy conteneurisé
  (NPM, Traefik, Caddy) ne peut pas joindre la boucle locale de l'hôte — la
  connexion part dans son propre namespace réseau et n'arrive jamais. C'est ce
  qui cassait le déploiement avant le 2026-08-31. Le pare-feu du serveur ferme
  8080/8081 depuis l'extérieur.
- Dans `docker/nginx.conf`, ne jamais mettre d'`add_header` dans un `location` :
  cela annule les en-têtes de sécurité hérités du bloc `server`. Utiliser
  `expires` seul pour piloter le cache.
- Les `VITE_*` sont **inlinées au build** par Vite : elles passent en `build-args`
  du workflow, pas en variables d'environnement du conteneur. Changer une clé
  impose de reconstruire l'image.
- Le contenu (`src/content`, `public/youtube-stats.json`) est un **instantané** :
  chaque publication n8n ou fiche ajoutée demande une nouvelle image.
- Le contexte de build est la racine pour les deux images. Le Studio a son propre
  `tools/content-studio/Dockerfile.dockerignore` pour ne pas embarquer les 26 Mo de
  `public/videos-assets`.

## Flux `/videos-feed.json` (linktree)

`vite/videosFeedPlugin.ts` (plugin Vite : `generateBundle` au build, middleware en dev)
publie `/videos-feed.json` = `{ videos: [{ id, slug, title, publishedAt (ISO UTC),
duration (ISO 8601, ex. PT29M11S), thumbnails: { maxres, high } }] }`, du plus récent au
plus ancien, construit depuis **les fiches** `src/content/videos` (pas depuis l'API).
Même forme d'entrée que `youtube-stats.json` : le linktree le lit pour « Dernière
vidéo », car le flux n8n/API YouTube ne voit pas les vidéos non répertoriées.

- `pubTime` interprété en **heure de Paris** (changements d'heure gérés), minuit sans
  `pubTime`. Les fiches programmées sont incluses avec leur date future : le lecteur
  doit les ignorer (le linktree le fait).
- Le parseur de frontmatter est autonome (regex `clé: valeur`, CRLF normalisé) : ne pas
  importer `markdownLoader.ts` (il utilise `import.meta.glob`, inutilisable en Node).
- Le `Dockerfile` copie `vite/` : un nouveau dossier lu par `vite.config.ts` doit y être
  ajouté. `@types/node` est en devDependency pour `tsconfig.node.json`.
- nginx : `location = /videos-feed.json { expires -1; }`.

## Analytics

Seul outil : **Aynalytics** (auto-hébergé, dépôt `aynalytics`). GA4 (`react-ga4`) a été
retiré le 2026-10-21 ; le secret `VITE_GA_ID` du dépôt n'est plus lu par aucun workflow.

`src/utils/aynalytics.ts` est appelé une fois dans `main.tsx`. Il injecte `/_ay/sdk.js`
puis appelle `init` avec `persistence: "local"` (visiteurs uniques sur 13 mois). La
détection automatique des clics du SDK est **désactivée** (`autoClicks: false`,
`outboundLinks: false`) : chaque clic est suivi explicitement (voir plus bas).

**Proxy `/_ay/`** (`docker/nginx.conf`) : nginx relaie `/_ay/*` vers
`http://aynalytics-collector:8080/*`. Le navigateur ne parle qu'à aylabs.fr, sans
domaine tiers, donc moins de blocage par les bloqueurs de pub. Cela suppose que le
conteneur du site et le collector partagent le réseau Docker `pangolin` (c'est le cas
dans le compose Dockhand du VPS, géré hors dépôt). Le nom est résolu à la requête
(`resolver 127.0.0.11`) : si le collector est arrêté, `/_ay/` répond 502 et le site
reste debout. `X-Forwarded-For` est complété pour que le collector voie l'IP du visiteur.

Variables inlinées au build, en **variables** GitHub Actions (`vars.*`) et non en
secrets, car la clé est publique par nature :

- `VITE_AYNALYTICS_SITE_KEY` (`ay_pk_...`) : obligatoire, sinon Aynalytics est inactif
  (cas du dev local) ;
- `VITE_AYNALYTICS_URL` : facultative, `/_ay` par défaut.

La clé secrète `ay_sk_` du site n'est pas utilisée : aylabs n'envoie rien côté serveur.

Collecté automatiquement : un `screen` par route (nom = chemin, avec le titre de la
page), les visites (sessions de 30 min), la source (UTM > référent), la localisation
IP (pays, région, ville, résolue côté serveur) et le contexte navigateur (langues,
fuseau, écran, thème, connexion…).

**Clics : un `onClick` explicite par lien**, via les fonctions de
`src/utils/trackEvents.ts` (jamais d'appel `track("...")` en dur dans un composant) :

| Fonction | Événement | Où | Propriétés |
|---|---|---|---|
| `trackMerchantClick` | `merchant_click` | boutons d'achat (`buy-box`), `PartnersSection` (`partners`) | `merchant`, `url`, `placement` ; fiche produit : `product_id`, `product_name`, `category`, `price` |
| `trackYoutubeClick` | `youtube_click` | hero, header, mobile-header, footer, contact, media-kit, page vidéo (`video-header`), `ViewsChart`, support (adhésion) | `target` (`channel`, `video`, `membership`), `url`, `placement`, `video_id`, `video_title` |
| `trackSocialClick` | `social_click` | header (linktree), footer, contact | `network`, `url`, `placement` |
| `trackContactClick` | `contact_click` | footer, contact, media-kit | `channel: "email"`, `placement`, `subject` |
| `trackExternalLinkClick` / `trackNavItemClick` | `external_link_click` | menu (docs, setup), liens http(s) du markdown (`article`) | `url`, `host`, `label`, `placement`, `page` |
| `trackPromoCodeCopy` | `promo_code_copy` | copie de code (fiche produit, `/deals`) | `code`, `page`, `platform`, produit ou `percent` |

- Les URLs externes (chaîne, adhésion, réseaux, e-mail) sont dans `src/utils/links.ts`,
  partagées par les composants et le suivi : ne pas les recopier en dur.
- Les clics qui quittent la page partent immédiatement (`track(..., { leavingPage: true })`
  → `flush`, requête keepalive), sinon ils seraient perdus à la navigation.
- `Placement` est une union typée : un nouvel emplacement s'ajoute dans `trackEvents.ts`.
- **Nouveau lien sortant** : ajouter le `onClick` avec la fonction adaptée. Sans ça, le
  clic n'est pas suivi (aucune détection automatique).
- Les lecteurs YouTube intégrés (iframe) ne sont pas suivis, seulement les liens.

## Services — `services.aylabs.fr`

Le conseil domotique (aide aux abonnés sur place dans le nord de la France ou en visio,
payant) vit sur un **site à part**, `services.aylabs.fr` (dépôt privé `aylabs-services`).
Ici : l'entrée **Services** du menu (`standaloneItems`, `external: true`, `SERVICES_URL`
dans `utils/links.ts`), l'encart `ServicesSection` de l'accueil (avant le Media Kit, lien
externe suivi en `placement: "services"`) et une redirection 301 `/services` →
`services.aylabs.fr` dans `docker/nginx.conf`. La page `/services` locale a été
supprimée le 2026-11-30. Le menu burger s'affiche jusqu'à 1024 px (`lg:`) : avec les
icônes de volet, la barre ne tient plus en dessous.

## Évènements — `/events`

Entrée **Évènements** du volet **Plus** (ajoutée le 2026-11-27). `src/data/events.ts`
liste les évènements (`EVENTS`, `isUpcoming` les range en « À venir » / « Passés »),
`src/pages/Events.tsx` les affiche. Chaque évènement a sa page codée à la main et sa
route dans `App.tsx` :

- `/events/salon-robotik-2026` (`SalonRobotik2026.tsx`) : infos pratiques, « j'y
  expose », goodies, présentation du salon. Liens sortants suivis avec
  `placement: "event"`.
- `/events/salon-robotik-2026/expo` (`SalonRobotik2026Expo.tsx`) : le matériel du
  stand, groupé par `EXPO_GROUPS` (`src/data/salonRobotik2026.ts`, des **slugs de
  fiches produit**), rendu en `ProductCard`. Une fiche absente est ignorée.

## Classements — `/classements`

Entrée **Classements** du volet **Produits** (ajoutée le 2026-12-14) : les tier lists annuelles,
en lecture seule. `/classements` montre la plus récente, `/classements/<année>` une année précise.

- Données : `src/data/tierlists/<année>.json`, copiées depuis les exports du dépôt
  `aylabs-tierlists` (`history/12-<année>.json`, onglet Domotique seulement, champs
  `slug`/`title`/`image`). Une nouvelle année = un JSON ici + sa vidéo dans `TIERLIST_VIDEOS`
  (`src/data/tierlists.ts`). Chaque `slug` doit avoir sa fiche produit.
- Un clic sur un produit ouvre `/produit/<slug>` dans un **nouvel onglet**.
- Encart vidéo en haut (suivi `youtube_click`, `placement: "rankings"`), et bouton
  « Classement <année précédente> » qui affiche l'ancienne ligne de chaque produit.

## Structure

```
src/
├── components/        # cartes, sections, layout, navigation (navGroups)
├── pages/             # une page par route
├── hooks/             # useMarkdownContent, useYouTubeStats
├── utils/             # markdownLoader (parseur frontmatter), markdownRenderer,
│                      # youtubeStats (banlist + moyennes), formatCount,
│                      # aynalytics (chargement SDK), trackEvents (catalogue
│                      # des événements), links (URLs externes)
├── types/index.ts     # Video, Product, Tutorial, Article
├── content/           # LE CONTENU — un .md par fiche
│   ├── videos/        # 91 fiches
│   ├── products/      # 48 fiches
│   └── tutorials/
tools/content-studio/  # outil de gestion du contenu — SPA + serveur Node (voir plus bas)
tools/aylabs-fetcher/  # service qui met à jour youtube-stats.json toutes les 4 h
public/youtube-stats.json  # stats de chaîne, alimentées par aylabs-fetcher (50 vidéos récentes)
public/hidden-videos.json  # vidéos exclues des stats, pilotées par le Studio
```

## Contenu Markdown — le point le plus sensible

`src/utils/markdownLoader.ts` implémente **son propre parseur YAML**, volontairement
minimal. Toute fiche doit rester dans ce sous-ensemble :

- scalaires (`title: "…"`, `price: 119.99`, `expiresAt: null`) ;
- listes de scalaires, en bloc (`  - "Zigbee"`) ou inline (`["Zigbee"]`) ;
- **un seul niveau** d'objet imbriqué — utilisé uniquement par `promoCode`.

Interdits : blocs multilignes (`|`, `>`), listes d'objets, valeurs sur plusieurs
lignes. Le parseur découpe ligne par ligne et coupe au **premier** `:`.

### Frontmatter vidéo (`src/content/videos/<slug>.md`)

`title`, `description`, `pubDate` (`"Nov 29 2025"`), `pubTime` (`"18:00"`, facultatif),
`code` (id YouTube 11 car.), `duration` (`"10:18"`), `tags[]`. Corps markdown
optionnel, rendu sous la vidéo.

`pubTime` est l'**heure de mise en ligne** (heure locale du visiteur), au format
`HH:MM`. Absente, la fiche sort à minuit — le comportement d'avant son ajout.
Elle n'est affichée que tant que la fiche est programmée (« Sort le … à 18:00 »,
compte à rebours), via `formatReleaseDate`.

### Frontmatter produit (`src/content/products/<slug>.md`)

`title`, `image`, `description`, `tags[]`, `protocols[]`, `compatible[]`,
`videoCode`, `buyLinks[]`, `promoCode{code,percent,expiresAt,platform}`,
`promoPrice`, `pubDate`, `category`, `price`, `rating`, `pros[]`, `cons[]`,
`verdict`.

`loadProducts()` **route les `buyLinks` par nom de domaine** vers `amazonLink`,
`domadooLink`, `geekbuyingLink`, `minixLink`, `reolinkLink`, `bambuLink`,
`merossLink` ; tout le reste tombe dans `otherLinks`. Ajouter une plateforme
dédiée impose de modifier **trois** endroits : `markdownLoader.ts`,
`tools/content-studio/src/domain/content/services/buyLinks.ts`, et la table
`STORES` en tête de `src/pages/ProductDetail.tsx` (label + couleur du bouton).
Sans le troisième, le lien part quand même dans `otherLinks`, en bouton noir.

### Points d'attention

- **Fiches programmées (« Bientôt »)** — depuis le 2026-12-12, une fiche dont
  `pubDate` (+ `pubTime`) n'est pas passée est **annoncée**, plus cachée :
  - `isUpcoming` / `formatReleaseDate` (`src/utils/publishDate.ts`) décident et
    formatent. Une `pubDate` illisible n'est jamais « à venir » : elle reste
    écartée (fail-closed).
  - `loadVideos()` écarte toujours les vidéos programmées **par défaut** (hero,
    recherche, rebonds « À voir ensuite ») ; `loadVideos({ includeScheduled: true })`
    / `useVideos({ includeScheduled: true })` les garde : seules la liste `/videos`
    et la page `/video/<slug>` le demandent. Le tri les met en tête (date future).
  - `VideoCard` / `ProductCard` : pastille `UpcomingBadge` (horloge « Bientôt »)
    en haut à droite de la vignette et « Sort le … » au lieu de la date.
    `/produits-testes` liste les produits programmés (avant : masqués) ; l'encart
    produits de l'accueil ne garde que les produits sortis.
  - `/video/<slug>` programmée : `ReleaseCountdown` remplace le lecteur (compte à
    rebours, « les membres la voient en avance », boutons « Devenir membre » et
    « Déjà membre ? Regarder » suivis en `placement: "video-countdown"`, lien
    « Comment ça marche ? » vers `/support#avant-premieres`). À zéro, le lecteur
    s'affiche sans rechargement.
  - `/support#avant-premieres` explique le principe ; `ScrollToTop` suit désormais
    les ancres (`#…`) au lieu de toujours remonter en haut.
  - Le tri de `loadContentFromFiles` passe par `publishTimestamp`, donc deux
    vidéos du même jour sont ordonnées par leur heure.
  - Le markdown d'une fiche programmée est dans le bundle **et** désormais
    affiché : ne rien commiter qui doive rester secret avant la sortie.

- Le **slug vient du nom de fichier**, pas du frontmatter. Une clé `slug` dans le
  frontmatter est ignorée (elle traîne encore dans `roller-shade-driver-e1.md`).
- `pubDate` n'est pas normalisé : quelques fiches utilisent d'autres formats
  (`"8 jun 2026"`). Toujours passer par `toIsoDate` / `toPubDate` du Studio.
- `core.autocrlf=true` sur Windows : le disque est en CRLF, le dépôt en LF (un
  seul blob est commité en CRLF). Comparer des contenus impose de normaliser.
- Certaines fiches ont des guillemets non fermés (`reolink-argus-magicam.md`) : le
  parseur ne s'en plaint pas, il rend une valeur tronquée.
- Les valeurs de tags ne sont pas normalisées : « Mini PC » et « Mini-PC »
  coexistent. Réutiliser l'existant plutôt que d'en créer.

## tools/content-studio — Content Studio

Outil pour créer, éditer et dupliquer vidéos et produits. SPA React + Vite en DDD,
servi par un petit serveur Node qui porte l'authentification (port `5180` en
développement, `8080` en conteneur).
Voir `tools/content-studio/README.md` pour l'usage et l'authentification.

```bash
cd tools/content-studio && npm install && npm run dev
```

- **Accès** : OAuth App GitHub (Web Application Flow) ; la session n'est accordée
  que si `permissions.push` est vrai sur le dépôt. Aucune liste d'utilisateurs.
- **Le jeton GitHub ne quitte jamais le serveur** : cookie `HttpOnly` chiffré en
  AES-256-GCM, et relais `/api/github/*` qui pose l'en-tête `Authorization` côté
  serveur. Le relais n'autorise que `GET`/`PUT` sous `/repos/<owner>/<name>/`, plus
  les trois appels du commit groupé (`POST git/trees`, `POST git/commits`, `PATCH` de
  la branche configurée).
  `state` aléatoire anti-CSRF, comparé en temps constant. Session de 8 h.
- **Lecture** : `import.meta.glob` sur `src/content/**/*.md` (affichage instantané),
  puis réconciliation avec l'arbre GitHub par comparaison de SHA de blob — seules
  les fiches divergentes sont téléchargées. Les modifications en attente sont
  superposées par-dessus (`withPending` dans `useCatalog`).
- **Écriture en deux temps** (depuis le 2026-10-29) : « Enregistrer » (éditeurs et
  banlist) produit un `PendingChange` stocké en `localStorage`
  (`aylabs-studio:pending-changes`) et revient au tableau de bord ; le bouton
  **N en attente** de la barre commite **tout en un seul commit** via la Git Data
  API → un seul déploiement. Plus aucun `PUT contents` côté client.
  - `baseSha` = SHA distant au **premier** enregistrement d'un chemin
    (`upsertChange` le conserve). Au commit, chaque SHA est relu : un écart bloque
    tout le commit (`ConflictError`, chemins nommés). `PATCH ref` sans `force`.
  - Messages : `content(video|product): add|update <slug>`, `data(stats): …` ; à
    plusieurs, `content: N changes` + liste dans le corps.
  - Le relais serveur accepte désormais `POST git/trees`, `POST git/commits` et
    `PATCH git/refs/heads/<branche configurée>` — rien d'autre en POST/PATCH.
  - Les modifications en attente sont **par navigateur** ; renommer un slug en
    édition crée un nouveau fichier sans supprimer l'ancien (inchangé).
- **Import YouTube** (nouvelle vidéo) : `RecentVideosPicker` en tête de l'éditeur,
  un clic remplit tout sauf tags et corps (`draftFromYouTube`). Source :
  `GET /api/youtube/recent` → `server/youtube.ts` lit le **flux RSS public** de la
  chaîne (15 dernières publications, shorts compris, repérés par leur lien
  `/shorts/`) et la durée via `"lengthSeconds"` de la page watch (cookies
  `CONSENT`/`SOCS` contre la page de consentement UE), cache mémoire 5 min, aucune
  clé d'API. Heure convertie en **Europe/Paris**. Description = 1er paragraphe de
  la section `▶ VIDÉO` si présente (sinon 1er paragraphe sans lien ni `#`).
  - Le flux ne voit **ni les vidéos privées ni les programmées** : une vidéo
    planifiée sur YouTube n'est importable qu'une fois publique.
  - Le scraping de la durée est best effort : `durationSeconds: null` laisse le
    champ à saisir à la main.
  - **Import par code** (ajouté le 2026-10-29) : champ « code ou lien » sous la
    grille, pour les vidéos que le flux ne montre pas (non répertoriées, hors des
    15 dernières, flux RSS en retard). `GET /api/youtube/video?code=` →
    `fetchVideo(code, apiKey)`, sources dans l'ordre :
    1. **API YouTube Data v3** (`videos?part=snippet,contentDetails`) si
       `YOUTUBE_API_KEY` est définie — complète, et **la seule fiable en prod** ;
    2. page watch : `ytInitialPlayerResponse` (`videoDetails` +
       `microformat.playerMicroformatRenderer.publishDate`), sinon les `<meta
       itemprop>` schema.org (titre, date, durée, sans description) ;
    3. oEmbed : le titre seul.
    **Piège** : depuis l'IP du VPS, YouTube répond « Sign in to confirm you're not
    a bot » (`LOGIN_REQUIRED`, sans `videoDetails`) — constaté le 2026-10-29, alors
    que tout marche depuis une IP résidentielle. Ne pas conclure d'un test local
    que le scraping marche en prod. Les champs manquants sont signalés en ambre
    dans le picker. Vidéo privée/inexistante → 404. `isShort` vaut toujours
    `false`. Une vidéo qui a déjà une fiche est refusée côté UI.
- **Programmation d'une vidéo** : `VideoDraft.pubTime` (`HH:MM`, vide = minuit)
  est saisi dans l'éditeur vidéo à côté de la date et sérialisé en `pubTime`
  juste après `pubDate`. Le tableau de bord marque « Programmée » les fiches que
  le site ne sert pas encore (`isScheduled` dans `src/shared/date.ts`,
  **réimplémentation** de `src/utils/publishDate.ts` : corriger les deux
  ensemble). `normalizeTime` accepte `18:30`, `18h30`, `9:5` et rend une chaîne
  vide sur une saisie inexploitable.
- **Garde-fou obligatoire** : `npm run check` rejoue les 139 fiches existantes dans
  le sérialiseur et vérifie l'absence de perte. **À lancer après toute modification
  de `frontmatter.ts` ou `mappers.ts`.**

### Création d'une fiche depuis l'URL (Creator Studio)

Le Creator Studio (dépôt `aylabs-creator-studio`) ouvre l'éditeur **préremplie** par
l'adresse : `/?creer=video|produit` + les champs du brouillon (noms de `VideoDraft` /
`ProductDraft`), listes répétées. Vidéo : `title`, `description`, `pubDate` (AAAA-MM-JJ),
`pubTime`, `code`, `duration`, `body`, `tag`×N. Produit : `title`, `image`, `description`,
`category`, `price`, `videoCode`, `pubDate`, `buyLink`×N, `tag`×N.

- `shared/prefill.ts` : `parsePrefill` (pur, valide date/prix), `capturePrefill` appelé dans
  `main.tsx` **avant le rendu** — la connexion GitHub renvoie à la racine et perdrait les
  paramètres, la demande est donc mise en `sessionStorage` puis reprise une fois (`takePrefill`)
  par `Studio`, qui ouvre l'éditeur en mode `create`. L'adresse est nettoyée au passage.
- Le slug se déduit du titre (`uniqueSlug`). Rien n'est enregistré : on finit la fiche et on
  commite comme d'habitude. Le contrat est partagé avec
  `web/src/domain/aylabs/services/contentStudioUrl.ts` du Creator Studio : à garder aligné.

### Couche serveur (`server/`)

Le SPA est servi par un serveur Node maison, sans dépendance runtime (bundlé par
esbuild). **`server/handler.ts` est monté à la fois par le serveur de production
(`server/index.ts`) et par le serveur de développement Vite** (plugin dans
`vite.config.ts`) : il n'existe qu'une seule implémentation de l'authentification.

| Route | Rôle |
|---|---|
| `GET /config.js` | config publique injectée dans `window.__STUDIO_CONFIG__` (dépôt, branche) |
| `GET /api/auth/login` | pose le cookie `state` et redirige vers GitHub |
| `GET /api/auth/callback` | vérifie le `state`, échange le code, ouvre la session |
| `GET /api/auth/me` | session courante, **sans le jeton** |
| `POST /api/auth/logout` | efface la session (POST volontairement, pas GET) |
| `GET/PUT /api/github/*` | relais authentifié, restreint au dépôt configuré (+ `POST git/trees`, `POST git/commits`, `PATCH git/refs/heads/<branche>`) |
| `GET /api/youtube/recent` | `{ videos: [{ code, title, description, publishedAt, durationSeconds, isShort }] }` depuis le RSS de la chaîne |
| `GET /api/youtube/video?code=` | `{ video }` (même forme) lu sur la page watch ; 400 code invalide, 404 privée/introuvable, 502 YouTube injoignable |

Variables d'environnement (lues à l'exécution, jamais au build) : `APP_URL`,
`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET` obligatoires ;
`GITHUB_REPO`, `GITHUB_BRANCH`, `YOUTUBE_CHANNEL_ID` (défaut
`UClCAe7FyrIwpkt9H56XRndA`), `YOUTUBE_API_KEY` (import par code), `PORT` facultatives. Sans les obligatoires, le
serveur refuse de démarrer. En développement, `vite.config.ts` recopie `.env.local`
dans `process.env` — le code serveur ne lit pas `import.meta.env`.

### Déploiement Docker

Image node:22-alpine, utilisateur `node` de l'image officielle (uid 1000), écoute
sur `8080` (un non-root ne peut pas se lier sous 1024), publiée sur GHCR. **Le contexte de build est la racine du dépôt** : le Dockerfile a
besoin de `src/content` pour compiler l'instantané servi par `import.meta.glob`.

```bash
docker build -f tools/content-studio/Dockerfile -t aylabs-content-studio .
```

- L'app dépend de `@types/node` en devDependency : sans elle, `tsc -b` échoue dans
  le conteneur (en local, les types venaient du `node_modules` du site).
- `server/github.ts` ne peut pas utiliser `cache: 'no-store'` dans `fetch` : cette
  option est une extension Next.js, absente des types Node. Le fetch de Node ne
  met de toute façon rien en cache.

### Domaine `content`

| Élément | Rôle |
|---|---|
| `entities/ContentItem.ts` | `ContentFile`, `VideoDraft`, `ProductDraft`, `PromoCode` |
| `services/frontmatter.ts` | `parseMarkdown` / `serializeFrontmatter` / `buildMarkdown` — miroir du parseur du site |
| `services/mappers.ts` | `ContentFile` ↔ draft, et ordre canonique des clés |
| `services/suggestions.ts` | valeurs existantes (tags, protocoles, compatibilités, catégories) triées par fréquence |
| `services/slug.ts` | `slugify`, `uniqueSlug` |
| `services/buyLinks.ts` | détection des plateformes routées par le site |
| `services/gitSha.ts` | SHA1 de blob git, pour comparer local et GitHub sans télécharger |

### Domaine `stats` (Studio)

Gère la banlist décrite plus haut. Ajouté le 2026-09-08.

| Élément | Rôle |
|---|---|
| `entities/ChannelVideo.ts` | `ChannelVideo`, `HiddenVideo`, `HiddenVideosFile` |
| `services/hiddenVideos.ts` | parse/sérialise les deux fichiers, `knownVideoCodes` (codes des fiches), `retainedVideos` (fiche + banlist + fenêtre de 10), calcule l'aperçu |
| `repositories/StatsRepository.ts` | interface de lecture/écriture |
| `infrastructure/stats/GitHubStatsRepository.ts` | lit `public/youtube-stats.json` et `public/hidden-videos.json` (l'écriture passe par le domaine `changes`) |
| `application/stats/usecases/ManageHiddenVideos.ts` | `load(pending?)` (la banlist en attente prime), `save(entries): PendingChange` — relit le SHA distant pour le `baseSha` |
| `presentation/hooks/useHiddenVideos.ts` | état local, bascule, aperçu des chiffres |
| `presentation/pages/HiddenVideosPage.tsx` | page « Vidéos masquées », accessible depuis la barre du Studio |

Le fichier de banlist n'existe pas forcément : `fetchHiddenVideos` renvoie alors
une liste vide sans `sha`, et le premier commit crée le fichier. Message
(`hiddenVideosCommitMessage`) : `data(stats): hide N videos` (ou `clear hidden videos`).

### Domaine `changes` (Studio) — modifications en attente

| Élément | Rôle |
|---|---|
| `entities/PendingChange.ts` | `PendingChange { path, content, scope: video/product/stats, message, baseSha?, stagedAt }`, `CommitResult` |
| `repositories/PendingChangesStore.ts` | `load()`, `save(changes)` — `infrastructure/changes/LocalPendingChangesStore` (localStorage) |
| `repositories/CommitRepository.ts` | `fetchBlobSha(path)`, `commitFiles({ files, message })` — `GitHubCommitRepository` (Git Data API) |
| `services/pendingChanges.ts` | `upsertChange` (garde le premier `baseSha`), `commitMessage` |
| `application/changes/usecases/CommitPendingChanges.ts` | `execute(changes): CommitResult` — vérifie les SHA puis commite |
| `presentation/hooks/usePendingChanges.ts` | état + persistance, `stage`, `discard`, `commit`, `byPath` |
| `presentation/components/PendingChangesPanel.tsx` | bouton de la barre + modale (liste, abandon, « Commiter et déployer ») |

### Domaine `youtube` (Studio) — import des dernières vidéos

| Élément | Rôle |
|---|---|
| `entities/RecentYouTubeVideo.ts` | `{ code, title, description, publishedAt, durationSeconds (ou null), isShort }` |
| `repositories/YouTubeFeedRepository.ts` | `fetchRecent()`, `fetchByCode(code)` — `infrastructure/youtube/HttpYouTubeFeedRepository` (`/api/youtube/recent`, `/api/youtube/video`) |
| `services/videoImport.ts` | `parisDateTime`, `formatSeconds`, `summarizeDescription`, `draftFromYouTube`, `importCandidates` (shorts exclus, `hasCard`) |
| `application/youtube/usecases/ListRecentVideos.ts` | `execute(knownCodes): ImportCandidate[]` |
| `application/youtube/usecases/ImportVideoByCode.ts` | `execute(code, knownCodes): ImportCandidate` |
| `presentation/hooks/useRecentYouTubeVideos.ts` | `(knownCodes, enabled)` → `candidates`, `loading`, `error`, `reload`, `fetchByCode` |
| `presentation/components/RecentVideosPicker.tsx` | grille de sélection en tête de l'éditeur (mode `create` seulement) + champ d'import par code |

La page « Vidéos masquées » marque **« sans fiche »** (badge ambre) les vidéos de
l'API qu'aucun fichier de `src/content/videos` ne porte : elles sont déjà hors
statistiques, leur case est donc désactivée — sauf si elles traînent encore dans
la banlist, pour pouvoir les en retirer. Les codes viennent de `knownVideoCodes`,
calculé dans `App.tsx` depuis le catalogue et passé en prop `knownCodes`.

### Use cases

| Use case | Signature |
|---|---|
| `SignIn` | `restore()`, `start()`, `signOut()` |
| `LoadCatalog` | `local()`, `synced(): Promise<Catalog>` |
| `SaveDraft` | `execute({kind, draft, isNew, originalSlug}): PendingChange` (ne commite plus), `isSlugFree(kind, slug)` |
| `ManageHiddenVideos` | `load(pending?)`, `save(entries): PendingChange` — banlist des statistiques |
| `CommitPendingChanges` | `execute(changes): CommitResult` — un commit pour tout |
| `ListRecentVideos` | `execute(knownCodes): ImportCandidate[]` — import YouTube |
| `ImportVideoByCode` | `execute(code, knownCodes): ImportCandidate` — vidéo absente du flux |

### Hooks

| Hook | Rôle |
|---|---|
| `useSession` | phases `restoring / anonymous / authenticated / denied` |
| `useCatalog(pending)` | catalogue (+ fiches en attente superposées), suggestions, slugs pris, synchronisation GitHub |
| `useDraftEditor` | état du brouillon, slug auto depuis le titre, validation, `onSaved(change)` |
| `useHiddenVideos(knownCodes, pending, onStage)` | vidéos de la chaîne, banlist, aperçu des chiffres, mise en attente |
| `usePendingChanges` | modifications en attente, commit groupé |
| `useRecentYouTubeVideos` | dernières vidéos de la chaîne pour l'import |

### Endpoints GitHub utilisés

| Méthode | Endpoint | Usage |
|---|---|---|
| GET | `/user` | identité du compte connecté (**serveur seulement**) |
| GET | `/repos/:o/:r` | vérification de `permissions.push` (**serveur seulement**) |
| GET | `/repos/:o/:r/git/trees/:branch?recursive=1` | liste des fiches + SHA, en un appel |
| GET | `/repos/:o/:r/git/blobs/:sha` | contenu d'une fiche divergente |
| GET | `/repos/:o/:r/contents/:path?ref=:branch` | SHA courant (enregistrement et vérification avant commit) |
| GET | `/repos/:o/:r/git/ref/heads/:branch` | tête de branche avant le commit groupé |
| GET | `/repos/:o/:r/git/commits/:sha` | arbre du commit de tête |
| POST | `/repos/:o/:r/git/trees` | nouvel arbre (`base_tree` + fichiers en `content` inline) |
| POST | `/repos/:o/:r/git/commits` | commit unique de toutes les modifications |
| PATCH | `/repos/:o/:r/git/refs/heads/:branch` | avance de la branche, `force: false` |
| POST | `github.com/login/oauth/access_token` | échange du code OAuth (**serveur seulement**) |

Les appels non marqués passent par le relais `/api/github/*`. Le `PUT contents`
n'est plus utilisé par le client depuis le commit groupé.

Les tutoriels ne sont pas gérés par le Studio.

## Design du site

Refonte du 2026-09-08 : navbar en volets, hero « pile de vidéos », et reprise des
sections de la page d'accueil.

### Jetons Tailwind (`tailwind.config.js`)

| Jeton | Valeur | Usage |
|---|---|---|
| `brand` | `#398FBA` | couleur de marque, boutons, états actifs |
| `brand-bright` | `#5FB6DE` | accents sur fond sombre, halo, survols |
| `brand-deep` | `#2a6d94` | survol des boutons pleins |
| `ink` | `#0C1319` | fond du header, du hero et du footer |
| `ink-soft` | `#141F27` | panneaux déroulants, cartes sur fond sombre |
| `ink-line` | `#22323D` | toutes les bordures sur fond sombre |
| `font-display` | Bricolage Grotesque | titres (`h1..h3` par défaut via `index.css`) |
| `font-sans` | Figtree | corps de texte |

**Les couches décoratives (`bg-grid`, halos floutés) doivent toutes porter
`pointer-events-none`** : posées en `absolute inset-0`, elles recouvrent tout leur
bloc et interceptent les clics. C'est ce qui a rendu le bouton d'adhésion de la
page Soutien inopérant le 2026-09-08.

Les deux polices viennent de Google Fonts, chargées dans `index.html` (avec
`preconnect`). L'utilitaire `.bg-grid` (`src/index.css`) dessine la trame du hero.
`prefers-reduced-motion` est respecté globalement depuis `src/index.css`.

### En-tête de page — `src/components/PageHeader.tsx`

Toutes les pages ouvrent sur ce composant (titre, description, `eyebrow` au-dessus
du titre, contenu optionnel en dessous) sur le même fond `ink` que la barre de
navigation. Les fiches produit s'en servent aussi : le nom du produit y tient lieu
de titre, avec le lien de retour en `eyebrow` et les badges en enfants. **Ne pas réintroduire les
en-têtes bleus** (`bg-[#398FBA]` ou `bg-gradient-to-br from-[#398FBA]`) : ils ont
tous été convertis le 2026-09-08.

### Navigation — `src/components/navigation.ts`

**Source unique** des entrées de menu : la navbar desktop, le menu mobile et le
footer se construisent tous depuis `navGroups` et `standaloneItems`. Trois volets :
**Contenu** (Vidéos, Tutoriels), **Produits** (Produits testés, Bonnes affaires),
**Plus** (Évènements, Docs, Setup). `standaloneItems` (**Services**, lien externe vers
`services.aylabs.fr` ; **Réseaux** ; **Me soutenir**) reste hors des volets, visible en permanence — c'est voulu, ne pas les replier dans un menu.

Ordre voulu dans la barre : `Contenu ▾  Produits ▾  Services  Réseaux  Me soutenir  Plus ▾
[recherche]`. Il vient du drapeau `trailing: true` sur le groupe **Plus**, qui le
rend après les entrées directes (desktop comme mobile). Ajouter une entrée = un objet `NavItem`,
rien d'autre à toucher.

- `match` liste les préfixes de route qui rendent l'entrée active (`/video` couvre
  `/videos` **et** `/video/:id`).
- `hardNav: true` force un `<a href>` au lieu d'un `<Link>` — c'est le cas de
  `/videos`, qui était déjà en navigation dure avant la refonte : **ne pas le
  passer en `Link`** sans vérifier pourquoi.
- `external: true` ouvre dans un nouvel onglet (`docs.aylabs.fr`, `setup.aylabs.fr`).
- **Les URL sont figées** : `/videos`, `/tutoriels`, `/produits-testes`, `/deals`,
  `/reseaux`, `/support`. Elles sont référencées par le contenu et l'extérieur.
- **Boutons carrés en bout de barre** (hors `navGroups`, codés dans `Layout.tsx`) :
  YouTube (rouge) puis Liens (`links.aylabs.fr`, page façon linktree, `bg-brand`),
  présents en desktop comme en mobile. En mobile, le champ de recherche est
  `flex-1 min-w-0 max-w-36` : il rétrécit pour laisser tenir les deux boutons et
  le burger sur un écran de 360 px.

`src/components/NavDropdown.tsx` est le volet desktop : ouverture au survol comme
au clic, fermeture sur Échap / clic extérieur / changement de route, `aria-expanded`
et `aria-controls` posés. Un seul volet ouvert à la fois (état `openGroup` dans
`Layout`).

### Hero — `src/components/Hero.tsx` + `VideoStack.tsx`

Deux colonnes (5/7) sur fond `ink` : identité et CTA à gauche, **pile des 5
dernières vidéos** à droite (`VideoStack`). Les vidéos viennent de `useVideos()`
(déjà trié du plus récent au plus ancien et débarrassé des fiches programmées
par `loadVideos`, appelé sans `includeScheduled`). Les stats (abonnés / vues / vidéos) viennent de
`useYouTubeStats`.

La zone titre sous la pile réserve la hauteur de deux lignes (`min-h` + 
`line-clamp-2`) pour que rien ne saute quand on change de vidéo.

`VideoStack` monte **toutes** les cartes et les positionne par leur distance à la
carte du dessus (`cardStyle`) : décalage, échelle, flou et opacité croissants vers
le fond, et la carte qui vient de passer repart vers la gauche en tournant. Elles
restent montées d'un cran à l'autre — c'est ce qui donne le glissement plutôt
qu'un remplacement d'image ; **ne pas remettre l'index dans la `key`**. Le bloc
titre/date rejoue `animate-swap` (`src/index.css`) à chaque changement grâce à sa
`key`. **Défilement automatique** toutes les 6 s (`AUTOPLAY_MS`), en pause au survol et
au focus, désactivé avec `prefers-reduced-motion` ; le minuteur repart à chaque
changement d'index, donc un clic sur les flèches ou les points redonne le temps
complet. Commandes : flèches, points et compteur. Seule la carte du dessus est cliquable et focusable
(`pointer-events-none` + `tabIndex={-1}` sur les autres). La miniature tente
`maxresdefault.jpg` et retombe sur `hqdefault.jpg` via `onError` — les vieilles
vidéos n'ont pas de maxres.

Le `useEffect` de défilement vers l'ancre (`/#media-kit` depuis le footer) vit
**dans le Hero** : le déplacer casse les liens d'ancre de la page d'accueil.

### Sections de la page d'accueil

`Home.tsx` enchaîne `Hero`, `ProductSections`, `PartnersSection`, `ServicesSection`
(encart vers `/services`), `MediaKitSection`.
L'ancienne `VideoSection` (« Mes dernières vidéos ») a été **supprimée** le
2026-09-08 : la pile du hero fait le travail. L'ancre `#videos` n'existe donc plus
sur la page d'accueil.

- **`ProductsSection`** : un produit en vedette (2/3 de largeur) et, à droite,
  une grille de **6 vignettes purement visuelles** (pas de texte, le nom vit dans
  `aria-label` et `title`). **Un clic sur une vignette envoie ce produit au
  centre** et le sortant reprend sa place dans la grille (`featuredSlug`, `null` =
  le plus récent). 7 produits chargés au total ; la section tient en une seule
  bande, sans rangée de cartes en dessous. Elle lit `verdict` et retombe sur
  `description` si le champ est vide.
- **`PartnersSection`** : bande sombre (`ink`), une carte par partenaire avec sa
  couleur portée par la variable CSS `--partner` posée en style inline. Chaque
  partenaire accepte un champ optionnel `logo` (URL distante ou fichier de
  `public/`, par exemple `/partners/domadoo.png`) affiché à la place du
  monogramme ; l'image est contenue dans un carré de 32 px. **Tailwind ne sait pas appliquer d'opacité à une couleur en variable
  CSS** (`bg-[var(--x)]/15` ne produit rien) : utiliser la variable en couleur
  pleine, et un calque séparé pour les teintes.
- **`MediaKitSection`** : trois chiffres clés, `ViewsChart`, trois indicateurs
  secondaires, puis le bloc collaboration sombre.

### Commentaires — supprimés

La fonctionnalité de commentaires a été **entièrement retirée** le 2026-09-08 :
`Comments.tsx`, `AvatarImage.tsx`, `ArticleCard.tsx`, `hooks/useComments.ts`,
`lib/supabase.ts`, le type `Comment`, les compteurs sur les cartes, le bandeau de
consentement aux cookies (il ne servait qu'à mémoriser le nom du commentateur) et
les dépendances `@supabase/supabase-js`, `js-cookie`, `@types/js-cookie`.
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` ont disparu du `Dockerfile`, de
`deploy.yml`, du `README` et de `.env.example` — **les deux secrets restent
définis dans le dépôt GitHub**, ils ne sont simplement plus lus. Les commentaires
déjà écrits sont toujours dans Supabase, mais plus rien ne les affiche.

Le mot « commentaires » qui reste dans le Media Kit désigne ceux de **YouTube**
(taux d'engagement), pas ceux du site.

### Statistiques de chaîne et banlist

`public/youtube-stats.json` (écrit par aylabs-fetcher, par n8n avant le 2026-10-30) contient les **50 dernières vidéos**
de la chaîne, shorts et lives compris. `public/hidden-videos.json` liste en plus
les vidéos à exclure des calculs :

```json
{ "hidden": [{ "code": "9B4vS9Gbx60", "title": "Unboxing…", "hiddenAt": "2026-09-08" }] }
```

La règle, dans `selectVideos` (`src/utils/youtubeStats.ts`), dans cet ordre :

1. **on ne garde que les vidéos qui ont une fiche** dans `src/content/videos`
   (comparaison sur le `code` du frontmatter) — ajouté le 2026-09-20 ;
2. on retire les vidéos de la banlist ;
3. on garde les **10 plus récentes** de ce qui reste (`STATS_WINDOW`).

Le Media Kit continue donc d'afficher **les vidéos remontées par l'API** (titres,
vues, miniatures viennent de `youtube-stats.json`), mais uniquement celles qui
existent **aussi** dans les fiches. C'est ce qui écarte d'office les shorts, les
lives et les vidéos jamais documentées : plus besoin de les ajouter une à une à
la banlist, qui ne sert plus qu'à masquer une vidéo qui a pourtant une fiche.

- **Une vidéo longue sans fiche disparaît des stats.** Le 2026-09-20, « La POMPE
  à CHALEUR » (2026-02-28) est dans ce cas. Créer la fiche la fait revenir.
- La liste des codes vient de `loadVideoCodes()` (`src/utils/markdownLoader.ts`),
  qui **inclut les fiches programmées** : si l'API remonte la vidéo, elle est
  déjà publique sur YouTube, la date de sortie ne concerne que l'affichage de la
  fiche. Les exclure creuserait un trou dans les statistiques.
- Ce filtre est **fail-open** : `known` vide (lecture des fiches en échec) le
  désactive, pour retomber sur l'ancien comportement plutôt que sur un Media Kit
  vide.
- Les valeurs `averageViews`, `engagementRate` et `recentVideosCount` du JSON sont
  calculées par n8n **sur toutes les vidéos** : le site les **recalcule** sur les
  vidéos retenues. Elles ne servent plus que de repli si aucune vidéo n'est
  exploitable. Au 2026-09-20, le recalcul donne 10 940 vues de moyenne et 3,6 %
  d'engagement, là où n8n annonce 6 808 vues et 3,4 % — l'écart est normal, il
  vient des shorts et des lives désormais écartés.
- `recentVideosCount` compte les publications des **30 derniers jours glissants**
  (`RECENT_WINDOW_DAYS`), pas le mois calendaire — c'est ce que faisait déjà n8n,
  malgré l'ancien libellé « ce mois », corrigé en « ces 30 jours ».
- `stats.videoCount` (total de la chaîne, affiché en gros) vient de l'API YouTube
  et **n'est pas affecté** par ces filtres : on ne connaît que les 50 dernières
  vidéos, en déduire les écartées donnerait un total faux.
- La banlist est un fichier du `public/` : comme `youtube-stats.json`, elle n'est
  prise en compte **qu'après reconstruction de l'image**. Les fiches, elles, sont
  compilées dans le bundle — même contrainte.
- **La même règle est réimplémentée dans le Studio**
  (`domain/stats/services/hiddenVideos.ts`, `retainedVideos` + `knownVideoCodes`)
  pour l'aperçu avant commit : toute correction ici doit y être reportée, et
  inversement.

### Pages liste et détail

- **`FilterSection`** (Vidéos et Produits testés) : barre collante sous la
  navigation, recherche, volets à cases à cocher, compteur de résultats, et une
  ligne de **filtres actifs retirables un par un**. Fermeture au clic extérieur et
  à Échap, comme `NavDropdown`.
- **`VideoDetail`** : lecteur en haut sur fond `ink`, puis l'article sur blanc.
  Deux blocs de rebond en bas — **les produits testés dans cette vidéo**
  (`product.videoCode === code de la vidéo`, 50 fiches sont reliées ainsi) et
  « À voir ensuite » (vidéos partageant un tag, sinon les plus récentes).
- **`ProductDetail`** : `PageHeader` sombre (retour, nom, accroche, catégorie et
  date), puis visuel et **fiche technique** à gauche, **carte d'achat collante**
  (`lg:sticky`) à droite, puis le bilan, le verdict, la vidéo de test et les
  produits de la même catégorie. Les huit blocs de boutons boutique dupliqués ont
  été remplacés par la table `STORES`.
  - La fiche technique est un `dl` en **colonnes** (`specs`, une par famille :
    Type, Protocoles, Compatible avec), séparées par des filets verticaux et
    empilées sous `sm`. Les étiquettes sont **toutes de la même couleur** — les
    trois teintes précédentes (bleu / vert / indigo) donnaient un arc-en-ciel.
    Le nombre de colonnes passe par la table `SPEC_COLUMNS` : Tailwind ne génère
    pas une classe `grid-cols-${n}` interpolée.
  - Le bilan tient dans **une seule carte** coupée par un filet vertical, items
    sur fond teinté clair.
  - Le **verdict** est traité comme le mot de la fin : bloc sombre pleine largeur,
    photo (`public/aylabs.jpg`), citation en grand corps. Les 52 verdicts existants
    sont des phrases simples sans markdown, d'où le gros corps de texte ; les
    variants `[&_a]` et `[&_p:last-child]` rattrapent un éventuel lien.
- Le champ `rating` du frontmatter n'est **pas affiché** : seules 3 fiches sur 48
  le renseignent, et il est absent du type `Product`.

### Affichage des compteurs — `src/utils/formatCount.ts`

`formatCompactCount` est la **seule** façon d'afficher un nombre d'abonnés ou de
vues (hero, Media Kit, `ViewsChart`). Règle « à la YouTube » : **toujours trois
chiffres significatifs**, virgule décimale française et espace avant le suffixe.

| Valeur | Rendu |
|---|---|
| 950 | `950` |
| 1 234 | `1,23 K` |
| 13 300 | `13,3 K` |
| 993 456 | `993 K` |
| 1 004 000 | `1,00 M` |

La valeur est **tronquée, jamais arrondie** : 999 999 vues restent `999 K`, pour
ne pas annoncer le million avant qu'il soit atteint. L'epsilon `1e-9` dans le
calcul rattrape les flottants (13,3 × 10 vaut parfois 132,999…). `stats.videoCount`
n'y passe pas : il s'affiche en entier.

### `ViewsChart` — vues des dernières vidéos

Une seule série, donc pas de légende : des colonnes en `brand`, un repère de
moyenne en pointillés, une infobulle au survol (miniature, titre, vues, date), et
un `<table class="sr-only">` qui répète les données pour les lecteurs d'écran.
**La dernière vidéo publiée** (la colonne la plus à droite, le tri étant
chronologique) est mise en avant en permanence : couleur pleine et vues affichées
au-dessus de sa barre. Le graphique ne signale pas les vidéos masquées par la
banlist — c'est le rôle du Studio.

Sous les barres, une rangée de **miniatures** tient lieu d'étiquettes d'axe : même
`flex-1` et même `gap-2` que les colonnes, sinon l'alignement casse. Le survol est
piloté par un état React (`active`) partagé entre la barre et sa miniature. Ces
miniatures pointent vers **YouTube** (`youtu.be/<code>`) : le champ `id` du fichier
de stats est le code YouTube, **pas** le slug d'une fiche du site — un lien
`/video/<id>` serait mort.

La carte s'étire sur la hauteur de la colonne voisine (`flex h-full flex-col` +
`flex-1` sur la seule zone des barres), pour finir à la même hauteur que la pile
des trois indicateurs.

**Piège n8n** : dans `public/youtube-stats.json`, chaque entrée de `videos` est
enveloppée dans `{ json: …, pairedItem: … }`. `useYouTubeStats` la déballe via
`normalizeVideos` (qui accepte aussi la forme plate). Le type `YouTubeVideo`
mentait sur ce champ avant le 2026-09-08 — personne ne l'utilisait.

## Conventions

- TypeScript strict, DDD dans `tools/`, composants React fonctionnels.
- Design system : Tailwind + `lucide-react`, couleur de marque `#398FBA`
  (voir la section Design du site pour les jetons).
- Cartes de contenu (`ProductCard`, `VideoCard`) : bordure fine, coins `rounded-xl`,
  élévation au survol, **toute la carte est le lien** — pas de bouton d'action
  redondant à l'intérieur. `TutorialCard` n'a pas encore été reprise.
- Variables d'environnement via `import.meta.env` (`VITE_*`), secrets en GitHub
  Actions.
