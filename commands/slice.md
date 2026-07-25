---
description: "Demarrer une slice de developpement. Flags: --auto, --parallel, --no-parallel, --no-brainstorm"
argument-hint: "[slug] [--auto] [--parallel|--no-parallel] [--no-brainstorm]"
---

L'utilisateur demarre une nouvelle slice. Args : {{args}}.

## Etape 1 - Parser {{args}}

- Si `{{args}}` contient `--auto` ou `--autonomous` -> `autonomous = true`; retirer le flag.
- Si `{{args}}` contient `--parallel`, `--parallelisme`, `--fast` ou `--rapide` -> `parallelism = prefer`.
- Si `{{args}}` contient `--no-parallel`, `--sequential` ou `--safe-sequential` -> `parallelism = disabled`.
- Sinon `parallelism = prefer-safe` : paralleliser par defaut seulement quand l'independance est claire.
- Si `{{args}}` contient `--no-brainstorm`, `--skip-brainstorm`, `--fonce` ou `--go` -> `brainstorming = skip`; retirer le flag. Sinon `brainstorming = required-by-default`.
- Le token restant hors flags est le `<slug>`.

Si aucun slug n'est present :

1. Lire la roadmap active (`docs/ROADMAP.md`, sinon le plan le plus recent de `docs/pipeline/plans/` — le `pipelineDir` du profil, defaut `docs/pipeline`).
2. Choisir la premiere slice `PLANNED` dans la section active, sauf si une slice `IN_PROGRESS` existe et que `parallelism = disabled`.
3. Si plusieurs slices `PLANNED` semblent independantes (fichiers/sous-systemes distincts ou colonne `Parallel group`/`Depends on` compatible), proposer un lot parallele.
4. Si la roadmap est absente ou inexploitable, demander un slug ou proposer de lancer un cadrage/spec/plan avant execution (`forge:brainstorming` puis `forge:writing-plans`).

Ne jamais inventer un slug silencieusement.

## Etape 2 - Annoncer les valeurs parsees

Avant d'invoquer le skill, enoncer explicitement :

> Starting slice `<slug>`; autonomous = `<true|false>`.
> Brainstorming framing = `<required-by-default|skip>`.
> Parallelism = `<prefer|prefer-safe|disabled>`.

Ces lignes sont le contrat avec `running-a-slice`. Le skill lit ce message et ne re-parse pas `{{args}}`.

## Etape 3 - Invoquer le skill d'orchestration

Invoquer `forge:running-a-slice`.

Rappels (profil `.claude/forge.json`) :

- **Parallelisme** : chercher d'abord les lanes/slices independantes, puis isoler par workspace/fork/worktree avant toute ecriture concurrente.
- **Git** : travailler sur la `workBranch` du profil ou une branche `feat/<chantier>`; jamais la `mainBranch`; commits prefixes par le `commitPrefix` du profil.
- **Tests** : TDD obligatoire pour logique/API/lib/hooks/webhooks/auth (rule testing); pas de test pour du pur visuel.
- **Fin de slice** : gate frais, `doc-keeper` met la doc du projet a jour ou justifie `Doc unchanged`, roadmap active a jour, journal propose.
