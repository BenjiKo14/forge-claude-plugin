# forge — toolkit générique d'ingénierie pour Claude Code

Plugin Claude Code **agnostique du projet** pour coder vite et proprement : pipeline méthodologique complet (brainstorming → spec → plan → slices TDD → reviews → gate mécanique), agents spécialistes, mémoire projet persistante et hooks de sécurité.

Extrait du plugin `tradlive` (lui-même dérivé du pattern « superpowers ») : tout ce qui était un fait projet câblé en dur est devenu une lecture du **profil projet** `.claude/forge.json`.

## Démarrage rapide

```bash
# 1. Installer le plugin (depuis GitHub, ou un clone local)
claude plugin marketplace add BenjiKo14/forge-claude-plugin
claude plugin install forge@forge-claude-plugin

# 2. Dans un projet, générer le profil
/forge:init

# 3. Travailler
/forge:status        # état du projet
/forge:slice         # démarrer une slice de développement
/forge:check         # gate mécanique (étapes du profil)
```

## Le profil projet — `.claude/forge.json`

Toute la spécificité projet vit dans un fichier par repo, généré par `/forge:init` :

```json
{
  "project": "mon-projet",
  "mainBranch": "main",
  "workBranch": "dev",
  "commitPrefix": "",
  "gate": {
    "steps": [
      { "name": "test",  "cwd": ".", "command": "npm test", "blocking": true },
      { "name": "lint",  "cwd": ".", "command": "npm run lint", "blocking": false },
      { "name": "build", "cwd": ".", "command": "npm run build", "blocking": true }
    ]
  },
  "conventions": "CLAUDE.md",
  "docsDir": "docs",
  "pipelineDir": "docs/pipeline",
  "memoryDir": "docs/memory"
}
```

Sans profil, le gate auto-détecte les étapes (scripts npm `test`/`lint`/`build`, pytest si projet Python).

**Projet web ?** Ajoute le bloc optionnel `qa` au profil (`baseUrl`, `startCommand`, `readyPath`, `journeys`) : l'agent `qa-web` teste alors les chantiers UI dans un vrai navigateur (Playwright) — détection des erreurs console/réseau et screenshots pour vérifier les alignements et le rendu visuel. `/forge:init` le recommande automatiquement quand il détecte un projet web.

## La convention `docs/` — doc projet séparée de la doc des workflows

Toutes les infos du projet vivent dans son dossier `docs/`, mais la documentation du projet et les artefacts de workflow des agents sont **séparés** : les agents n'écrivent jamais directement à la racine de `docs/`.

```
docs/                      ← documentation du projet (docsDir)
  README.md, ROADMAP.md
  architecture/ …          ← doc projet libre, entretenue par doc-keeper
  memory/                  ← mémoire persistante : JOURNAL.md, DECISIONS.md, GOTCHAS.md (memoryDir)
  pipeline/                ← espace d'écriture des agents (pipelineDir)
    specs/<slug>.md        ← specs de design (architect)
    plans/<slug>.md        ← plans de tâches TDD (plan-writer)
    journal/<slug>.md      ← journal par chantier (running-a-slice)
    reviews/               ← rapports de review
```

`/forge:init` crée cette arborescence ; le hook session-start rejoue la mémoire depuis `memoryDir` à chaque session.

## Inventaire (v1.1.0)

### Agents (11)

| Agent | Rôle |
|---|---|
| architect | Brainstorming → spec de design |
| plan-writer | Spec approuvée → plan de tâches TDD bite-sized |
| test-writer | Tests RED d'une tâche, committés en failing |
| developer | Code minimal pour le GREEN, ou fix-ups de review/gate |
| debugger | Reproduire → cause racine → fix minimal → régression |
| code-reviewer | Qualité du diff contre les rules et conventions du projet |
| spec-reviewer | Conformité implémentation ↔ spec, sans scope creep |
| security-reviewer | Checklist sécurité du diff (secrets, auth, exposition) |
| qa-web | QA navigateur (Playwright) des projets web — erreurs console/réseau, screenshots pour vérifier alignements et rendu |
| doc-keeper | Mise à jour de la doc projet en fin de chantier |
| memory-curator | Distille le journal en décisions et gotchas durables |

### Skills (21)

**Pipeline** : using-forge (point d'entrée), project-profile, brainstorming, writing-specs, writing-plans, executing-plans, running-a-slice, subagent-driven-development.

**Disciplines** : dispatching-parallel-agents, using-git-worktrees, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review, receiving-code-review, simplify, commit-conventions, project-memory, finishing-a-development-branch.

**Méta plugin** : creating-skills, maintaining-the-plugin.

### Commandes (11)

| Commande | Effet |
|---|---|
| /forge:init | Scanner le repo, générer `.claude/forge.json` + seed mémoire |
| /forge:status | État du projet — git, profil, journal, gotchas, dernier gate |
| /forge:slice | Démarrer une slice (`--auto` pour le mode autonome) |
| /forge:slice-resume | Reprendre une slice partielle à sa dernière étape |
| /forge:check | Lancer le gate mécanique et interpréter le verdict |
| /forge:debug | Investiguer un bug via l'agent debugger |
| /forge:review | Revue multi-agents (`--security` pour forcer la passe sécurité) |
| /forge:remember | Mémoriser une décision ou un piège |
| /forge:journal | Rédiger l'entrée de journal de la session |
| /forge:new-skill | Scaffolder un nouveau skill du plugin |
| /forge:lint | Auto-vérification du plugin |

### Rules (3)

`git.md`, `testing.md`, `security.md` — principes universels, toujours actifs ; les faits projet viennent du profil et du CLAUDE.md du projet.

### Hooks (7)

session-start (digest git + profil + mémoire), block-rm, block-no-verify, block-secrets, block-large-files, warn-direct-main-push, remind-plugin-maintenance.

### Scripts (2)

- `gate.mjs` — gate mécanique **config-driven** : étapes lues depuis `gate.steps` du profil ({name, cwd, command, blocking}), auto-détection sans profil, options `--skip=`, `--strict`, `--list`. Sortie JSON `{verdict, steps[]}`.
- `lint-plugin.mjs` — auto-vérification du plugin (frontmatters, compteurs, renvois croisés forge:*).

### Templates (5)

spec.md, plan.md, journal.md, memory-entry.md, forge.json (exemple de profil).

## Composition avec d'autres plugins

forge porte la **méthodologie** ; il se marie avec les plugins officiels Anthropic sans les dupliquer : `code-review` et `security-guidance` (reviews outillées), les LSP officiels (navigation/diagnostics), Context7 (docs à jour), claude-mem (mémoire compressée inter-outils).

## Maintenance

L'inventaire est dupliqué dans `plugin.json` (description), ce README et le `CHANGELOG.md` — voir le skill `forge:maintaining-the-plugin`. Auto-vérification : `node scripts/lint-plugin.mjs`.
