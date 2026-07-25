---
description: "Auto-vérification du plugin forge — frontmatter, références croisées, hooks, plugin.json"
disable-model-invocation: true
---

L'utilisateur veut vérifier la cohérence interne du plugin. Pas d'arguments.

## Étape 1 — Exécuter le script de lint

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-plugin.mjs"
```

Le script émet un JSON (erreurs + warnings) couvrant :

- **Frontmatter** : `description` manquante dans les commands, `name`/`description` manquants dans les `skills/*/SKILL.md`, frontmatter invalide dans les agents.
- **Références croisées** : agents (`subagent_type`), skills (`forge:<nom>`) et commandes (`/forge:<nom>`) référencés dans les fichiers du plugin mais absents sur disque.
- **Hooks** : entrées de `hooks/hooks.json` pointant vers des scripts absents.
- **plugin.json / marketplace.json** : versions et descriptions désynchronisées.
- **Templates** : templates requis manquants (spec, plan, journal, memory-entry, forge.json).

## Étape 2 — Rapporter

- **Erreurs** (exit code non nul) : les lister clairement, groupées par catégorie, avec le fichier concerné, puis proposer les corrections une par une (ne corriger qu'avec l'accord de l'utilisateur).
- **Warnings seulement** : les remonter sans les traiter comme un échec.
- **Tout vert** : verdict « Plugin OK » en une ligne, ne rien inventer à corriger.

## Sur erreur du script

Si `lint-plugin.mjs` plante ou émet un JSON invalide, rapporter l'erreur brute et STOP — ne pas tenter le lint à la main en remplacement (signaler que le script lui-même doit être corrigé d'abord).
