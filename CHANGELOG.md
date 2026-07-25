# Changelog — plugin forge

## [1.1.0] - 2026-07-25

QA navigateur pour les projets web (demande utilisateur).

- **Nouvel agent `qa-web`** (11 agents) : généralisation du qa-playwright de tradlive — vérifie les parcours critiques dans un vrai navigateur (Playwright MCP ou specs jetables), détecte les erreurs console/réseau, prend des screenshots systématiques pour contrôler les alignements, espacements et le rendu visuel, et émet un verdict GO/NO-GO avec rapport dans `<pipelineDir>/reviews/`.
- **Nouveau bloc optionnel `qa` du profil** (`baseUrl`, `startCommand`, `readyPath`, `journeys`) : `/forge:init` le recommande quand il détecte un projet web.
- La phase QA de `running-a-slice` dispatche `qa-web` quand le bloc `qa` existe (modes auto/guided/manual conservés).

## [1.0.1] - 2026-07-25

Trois règles de workflow explicitées (demande utilisateur) :

- **Chemin court** (`using-forge`) : une demande explicite d'un petit changement précis (typo, libellé, ajustement visuel, config, fix trivial) ne déclenche PAS le pipeline — changement direct, vérification proportionnée, commit propre.
- **Branches feature obligatoires** (`rules/git.md`, `commit-conventions`) : toute feature se développe sur une branche `feat/*` partant de la `workBranch` ; merge vers `workBranch` après gate vert et reviews ; `workBranch` → `mainBranch` uniquement sur demande explicite. La `workBranch` n'est plus un lieu de développement par défaut.
- Pas de tests pour le purement visuel : déjà encodé en v1.0.0 (`rules/testing.md`, `test-driven-development`), inchangé.

## [1.0.0] - 2026-07-25

Naissance du plugin. Généralisation du squelette méthodologique du plugin `tradlive` (v1.4.3) en toolkit agnostique du projet.

- **Profil projet `.claude/forge.json`** : toute la spécificité projet (branches, préfixe de commit, étapes de gate, répertoires docs/pipeline/mémoire, conventions) vit dans un fichier par repo, généré par la nouvelle commande `/forge:init`.
- **Convention `docs/`** (copiée du projet TradLive) : doc projet séparée de la doc des workflows — `docs/` (docsDir) pour la documentation du projet, `docs/pipeline/{specs,plans,journal,reviews}/` (pipelineDir) comme espace d'écriture des agents, `docs/memory/` (memoryDir) pour la mémoire persistante JOURNAL/DECISIONS/GOTCHAS.
- **10 agents** repris et généralisés (qa-playwright abandonné, trop lié aux parcours TradLive).
- **21 skills** : 19 généralisées + `using-forge` (ex `using-tradlive`) + `project-profile` (nouvelle). Abandonnées car spécifiques : tradlive-conventions, realtime-ably, managing-staging-database, write-api-test, write-component-test.
- **11 commandes** : 10 généralisées + `/forge:init` (nouvelle).
- **3 rules** génériques (git, testing, security) — les 5 rules de stack TradLive (ably, quota, i18n, nextjs, database) ne sont pas reprises.
- **7 hooks** : les 4 blocages sécurité et warn-direct-main-push repris tels quels (déjà génériques), session-start et remind-plugin-maintenance généralisés.
- **gate.mjs config-driven** : étapes lues depuis le profil, auto-détection (npm test/lint/build, pytest) sans profil, options `--skip`, `--strict`, `--list`.
- Design informé par l'état de l'art juillet 2026 : pattern superpowers (pipeline TDD outillé), claude-mem (mémoire persistante rejouée au session-start), plugins officiels Anthropic (composition avec code-review / security-guidance / LSP plutôt que duplication), setup-tools first-party (onboarding en une commande).
