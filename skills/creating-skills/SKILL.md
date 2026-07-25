---
name: creating-skills
description: MUST use AVANT de créer, renommer ou déprécier un skill du plugin forge. Impose la vérification de doublons, le nommage kebab-case verbe-objet, une description-déclencheur précise avec « Skip ONLY when… », un skill = une discipline, puis le post-création (maintaining-the-plugin + /forge:lint). Skip ONLY pour une typo de frontmatter dans un skill existant.
---

# Creating Skills — convention forge

Le playbook pour créer un skill correct du premier coup. Prescriptif — suivre le template, ne pas improviser. La commande `/forge:new-skill` (scaffolder interactif) invoque ce skill : elle pose les questions de cadrage et écrit le squelette ; ce skill fournit les règles que le scaffolder applique.

## Étape 0 — Vérifier les doublons AVANT d'écrire quoi que ce soit

Deux vérifications obligatoires :

```bash
ls ${CLAUDE_PLUGIN_ROOT}/skills/
grep -ri "<mot-clé>" ${CLAUDE_PLUGIN_ROOT}/skills/*/SKILL.md
```

1. **Nom identique ou très proche** dans `skills/` → STOP. Réutiliser/étendre l'existant ou choisir un autre nom.
2. **Description qui recouvre la même intention** (le grep sur 1-2 mots-clés du domaine) → même chose : un candidat `debugging-guide` face à `systematic-debugging` existant ne doit pas naître.

Les doublons dégradent la précision de sélection de Claude — deux skills proches se cannibalisent et aucun ne s'active de façon fiable.

## Étape 1 — Nommer le skill

- **kebab-case**, minuscules, tirets entre les mots.
- **verbe-objet** de préférence — gérondif pour les méthodologies (`running-a-slice`, `writing-plans`, `executing-plans`, `creating-skills`), impératif pour les actions. Descriptif accepté pour les références pures (`commit-conventions`, `project-memory`).
- ≤ 3 mots idéalement, ≤ 5 max.
- Ne pas entrer en collision avec les builtins Claude Code : `review`, `simplify` (déjà préfixé forge ici), `debug`, `loop`, `init`, `security-review`, `schedule`, `update-config`… `/forge:lint` et le namespace `forge:` protègent en partie, mais éviter la confusion.

## Étape 2 — Écrire la description (le champ le plus critique)

La `description` du frontmatter est ce que Claude lit pour décider d'invoquer le skill. Ratée = skill mort.

### Template obligatoire

```
[OUVERTURE IMPÉRATIVE]. [QUAND — déclencheurs concrets]. [CE QUE FAIT LE SKILL, bref]. [Skip ONLY when…].
```

### Ouverture

| Ouverture | Quand |
|---|---|
| `MUST use avant <action>` / `MUST use BEFORE…` | Invocation critique (avant commit, avant d'éditer le plugin…) |
| `À utiliser quand <situation>` | Skill de référence, utile mais non bloquant |

### Déclencheurs

3-5 déclencheurs concrets (intention, pas verbatim) :
- ✓ « quand un plan écrit existe et qu'il faut l'exécuter inline »
- ✓ « dès qu'un retour de code review arrive, avant d'appliquer quoi que ce soit »
- ✗ « pour tout ce qui touche au design » (trop vague)

### Exclusion — « Skip ONLY when… »

Anti-déclencheur explicite, toujours présent, pour empêcher la sur-activation :
- `Skip ONLY pour une typo de frontmatter dans un skill existant.`
- `Skip ONLY quand aucune review n'a été reçue.`

### Longueur

≤ 300 caractères utiles. L'activation fiable chute au-delà.

## Étape 3 — Un skill = UNE discipline

Un skill encapsule **une** discipline, **un** process, **une** référence. Symptômes d'un skill qui en fait deux : la description a deux « quand » sans rapport ; le corps a deux protocoles indépendants ; on hésite sur le nom. → Découper, et faire des renvois croisés (`forge:<autre-skill>`).

Inversement, ne pas créer de skill pour :
- du savoir one-shot qui ne se reproduira pas ;
- ce qu'une rule toujours active couvre déjà (`rules/*.md`) ;
- ce qu'un builtin ou un autre skill du roster couvre déjà ;
- une info dérivable en lisant le code ;
- un fait propre à UN projet — ça va dans le CLAUDE.md du projet ou son profil `.claude/forge.json`, pas dans le plugin.

Heuristique : un skill se justifie s'il servira **3+ fois** sur **3+ mois**.

## Étape 4 — Écrire le corps

Frontmatter : `name` (= nom du dossier, vérifié par le lint) + `description`. Corps en **français** (convention du plugin), structure type :

```markdown
# <Titre>

<1-2 phrases : quoi + pourquoi>

## Déclencheurs / Quand l'utiliser
## Quand NE PAS l'utiliser
## Protocole (rigide : étapes numérotées) ou Principes (flexible : heuristiques)
## Anti-patterns
## Renvois (→ `forge:<autre-skill>`, `/forge:<commande>`)
```

- Minimum ~30 lignes de contenu réel — en dessous, Claude inventera.
- Maximum ~500 lignes — au-delà, découper.
- Les renvois `forge:<nom>` doivent pointer vers des skills existants et `/forge:<nom>` vers des commandes existantes — `lint-plugin.mjs` vérifie ces références croisées et échoue sinon.
- **Aucun fait de stack en dur** : pas de framework, de DB ni de chemin projet-spécifique. À la place : « lis le CLAUDE.md du projet et `.claude/forge.json` ». Ancrer dans le réel du plugin : citer les vrais chemins (`rules/*.md`, `templates/`, `scripts/gate.mjs`).

## Étape 5 — Post-création (obligatoire)

La création ne s'arrête pas au fichier :

1. **Invoquer `forge:maintaining-the-plugin`** — propager compteur + liste des skills dans `plugin.json` (description = inventaire), `README.md`, `CHANGELOG.md` ; décider la version.
2. **Lancer `/forge:lint`** (`node ${CLAUDE_PLUGIN_ROOT}/scripts/lint-plugin.mjs`) — exit 0 exigé.
3. **Redémarrer la session** Claude Code (pas de hot-reload), vérifier que le skill apparaît.
4. Tester 2 phrases déclenchantes + 1 non déclenchante.
5. Commit `chore(plugin): add skill <nom>`.

## Renommer / déprécier

- **Renommer : éviter.** Ça casse tous les renvois `forge:<nom>` dans les autres skills/commands/agents. Si inévitable : créer le nouveau, grepper et corriger TOUS les renvois (`grep -rn "forge:<ancien-nom>"`), puis supprimer l'ancien dans la même version — le lint attrapera les renvois orphelins.
- **Déprécier** : note de dépréciation en tête du corps (« Déprécié depuis vX.Y — utiliser `forge:<remplacement>` »), retrait planifié à la prochaine version majeure, passage par `forge:maintaining-the-plugin` pour les compteurs.

## Anti-patterns

- **Créer sans vérifier les doublons** — deux skills qui se chevauchent ne s'activent plus ni l'un ni l'autre de façon fiable.
- **Description vague** (« aide pour les tests ») — le skill devient du poids mort jamais invoqué.
- **Pas de « Skip ONLY »** — le skill s'active sur tout et pollue.
- **Skill fourre-tout** — deux disciplines dans un fichier : découper.
- **Fait projet-spécifique câblé dans le plugin** — forge est générique ; les faits d'un projet vivent dans son CLAUDE.md et son profil.
- **Sauter le post-création** — manifest qui ment, lint cassé, skill invisible faute de redémarrage.
- **Renvois inventés** — un renvoi vers un skill qui n'existe pas → le lint échoue.

## Renvois

- Scaffolder interactif → `/forge:new-skill` (applique ce skill)
- Propager l'inventaire après création → `forge:maintaining-the-plugin`
- Auto-vérification → `/forge:lint`
- Avant de déclarer le skill fonctionnel → `forge:verification-before-completion`
