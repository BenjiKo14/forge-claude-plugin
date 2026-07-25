# forge — plugin Claude Code générique pour coder efficacement

## Mission

Extraire le squelette méthodologique du plugin `tradlive` (lui-même dérivé du pattern « superpowers » : brainstorm → spec → plan → slices TDD → reviews → gate) et le rendre **agnostique du projet**. Tout ce qui était un fait TradLive câblé en dur devient une lecture du **profil projet**.

## Le profil projet — clef de voûte

Chaque projet qui utilise forge possède un fichier `.claude/forge.json` à sa racine, généré par `/forge:init` :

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
  "memoryDir": "docs/memory"
}
```

### Convention docs/ — copie de la logique TradLive : doc projet SÉPARÉE de la doc des workflows

Décision utilisateur (2026-07-25, précisée) : tout vit dans `docs/` du projet cible, MAIS la documentation du projet et les artefacts de workflow des agents sont séparés — les agents n'écrivent PAS directement à la racine de `docs/`. Modèle : le `docs/` du projet TradLive.

```
docs/                      ← documentation du PROJET (docsDir, défaut "docs")
  README.md, ROADMAP.md
  architecture/ …          ← doc projet libre, entretenue par doc-keeper
  memory/                  ← mémoire persistante : JOURNAL.md, DECISIONS.md, GOTCHAS.md
                             (memoryDir, défaut "docs/memory")
  pipeline/                ← espace d'écriture des AGENTS (pipelineDir, défaut "docs/pipeline")
    specs/<slug>.md        ← specs de design (architect, forge:writing-specs)
    plans/<slug>.md        ← plans TDD (plan-writer, forge:writing-plans)
    journal/<slug>.md      ← journal par chantier (forge:running-a-slice)
    reviews/               ← rapports de review (reviewers)
```

Champs de profil : `docsDir` (défaut `docs`), `pipelineDir` (défaut `docs/pipeline`), `memoryDir` (défaut `docs/memory`).
Deux journaux distincts, comme dans tradlive : `<pipelineDir>/journal/<slug>.md` (par chantier) et `<memoryDir>/JOURNAL.md` (journal de session, /forge:journal, rejoué au session-start).
`/forge:init` crée cette arborescence. Les chemins `docs/specs/`, `docs/plans/` (sans `pipeline/`) sont INTERDITS.

Règles d'écriture pour TOUS les artefacts du plugin :
- **Jamais** de fait de stack en dur (pas de Next.js, Turso, Ably, i18n fr/en/de, quota, voxtral…). À la place : « lis le CLAUDE.md du projet et `.claude/forge.json` ».
- Namespace : `forge:` pour les skills, `/forge:` pour les commandes, agents `forge:<nom>`.
- Préfixe de commit : celui de `commitPrefix` dans le profil (vide par défaut) + conventional commits.
- Langue : français, même ton direct et impératif que le plugin tradlive.
- Chemins plugin : toujours `${CLAUDE_PLUGIN_ROOT}`.
- Si un artefact source cite une rule supprimée (ably, quota, i18n, nextjs, database), remplacer par « la ou les rules du projet + son CLAUDE.md ».

## Inventaire cible v1.0.0

### Agents (10) — `agents/*.md`
architect, plan-writer, test-writer, developer, debugger, code-reviewer, spec-reviewer, security-reviewer, doc-keeper, memory-curator.
(qa-playwright est abandonné : trop lié aux parcours TradLive.)

### Skills (21) — `skills/<nom>/SKILL.md`
Pipeline : using-forge (ex using-tradlive, point d'entrée), project-profile (NOUVEAU : créer/lire/mettre à jour `.claude/forge.json`), brainstorming, writing-specs, writing-plans, executing-plans, running-a-slice, subagent-driven-development.
Disciplines : dispatching-parallel-agents, using-git-worktrees, test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review, receiving-code-review, simplify, commit-conventions, project-memory, finishing-a-development-branch.
Méta plugin : creating-skills, maintaining-the-plugin.
(Abandonnés car spécifiques : tradlive-conventions, realtime-ably, managing-staging-database, write-api-test, write-component-test.)

### Commandes (11) — `commands/*.md`
init (NOUVELLE : scanner le repo, détecter la stack et les scripts de test/lint/build, générer `.claude/forge.json` + seed de `.claude/memory/`), status, slice, slice-resume, check, debug, review, remember, journal, new-skill, lint.

### Rules (3) — `rules/*.md`
git.md, testing.md, security.md — génériques, tout renvoi projet-spécifique remplacé par le profil.

### Hooks (7) — `hooks/`
block-rm, block-no-verify, block-secrets, block-large-files, warn-direct-main-push (lire mainBranch du profil si présent, sinon `main`), session-start.mjs (s'active si `.claude/forge.json` OU `.claude/memory/` existe ; digest git + mémoire + rappel des commandes /forge:*), remind-plugin-maintenance (rappel quand on édite un artefact du plugin forge lui-même).

### Scripts (2) — `scripts/*.mjs`
- gate.mjs : **config-driven**. Lit `.claude/forge.json` → `gate.steps` (name/cwd/command/blocking). Racine projet = remonter jusqu'à trouver `.claude/forge.json` (fallback : `.git`). Sans profil : auto-détection (package.json scripts test/lint/build ; pyproject.toml ou requirements → pytest si présent). Sortie JSON identique au gate tradlive ({verdict, steps[]}), options `--skip=<names>` et `--strict` (rend bloquantes les étapes informatives).
- lint-plugin.mjs : même logique que la source, namespace `forge:`, compteurs agents/skills/commands, renvois croisés `forge:<skill>` → dossier, `/forge:<cmd>` → commande, `subagent_type` → agent.

### Templates (5) — `templates/`
spec.md, plan.md, journal.md, memory-entry.md, forge.json (exemple de profil commenté → en JSONC ou avec un README à côté ; qa-report.md abandonné).

## Idées 2026 intégrées (recherche juillet 2026)
- Gate config-driven par projet (pattern « run & verify »).
- Mémoire persistante inter-sessions rejouée au SessionStart (pattern claude-mem) — déjà dans le squelette, conservée et rendue générique.
- Hooks sécurité shift-left PreToolUse (déjà dans le squelette, conservés).
- `/forge:init` = onboarding d'un projet en une commande (pattern setup-tools first-party).
- Composition : forge se marie avec les plugins officiels (code-review, security-guidance, LSP) — ne PAS dupliquer ce qu'ils font ; les skills review doivent le mentionner.

## Cohérence (comme tradlive:maintaining-the-plugin)
L'inventaire vit dans : `.claude-plugin/plugin.json` (description), `README.md` (tables), `CHANGELOG.md`. Compter depuis la réalité (`ls`).
