---
description: "Rédiger l'entrée de journal de la session dans la mémoire projet (la plus récente en haut)"
---

L'utilisateur clôture une session de travail et veut la consigner. Pas d'arguments (le contenu vient de la session).

Emplacement : `<memoryDir>/JOURNAL.md`, où `memoryDir` vient du profil `.claude/forge.json` (défaut `docs/memory/` — convention docs/), à la racine du projet consommateur.

## Étape 1 — Rassembler la matière

Depuis la session courante (et `git log --oneline` depuis le début de la session si utile) :

- **Fait** : ce qui a été accompli — slices/tâches, commits, fichiers clés.
- **Décisions** : choix posés pendant la session (les décisions structurantes méritent AUSSI une entrée DECISIONS.md via `/forge:remember` — le proposer).
- **Problèmes** : ce qui a bloqué ou surpris (les pièges réutilisables vont aussi dans GOTCHAS.md).
- **Prochaines étapes** : ce qui reste à faire, la prochaine slice.

## Étape 2 — Rédiger l'entrée

Format du template `${CLAUDE_PLUGIN_ROOT}/templates/journal.md` :

```markdown
## YYYY-MM-DD — <titre court de la session>

**Fait :**
- …

**Décisions :**
- …

**Problèmes :**
- …

**Prochaines étapes :**
- …
```

Règles d'écriture dans `<memoryDir>/JOURNAL.md` :

- L'entrée s'insère **EN HAUT du fichier**, juste après le titre `# Journal …` (ordre antichronologique — la plus récente d'abord). Jamais en append à la fin.
- Fichier absent → le créer depuis le template (titre + première entrée). Si le `memoryDir` est gitignoré, le signaler (cf. `/forge:remember`).
- Deux sessions le même jour → deux entrées distinctes avec des titres différents.
- Concis : des faits, pas de la prose. 4 à 10 puces au total.

## Étape 3 — Montrer l'entrée et proposer la curation

1. Afficher l'entrée écrite à l'utilisateur.
2. Compter les entrées (`## ` de niveau 2) : si le journal dépasse **~15 entrées**, proposer de dispatcher l'agent **memory-curator** (`subagent_type: "memory-curator"`) pour compacter les anciennes entrées (synthèse + archivage) — ne pas le dispatcher sans accord explicite.
3. Si un plan/roadmap actif a changé pendant la session, vérifier qu'il a bien été mis à jour (sinon le rappeler).
