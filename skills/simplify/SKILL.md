---
name: simplify
description: À utiliser après une implémentation (fin de slice ou de feature, avant les reviews), quand le code fonctionne et que les tests sont verts. Passe de simplification — réutilisation de l'existant, suppression de code mort, YAGNI, altitude des abstractions — SANS changer le comportement.
---

# Simplify — passe de simplification post-implémentation

Le premier jet qui marche n'est pas le code qu'on livre. Cette passe nettoie le code récemment écrit pour qu'il soit aussi simple que possible — **sans changer le comportement**.

## Précondition absolue

```
Tests verts AVANT la passe. Tests verts APRÈS la passe. Comportement identique.
```

Lance la commande de test du projet (profil `.claude/forge.json` → `gate.steps`, étape `test`) avant de commencer. Si rouge, ce n'est pas le moment de simplifier — corrige d'abord (`forge:systematic-debugging`).

## Quand l'utiliser

- Fin de slice, avant les reviews (`forge:requesting-code-review`) — les reviewers voient du code propre, moins de findings à relitiger.
- Après une série de fix-ups qui ont accumulé de la dette (3+ commits correctifs, même fichier touché 4+ fois).
- Après un debug qui a laissé des traces (logs, guards spéculatifs).

**Skip quand :**
- Changement minuscule (1-2 fichiers, < 30 lignes) — le coût dépasse le gain.
- Slice de pur refactor — c'était déjà l'objectif.
- Surface d'abstraction encore instable — extraire des utilities trop tôt produit des abstractions qui ne survivront pas à la prochaine itération.

## Phase 1 — Identifier le périmètre

Le périmètre = le code récemment modifié, pas tout le repo.

```bash
git diff <workBranch>...HEAD --stat      # ou HEAD~N..HEAD selon le chantier
git diff <workBranch>...HEAD             # le diff complet à auditer
```

(`workBranch` = la branche de travail du profil, défaut `dev`.)

## Phase 2 — Les quatre axes

### Axe 1 : Réutilisation de l'existant (grep d'analogues)

Avant de garder une fonction/un helper nouvellement écrit, cherche si un équivalent existe déjà :

```bash
# Exemples
grep -ri "formatDuration\|formatMinutes" src/
grep -ri "escapeHtml" src/lib             # existe peut-être déjà dans un helper
grep -ri "<nom-du-pattern>" src/lib/utils
```

- Toute fonction nouvelle qui duplique de l'existant → remplacer par l'existant, citer file:line des deux.
- Logique inline qui pourrait utiliser un utility existant (validation, mapping, helpers d'accès aux données) → utiliser l'utility.
- Drift par rapport aux conventions établies du projet (pattern de route, structure de query, mock de test — voir le CLAUDE.md du projet) → réaligner.

### Axe 2 : Code mort

- Imports inutilisés, variables jamais lues, branches inatteignables.
- Logs de debug oubliés, sorties console temporaires.
- Props/paramètres que plus personne ne passe.
- Ressources ajoutées puis abandonnées (clés de traduction, fixtures, assets).
- Code commenté « au cas où » → supprimer (git s'en souvient).

### Axe 3 : YAGNI

- Paramètres d'options que personne n'utilise (`options?: {...}` avec un seul appelant qui ne passe rien).
- Généralisations spéculatives (« ça pourrait servir plus tard »).
- Configuration pour des cas qui n'existent pas.
- Abstractions à un seul consommateur qui n'apportent rien.

### Axe 4 : Altitude des abstractions

- **Trop bas** : duplication copy-paste à 2-3 endroits avec variation légère → factoriser SI le pattern est stable. (Règle : extraire APRÈS la propagation du pattern, pas avant.)
- **Trop haut** : abstraction qui fuit ses détails internes, indirection à une seule implémentation, callback qui devrait être un appel direct.
- Conditionnels imbriqués 3+ niveaux → early returns ou lookup table.
- Commentaires qui expliquent le QUOI (les bons noms suffisent) → garder seulement le POURQUOI.
- Code « stringly-typed » là où des constantes/types existent déjà dans le projet.

## Option : reviews parallèles pour les gros chantiers

Pour une grosse slice (10+ fichiers), dispatch en **un seul message** 2-3 agents en parallèle, chacun avec un axe (réutilisation / qualité / efficacité) et le diff en entrée. Applique en priorité les findings **convergents** (relevés par 2+ agents) ; skip les findings LOW d'un seul agent.

## Phase 3 — Appliquer et vérifier

1. Applique les simplifications par petits lots cohérents.
2. **Re-lance les tests après chaque lot** (commande de test du profil, chaque zone touchée). Un test qui casse = le comportement a changé → revert du lot ou correction immédiate.
3. Si un test assertait la structure pré-refactor (et non le comportement), mets-le à jour dans le même commit — mais méfiance : c'est souvent le signe d'un test d'implémentation (interdit par `forge:test-driven-development`).
4. Lance le gate complet : `node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs`. FAIL persistant après 2 tentatives → `git revert` du commit simplify et continuer sans (le pipeline ne doit pas s'enliser dans du cosmétique).

## Commit

Un seul commit en fin de passe (préfixe = `commitPrefix` du profil, aucun par défaut) :

```
refactor(<scope>): simplify <zone> post-implémentation

Comportement inchangé. Tests verts avant/après.

- <un bullet par simplification appliquée>
```

## Non-négociables

- **Le comportement NE CHANGE PAS.** Si une trouvaille exige de changer l'UX ou une API, c'est hors scope — note-la pour l'utilisateur.
- **Les tests restent verts** après la passe (preuve fraîche — `forge:verification-before-completion`).
- **Aucune nouvelle dépendance** introduite par la passe.
- **Pas de débat avec soi-même** : si une simplification est discutable, skip. Le coût du débat dépasse le coût du smell.
