---
name: project-profile
description: "À utiliser dès qu'un skill, un agent ou un script forge a besoin d'un fait projet — branches, commandes de gate, préfixe de commit, mémoire — ou quand il faut créer/mettre à jour `.claude/forge.json` (nouveau projet, nouveau script de gate, changement de branche principale). Skip ONLY quand le profil vient d'être lu dans la même session et qu'aucun fait projet n'a changé."
---

# Project Profile — la source de vérité `.claude/forge.json`

Forge est agnostique du projet. Tout fait projet-spécifique — stack, branches, commandes, préfixes — vit dans **un seul fichier** : `.claude/forge.json` à la racine du projet. Aucun skill, agent ou script forge ne câble un fait de stack en dur ; tous lisent le profil.

## Structure

```json
{
  "project": "mon-projet",
  "mainBranch": "main",
  "workBranch": "dev",
  "commitPrefix": "",
  "gate": {
    "steps": [
      { "name": "test",  "cwd": ".", "command": "npm test", "blocking": true },
      { "name": "lint",  "cwd": ".", "command": "npm run lint", "blocking": false },
      { "name": "build", "cwd": ".", "command": "npm run build", "blocking": true }
    ]
  },
  "conventions": "CLAUDE.md",
  "docsDir": "docs",
  "pipelineDir": "docs/pipeline",
  "memoryDir": "docs/memory",
  "qa": {
    "baseUrl": "http://localhost:3000",
    "startCommand": "npm run dev",
    "readyPath": "/",
    "journeys": [
      { "name": "landing", "path": "/", "expect": "la page s'affiche, aucune erreur console" }
    ]
  }
}
```

| Champ | Rôle |
|---|---|
| `project` | Nom lisible du projet |
| `mainBranch` | Branche protégée (production). Jamais de merge vers elle sans demande explicite de l'utilisateur |
| `workBranch` | Branche de travail par défaut |
| `commitPrefix` | Préfixe ajouté devant chaque message de commit (vide par défaut), avant le type conventional commits |
| `gate.steps` | Étapes du gate mécanique : `name`, `cwd` (relatif à la racine projet), `command`, `blocking` (true = FAIL bloque, false = informatif) |
| `conventions` | Fichier de conventions du projet (par défaut `CLAUDE.md`) |
| `docsDir` | Racine de la documentation projet (par défaut `docs`) — doc projet (architecture, ROADMAP.md…) à la racine, entretenue par doc-keeper |
| `pipelineDir` | Espace d'écriture des agents (par défaut `docs/pipeline`) — specs dans `<pipelineDir>/specs/`, plans dans `<pipelineDir>/plans/`, journal par chantier dans `<pipelineDir>/journal/`, rapports de review dans `<pipelineDir>/reviews/` |
| `memoryDir` | Répertoire de la mémoire persistante (par défaut `docs/memory` — journal, décisions, gotchas — voir `forge:project-memory`) |
| `qa` (optionnel) | QA navigateur pour les projets **web** : `baseUrl`, `startCommand`, `readyPath`, `journeys` (`{name, path, expect}` — les parcours critiques). Consommé par l'agent `qa-web` (Playwright) : détection des erreurs console/réseau et screenshots pour vérifier les alignements et le rendu visuel. Recommandé dès que le projet a une UI web |

## Quand le créer

Via `/forge:init`, une fois par projet. La commande :

1. Scanne le repo : `package.json` (scripts test/lint/build), `pyproject.toml`/`requirements*.txt` (pytest), branches git existantes.
2. Propose un profil pré-rempli et demande validation à l'utilisateur (branches, étapes de gate, préfixe).
3. Écrit `.claude/forge.json` et seed l'arborescence `docs/` (`docs/pipeline/specs/`, `docs/pipeline/plans/`, `docs/pipeline/journal/`, `docs/pipeline/reviews/`, `docs/memory/`).
4. Committe le profil : c'est un artefact versionné, partagé par toute l'équipe.

Ne jamais écrire un profil à la main sans le proposer d'abord — c'est un contrat projet, pas un cache.

## Quand le mettre à jour

Mettre à jour le profil (et le committer) dès qu'un fait qu'il décrit change :

- **Nouveau script de vérification** (nouvelle suite de tests, nouveau linter, typecheck ajouté) → ajouter une étape dans `gate.steps`, choisir `blocking` honnêtement.
- **Changement de branche principale ou de travail** (ex. migration `master` → `main`) → `mainBranch`/`workBranch`.
- **Nouveau préfixe de commit** décidé par l'équipe → `commitPrefix`.
- **Déplacement de la doc, des artefacts de workflow, de la mémoire ou des conventions** → `docsDir`, `pipelineDir`, `memoryDir`, `conventions`.
- **Nouveau sous-projet avec ses propres commandes** (ex. un service backend à côté du frontend) → étapes de gate supplémentaires avec leur `cwd`.

Un profil périmé est pire qu'aucun profil : le gate donnerait un PASS mensonger. Si tu constates un écart entre le profil et la réalité du repo, corrige le profil dans la même session et signale-le.

## Comment les autres artefacts le consomment

- **`gate.mjs`** lit `gate.steps` et exécute chaque étape dans son `cwd` ; racine projet = remonter jusqu'à `.claude/forge.json` (fallback : `.git`). Options `--skip=<names>` et `--strict`.
- **`forge:commit-conventions`** lit `commitPrefix` et les règles de branches (`mainBranch`, `workBranch`).
- **`forge:running-a-slice`, `forge:executing-plans`, `forge:subagent-driven-development`** lisent les branches et la commande de gate ; ne devinent jamais.
- **Agents** (`developer`, `test-writer`, reviewers…) reçoivent dans leur prompt les faits pertinents du profil + le fichier `conventions` — ils ne relisent pas tout le profil eux-mêmes.
- **Hooks** (ex. avertissement de push direct sur la principale) lisent `mainBranch` si le profil existe, sinon supposent `main`.
- **`forge:project-memory`** écrit dans `memoryDir`.

## Fallback — pas de profil

Si `.claude/forge.json` n'existe pas :

1. **Le gate ne bloque pas** : `gate.mjs` auto-détecte — scripts `test`/`lint`/`build` de `package.json` ; `pytest` si `pyproject.toml` ou `requirements*.txt` présent.
2. **Les skills se rabattent sur des valeurs sûres** : `mainBranch = main`, pas de préfixe de commit, conventions = `CLAUDE.md` s'il existe.
3. **Proposer `/forge:init` une fois**, tôt dans la session : « Ce projet n'a pas de profil forge. Lance `/forge:init` pour figer branches, gate et conventions. » Ne pas harceler si l'utilisateur décline.

## Anti-patterns

- Câbler une commande de test ou un nom de branche en dur dans un skill/agent au lieu de lire le profil.
- Modifier `gate.steps` pour faire passer un gate rouge (retirer une étape, passer `blocking` à false) — c'est du maquillage, pas une mise à jour.
- Dupliquer dans le profil ce qui appartient au CLAUDE.md (conventions de code, anti-patterns) : le profil contient des **faits machine-lisibles**, le CLAUDE.md contient la **prose de conventions**.
- Laisser le profil hors du contrôle de version.
