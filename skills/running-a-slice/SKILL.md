---
name: running-a-slice
description: "À utiliser quand un plan existe et qu'il faut exécuter une slice de bout en bout. Orchestration rapide et sûre : brainstorming initial, détection de lanes parallèles, test-writer -> developer en TDD, reviews parallèles, QA UI optionnelle, gate, doc-keeper, roadmap et journal. Skip ONLY quand aucun plan/slice n'est à exécuter."
---

# Running a Slice

Tu es l'orchestrateur. Tu coordonnes, arbitres, vérifies et rapportes. Tu n'écris pas de code de production toi-même sauf micro-ajustement documentaire. Le but est le meilleur temps horloge possible sans sacrifier l'isolation, le TDD ni le gate.

## Principes

- **Brainstorming d'abord** : cadrage initial avant `architect`, `plan-writer`, RED ou GREEN, sauf demande explicite de foncer ou demande triviale.
- **Parallélisme par défaut quand sain** : slices, lanes, reviews et QA peuvent tourner en parallèle si les ownerships sont disjoints et l'isolation claire.
- **TDD par lane** : dans une même lane, `test-writer` précède toujours `developer`. Entre lanes indépendantes, ces cycles peuvent tourner en parallèle.
- **Orchestrateur léger** : lire plan, journal, sorties de gate/review et diffs agrégées. Ne pas absorber le code entier si un agent peut lire le périmètre.
- **Intégration stricte** : aucun résultat parallèle n'est accepté sans non-chevauchement, diff review, tests pertinents et gate global.
- **Documentation vivante** : toute slice qui change un comportement, un contrat, une route, une env var ou une subtilité opérationnelle passe par `doc-keeper` avant clôture.

## Entrées

Le skill peut être invoqué par `/forge:slice`, `/forge:slice-resume`, `forge:writing-plans`, ou une demande naturelle.

Lire le message de handoff s'il existe :

- `autonomous = true|false`
- `Brainstorming framing = required-by-default|skip`
- `Parallelism = prefer|prefer-safe|disabled`
- reprise de phase éventuelle

Ne re-parser pas les args de la commande si le handoff a déjà annoncé ces valeurs.

## Modes

### autonomous

- `true` : aucune question sauf escalade critique.
- `false` : checkpoints courts aux décisions produit, ambiguïtés, QA guided/manual, intégration finale.

### brainstormingPreflight

- `required` par défaut.
- `skip` seulement si l'utilisateur demande `fonce`, `go`, `sans brainstorming`, `--no-brainstorm`, ou si la demande est clairement triviale. Noter la raison.

### parallelism

- `prefer` : chercher activement plusieurs slices/lanes parallèles et isoler.
- `prefer-safe` : paralléliser si l'indépendance est évidente dans le plan.
- `disabled` : exécution séquentielle, sauf reviews parallèles.

## Préambule

1. **Cadrage brainstorming** : invoquer `forge:brainstorming` en mode cadrage de slice.
   - `GO` : continuer.
   - `GO-WITH-QUESTIONS` : poser 1-3 questions si interactif ; en autonome, convertir en assumptions explicites.
   - `BLOCKED` : escalader, ne pas démarrer la slice.
2. **Lire roadmap + plan** : identifier slice(s), statut, dépendances, ownership de fichiers, plan/spec/journal existants. Lire aussi le profil `.claude/forge.json` (branches, gate, préfixe de commit — voir `forge:project-profile`).
3. **Évaluer le parallélisme** :
   - plusieurs slices `PLANNED` peuvent tourner ensemble si elles ne partagent pas fichiers, schéma DB, contrat API ou données de test ;
   - plusieurs tâches d'une même slice peuvent devenir lanes si `Depends on` est vide/satisfait et ownership disjoint ;
   - en cas de doute : séquentiel.
4. **Vérifier git/isolation** :
   - workspace principal propre ou changement courant compris ;
   - jamais la branche principale (`mainBranch` du profil) ;
   - pour toute écriture concurrente : workspace isolé natif ou `git worktree` dédié via `forge:using-git-worktrees`.
5. **Marquer le travail actif** :
   - roadmap `PLANNED -> IN_PROGRESS` pour chaque slice lancée ;
   - journal du chantier `<pipelineDir>/journal/<slug>.md` (pipelineDir du profil, défaut `docs/pipeline`) avec `autonomous`, `parallelism`, `workspace`, `branch`, décisions de cadrage. (Distinct du journal de session `<memoryDir>/JOURNAL.md`, géré par `/forge:journal` et `forge:project-memory`.)

Si une slice est déjà `IN_PROGRESS`, ne pas bloquer automatiquement. Vérifier d'abord si elle est isolée et indépendante. Bloquer seulement si deux slices partagent le même workspace/index ou des fichiers critiques.

## Phase 0 - Spec & plan si manquants

Si spec ou plan manque :

1. Dispatcher `architect` avec le rapport de brainstorming. Il ne rouvre pas un second brainstorming.
2. Dispatcher `plan-writer` avec la spec.
3. Exiger du plan :
   - `Depends on` par tâche ;
   - `Parallel group` ou `Lane` ;
   - ownership de fichiers ;
   - commandes de test ;
   - critères de non-parallélisation.

Commit spec/plan selon `forge:commit-conventions`.

## Phase 1 - Exécution TDD par lanes

### 1. Construire le DAG

Pour chaque tâche :

- id, titre, fichiers `Create/Modify/Test` ;
- dépendances ;
- type : `tdd`, `visual`, `docs`, `infra`, `qa-only` ;
- ownership exclusif ;
- lane proposée.

Tâches parallélisables si :

- toutes leurs dépendances sont satisfaites ;
- ownerships disjoints ;
- elles ne modifient pas les mêmes migrations DB, schémas, contrats API partagés ou fixtures globales ;
- elles ont un workspace/worktree isolé si elles écrivent en même temps.

### 2. Dispatch par vagues

Si `parallelism = disabled` ou si aucune indépendance claire : exécuter tâche par tâche.

Sinon, par vague de lanes indépendantes :

1. Pour chaque lane TDD, dispatcher `test-writer` en parallèle dans son workspace/worktree.
2. Attendre les RED.
3. Vérifier que chaque RED échoue pour la bonne raison.
4. Dispatcher `developer` pour chaque lane dont le RED est valide, dans le même workspace/worktree que son RED.
5. Attendre les GREEN.
6. Vérifier tests de lane, scope de fichiers et absence de modifications hors ownership.
7. Intégrer les lanes une par une dans la branche d'intégration de la slice.

Pour une tâche visuelle sans test : dispatcher `developer` avec vérification build/lint/QA attendue, mais seulement si son ownership est disjoint.

### 3. Intégration de vague

Avant de passer à la vague suivante :

- lire les résumés ;
- vérifier `git status`/diff de chaque lane ;
- intégrer par commit ou patch contrôlé, jamais par copie d'arbre ;
- lancer les tests pertinents de la vague ;
- cocher les checkboxes du plan ;
- journaliser RED/GREEN, workspace, commits, retries.

## Phase 2 - Gate mécanique

Lancer :

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs
```

Le gate lit les étapes dans le profil `.claude/forge.json` (fallback : auto-détection).

- PASS -> Phase 2.5.
- FAIL -> dispatcher un seul `developer` en fix-up avec la sortie verbatim. Re-gate.
- Maximum 3 tentatives sur la même erreur. Ensuite escalade.

Les fix-ups sont séquentiels. Ne jamais les paralléliser.

## Phase 2.5 - Simplify

Invoquer `forge:simplify` avant reviews si :

- 3+ commits de fix-up ;
- même fichier touché dans 4+ commits ;
- une lane a requis 3 retries ;
- duplication évidente entre lanes intégrées.

Appliquer uniquement les findings convergents ou critiques. Re-lancer le gate après simplify.

## Phase 3 - Reviews parallèles

Invoquer `forge:requesting-code-review`, puis dispatcher en un seul batch :

- `code-reviewer`
- `spec-reviewer` si spec/plan existe
- `security-reviewer` si auth, API, paiement, données user, rate limiting ou crypto sont touchés

Traitement :

- BLOCKER : fix immédiat par `developer`, gate, re-review.
- MAJOR : fix ou justification écrite dans le journal.
- MINOR/NIT : backlog ou note.

Un même BLOCKER qui revient deux fois après fix = escalade.

## Phase 3.5 - QA UI (optionnelle)

Si le profil `.claude/forge.json` a un bloc `qa` (projet web), dispatcher l'agent `qa-web` sur les parcours touchés par la slice : vérification en vrai navigateur, erreurs console/réseau, screenshots pour contrôler alignements et rendu visuel, verdict GO/NO-GO. À défaut, si le projet a un autre outil de QA (suite e2e, checklist manuelle documentée), le lancer ; sinon sauter cette phase et noter `QA: skipped (no qa profile / no QA tooling)` dans le journal.

Si une QA existe :

- `auto` par défaut en autonome : dispatcher `qa-web` (ou l'outil de QA du projet).
- `guided` : l'orchestrateur pilote le navigateur et demande verdicts scénario par scénario.
- `manual` : l'utilisateur teste une checklist, puis l'orchestrateur formalise le rapport.

NO-GO -> `developer` fix-up, gate, re-QA. En autonome : max 3 itérations.

## Phase 3.75 - Doc keeper

Avant de marquer la slice terminée, dispatcher `doc-keeper` avec :

- `slug`, `spec-path`, `plan-path`, racine du projet ;
- le résumé de slice, les commits/diffs clefs, les rapports review/QA/gate ;
- les gotchas découverts et toute subtilité qui évite une régression future.

Mission attendue :

1. Mettre à jour la documentation du projet (CLAUDE.md, `docs/`) si la slice change la logique, les workflows, les contrats API, les env vars, les opérations ou une zone que la doc décrit déjà.
2. Mettre à jour la roadmap/plan/journal seulement sur les faits validés.
3. Si aucun changement de doc n'est nécessaire, retourner explicitement `Docs unchanged` avec la justification.

Le `doc-keeper` ne touche pas au code source. Toute incertitude factuelle se vérifie dans le code/tests avant édition de la doc.

## Phase 4 - Clôture

1. Gate frais si un fix/review/QA/simplify a modifié le code.
2. `doc-keeper` terminé : doc mise à jour, ou justification `Docs unchanged`.
3. Roadmap `IN_PROGRESS -> DONE`.
4. Journal final : commits, lanes, gate, reviews, QA, docs, escalades, assumptions.
5. Rapport final : ce qui est livré, preuves, docs mises à jour, risques restants, next step.
6. Si dernière slice du plan : invoquer `forge:finishing-a-development-branch`.

## Multiple slices parallèles

Quand un lot de slices indépendantes est détecté :

1. Créer une branche/workspace par slice.
2. Exécuter ce playbook dans chaque slice workspace.
3. Intégrer vers une branche d'intégration une slice à la fois.
4. Lancer le gate global après chaque intégration, puis après le lot complet.
5. En cas de conflit entre slices, stopper l'intégration parallèle et repasser en séquentiel.

## Escalade

Escalader, même en autonome, si :

- gate échoue 3 fois sur la même erreur ;
- reviewer renvoie le même BLOCKER deux fois ;
- QA NO-GO atteint 3 itérations ;
- exigence nouvelle ou ambiguïté produit apparaît ;
- plan faux ou contradictoire avec le code ;
- conflit de fichiers entre lanes/slices ;
- isolation absente pour écriture concurrente ;
- action destructive, force-push, merge vers la branche principale, secret ou données prod en jeu.

Avant escalade : taguer `slice-failed/<slug>-<YYYYMMDD-HHmm>` si pertinent et mettre le journal à jour.

## Jamais

- Sauter le brainstorming initial sans raison explicite.
- Dispatcher deux agents d'implémentation sur le même workspace/index.
- Laisser deux lanes toucher le même fichier ou contrat partagé.
- Faire démarrer `developer` avant le RED de sa lane.
- Modifier les tests du `test-writer` pour les faire passer.
- Paralléliser un fix-up.
- Intégrer un travail parallèle sans review du diff agrégé.
- Marquer DONE sans gate PASS frais.
- Merger la branche de travail vers la branche principale sans demande explicite de l'utilisateur.

## Rapport autonome

```text
Slice <slug> complétée en mode autonome.
- Parallelism : <disabled|prefer-safe|prefer> (<N lanes>, <N workspaces>)
- Plan        : <path>
- Commits     : <first-sha>..<last-sha>
- Gate        : PASS | FAIL escalade
- Reviews     : code/spec/security <verdict>
- QA          : GO | GO-WITH-CONCERNS | skipped | escalade
- Docs        : updated <paths> | Docs unchanged <raison>
- Journal     : <path>
- Escalades   : <liste ou aucune>
```
