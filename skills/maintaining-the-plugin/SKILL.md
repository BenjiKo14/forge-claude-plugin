---
name: maintaining-the-plugin
description: MUST use avant d'éditer le manifest, les agents, skills, hooks, commands ou scripts du plugin forge lui-même. Propage compteurs et listes de façon cohérente entre plugin.json, README.md et CHANGELOG.md, lance node scripts/lint-plugin.mjs, bump la version, commit chore(plugin). Skip ONLY pour une typo de prose dans un seul artefact qui ne change ni compteur, ni liste, ni nom.
---

# Maintaining the Plugin

Le plugin forge se décrit lui-même à **trois endroits à la fois**. Ajouter un skill et en oublier deux, et le manifest ment. Ce skill est la checklist qui garde chaque auto-description cohérente quand on touche au plugin, et la discipline pour committer proprement.

Il gouverne les éditions du *plugin forge lui-même* (la racine du repo du plugin, celle qui contient `.claude-plugin/plugin.json`) — pas le code des projets qui l'utilisent. Le hook `hooks/remind-plugin-maintenance` rappelle ce skill à chaque Edit/Write sur un artefact du plugin — boucle fermée : le rappel pointe ici, et ce skill décrit quoi faire.

## Déclencheurs

- Ajouter, supprimer ou renommer un **agent** (`agents/*.md`), un **skill** (`skills/*/SKILL.md`), une **commande** (`commands/*.md`), un **hook** (`hooks/*`), un **script** (`scripts/*.mjs`) ou un **template**
- Éditer le manifest `.claude-plugin/plugin.json`
- Tout changement qui modifie *ce que le plugin contient* ou *comment il se décrit*

## Quand NE PAS activer

- Typo / reformulation dans le corps d'un seul artefact, qui ne change aucun compteur, aucune liste, aucun nom
- Édition de fichiers d'un projet consommateur (son code, son CLAUDE.md, son `.claude/forge.json`) — ce skill concerne *ce* plugin
- Exploration en lecture seule du plugin

## La carte de cohérence

L'inventaire du plugin est dupliqué dans ces fichiers. Quand un artefact est **ajouté, supprimé ou renommé**, chaque ligne qui mentionne sa catégorie doit être mise à jour dans le même changement :

| Fait | Où il vit (tout doit concorder) |
|---|---|
| Compteur + liste des skills | `.claude-plugin/plugin.json` `description` (= inventaire complet) · `README.md` (titre « Skills (N) » + tables) |
| Compteur + liste des agents | `plugin.json` `description` · `README.md` (« Agents (N) » + table) |
| Compteur + liste des commandes | `plugin.json` `description` · `README.md` (« Commandes (N) » + table) |
| Rules / hooks / scripts / templates | `plugin.json` `description` · `README.md` (sections dédiées) |
| Comportement du gate (`gate.mjs`) | en-tête de `gate.mjs` · `plugin.json` `description` · `README.md` (section Scripts) |
| **Version** du plugin | `plugin.json` `version` · `README.md` titre « Inventaire (vX.Y.Z) » · `CHANGELOG.md` entrée `[X.Y.Z] — date` |
| Nouveautés de la version | `CHANGELOG.md` — vérifié contre `git log` / `git status`, pas deviné |

Règle d'or : **ne jamais mettre à jour un miroir sans grepper les autres.** `grep -rn "Skills ("` et `grep -rn "Rules ("` sur le repo du plugin avant de déclarer terminé.

## Protocole

1. **Classifier le changement.**
   - *Contenu seul* (corps d'un artefact existant, aucun ajout/suppression/renommage) → sauter la propagation, aller à l'étape 4.
   - *Changement d'inventaire* → propagation complète, étapes 2-7.
2. **Faire le changement d'artefact** (pour un nouveau skill : `/forge:new-skill`, qui suit `forge:creating-skills`).
3. **Propager dans chaque miroir** de la carte de cohérence. Recompter depuis la réalité (`ls skills/`, `ls commands/*.md`), pas de mémoire.
4. **Lancer le linter** et exiger un PASS :
   ```bash
   node ${CLAUDE_PLUGIN_ROOT}/scripts/lint-plugin.mjs
   ```
   Exit 0 = propre. Le JSON `checked` imprime les compteurs faisant autorité (agents/skills/commands) — utiliser CES nombres dans le manifest et le README. Corriger chaque erreur ; résoudre ou justifier chaque warning.
5. **Vérifier les claims du changelog contre git**, pas contre l'intuition : `git status` + `git log --oneline -5` — ce qui était déjà tracké à la dernière version livrée n'est pas « nouveau ».
6. **Décider la version** (voir Versioning).
7. **Committer proprement** (voir Discipline de commit), puis rappeler que la session Claude Code doit être **redémarrée** — skills, agents, hooks et commandes ne se rechargent pas à chaud.

## Versioning

Semver. Première question : **la version courante est-elle déjà livrée/commitée ?**

- **WIP non livré** — la version du manifest n'a pas encore de commit → **ne pas bump**. Fondre le changement dans la version en attente, garder ses listes/changelog exacts.
- **Version livrée** → bump :
  - Typo / correction de doc dans un artefact existant → **patch** (`x.y.Z`)
  - Nouvel artefact (skill, commande, hook, étape de gate…) → **minor** (`x.Y.0`)
  - Suppression ou breaking change du contrat d'un artefact → **major** (`X.0.0`)

Bump dans **tous** les miroirs de version (carte de cohérence) dans le même commit, avec une entrée CHANGELOG.

## Discipline de commit

- **Inspecter l'index d'abord** : `git status` + `git diff --cached --name-only` — un `git commit` nu embarque tout ce qui est déjà stagé.
- **Ne committer que son changement** — stager explicitement, ou committer par pathspec.
- **Message** : `chore(plugin): <description>` (per `forge:commit-conventions` — le repo du plugin n'a pas de préfixe). Exemples : `chore(plugin): add skill project-profile`, `chore(plugin): v1.2.0 — 2 skills + slice-resume + gate config-driven`.
- **Avant de déclarer terminé** : honorer `forge:verification-before-completion` — sortie réelle du lint (exit 0), vrai `git log`/`git status`.

## Anti-patterns

- **Inventaire à moitié propagé** — `plugin.json` annonce « N skills » pendant que le README dit un autre nombre. Le pire échec ici ; l'étape 3 + la règle du grep existent pour ça.
- **Bump sur du WIP non livré** — gonfler la version alors que la précédente n'a jamais été shippée. Fondre à la place.
- **Changelog deviné** — écrire « N nouveaux skills » de mémoire. Vérifier contre git (étape 5).
- **`git commit` sur un index sale** — capturer du WIP sans rapport dans son commit.
- **Sauter le lint** — compteurs faux et renvois `forge:*` cassés shippés en silence.
- **Fait projet-spécifique introduit dans le plugin** — forge reste générique ; tout fait d'un projet appartient à son CLAUDE.md/profil.
- **Oublier le redémarrage** — tester l'activation dans la même session et conclure que le nouvel artefact « ne marche pas ».

## Renvois

- Créer l'artefact qu'on ajoute → `forge:creating-skills` (skills) ou `/forge:new-skill` (scaffolder)
- Format du message de commit → `forge:commit-conventions`
- Prouver que ça passe avant de déclarer done → `forge:verification-before-completion`
- Lancer l'auto-vérification → `/forge:lint`
