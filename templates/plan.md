# <Feature> - Plan d'implementation

> **For agentic workers:** REQUIRED SKILL: `forge:running-a-slice`.
> Parallelism is allowed only for slices/lanes declared below with disjoint ownership and satisfied dependencies.

**Goal:** <une phrase>

**Architecture:** <2-3 phrases>

**Tech Stack:** <stack du projet - voir CLAUDE.md et .claude/forge.json>

**Spec:** <docs/pipeline/specs/<slug>.md>

**Plan:** <docs/pipeline/plans/<slug>.md - emplacement de ce fichier>

---

## Roadmap

| Slice | Slug | Description | Depends on | Parallel group | Status |
|---|---|---|---|---|---|
| S1 | `<slug>` | <livrable testable> | - | G1 | PLANNED |
| S2 | `<slug>` | <livrable testable> | S1 | G2 | PLANNED |

Status: `PLANNED` -> `IN_PROGRESS` -> `DONE` (`BLOCKED` si escalade).

## Parallel Execution Map

| Lane | Tasks | Depends on | Owns files | Cannot run with | Verification |
|---|---|---|---|---|---|
| L1 | T1 | - | `<files>` | - | `<command>` |
| L2 | T2 | T1 | `<files>` | L1 if shared contract changes | `<command>` |

If no safe parallelism exists:

```text
Parallelism: disabled - reason: <shared files/state/dependencies>
```

---

# SLICE <N> - <nom>

<Contexte de la slice en 1-2 phrases.>

### T<N>.<M> - <nom de la tache>

**Type:** tdd | visual | docs | infra
**Depends on:** <task ids or ->
**Parallel group:** <lane id or sequential>
**Files:**
- Create: `<paths>`
- Modify: `<paths>`
- Test: `<paths>`
**Verification:** `<command>`

- [ ] **Step 1 - RED test**

```text
// Test complet ou assertion centrale, selon les conventions de test du projet.
// Mocks systematiques - jamais la vraie DB ni les vrais services externes.
```

Pour une tache purement visuelle/textes :

```text
No test - pragmatic testing policy. Verification: build/lint/QA.
```

- [ ] **Step 2 - Verifier RED**

Run: `<command>`
Expected: FAIL - `<raison attendue>`

- [ ] **Step 3 - GREEN minimal**

<Fichier NEW : contenu final complet. Fichier MODIFY : signatures, invariants et diff hints.>

- [ ] **Step 4 - Verifier GREEN**

Run: `<command>`
Expected: PASS

- [ ] **Step 5 - Commit**

`<prefix><type>(<scope>): <sujet>` - `<prefix>` = `commitPrefix` du profil (vide par defaut)
