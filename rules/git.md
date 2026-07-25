# Rule — Git & déploiement (toujours active)

Les noms de branches concrets vivent dans le profil `.claude/forge.json` du projet (`mainBranch`, `workBranch`) et dans son CLAUDE.md. Sans profil : `main` = protégée, branche courante = travail.

- **`mainBranch`** (défaut `main`) = production / branche protégée. On n'y pousse et on n'y merge **JAMAIS** sans demande explicite de l'utilisateur.
- **`workBranch`** (défaut `dev`) = intégration. C'est la **cible des merges**, pas un lieu de développement : on n'y committe directement que pour un petit changement explicitement demandé (typo, config, fix trivial).
- **`feat/*`** = **toute feature passe par une branche feature** (une branche par chantier, partant de la `workBranch`). Merge `feat/*` → `workBranch` seulement après gate vert et reviews. Puis `workBranch` → `mainBranch` uniquement sur demande explicite de l'utilisateur.
- Les environnements de déploiement (staging, sandbox, production) et leurs déclencheurs sont des faits projet → voir le CLAUDE.md du projet.
- Les vérifications de variables d'environnement se font sans afficher de secrets : présence, similarité et isolation uniquement.
- Commits : préfixe **`commitPrefix`** du profil (vide par défaut) + conventional commits (`feat`, `fix`, `chore`, `docs`, `test`…). Ex. : `<prefix>feat(<scope>): …`
- Un commit par étape verte (RED commité, puis GREEN) — voir `forge:commit-conventions`.
- Jamais `--no-verify`, jamais de force-push sur la `mainBranch` ou la `workBranch`.
