---
name: subagent-driven-development
description: "À utiliser quand tu exécutes un plan avec des sous-agents frais par tâche. Supporte les vagues parallèles quand le plan expose dépendances/ownership disjoints, sinon tâche par tâche. Préférer à l'exécution inline pour gros plans ou contexte saturé. Skip ONLY pour plan très court sans délégation utile."
---

# Subagent-Driven Development

Exécuter un plan avec des agents frais, prompts autosuffisants et intégration contrôlée. Le mode rapide est une succession de vagues parallèles, pas une course sans garde-fous.

## Quand utiliser

- Plan multi-tâches déjà écrit.
- Contexte orchestrateur à préserver.
- Plusieurs tâches indépendantes.
- Besoin de travailler vite avec reviews et gate.

## Quand ne pas utiliser

- 1-2 tâches simples.
- Plan ambigu ou non découpé : revenir à `forge:brainstorming` / `forge:writing-plans`.
- Tâches couplées sans ownership clair.

## Process

1. Lire le plan une fois.
2. Extraire tâches, dépendances, fichiers, commandes de vérification.
3. Construire un DAG.
4. Grouper les tâches prêtes en vagues.
5. Pour chaque vague :
   - isoler chaque lane si elle écrit ;
   - dispatcher `test-writer` en parallèle pour les tâches TDD ;
   - vérifier les RED ;
   - dispatcher `developer` en parallèle pour les lanes RED valides ;
   - vérifier les GREEN ;
   - intégrer une lane à la fois ;
   - lancer tests pertinents.
6. Après toutes les vagues : gate global (`node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs`, config-driven via le profil).
7. Reviews parallèles via `forge:requesting-code-review`.
8. `forge:verification-before-completion`.

## Prompt par agent

Chaque agent reçoit :

- texte complet de sa tâche ;
- fichiers autorisés ;
- fichiers interdits ;
- dépendances déjà satisfaites ;
- commandes exactes ;
- conventions du projet applicables (CLAUDE.md + profil `.claude/forge.json`) ;
- format de retour.

Ne jamais faire lire le plan entier au sous-agent si la tâche extraite suffit.

## Gestion des échecs

- `NEEDS_CONTEXT` : fournir l'info manquante, redispatch.
- `BLOCKED` : changer quelque chose (scope, contexte, découpage) avant de redispatcher.
- RED invalide : retourner au `test-writer`.
- GREEN impossible car test faux : escalader à l'orchestrateur, ne pas modifier le test en douce.
- Gate/review/QA FAIL : un seul `developer` en fix-up, séquentiel, max 3 tentatives sur la même erreur.

## Reviews

Pour chaque grosse vague ou à la fin :

- `spec-reviewer` pour conformité ;
- `code-reviewer` pour qualité ;
- `security-reviewer` si surface sensible.

Les reviewers peuvent tourner en parallèle. Les fixes restent séquencés.

## Intégration

Si les agents ont travaillé dans des worktrees :

1. Vérifier chaque diff.
2. Refuser les fichiers hors ownership.
3. Intégrer lane par lane.
4. Relancer tests et gate.
5. Nettoyer les worktrees seulement après intégration.

## Jamais

- Deux implementers sur le même workspace/index.
- Developer avant RED dans la même lane.
- Lane parallèle sans ownership.
- Gate global sauté.
- Review remplacée par la self-review d'un agent.

## Renvois

- `forge:running-a-slice` - version officielle pour slices roadmap/journal.
- `forge:dispatching-parallel-agents` - fan-out ad hoc.
- `forge:using-git-worktrees` - fallback isolation.
- `forge:test-driven-development` - discipline RED/GREEN.
- `forge:verification-before-completion` - preuves avant annonce.
