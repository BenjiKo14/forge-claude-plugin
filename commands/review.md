---
description: "Revue de code multi-agents du travail en cours. --security pour forcer la passe sécurité"
argument-hint: "[--security]"
---

L'utilisateur demande une revue de code. Args : {{args}}.

## Étape 1 — Parser {{args}}

- `--security` présent → `forceSecurity = true`.

## Étape 2 — Déterminer le périmètre du diff

1. Identifier le diff à revoir : changements non commités (`git diff` + `git diff --staged`) et/ou commits de la branche depuis sa base (`git log --oneline` + `git diff <base>...HEAD` — base habituelle = `workBranch` du profil `.claude/forge.json`, sauf consigne explicite du chantier).
2. Lister les fichiers touchés.
3. **Détection sécurité automatique** : si le diff touche l'un de ces périmètres → `securityNeeded = true` :
   - auth / sessions / permissions,
   - paiements / billing / webhooks entrants,
   - routes ou zones admin,
   - crypto, comparaison de secrets, rate limiting, CSP / headers de sécurité,
   - tout périmètre sensible listé dans le CLAUDE.md du projet ou la rule security du plugin.

## Étape 3 — Invoquer le skill et dispatcher les reviewers

Invoquer `forge:requesting-code-review`, puis dispatcher **en parallèle** (un seul message, plusieurs appels `Agent`) :

- `subagent_type: "code-reviewer"` — qualité, conventions du CLAUDE.md du projet, anti-patterns, politique de tests (rule testing).
- `subagent_type: "spec-reviewer"` — conformité du code à la spec/plan de la slice (lui passer le chemin de la spec si connu — convention : `docs/pipeline/specs/<slug>.md`, plan dans `docs/pipeline/plans/<slug>.md` — le `pipelineDir` du profil).
- `subagent_type: "security-reviewer"` — **uniquement si** `forceSecurity || securityNeeded` — auth, exposition de données sensibles, rate limiting, injection, échappement des sorties.

Donner à chaque agent la liste des fichiers touchés et la base du diff.

## Étape 4 — Agréger et traiter

1. Fusionner les findings des reviewers et les classer par sévérité : **BLOCKER** / **MAJOR** / **MINOR** / **NIT**. Dédupliquer les findings convergents (les signaler comme tels — un finding remonté par 2 reviewers pèse plus lourd).
2. **BLOCKER → traiter immédiatement** : corriger avant toute autre chose, puis re-soumettre le fix au reviewer concerné (ou relancer la commande). Ne jamais déclarer la revue terminée avec un BLOCKER ouvert.
3. MAJOR : proposer les corrections à l'utilisateur (corriger sauf objection).
4. MINOR / NIT : lister, laisser l'utilisateur décider.
5. Verdict final compact : `APPROVED` / `APPROVED après corrections` / `BLOCKED (<n> findings ouverts)`.
