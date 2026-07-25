---
name: executing-plans
description: À utiliser quand un plan écrit existe (docs/pipeline/plans/) et qu'il faut l'exécuter INLINE dans la session courante, tâche par tâche en TDD avec vérification à chaque étape. Préférer running-a-slice (orchestration agents + gate) ou subagent-driven-development (agent frais par tâche) quand les sous-agents sont disponibles. Skip pour un changement ad-hoc sans plan.
---

# Executing Plans — exécution inline d'un plan

Charger un plan, le relire de façon critique, puis l'exécuter tâche par tâche avec la discipline de vérification intégrée. Ce skill est le contrat entre un plan écrit en amont (via `forge:writing-plans`) et le merge final.

**Principe central :** le plan pilote le travail ; les vérifications conditionnent la progression ; rien n'est « terminé » sans preuve.

## Positionnement — trois modes d'exécution d'un plan

| Mode | Skill | Quand |
|---|---|---|
| **Orchestration complète** | `forge:running-a-slice` | Mode par défaut : dispatch test-writer → developer → reviewers, gate `gate.mjs`, roadmap + journal. Tu n'écris pas de code toi-même. |
| **Sous-agent frais par tâche** | `forge:subagent-driven-development` | Gros plans (5+ tâches) ou contexte qui sature — un agent isolé par tâche, revue entre chaque. |
| **Exécution INLINE** | `forge:executing-plans` (ce skill) | Tu écris le code toi-même, dans la session courante. Petits plans, sous-agents indisponibles, ou besoin de garder la main sur chaque diff. |

Ce skill = exécution **inline** : pas de dispatch d'agents d'implémentation, mais la même rigueur (TDD par tâche, checkpoints, gate avant clôture).

## Quand l'utiliser

- Un plan existe dans `docs/pipeline/plans/` (le `pipelineDir` du profil, défaut `docs/pipeline`) et est approuvé.
- Le travail couvre plusieurs tâches qui ont chacune leur cycle RED/GREEN.
- Les sous-agents ne sont pas disponibles, ou le plan est assez petit pour rester inline sans saturer le contexte.

## Quand NE PAS l'utiliser

- Pas encore de plan → `forge:writing-plans`.
- Changement trivial unique → le faire directement (avec `forge:verification-before-completion`).
- Spike exploratoire où le plan serait inventé puis jeté.
- Plan périmé ou contredit par le code → retourner à `forge:brainstorming` / `forge:writing-specs` avant d'exécuter.

## Protocole

### 1. Charger et critiquer le plan

1. Lire le plan **en entier**.
2. Relecture critique : le grain des tâches est-il bon ? Manque-t-il quelque chose ? Y a-t-il une tâche dont tu ne peux pas te représenter le diff ?
3. S'il y a des réserves, **les remonter à l'utilisateur avant de commencer**. Ne jamais re-planifier en silence.
4. Si c'est propre, créer un `TodoWrite` listant chaque tâche et démarrer.

### 2. Pré-vol

Avant de toucher au code :

- Working tree propre, branche correcte (`workBranch` du profil ou `feat/*` — jamais la branche principale `mainBranch`).
- Tests verts à HEAD (baseline) — voir `forge:verification-before-completion`. Sans baseline, impossible de distinguer une régression nouvelle d'un échec préexistant.
- Workspace isolé si nécessaire — voir `forge:using-git-worktrees`.

Si un check pré-vol échoue : stop et rapport. Ne pas maquiller.

### 3. Exécuter chaque tâche

Pour chaque tâche du plan, dans l'ordre :

1. Marquer la tâche `in_progress` dans `TodoWrite`.
2. Relire le bloc de la tâche (NEW vs MODIFY, fichiers, test RED, étapes GREEN, critères de done).
3. Écrire le test RED d'abord — voir `forge:test-driven-development` (et la politique pragmatique : si la tâche est « purement visuelle », pas de test, vérification visuelle).
4. Lancer le test, confirmer qu'il échoue **pour la bonne raison**.
5. Implémenter le changement GREEN minimal.
6. Lancer le test, confirmer qu'il passe.
7. Dérouler les critères de done de la tâche (tests liés, lint sur les fichiers touchés).
8. Committer per `forge:commit-conventions` (préfixe `commitPrefix` du profil).
9. Marquer la tâche `completed`.

### 4. Checkpoints de revue par lots

- **Après chaque tâche** : ses propres critères de done.
- **Tous les 2-3 tâches (ou à une frontière naturelle)** : suite complète (commande de test du profil) + checkpoint de revue — relire le diff cumulé, ou dispatcher `code-reviewer` via `forge:requesting-code-review` si le lot est substantiel. Attraper tôt les régressions inter-tâches.
- **Si du rouge apparaît** : stop. Ne jamais démarrer la tâche suivante avec une régression connue.

### 5. S'arrêter et demander quand

- Un blocage apparaît (dépendance manquante, instruction ambiguë, test qui échoue pour une raison inconnue).
- Le plan a un trou critique qui empêche de démarrer une tâche.
- Une vérification échoue deux fois de suite.
- Le diff d'une tâche serait beaucoup plus gros que ce que le plan implique.

Demander coûte 30 secondes ; une mauvaise hypothèse coûte une slice.

### 6. Clôture

Quand toutes les tâches sont `completed` :

1. Lancer le gate mécanique : `node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs` — PASS exigé (preuve fraîche, `forge:verification-before-completion`).
2. Mettre à jour la roadmap du plan (checkboxes / statut slice) si applicable.
3. Handoff vers `forge:finishing-a-development-branch` (merge branche de travail / PR / garder).

## Anti-patterns

- **Démarrer sans critiquer le plan** → tu t'engages sur un plan défectueux et tu le découvres en plein milieu.
- **Sauter la baseline pré-vol** → impossible de distinguer tes régressions des échecs préexistants.
- **Marquer une tâche done sans dérouler ses critères** → voir `forge:verification-before-completion`.
- **Démarrer la tâche suivante avec une suite rouge** → les régressions se composent.
- **Forcer un blocage en devinant** → coûte plus cher qu'une question.
- **Implémenter sans test RED d'abord** (hors exemptions visuelles) → le filet de sécurité manque exactement quand il faut.
- **Travailler sur la branche principale** → jamais. `mainBranch` = production.

## Renvois

- Produire le plan que ce skill consomme → `forge:writing-plans`
- La boucle TDD dans chaque tâche → `forge:test-driven-development`
- Patterns de tests concrets → les conventions du projet (CLAUDE.md + profil)
- Preuves avant affirmation → `forge:verification-before-completion`
- Mode orchestré complet → `forge:running-a-slice` ; mode sous-agents → `forge:subagent-driven-development`
- Workspace isolé → `forge:using-git-worktrees`
- Clôture du chantier → `forge:finishing-a-development-branch`
