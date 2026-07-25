# Rule — Git & déploiement (toujours active)

Les noms de branches concrets vivent dans le profil `.claude/forge.json` du projet (`mainBranch`, `workBranch`) et dans son CLAUDE.md. Sans profil : `main` = protégée, branche courante = travail.

- **`mainBranch`** (défaut `main`) = production / branche protégée. On n'y pousse et on n'y merge **JAMAIS** sans demande explicite de l'utilisateur.
- **`workBranch`** = intégration / travail courant. C'est là qu'on committe par défaut.
- **`feat/*`** = branches feature pour les gros chantiers (une branche par chantier, partant de la `workBranch`).
- Les environnements de déploiement (staging, sandbox, production) et leurs déclencheurs sont des faits projet → voir le CLAUDE.md du projet.
- Les vérifications de variables d'environnement se font sans afficher de secrets : présence, similarité et isolation uniquement.
- Commits : préfixe **`commitPrefix`** du profil (vide par défaut) + conventional commits (`feat`, `fix`, `chore`, `docs`, `test`…). Ex. : `<prefix>feat(<scope>): …`
- Un commit par étape verte (RED commité, puis GREEN) — voir `forge:commit-conventions`.
- Jamais `--no-verify`, jamais de force-push sur la `mainBranch` ou la `workBranch`.
