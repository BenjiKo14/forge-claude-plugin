---
name: using-git-worktrees
description: À utiliser quand un travail a besoin d'un workspace isolé du workspace courant — avant d'exécuter un plan, pour du travail parallèle d'agents, ou pour tout chantier qui ne doit pas polluer l'état git en cours. Détection d'isolation existante d'abord, isolation native de l'environnement si disponible, fallback git worktree manuel.
---

# Using Git Worktrees

## Vue d'ensemble

Les git worktrees créent des workspaces isolés partageant le même dépôt, permettant de travailler sur plusieurs branches simultanément sans switcher.

**Principe central :** détection d'abord, isolation native ensuite, fallback manuel vérifié = isolation fiable.

**Annoncer au démarrage :** « J'utilise le skill using-git-worktrees pour mettre en place un workspace isolé. »

Les worktrees servent au développement parallèle quotidien : sous-agent d'implémentation isolé, hotfix pendant qu'une feature avance, slice indépendante, chantier exploratoire. Ne jamais créer un deuxième worktree sur une branche déjà checked-out ailleurs (git le refuse de toute façon).

## Étape 0 — Détecter une isolation existante

Avant de créer quoi que ce soit, vérifier si tu es **déjà** isolé :

```bash
git rev-parse --show-toplevel      # racine du worktree courant
git rev-parse --git-dir            # .git du workspace courant
git rev-parse --git-common-dir     # .git partagé par les worktrees
git rev-parse --show-superproject-working-tree  # non vide = submodule
git worktree list                  # worktrees existants + branches associées
```

- Si `--git-dir` diffère de `--git-common-dir`, tu es déjà dans un worktree git secondaire → l'utiliser si son scope correspond au chantier.
- Si `--show-superproject-working-tree` retourne un chemin, tu es dans un submodule → ne pas créer le worktree depuis ce sous-dossier ; remonter à la racine du repo principal.
- Si le répertoire courant est déjà un workspace/fork isolé fourni par l'environnement d'agents → l'utiliser, ne rien créer.
- Si un worktree existe déjà pour la branche cible → s'y déplacer plutôt qu'en créer un doublon.

## Étape 1 — Isolation native de l'environnement si disponible

Si l'environnement d'exécution fournit un mécanisme natif d'isolation pour les sous-agents (workspace/fork dédié, worktree automatique), **le préférer** au fallback manuel : il garde le contexte séparé sans multiplier les worktrees git.

Règle d'usage :

- Si le sous-agent reçoit déjà un workspace/fork isolé, ne crée pas de worktree en plus.
- Si l'isolation native n'existe pas dans l'environnement courant, ou si le chantier doit être isolé manuellement pour un agent donné, utiliser le fallback ci-dessous. Si l'utilisateur n'a pas explicitement demandé un worktree manuel, annoncer le fallback avant création et attendre confirmation quand la création modifierait durablement l'arborescence du repo.

## Étape 2 — Fallback manuel : git worktree

### Choix du répertoire

Convention forge : **`.worktrees/` à la racine du repo** (caché, project-local).

Priorité de choix :

1. Répertoire explicitement demandé par l'utilisateur.
2. `.worktrees/` s'il existe déjà.
3. `worktrees/` s'il existe déjà et est gitignoré.
4. `.worktrees/` par défaut.

```bash
ls -d .worktrees 2>/dev/null     # existe déjà ? l'utiliser
```

### Vérification de sécurité — AVANT de créer

**OBLIGATOIRE : vérifier que `.worktrees/` est gitignoré AVANT de créer le worktree :**

```bash
git check-ignore -q .worktrees && echo IGNORED || echo NOT-IGNORED
```

**Si NOT-IGNORED :** réparer immédiatement —
1. Ajouter `.worktrees/` au `.gitignore` du repo.
2. Committer ce changement (`chore(git): ignore .worktrees/`, avec le `commitPrefix` du profil s'il est défini).
3. Puis seulement créer le worktree.

**Pourquoi critique :** sinon le contenu du worktree (y compris les dépendances installées et un deuxième clone complet du code) apparaît dans `git status` et risque d'être committé.

### Création

```bash
# Nouvelle branche de travail (jamais la branche principale ; partir de la branche de travail — workBranch du profil, défaut dev)
git worktree add .worktrees/<slug-agent> -b <branche> <workBranch>
cd .worktrees/<slug-agent>
```

Pour travailler en parallèle d'un autre chantier : le worktree manuel sert de **fallback d'isolation** pour un agent précis, pas de branche ou workspace partagé. La branche du worktree est une **autre** branche que celles déjà checked-out ailleurs.

## Étape 3 — Setup du projet

Un worktree frais n'a ni dépendances installées ni environnement virtuel. Installer ce dont le chantier a besoin selon la stack du projet — lis le CLAUDE.md du projet et `.claude/forge.json` :

```bash
# Exemples selon la stack
npm install                                   # projet Node
python -m venv .venv && .venv/bin/pip install -r requirements.txt   # projet Python
```

N'installer que ce que le chantier touche réellement — installer un environnement backend pour un chantier purement frontend est long et inutile.

## Étape 4 — Baseline de tests avant de commencer

Vérifier que le worktree démarre propre, avec la commande de test du profil (`gate.steps` → étape `test`) ou le gate complet :

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs
```

- **Tests verts** → rapporter « prêt » et commencer.
- **Tests rouges** → rapporter les échecs et demander avant de continuer. Sans baseline propre, impossible de distinguer les nouveaux bugs des problèmes préexistants.

## Étape 5 — Rapporter

```
Worktree prêt : <chemin-absolu>
Branche : <branche> (créée depuis <workBranch>)
Tests : <N> passing, 0 failures
Prêt à implémenter <chantier>
```

## Pièges Windows

- **Chemins** : utiliser des chemins absolus ; attention au mélange `\` / `/` dans les scripts. Les outils git acceptent les deux, mais les scripts Node/PowerShell peuvent être sensibles. Éviter les chemins trop longs (limite MAX_PATH avec des `node_modules` profonds — `.worktrees/<nom-court>` plutôt que des noms verbeux).
- **`safe.directory`** : un worktree dans un nouveau chemin peut déclencher `fatal: detected dubious ownership`. Fix :
  ```bash
  git config --global --add safe.directory <chemin-du-worktree>
  ```
- **venv** : les environnements virtuels Python ne sont **pas** relocalisables — toujours recréer le venv dans le worktree, jamais copier celui du workspace principal.
- **Fichiers verrouillés** : un serveur de dev ou un éditeur ouvert dans le workspace principal peut verrouiller des fichiers et faire échouer `git worktree remove` — fermer les processus d'abord.

## Référence rapide

| Situation | Action |
|---|---|
| Déjà dans un worktree dédié au chantier | L'utiliser, ne rien créer |
| `git-dir` différent de `git-common-dir` | Déjà dans un worktree secondaire — vérifier le scope, puis l'utiliser |
| Sous-module détecté | Remonter à la racine du repo principal avant toute création |
| Worktree existant pour la branche cible | S'y déplacer |
| Isolation native de l'environnement disponible | La préférer au manuel |
| `.worktrees/` existe | L'utiliser (vérifier qu'il est ignoré) |
| `.worktrees/` pas gitignoré | Ajouter au `.gitignore` + committer AVANT de créer |
| Branche cible déjà checked-out | Ne pas dupliquer — worktree = travail parallèle sur une autre branche |
| Stack avec environnement virtuel | Recréer l'environnement dans le worktree, jamais le copier |
| Baseline de tests rouge | Rapporter + demander avant de continuer |

## Nettoyage

À la fin du chantier (voir `forge:finishing-a-development-branch`) :

```bash
git worktree remove .worktrees/<slug-agent>
git worktree prune
```

## Red flags

**Jamais :**
- Créer un worktree project-local sans vérifier qu'il est gitignoré.
- Sauter la baseline de tests.
- Continuer avec des tests rouges sans demander.
- Créer un worktree sur la branche principale ou pour dupliquer une branche déjà checked-out.
- Copier un environnement virtuel au lieu de le recréer.

**Toujours :**
- Détecter l'isolation existante d'abord, isolation native ensuite, manuel en dernier.
- Vérifier le gitignore AVANT la création.
- Donner un nom court et unique par agent (`.worktrees/<slug-agent>`) pour éviter les chemins Windows trop longs.
- Installer les dépendances nécessaires dans le worktree frais.
- Baseline de tests verte avant la première ligne de code.

## Intégration

**Appelé par :**
- **forge:subagent-driven-development** — REQUIS avant d'exécuter un plan en isolation.
- **forge:dispatching-parallel-agents** — fallback manuel un worktree par agent si du vrai parallélisme d'implémentation est nécessaire et que l'isolation native n'est pas disponible.
- **forge:running-a-slice** — quand une slice doit tourner en parallèle d'un autre chantier.

**Se conclut avec :**
- **forge:finishing-a-development-branch** — merge/PR puis nettoyage du worktree.
