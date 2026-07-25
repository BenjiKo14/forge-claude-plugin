---
description: "Scaffolder interactif pour créer un nouveau skill du plugin forge"
argument-hint: "<nom-du-skill>"
---

L'utilisateur veut créer un nouveau skill dans le plugin forge. Args : {{args}}.

Invoquer d'abord le skill `forge:creating-skills` (vérification de doublons, nommage, barre de qualité), puis suivre ces étapes.

## Étape 1 — Parser et vérifier le nom

- Le seul arg attendu est le nom candidat du skill. Si vide → demander un nom avant de continuer.
- Le nom doit être en **kebab-case**, de préférence verbal (gérondif : `writing-…`, `running-…`, `checking-…`) pour les méthodologies, ou descriptif (`commit-conventions`, `project-memory`) pour les références.
- **Vérification de doublon (obligatoire)** : lister `${CLAUDE_PLUGIN_ROOT}/skills/` :
  - Nom identique → STOP. Annoncer que le nom est pris, demander un autre nom, recommencer.
  - Skill existant très proche en intention (ex. candidat `debugging-guide` vs `systematic-debugging` existant) → avertir et proposer : (a) étendre le skill existant plutôt qu'en créer un nouveau, (b) renommer, (c) continuer quand même.

## Étape 2 — Questions de cadrage (UNE à la fois)

1. **Déclencheur** — « Quand Claude doit-il charger ce skill ? Donne la phrase de déclenchement (le futur "Use when…"). » Exiger un déclencheur concret (situation, symptôme, type de tâche) — pas « quand c'est utile ».
2. **Rigide ou flexible** — « Process rigide (étapes numérotées à suivre strictement, checklists — ex. TDD, running-a-slice) ou flexible (principes et heuristiques — ex. simplify) ? »
3. **Contenu** — « Quel savoir / process le skill encapsule-t-il ? Les 3-5 points essentiels. »

## Étape 3 — Rédiger la description et confirmer

Proposer une description frontmatter sur le modèle :

`Use when <déclencheur>. <Ce que fait le skill en une phrase>. <Quand ne PAS l'utiliser, si pertinent>.`

La montrer à l'utilisateur et attendre confirmation / corrections avant d'écrire.

## Étape 4 — Scaffolder le fichier

Créer `${CLAUDE_PLUGIN_ROOT}/skills/<nom>/SKILL.md` :

```markdown
---
name: <nom>
description: <description validée à l'Étape 3>
---

<!-- TODO : compléter le corps avant commit -->

# <Titre du skill>

## Overview
<!-- Ce que fait le skill, en 2-3 phrases -->

## Quand l'utiliser / quand NE PAS l'utiliser

## <Process (rigide : étapes numérotées + checklists) | Principes (flexible : heuristiques)>

## Anti-patterns
<!-- Erreurs concrètes que ce skill prévient -->
```

Adapter le squelette au type choisi (rigide → section « Process » avec étapes ; flexible → section « Principes »). Ne mettre QUE le squelette + exemples d'une ligne — l'utilisateur (ou la suite de la session) remplit le corps. Confirmer le chemin écrit.

## Étape 5 — Checklist post-scaffold

Rappeler les étapes restantes (skill `forge:maintaining-the-plugin`) :

```
[ ] Remplir le corps du SKILL.md
[ ] Mettre à jour la description de .claude-plugin/plugin.json (compteur + nom du skill)
[ ] Mettre à jour le README du plugin
[ ] Lancer /forge:lint
[ ] Redémarrer la session Claude Code et vérifier que le skill apparaît
[ ] Tester 2 phrases déclenchantes + 1 non déclenchante
[ ] Commit feat(plugin): add skill <nom>
```

## Anti-patterns d'orchestration

- Ne pas sauter la vérification de doublon, même si l'utilisateur affirme que le nom est unique.
- Ne pas décider rigide/flexible à la place de l'utilisateur — toujours poser la question.
- Ne pas écrire un corps complet — squelette seulement.
- Ne pas annoncer le succès sans avoir confirmé que le fichier est bien écrit.
