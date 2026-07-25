---
description: "Reprendre une slice partiellement completee a sa derniere etape, sans refaire ce qui est fait"
argument-hint: "[slug] [--auto] [--parallel|--no-parallel] [--no-brainstorm]"
---

L'utilisateur veut reprendre une slice interrompue. Args : {{args}}.

## Etape 1 - Parser {{args}}

- Si `{{args}}` contient `--auto` ou `--autonomous` -> `autonomous = true`; retirer le flag.
- Si `{{args}}` contient `--parallel`, `--parallelisme`, `--fast` ou `--rapide` -> `parallelism = prefer`.
- Si `{{args}}` contient `--no-parallel`, `--sequential` ou `--safe-sequential` -> `parallelism = disabled`.
- Sinon `parallelism = prefer-safe`.
- Si `{{args}}` contient `--no-brainstorm`, `--skip-brainstorm`, `--fonce` ou `--go` -> `brainstorming = skip`; retirer le flag. Sinon `brainstorming = required-by-default`.
- Le token restant hors flags est le `<slug>`.

Si aucun slug n'est present : lire la roadmap active (`docs/ROADMAP.md`, sinon les plans de `docs/pipeline/plans/` — le `pipelineDir` du profil, defaut `docs/pipeline`) et le journal de memoire (`<memoryDir>/JOURNAL.md`, defaut `docs/memory/`).

- Une seule slice `IN_PROGRESS` -> la reprendre.
- Plusieurs slices `IN_PROGRESS` -> lister les slugs, branches/worktrees et demander laquelle reprendre, sauf si le message utilisateur precise clairement un lot parallele.
- Aucune slice `IN_PROGRESS` -> proposer `/forge:slice`.

## Etape 2 - Determiner la derniere etape completee

Croiser trois sources :

1. **Plan** : checkboxes de la slice, tache incomplete, statut de lane si present.
2. **Journal** : shas RED/GREEN, phase gate/reviews/QA, lanes paralleles deja integrees.
3. **Git** : `git log --oneline -20`, branche et worktree courant.

En cas de divergence, faire confiance a git, corriger le plan/journal avant reprise.

## Etape 3 - Annoncer le point de reprise

Avant d'invoquer le skill :

> Reprise de la slice `<slug>` en Phase `<N>` (`<description courte>`); autonomous = `<true|false>`.
> Deja fait : `<taches/lanes completees>`. Reste : `<ce qui reste>`.
> Brainstorming framing = `<required-by-default|skip>`.
> Parallelism = `<prefer|prefer-safe|disabled>`.

## Etape 4 - Invoquer `forge:running-a-slice`

Invoquer le skill en sautant directement a la phase identifiee.

Ne jamais refaire ce qui est fait :

- Ne pas recreer journal/roadmap si existants.
- Ne pas re-dispatcher test-writer/developer sur une tache dont les commits RED+GREEN existent.
- Un PASS gate anterieur a de nouveaux commits ne compte pas : relancer un gate frais avant completion.
- Ne pas sauter `doc-keeper` : si la reprise arrive apres reviews/QA ou en cloture, verifier que la doc du projet est a jour ou obtenir une justification `Doc unchanged`.

Si plusieurs slices/lanes tournent en parallele, verifier que la reprise se fait dans le workspace/fork/worktree de la bonne slice.
