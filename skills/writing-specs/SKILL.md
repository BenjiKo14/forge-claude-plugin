---
name: writing-specs
description: À utiliser quand tu écris ou relis une spec technique, ou comme référence pour l'agent architect. Définit la structure obligatoire, le ton et la barre de qualité d'une spec.
---

# Writing Specs — convention forge

Une spec décrit le **quoi** et le **pourquoi**. Le **comment** détaillé appartient au plan d'implémentation (`forge:writing-plans`), pas à la spec.

**Emplacement :** `docs/pipeline/specs/<sujet>.md` (le `pipelineDir` du profil, défaut `docs/pipeline`), committée.

## Structure obligatoire

Toute spec contient ces sections, dans cet ordre :

1. **Goal** — 1-2 phrases, l'objectif métier ou technique.
2. **Scope** — bullets de ce qui est inclus.
3. **Non-goals** — bullets de ce qui est explicitement exclu.
4. **Architecture** — choix techniques principaux, **justifiés** (ex. : pourquoi un event temps réel plutôt qu'un poll DB ; pourquoi une route API plutôt qu'un traitement côté client).
5. **Components** — découpage en composants / routes / modules / agents, avec leurs chemins (ex. : un composant UI, une route API, un module de service backend).
6. **Data flow** — séquences clés (texte ou diagramme ASCII). Expliciter qui produit/consomme quoi, et quel composant est responsable de quel effet de bord.
7. **Error handling** — cas d'erreur attendus et leur traitement (rate limit, dépendance externe KO → fallback, webhook rejoué…).
8. **Testing** — stratégie selon la politique pragmatique : quoi en TDD (logique, API, lib, hooks, webhooks), quoi en vérification visuelle, quoi en QA UI si le projet en a une.
9. **Open questions** — ce qui reste à trancher.

Une section vide se justifie : écris `N/A — raison` plutôt que de la supprimer.

## Exigences testables, pas de placeholders

- Chaque exigence doit être **vérifiable** : « l'invité ne consomme pas de crédit » → testable ; « l'UX doit être fluide » → pas une exigence.
- Aucun « TBD », « TODO », « à définir plus tard ». Une inconnue assumée va dans **Open questions** avec un propriétaire ; tout le reste est tranché.
- Les exigences chiffrées sont chiffrées : « 3 req / 10 min par email », pas « un rate limit raisonnable ».

## Ton

- **Factuel.** Pas de marketing (« solution révolutionnaire », « best-in-class »).
- **Présent ou impératif.** Pas de conditionnel (« on pourrait », « il serait bien de »).
- **Court > long.** Une bonne spec tient sur 1-2 pages. Au-delà, c'est probablement deux specs déguisées.

## Barre de qualité

Une spec passe la review si :

- Chaque choix non trivial a un **pourquoi** explicite.
- Les **trade-offs** sont mentionnés (pourquoi cette option plutôt qu'une autre raisonnable).
- Les **Non-goals** sont remplis (vide = red flag).
- Les **Open questions** sont assumées (mieux que de les cacher).
- Un lecteur sans contexte comprend le **Goal** en 30 secondes.

## Anti-patterns

- Spec qui décrit le *comment* avant le *pourquoi*.
- Pas de section Non-goals (toujours en avoir une, même 1-2 items).
- Pseudo-code détaillé ou signatures de fonctions (ça appartient au plan).
- Décisions implicites (« on utilisera X » sans justifier).
- Plusieurs features sans rapport dans une seule spec.
- Ignorer les invariants du projet — ils vivent dans ses conventions (CLAUDE.md + profil `.claude/forge.json`) ; une spec qui les contredit est fausse.

## Template minimal

```markdown
# <Titre de la feature>

## Goal
<1-2 phrases>

## Scope
- ...

## Non-goals
- ...

## Architecture
<choix principaux + pourquoi>

## Components
- **<nom>** (`<chemin>`): <rôle>
- ...

## Data flow
<séquence ou diagramme — inclure les effets de bord sensibles si concernés>

## Error handling
- <cas>: <traitement>

## Testing
- TDD (commandes de test du profil): ...
- Vérification visuelle / QA UI: ...
- Pas de test (justifier selon la politique): ...

## Open questions
- ...
```

## Lien avec les autres skills

- Avant d'écrire la spec → `forge:brainstorming` pour cadrer le besoin.
- Après écriture → `forge:writing-plans` pour décomposer en tâches TDD.
- L'agent `architect` suit cette convention quand il produit une spec.
- Pour toute affirmation « terminé » ultérieure → `forge:verification-before-completion`.
