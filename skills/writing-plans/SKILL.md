---
name: writing-plans
description: "À utiliser quand tu as une spec ou des exigences multi-étapes, avant tout code. Produit un plan exécutable avec roadmap, tâches TDD, dependency map, ownership et lanes parallélisables. Skip ONLY pour changement trivial mono-fichier."
---

# Writing Plans

Un bon plan permet à des agents frais d'exécuter sans deviner. Un excellent plan permet de paralléliser sans casser l'intégration.

## Objectif

Créer `docs/pipeline/plans/<feature>.md` (le `pipelineDir` du profil, défaut `docs/pipeline`) avec :

- roadmap par slices ;
- tâches bite-sized ;
- code complet pour fichiers NEW ;
- signatures/invariants pour fichiers MODIFY ;
- tests RED utiles ;
- commandes exactes (celles du projet — voir son profil `.claude/forge.json`) ;
- dependency map ;
- lanes parallélisables.

## Scope check

Si la spec couvre plusieurs sous-systèmes indépendants, découper en slices séparées. Chaque slice doit livrer quelque chose de testable. Marquer explicitement quelles slices peuvent tourner en parallèle.

## En-tête obligatoire

```markdown
# Plan d'implémentation - <Feature>

> Required: `forge:running-a-slice`.
> Parallelism: allowed only for lanes/slices declared in `Parallel Execution Map`.

**Goal:** ...
**Architecture:** ...
**Tech Stack:** ...
**Spec:** `docs/pipeline/specs/...`
```

## Roadmap

```markdown
## Roadmap

| Slice | Slug | Description | Depends on | Parallel group | Status |
|---|---|---|---|---|---|
| S1 | `api-foundation` | Route + lib | - | G1 | PLANNED |
| S2 | `dashboard-ui` | UI dashboard | S1 | G2 | PLANNED |
```

Statuts : `PLANNED`, `IN_PROGRESS`, `DONE`, `BLOCKED`.

## Parallel Execution Map

Obligatoire pour chaque slice :

```markdown
## Parallel Execution Map

| Lane | Tasks | Depends on | Owns files | Cannot run with | Verification |
|---|---|---|---|---|---|
| L1 | T1, T3 | - | `src/lib/foo.*`, son fichier de test | - | `<commande de test ciblée>` |
| L2 | T2 | T1 | `src/api/foo.*` | L1 si le contrat `FooPayload` change | `<commande de test ciblée>` |
```

Si aucune parallélisation n'est sûre, écrire :

```markdown
Parallelism: disabled - reason: <shared files/state/dependencies>.
```

## Structure d'une tâche

````markdown
### T1 - <nom>

**Type:** tdd | visual | docs | infra
**Depends on:** -
**Parallel group:** L1
**Files:**
- Create: `...`
- Modify: `...`
- Test: `...`
**Verification:** `<commande de test exacte du projet>`

- [ ] Step 1 - RED test
```
// test complet si fichier NEW ou assertion centrale si MODIFY
```

- [ ] Step 2 - Vérifier RED
Run: `...`
Expected: FAIL - `<raison attendue>`

- [ ] Step 3 - GREEN minimal
<code complet pour NEW, signatures/invariants/diff hints pour MODIFY>

- [ ] Step 4 - Vérifier GREEN
Run: `...`
Expected: PASS

- [ ] Step 5 - Commit
`<commitPrefix> feat(<scope>): ...`
````

Pour une tâche purement visuelle, remplacer RED/GREEN par vérification build/lint/QA et justifier `No test - pragmatic testing policy`.

## Anti-patterns

- Plan purement séquentiel alors que les fichiers sont disjoints.
- Lane parallèle sans ownership.
- `Depends on` absent partout.
- Deux lanes qui touchent la même ressource partagée.
- Placeholder, TODO, « gérer les cas limites ».
- Test qui ne peut pas échouer pour une vraie régression.
- Commandes de vérification inventées au lieu de celles du profil/des scripts du projet.

## Handoff

Après commit :

```text
Plan complet : <path>
Slices : <N>
Parallel groups : <résumé>
Exécution recommandée : /forge:slice <slug> --auto --parallel
```
