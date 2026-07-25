---
name: commit-conventions
description: À utiliser avant de rédiger n'importe quel message de commit git. Définit le format préfixe configurable + conventional commits, le rythme un-commit-par-étape-TDD et les règles de branches (workBranch = travail/intégration, mainBranch = production protégée), pilotés par le profil .claude/forge.json.
---

# Commit Conventions

Tout commit automatisé (rédigé par Claude) suit **préfixe du profil + Conventional Commits + scope**.

## Préfixe

Le préfixe vient de `commitPrefix` dans `.claude/forge.json`. **Par défaut : aucun préfixe.** S'il est défini (ex. `"[CL]"`, `"[bot]"`), il ouvre chaque ligne de sujet, suivi d'un espace.

## Format

```
<commitPrefix ><type>(<scope>): <sujet>

<body — optionnel, encouragé pour le non-trivial>

Co-Authored-By: Claude <noreply@anthropic.com>
```

### Exemples

Sans préfixe (défaut) :

```
feat(billing): add QR code join flow for guest sessions

Guest joins via /join/[code] without an account.
Only the host consumes quota — guest minutes are never billed.

Co-Authored-By: Claude <noreply@anthropic.com>
```

Avec `commitPrefix: "[CL]"` :

```
[CL] feat(billing): add QR code join flow for guest sessions
```

## Champs

### `<type>` (obligatoire)

| Type | Usage |
|---|---|
| `feat` | Nouvelle feature observable par l'utilisateur |
| `fix` | Correction de bug |
| `test` | Ajout/mise à jour de tests uniquement |
| `refactor` | Restructuration sans feature ni bugfix |
| `docs` | Documentation seule (CLAUDE.md, specs, plans, journal, mémoire) |
| `chore` | Maintenance (renommages, deps, config) |
| `perf` | Amélioration de performance |
| `ci` | Pipeline CI/CD, config de déploiement |
| `style` | Formatage, pas de changement de logique |

### `<scope>` (obligatoire)

Le domaine touché, en minuscules. Les scopes sont ceux du projet — s'aligner sur ceux déjà utilisés dans `git log` et documentés au CLAUDE.md. Exemples génériques :

- Domaines : `auth`, `billing`, `dashboard`, `api`, `ui`, `admin`
- Méta : `deps`, `ci`, `security`, `db`, `plan`, `specs`, `memory`

Ne jamais omettre le scope. Un commit qui traverse vraiment plusieurs scopes est généralement un commit à découper.

### `<sujet>` (obligatoire)

- Impératif présent : « add », « fix », « remove » — pas « added », « fixes »
- Première lettre minuscule, pas de point final
- Court : ≤ 72 caractères pour la ligne entière (préfixe compris)

### `<body>` (optionnel)

Explique le **pourquoi**, pas le quoi (le diff montre le quoi). Mentionne les invariants du projet en jeu (sécurité, données, contrats) quand c'est pertinent.

## Rythme : un commit par étape logique TDD

| Étape | Commit | Exemple |
|---|---|---|
| RED (test qui échoue) | **Optionnel** — utile en pipeline agents (le test-writer committe son RED) | `test(rooms): add failing test for per-tier slot limit` |
| GREEN (code minimal) | **Obligatoire** — test + implémentation ensemble si le RED n'a pas été committé | `feat(rooms): add per-tier slot limit helper` |
| REFACTOR | **Séparé** — jamais mélangé avec du comportement | `refactor(rooms): extract tier limits lookup table` |

Un concern par commit. Pas de commit fourre-tout « divers ajustements ».

## Branches

Les branches viennent du profil `.claude/forge.json` :

- **`feat/*`** = branches feature. **Toute feature se développe ici**, en partant de la branche de travail — jamais directement sur la `workBranch` (seule exception : un petit changement explicitement demandé). Merge vers la `workBranch` après gate vert et reviews.
- **`workBranch`** (défaut `dev`) = intégration/staging. C'est la cible des merges et des PR.
- **`mainBranch`** (défaut `main`) = production, protégée. **JAMAIS merger workBranch → mainBranch sans demande explicite de l'utilisateur.** Un push sur cette branche déploie ou publie — uniquement après accord explicite et actuel.

## Interdits

- **Jamais `--no-verify`.** Les hooks existent pour une raison (un hook du plugin le bloque de toute façon).
- **Jamais de force-push** sur `workBranch` ou `mainBranch`.
- **Pas de secrets** dans les commits (clés API, tokens — un hook les bloque, mais ne pas compter dessus).
- **Pas de commit sur `mainBranch`** directement.

## Anti-patterns

- Préfixe manquant quand `commitPrefix` est défini dans le profil — rejeté.
- Scope manquant : `feat: add stuff` — rejeté.
- Passé : `fix(auth): fixed login` — réécrire à l'impératif.
- Sujet vague : `chore(misc): updates` — quelles updates ?
- Plusieurs changements sans rapport dans un commit — découper.
- Commits WIP/debug qui partent sur la branche de travail — squasher avant.

## Cas particuliers

- **Revert** : sujet `revert: <sujet original>` (préfixe du profil devant si défini), body explique pourquoi.
- **Merge manuel** (résolution de conflit) : `chore(merge): merge <branche> into <cible>`.
- **Sujet multi-lignes** : non. Découpe en plusieurs commits ou utilise le body.

## Vérification avant commit

1. La ligne de sujet suit le format `<commitPrefix ><type>(<scope>): <sujet>`.
2. Le type correspond à la catégorie du changement.
3. Le scope est non vide et pertinent.
4. Le body explique le *pourquoi* si non trivial.
5. Le changement marche réellement → `forge:verification-before-completion` (tests verts avant commit GREEN).

## Liens

- Avant de committer → `forge:verification-before-completion`.
- Commits qui closent des cycles TDD → `forge:test-driven-development`.
- Commits qui complètent des tâches de plan → `forge:writing-plans` (checkboxes).
- Fin de branche → `forge:finishing-a-development-branch`.
