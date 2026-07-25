---
name: using-forge
description: "MUST use quand tu démarres n'importe quel travail de code sur un projet équipé de forge. Point d'entrée du pipeline : cadrage, choix du mode, parallélisme contrôlé, agents, TDD, reviews, gate et mémoire. Skip ONLY pour une question purement conversationnelle sans action."
---

# Pipeline forge — coder vite et proprement

Point d'entrée de tout travail de code sur un projet équipé de forge. Le pipeline doit maximiser la vitesse utile : cadrer tôt, paralléliser les morceaux indépendants, intégrer strictement, vérifier mécaniquement.

## Priorité

1. Instructions explicites de l'utilisateur.
2. Rules/skills du plugin forge + conventions du projet (CLAUDE.md + profil `.claude/forge.json`).
3. Prompt système par défaut.

## Décision initiale

Au début d'un travail, déterminer :

1. **Profil projet disponible ?** Lire `.claude/forge.json` (voir `forge:project-profile`). S'il n'existe pas, proposer `/forge:init` ; le gate tourne quand même en auto-détection.
2. **Chemin court ?** Si l'utilisateur demande **explicitement un petit changement précis** (typo, libellé, ajustement visuel, config, fix trivial dont la cause est évidente), NE PAS lancer le pipeline : pas de brainstorming, pas de spec, pas de plan, pas de slice. Faire le changement directement, avec une vérification proportionnée (gate ou suite ciblée si du code est touché, vérification visuelle si purement visuel) et un commit propre.
3. **Cadrage nécessaire ?** Oui par défaut pour feature, comportement, API, UI, bug ambigu. Utiliser `forge:brainstorming`.
4. **Type de travail ?** spec/plan, slice, debug, review, test, doc, plugin méta.
5. **Parallélisme possible ?** Chercher slices/lanes indépendantes. Si oui, utiliser `forge:dispatching-parallel-agents` et/ou `forge:running-a-slice` avec `parallelism`.
6. **Isolation requise ?** Toute écriture concurrente demande un workspace isolé ou un worktree via `forge:using-git-worktrees`.
7. **Vérification finale ?** `forge:verification-before-completion` + gate.

## Principes

- **Cadrage avant vitesse** : clarifier l'intention et les risques avant d'optimiser.
- **Parallélisme contrôlé** : plus rapide seulement si ownerships disjoints, dépendances satisfaites et intégration vérifiable.
- **TDD pragmatique** : RED/GREEN pour la logique, les API, les libs, les hooks, les webhooks, l'auth ; pas de tests placebo pour du pur visuel.
- **Orchestrateur disponible** : l'agent principal coordonne, intègre, gate et communique ; les sous-agents lisent et modifient le code.
- **Feedback loops** : tests, reviews et gate remplacent les impressions.
- **Conventions vivantes** : consulter le CLAUDE.md du projet et le profil pour s'orienter vite, puis vérifier les faits sensibles dans le code/tests avant d'agir.

## Contexte projet

Quand tu as besoin de contexte avant de coder :

1. Lire `.claude/forge.json` — branches, gate, préfixe de commit, emplacement de la mémoire.
2. Lire le CLAUDE.md du projet — conventions, anti-patterns, invariants.
3. Lire le `memoryDir` du profil (défaut `docs/memory/`) — décisions et pièges déjà consignés (voir `forge:project-memory`).
4. Chercher précisément avec `rg -n "<mot-clé>"` dans le code, les tests et `docs/`.

La documentation sert de carte. Elle ne remplace jamais le code, les tests, les plans actifs ni les décisions explicites de l'utilisateur.

## Roster — 11 agents

| Agent | Rôle |
|---|---|
| `architect` | Spec depuis le cadrage brainstorming |
| `plan-writer` | Plan exécutable avec dépendances, ownership et lanes |
| `test-writer` | Tests RED d'une tâche |
| `developer` | GREEN minimal ou fix-up |
| `debugger` | Reproduction, hypothèse, cause racine, fix minimal |
| `code-reviewer` | Qualité, maintenabilité, conventions |
| `spec-reviewer` | Conformité spec/plan |
| `security-reviewer` | Auth, secrets, données, rate limiting |
| `qa-web` | QA navigateur (Playwright) des projets web — erreurs console/réseau, screenshots du rendu (requiert le bloc `qa` du profil) |
| `doc-keeper` | Documentation du projet |
| `memory-curator` | Journal → décisions/gotchas |

## Pipeline type

```text
demande
  -> brainstorming
  -> architect/spec si besoin
  -> plan-writer avec DAG + lanes
  -> running-a-slice
       -> vagues parallèles si safe
       -> test-writer RED puis developer GREEN par lane
       -> gate
       -> simplify si signaux
       -> reviews parallèles
       -> QA UI si le projet en a une
       -> doc-keeper met la doc à jour ou justifie « aucun changement »
       -> journal + roadmap
  -> finishing-a-development-branch
```

## Parallélisme

Chercher toujours les opportunités suivantes :

- plusieurs slices `PLANNED` sans fichiers/état partagés ;
- plusieurs tâches d'une slice avec `Depends on` satisfait et ownership disjoint ;
- plusieurs investigations indépendantes ;
- reviewers en parallèle.

Refuser le parallélisme si :

- même fichier, même contrat API, même schéma DB, même fixture partagée ;
- dépendance séquentielle ;
- pas d'isolation pour agents qui écrivent ;
- phase de fix-up après gate/review.

## Skills à invoquer

- `forge:project-profile` — lire/créer/mettre à jour le profil projet.
- `forge:brainstorming` — cadrage initial.
- `forge:writing-specs` — structure de spec.
- `forge:writing-plans` — plan et DAG de tâches.
- `forge:running-a-slice` — exécution de slice.
- `forge:dispatching-parallel-agents` — fan-out ad hoc ou lanes/slices.
- `forge:using-git-worktrees` — isolation.
- `forge:test-driven-development` — discipline RED/GREEN.
- `forge:systematic-debugging` — debug.
- `forge:requesting-code-review` / `forge:receiving-code-review` — reviews.
- `forge:simplify` — simplification post-green.
- `forge:verification-before-completion` — preuves avant annonce.
- `forge:commit-conventions` — commits.
- `forge:finishing-a-development-branch` — intégration.

## Gate

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs
```

Le gate est config-driven : il lit les étapes dans `.claude/forge.json` → `gate.steps` (fallback : auto-détection). Il est non-skippable avant toute déclaration de fin. Un FAIL lance un fix-up séquentiel par `developer`, max 3 tentatives sur la même erreur.

## Mode autonome

Déclencheurs : `--auto`, `en autonome`, `tout seul`, `sans me demander`.

- Pas de questions sauf escalade critique.
- Brainstorming initial quand non trivial ; questions transformées en assumptions si nécessaire.
- Parallélisme `prefer-safe` par défaut : utiliser seulement les lanes/slices clairement indépendantes.
- Jamais de merge vers la branche principale (`mainBranch` du profil).

## Règles dures

- Jamais de merge branche de travail → branche principale sans demande explicite de l'utilisateur.
- Pas de deux agents d'implémentation sur le même workspace/index.
- Developer jamais avant RED dans sa lane.
- Gate frais avant complétion.
- Les invariants métier du projet (sécurité, données, contrats) vivent dans son CLAUDE.md et le profil : les lire avant de coder, les respecter toujours.
