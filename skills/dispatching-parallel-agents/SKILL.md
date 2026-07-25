---
name: dispatching-parallel-agents
description: "À utiliser quand 2+ sujets indépendants peuvent avancer en même temps — slices disjointes, lanes test/dev, bugs séparés, reviews. Implique ownership de fichiers, isolation workspace/fork/worktree et intégration par gate. Skip ONLY si les sujets partagent état/fichiers ou dépendent l'un de l'autre."
---

# Dispatching Parallel Agents

Le parallélisme sert à réduire le temps horloge, pas à multiplier le chaos. L'orchestrateur dispatch plusieurs agents seulement quand les scopes sont indépendants et l'intégration vérifiable.

## Quand utiliser

- Plusieurs slices `PLANNED` indépendantes.
- Plusieurs tâches d'une slice avec `Depends on` satisfait et ownership disjoint.
- Plusieurs tests rouges avec causes racines différentes.
- Sous-systèmes découplés (ex. frontend et backend).
- Reviews code/spec/security.
- Investigations indépendantes.

## Quand ne pas utiliser

- Même fichier, même schéma DB, même contrat API, même ressource globale partagée (fichier de traductions, config, fixture) ou même état externe.
- Une tâche lit ce qu'une autre écrit.
- Debug exploratoire sans cause racine claire.
- Fix-up de gate/review : toujours séquentiel.
- Aucun workspace/fork/worktree isolé pour des agents qui écrivent.

## Pattern

### 1. Découper en domaines

Pour chaque domaine :

- objectif ;
- fichiers autorisés ;
- fichiers interdits ;
- dépendances ;
- commande de vérification ;
- agent adapté.

### 2. Choisir l'isolation

Ordre de préférence :

1. Isolation native de l'environnement (workspace/fork dédié par sous-agent) si disponible.
2. `git worktree` dédié via `forge:using-git-worktrees`.
3. Séquentiel si aucune isolation fiable.

Deux agents d'implémentation ne partagent jamais le même index git.

### 3. Dispatcher en un seul batch

Chaque prompt doit être autosuffisant :

```text
Tu es `<subagent_type>` du pipeline forge.

SCOPE — touche UNIQUEMENT :
- <path>

INTERDITS — ne touche pas :
- <path travaillé par une autre lane>

ISOLATION — workspace/fork/worktree dédié : <path ou natif>.

GOAL : <résultat attendu>.

CONTRAINTES :
- conventions du projet applicables (CLAUDE.md + profil `.claude/forge.json`)
- dépendances déjà satisfaites
- commande de vérification

RETOUR :
- cause racine / résumé
- fichiers modifiés
- tests lancés et verdict
- commit/patch produit
```

### 4. Intégrer

Après les retours :

1. Lire chaque résumé.
2. Vérifier le non-chevauchement des fichiers.
3. Lancer les tests de chaque domaine.
4. Lire le diff agrégé.
5. Intégrer une lane/slice à la fois.
6. Lancer le gate global (`node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs`).
7. Committer avec `forge:commit-conventions`.

## Lanes test/dev

Dans une lane :

```text
test-writer RED -> vérification RED -> developer GREEN -> vérification GREEN
```

Entre lanes indépendantes :

```text
Lane A: test-writer -> developer
Lane B: test-writer -> developer
Lane C: visual developer
```

Les lanes peuvent avancer en parallèle si chacune a son isolation. Le developer d'une lane ne démarre jamais avant le RED validé de cette même lane.

## Multiple slices

Pour plusieurs slices :

- une branche/workspace par slice ;
- un journal par slice ;
- gate de slice avant intégration ;
- intégration vers branche commune une slice à la fois ;
- gate global après chaque intégration.

Si deux slices entrent en conflit, stopper le parallélisme et repasser en mode séquentiel.

## Roster

Agents disponibles :

- `architect`
- `plan-writer`
- `test-writer`
- `developer`
- `debugger`
- `code-reviewer`
- `spec-reviewer`
- `security-reviewer`
- `doc-keeper`
- `memory-curator`

## Red flags

Jamais :

- scope flou ;
- pas de liste d'interdits ;
- deux agents sur le même index ;
- intégration par copie d'arbre ;
- gate sauté parce que chaque lane était verte ;
- fix-up parallélisé ;
- push/merge vers la branche principale (`mainBranch` du profil).

Toujours :

- ownership explicite ;
- prompts autosuffisants ;
- isolation avant écriture ;
- vérification locale par domaine ;
- diff agrégé relu par l'orchestrateur ;
- gate global avant complétion.
