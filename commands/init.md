---
description: "Initialiser forge sur le repo courant — scanner la stack, générer .claude/forge.json et seeder la mémoire projet"
---

L'utilisateur veut équiper le repo courant du plugin forge. Pas d'arguments. Invoquer le skill `forge:project-profile` puis suivre ces étapes.

## Étape 1 — Scanner le repo

Collecter (en parallèle quand possible), sans rien écrire :

1. **Stack** : présence de `package.json`, `pyproject.toml`, `pytest.ini`, `requirements*.txt`, `Makefile`, autres marqueurs évidents (Cargo.toml, go.mod…).
2. **Scripts de gate** :
   - `package.json` → scripts `test`, `lint`, `build` présents.
   - Projet Python → pytest disponible (`pyproject.toml`/`pytest.ini`/`requirements*.txt`).
   - `Makefile` → cibles `test`/`lint`/`build` si visibles.
3. **Branches** : branche courante, branche principale (`git symbolic-ref refs/remotes/origin/HEAD` sinon `main`/`master` selon `git branch`), branche de travail habituelle si visible (`dev`, `develop`…).
4. **Existant** : `.claude/forge.json` déjà présent ? `CLAUDE.md` présent ? Arborescence `docs/` (pipeline, memory) présente ?

Si `.claude/forge.json` existe déjà → basculer en mode mise à jour : montrer le profil actuel, proposer les différences détectées, ne rien écraser sans accord.

## Étape 2 — Proposer le profil

Construire une proposition sur le schéma du template `${CLAUDE_PLUGIN_ROOT}/templates/forge.json` :

```json
{
  "project": "<nom détecté>",
  "mainBranch": "<détectée>",
  "workBranch": "<détectée ou identique à mainBranch>",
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
  "memoryDir": "docs/memory"
}
```

N'inclure que les étapes de gate réellement détectées (adapter les commandes : `npm`, `pytest`, `make`…). Montrer la proposition à l'utilisateur, poser UNE question par point incertain (branche de travail, étape lint bloquante ou non), et attendre validation avant d'écrire.

**Si le projet est du web** (framework front détecté, serveur dev, pages HTML) : proposer aussi le bloc optionnel `qa` (`baseUrl`, `startCommand`, `readyPath`, `journeys` avec les parcours critiques). Expliquer l'intérêt : l'agent `qa-web` teste alors les chantiers UI dans un vrai navigateur — détection des erreurs console/réseau et screenshots pour vérifier les alignements et le rendu visuel. C'est très utile ; ne l'imposer jamais, mais le recommander.

## Étape 3 — Écrire

1. Écrire `.claude/forge.json` validé.
2. Créer l'arborescence documentaire dans le `docsDir` (défaut `docs/`) — convention docs/ : doc projet à la racine, artefacts de workflow dans `pipelineDir` :
   - `pipelineDir` (défaut `docs/pipeline/`) — espace d'écriture des agents :
     - `docs/pipeline/specs/` — specs de design (`<pipelineDir>/specs/<slug>.md`).
     - `docs/pipeline/plans/` — plans de tâches TDD (`<pipelineDir>/plans/<slug>.md`).
     - `docs/pipeline/journal/` — journal par chantier (`<pipelineDir>/journal/<slug>.md`).
     - `docs/pipeline/reviews/` — rapports de review.
   - `memoryDir` (défaut `docs/memory/`) avec trois fichiers s'ils n'existent pas :
     - `JOURNAL.md` — titre `# Journal — <projet>` + note du template `${CLAUDE_PLUGIN_ROOT}/templates/journal.md`.
     - `DECISIONS.md` — titre `# Decisions — <projet>`.
     - `GOTCHAS.md` — titre `# Gotchas — <projet>`.
3. Vérifier `.gitignore` : si `.claude/` est ignoré, signaler que le profil ne sera ni versionné ni partagé, et proposer une exception (`!.claude/forge.json`). Ne pas modifier `.gitignore` sans accord. (La mémoire vit dans `docs/`, versionnée naturellement.)

## Étape 4 — Lier au CLAUDE.md du projet

- **CLAUDE.md absent** → proposer de lancer le `/init` de Claude Code pour le générer, puis d'y référencer le profil.
- **CLAUDE.md présent** → proposer d'y ajouter une courte mention : « Projet équipé du plugin forge — profil dans `.claude/forge.json`, doc projet dans `<docsDir>` (specs, plans et journaux de chantier dans `<pipelineDir>`, mémoire dans `<memoryDir>`) ». Ne l'ajouter qu'avec accord.

## Étape 5 — Vérifier et conclure

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs" --list` — confirmer que les étapes résolues correspondent au profil écrit.
2. Résumer : profil écrit, mémoire créée, lien CLAUDE.md. Suggérer `/forge:status` pour un premier état des lieux et `/forge:check` pour un premier gate.
