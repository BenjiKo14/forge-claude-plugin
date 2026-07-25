---
description: "Afficher l'etat du projet - git, profil forge, roadmap active, journal, gotchas, dernier gate"
---

L'utilisateur veut un etat des lieux compact du projet. Pas d'arguments.

## Etape 1 - Collecter les donnees

Collecte tout en parallele quand possible :

1. **Profil** : lire `.claude/forge.json` (nom du projet, branches, etapes de gate, `memoryDir`). Absent → noter `profil absent - proposer /forge:init`.
2. **Git** : `git branch --show-current`, `git status --short`, `git log -1 --oneline`, `git worktree list`.
3. **Roadmap active** : lire `docs/ROADMAP.md` s'il existe, sinon le plan le plus recent de `docs/pipeline/plans/` (le `pipelineDir` du profil, defaut `docs/pipeline`). Identifier la section `##` active qui contient une table avec colonne `Status` ou `Statut` et au moins une ligne `IN_PROGRESS`; sinon la premiere section avec `PLANNED`; sinon la premiere table roadmap. Compter `DONE`, `IN_PROGRESS`, `PLANNED`. Extraire si possible `Slug`, `#`, `Feature`, `Slice`, `Plan`.
4. **Parallelisme** : lister les slices `IN_PROGRESS`. Pour chacune, indiquer si elle semble isolee (`branch/worktree` distinct) ou suspecte (plusieurs slices sur le meme workspace).
5. **Journal** : lire `<memoryDir>/JOURNAL.md` (defaut `docs/memory/`), prendre les 3 premiers titres `## YYYY-MM-DD - ...`.
6. **Gotchas** : lire `<memoryDir>/GOTCHAS.md`, compter les pieges actifs et citer les 3 plus recents.
7. **Dernier gate** : si un resultat de `/forge:check` existe dans la session courante ou un artefact recent, le resumer. Sinon afficher `inconnu - lancer /forge:check`.

Si aucune roadmap n'est trouvee ou exploitable, noter `roadmap introuvable` et proposer de lancer un cadrage puis `forge:writing-plans`.

## Etape 2 - Afficher le rapport

Format compact :

```markdown
## <Projet> - Status

| | |
|---|---|
| Profil | `.claude/forge.json` <present/absent> - gate : <etapes ou auto-detection> |
| Branche | `<branche>` (<N> fichiers modifies) - dernier commit `<sha> <sujet>` |
| Worktrees | <liste courte ou `aucun worktree secondaire`> |
| Roadmap active | <changement actif> - <X> DONE <Y> IN_PROGRESS <Z> PLANNED |
| Slices actives | <liste des slugs IN_PROGRESS + isolation> |
| Dernier gate | <PASS / FAIL / inconnu> |
| Gotchas actifs | <N> |

**Journal recent :**
- YYYY-MM-DD - <titre>

**Gotchas recents :**
- <piege> - <comment l'eviter>
```

## Etape 3 - Suggestion d'action

Termine par UNE suggestion contextuelle :

- `/forge:init` si le profil est absent.
- `/forge:slice --auto --parallel` si une ou plusieurs slices `PLANNED` semblent independantes.
- `/forge:check` si le gate est inconnu.
- `forge:dispatching-parallel-agents` si plusieurs problemes independants sont visibles.
- `/forge:journal` si le travail courant n'est pas journalise.

Ne modifie aucun fichier.
