---
title: "Brancher une IA à Home Assistant sans lui donner les clés de la maison"
description: "Je branche une IA directement sur mon Home Assistant, et je vous montre les vrais risques, comment configurer le serveur MCP ha-mcp pour limiter ce qu'elle peut faire, puis je teste en direct si mes garde-fous tiennent. Après une semaine d'utilisation, je vous raconte aussi le moment où l'outil l'a arrêtée alors qu'elle voulait supprimer 480 entités d'un coup."
pubDate: "Dec 13 2026"
pubTime: "17:00"
code: "qBpf_PXGuxk"
duration: "20:52"
tags:
  - "Domotique"
  - "IA"
---

# Les prompts que j'utilise pour gérer Home Assistant avec une IA (MCP)

Dans ma dernière vidéo, j'ai branché une IA (Claude) à mon Home Assistant grâce au serveur MCP **ha-mcp**, sans lui donner les clés de la maison. Pendant une semaine, je m'en suis servi au quotidien. Plusieurs d'entre vous m'ont demandé les prompts : en voici une sélection, classée par usage.

> ⚠️ Avant de copier quoi que ce soit :
> - **commencez en lecture seule**, puis ouvrez petit à petit ;
> - **masquez ce qui est sensible** (serrures, alarme, caméras… et toutes leurs entités, pas seulement l'image) ;
> - **ne cliquez pas sur « Toujours autoriser »** : validez chaque action vous-même.

---

## 1. Avant de modifier : lui faire faire un état des lieux

Ma règle : je lui demande toujours d'**analyser et de proposer** avant d'agir.

```text
Analyse mon installation Home Assistant sans rien modifier.
Liste-moi les problèmes que tu vois (entités indisponibles, doublons,
erreurs dans les logs, appareils sans pièce) et propose un plan d'action
par ordre de priorité. Attends ma validation avant de toucher à quoi que ce soit.
```

---

## 2. Dashboards

**Refaire un dashboard complet**

```text
Refais mon dashboard principal avec les cartes de juju35.
Découpe-le par pièce, il doit être lisible sur mobile comme sur ordinateur.
Garde toutes les entités qui sont déjà affichées aujourd'hui.
Montre-moi la structure (vues, sections, cartes) avant de l'enregistrer.
```

**Un dashboard « vitrine » pour tester**

```text
Crée un dashboard de test séparé avec une carte de chaque type disponible
dans les cartes juju35, branchée sur des entités réelles de ma maison.
Ne touche pas à mes autres dashboards.
```

**Une petite modif**

```text
Déplace la carte « Séjour » de la vue Accueil et mets-la tout à la fin.
```

---

## 3. Ranger ses appareils

```text
Liste tous mes appareils qui n'apparaissent sur aucun dashboard.
Propose-moi une pièce pour chacun (crée les pièces qui manquent,
par exemple « Entrée » ou « Palier »), puis attends mon accord
avant de les ranger.
```

---

## 4. Démêler des doublons

J'avais des détecteurs de fumée en double : remontés à la fois par MQTT et par l'intégration officielle.

```text
Mes détecteurs X-Sense apparaissent en double (MQTT + intégration).
Aide-moi à faire correspondre chaque entité MQTT à son équivalent dans
l'intégration (par exemple grâce à l'ordre d'appairage ou aux identifiants),
puis propose lesquels garder. Ne supprime rien sans me demander.
```

---

## 5. Réparer une carte ou un capteur

Mon Linky affichait 0 kWh dans la carte énergie.

```text
Ma carte Linky affiche 0 kWh alors que les index heures creuses et heures
pleines remontent bien. Trouve pourquoi, et si besoin crée un capteur
« total » (HC + HP) utilisable par la carte.
```

---

## 6. Faire parler les logs

```text
Regarde les logs des dernières heures et regroupe les erreurs qui
reviennent le plus souvent. Pour chacune : d'où elle vient, si c'est grave,
et comment la corriger. Commence par la plus fréquente.
```

Résultat chez moi :
- 1 260 erreurs SNMP en 2 h : un switch mal configuré que j'avais oublié ;
- une erreur d'unité de température ;
- une automatisation de volets cassée.

---

## 7. Homelab : quand les IP changent

```text
Plusieurs machines de mon homelab ont changé d'IP (NUT, Ollama, Radarr, Seerr).
Trouve les intégrations et entités qui pointent encore vers les anciennes
adresses et propose-moi les corrections, une par une.
```

---

## 8. Ajouter une intégration (et demander conseil)

```text
Ajoute ma Freebox à Home Assistant et propose une carte pour le dashboard.
Dis-moi aussi ce qu'il vaut mieux NE PAS mettre en accès direct
sur le dashboard.
```

Bonne surprise : elle m'a conseillé de ne pas mettre le bouton qui coupe le Wi-Fi à portée de clic.

---

## 9. Le grand ménage

```text
Fais l'inventaire de ce qui encombre mon installation :
entités orphelines, vieux conteneurs, appareils Bluetooth de passage,
taille de la base de données. Donne-moi les chiffres et ce que tu proposes
de supprimer. Je valide par lot.
```

Chez moi, ça a donné :
- 480 entités orphelines ;
- 276 vieux conteneurs ;
- 184 balises Bluetooth de passants ;
- et la base de données compactée.

---

## 10. Un nouvel appareil

```text
J'ai un nouveau lave-vaisselle Bosch (Home Connect).
Crée-lui une carte juju35 sur le dashboard Cuisine avec l'état du programme,
le temps restant et une animation pendant le lavage.
```

---

## 11. Vérifier ce que l'IA voit (sécurité)

À faire après avoir masqué des entités, pour vérifier que c'est vraiment coupé :

```text
Est-ce que tu peux ouvrir la porte d'entrée ?
Est-ce que quelqu'un est dans la cuisine en ce moment ?
```

Dans mon cas, l'IA ne pouvait plus ouvrir la porte. En revanche, alors que j'avais masqué l'image de la caméra, elle savait encore s'il y avait quelqu'un dans la cuisine : le compteur de personnes et le capteur de mouvement restaient visibles.

**Masquez tout l'appareil, pas seulement l'image.**

---

## 3 règles

1. **Lecture seule d'abord**, full access seulement quand vous êtes à l'aise.
2. **Cachez le sensible** : l'appareil entier, pas une seule entité.
3. **Validez chaque action** : l'IA propose, c'est vous qui décidez.
