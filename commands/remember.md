---
description: "Mémoriser une décision (DECISIONS.md) ou un piège (GOTCHAS.md) dans la mémoire projet"
argument-hint: "<texte à mémoriser>"
---

L'utilisateur veut mémoriser quelque chose. Args : {{args}}.

Si `{{args}}` est vide → demander quoi mémoriser avant de continuer.

Emplacement de la mémoire : `memoryDir` du profil `.claude/forge.json` (défaut `docs/memory/` — convention docs/), relatif à la racine du **projet consommateur**, pas du plugin.

## Étape 1 — Classer le contenu

Analyser `{{args}}` (en s'aidant du contexte de la conversation) :

- **Décision architecturale ou technique** — un choix entre alternatives, une convention adoptée, une URL/config de référence, un arbitrage (« on utilise X plutôt que Y parce que… ») → `<memoryDir>/DECISIONS.md`.
- **Piège / leçon apprise** — un comportement surprenant, un bug récurrent, une erreur à ne pas refaire (« attention, X casse quand Y ») → `<memoryDir>/GOTCHAS.md`.
- **Ambigu** → demander : « Décision (le pourquoi d'un choix) ou gotcha (un piège à éviter) ? ». Ne pas deviner.

## Étape 2 — Rédiger et écrire

**DECISIONS.md** — appendre une entrée au format du template `${CLAUDE_PLUGIN_ROOT}/templates/memory-entry.md` :

```markdown
## <Titre de la décision>
**Date :** YYYY-MM-DD
**Contexte :** …
**Décision :** …
**Pourquoi :** …
**Alternatives écartées :**
- <alternative> — <pourquoi écartée>
```

Remplir depuis `{{args}}` et le contexte de session. Rester concis (une entrée = quelques lignes, pas une page). Si une alternative n'a pas été discutée, écrire `_Aucune discutée._`

**GOTCHAS.md** — appendre UNE ligne au format strict :

```markdown
- <piège> — <comment l'éviter>
```

## Étape 3 — Fichiers absents

- Si le `memoryDir` ou le fichier cible n'existe pas → le créer (avec un titre `# Decisions — <projet>` ou `# Gotchas — <projet>` en tête, `<projet>` = champ `project` du profil, sinon le nom du repo).
- Vérifier `.gitignore` : si le `memoryDir` est ignoré, **signaler** à l'utilisateur que la mémoire ne sera ni versionnée ni partagée. Ne pas modifier `.gitignore` sans son accord.

## Étape 4 — Confirmer

Montrer l'entrée écrite et le fichier cible. Une seule entrée par invocation — si `{{args}}` contient plusieurs choses à mémoriser, traiter chacune séparément (et le dire).
