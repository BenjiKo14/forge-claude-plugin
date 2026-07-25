# Changelog — plugin forge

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
