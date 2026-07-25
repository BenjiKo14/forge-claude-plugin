# Rule — Sécurité (toujours active)

Principes universels — les invariants spécifiques du projet (champs sensibles, routes publiques, limites exactes de rate limiting) vivent dans son CLAUDE.md et son profil `.claude/forge.json`.

- **Secrets : jamais dans le repo.** Variables d'environnement serveur uniquement ; côté client, seulement les variables publiques explicitement non sensibles.
- **Jamais de credential, hash de mot de passe ou token dans une réponse API** — destructurer/filtrer explicitement avant de sérialiser.
- **Comparaison de secrets** (API keys, tokens, signatures) : comparaison en temps constant, jamais `!==`/`==`. Et jamais de bypass `null === null` — guard null explicite avant toute comparaison.
- **Toute donnée utilisateur interpolée dans du HTML** (emails, templates, rendu serveur) passe par la fonction d'échappement du projet.
- **Entrées bornées** : longueur maximale sur tout champ qui alimente un calcul coûteux (hash de mot de passe, regex, parsing) — rejeter avant de calculer (anti-DoS).
- **Routes/zones admin** : toujours protégées par le guard d'autorisation du projet — aucune exception.
- **Rate limiting** sur les endpoints sensibles (login, magic link, reset, webhooks publics) — limites exactes → CLAUDE.md du projet.
- **Valider ce qui vient de l'extérieur** : dates (`new Date(str)` → vérifier `!isNaN`), nombres, enums, payloads de webhooks (signature vérifiée avant traitement).
- **CSP / headers de sécurité** : toute nouvelle origine externe appelée par le client doit être ajoutée à la config du projet — pas de contournement silencieux.
