---
description: "Investiguer un bug via l'agent debugger — root cause, fix minimal, test de régression"
argument-hint: "<description du bug>"
---

L'utilisateur signale un bug. Args : {{args}}.

## Étape 1 — Construire le payload

- `BUG_DESCRIPTION` = le contenu de `{{args}}`. Si vide → demander une description avant de continuer (symptôme observé vs comportement attendu, où, depuis quand).
- `REPRO_STEPS` = si `{{args}}` contient des étapes de reproduction explicites, les extraire. **S'il n'y en a pas, ne PAS les demander à l'utilisateur** : l'agent debugger les dérive lui-même de la description et du code.
- Contexte additionnel utile : branche courante, derniers commits (`git log -5 --oneline`), fichiers suspects si la conversation en a déjà identifié.

## Étape 2 — Dispatcher l'agent debugger

`Agent` avec `subagent_type: "debugger"` et un prompt contenant :

- `BUG_DESCRIPTION` : <texte>
- `REPRO_STEPS` : <étapes fournies, ou « non fournies — dérive-les toi-même de la description et du code avant d'investiguer »>
- Contexte : branche, commits récents, pistes éventuelles, CLAUDE.md du projet.
- Consignes : appliquer `forge:systematic-debugging` (comprendre la root cause AVANT de proposer un fix — jamais de fix au symptôme) ; livrer un rapport avec **root cause**, **fix minimal proposé/appliqué**, et **test de régression** (obligatoire si le bug touche de la logique métier, une route API, une lib, un hook, un webhook ou de l'auth — cf. rule testing du plugin).

## Étape 3 — Présenter le rapport

Restituer à l'utilisateur, dans cet ordre :

1. **Root cause** — la cause réelle, pas le symptôme (avec fichier:ligne).
2. **Fix** — ce qui a été changé (ou proposé), et pourquoi c'est la correction minimale.
3. **Test de régression** — le test ajouté (ou la raison pour laquelle aucun test n'est requis, ex. bug purement visuel).

Si un fix a été appliqué, proposer `/forge:check` pour valider le gate complet, puis un commit `<prefix>fix(<scope>): …` — où `<prefix>` est le `commitPrefix` du profil `.claude/forge.json` (vide par défaut).
