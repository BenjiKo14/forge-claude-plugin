---
name: requesting-code-review
description: À utiliser en fin de tâche ou de slice, après une feature majeure, ou avant un merge — pour dispatcher les reviewers (code-reviewer, spec-reviewer, security-reviewer) en parallèle et traiter leurs findings BLOCKER/MAJOR/MINOR.
---

# Requesting Code Review

Dispatch des reviewers spécialisés pour attraper les problèmes avant qu'ils ne cascadent. Le reviewer reçoit un contexte précis et fabriqué — jamais l'historique de ta session. Il évalue le produit du travail, pas ton cheminement, et ton contexte reste disponible pour la suite.

**Principe :** review tôt, review souvent.

**Composition avec les plugins officiels :** forge se compose avec les plugins officiels Anthropic (code-review, security-guidance) sans les dupliquer. Si l'un d'eux est installé, l'utiliser pour ce qu'il fait déjà (revue de PR GitHub, guidance sécurité générique). Les reviewers forge apportent ce que les plugins génériques n'ont pas : le contexte méthodologique — la spec, le plan, les conventions du projet (CLAUDE.md + profil `.claude/forge.json`).

## Quand demander une review

**Obligatoire :**
- Fin de chaque slice (`forge:running-a-slice` Phase 3)
- Après une feature majeure
- Avant tout merge vers la branche de travail (`workBranch` du profil, défaut `dev`)

**Optionnel mais utile :**
- Quand tu es bloqué (regard neuf)
- Avant un gros refactor (baseline)
- Après un bugfix complexe

## Quels reviewers dispatcher

| Reviewer | Toujours ? | Déclencheur |
|---|---|---|
| `code-reviewer` | **Oui, toujours** | Qualité, conventions du CLAUDE.md du projet, anti-patterns |
| `spec-reviewer` | Si une spec existe | Conformité implémentation ↔ la spec du chantier |
| `security-reviewer` | Si surface sensible | Auth, routes API, paiements, données utilisateur, rate limiting, secrets, exposition de champs sensibles (hash de mot de passe, tokens, URLs internes...) |

## Comment dispatcher

**1. Récupérer les SHAs :**

```bash
BASE_SHA=$(git merge-base <workBranch> HEAD)   # ou le sha de début de slice
HEAD_SHA=$(git rev-parse HEAD)
```

**2. Dispatcher EN PARALLÈLE — un seul message, plusieurs appels Agent :**

```
Agent({ subagent_type: "code-reviewer", prompt: "<contexte>" })
Agent({ subagent_type: "spec-reviewer", prompt: "<contexte + spec-path>" })
Agent({ subagent_type: "security-reviewer", prompt: "<contexte>" })
```

Les trois sont en lecture seule sur le même diff : la parallélisation est gratuite et fait gagner du temps.

**Contexte à fournir à chaque reviewer :**

- `WHAT_WAS_IMPLEMENTED` — ce qui vient d'être construit
- `PLAN_OR_REQUIREMENTS` — chemin du plan/de la spec (ce que ça doit faire)
- `BASE_SHA` / `HEAD_SHA` — le range à reviewer
- `DESCRIPTION` — résumé bref

## Format des findings attendu

Chaque reviewer rend ses findings sous cette forme :

```
[BLOCKER|MAJOR|MINOR] <file>:<line> — <description du problème>
  Fix suggéré : <1-3 lignes concrètes>
```

- **BLOCKER** — bug, faille de sécurité, violation d'un invariant du projet (documenté au CLAUDE.md ou dans les rules : donnée sensible exposée, écriture sans verrou, contrat cassé...). Le travail ne peut pas être livré en l'état.
- **MAJOR** — problème réel mais non bloquant : gestion d'erreur lacunaire, test manquant sur du périmètre TDD obligatoire, convention violée avec impact.
- **MINOR** — style, nommage, opportunité d'amélioration sans impact.

Exiger le `file:line` pour chaque finding — un finding sans localisation n'est pas actionnable.

## Traitement des findings

| Sévérité | Traitement |
|---|---|
| **BLOCKER** | **Fix immédiat.** Dispatch `developer` avec les findings, re-gate (`node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs`), re-review. On ne livre pas avec un BLOCKER ouvert. |
| **MAJOR** | **Fix ou justification écrite** dans le journal du chantier (`<pipelineDir>/journal/<slug>.md`, défaut `docs/pipeline/journal/`). Une justification doit être technique, pas « pas le temps ». |
| **MINOR** | **Backlog.** Noté dans le journal, pas de fix dans la slice en cours. |

**Boucle :** après les fixes BLOCKER, re-dispatch les reviewers concernés avec le nouveau HEAD_SHA. Si un reviewer renvoie le **même finding une deuxième fois** après un fix → escalade à l'utilisateur (contradiction entre spec, implémentation et interprétation du reviewer). Ne pas boucler une troisième fois.

## Si le reviewer a tort

Ne pas appliquer aveuglément, ne pas acquiescer performativement :

- Pousse en retour avec un raisonnement technique.
- Montre le code/test qui prouve que ça marche.
- En cas de doute persistant, demande à l'utilisateur de trancher.

Le protocole complet côté réception → `forge:receiving-code-review`.

## Red flags

**Jamais :**
- Skipper la review parce que « c'est simple ».
- Ignorer un BLOCKER.
- Avancer avec des MAJOR ni fixés ni justifiés.
- Donner au reviewer l'historique de session au lieu d'un contexte fabriqué.
- Reviewer son propre code à la place du dispatch (l'auteur ne se review pas).
- Redévelopper ce qu'un plugin officiel installé fait déjà.

## Liens

- Orchestration en slice → `forge:running-a-slice` (Phase 3).
- Recevoir et trier les findings → `forge:receiving-code-review`.
- Avant d'affirmer que les fixes passent → `forge:verification-before-completion`.
- Avant le merge final → `forge:finishing-a-development-branch`.
