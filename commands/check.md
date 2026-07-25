---
description: "Lancer le gate mécanique config-driven (étapes du profil forge.json ou auto-détection) et interpréter le verdict"
---

L'utilisateur veut vérifier que le projet passe le gate complet. Pas d'arguments.

## Étape 1 — Exécuter le gate

Depuis la **racine du projet consommateur** (pas celle du plugin) :

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs"
```

Le script résout ses étapes depuis `.claude/forge.json` → `gate.steps` (sinon auto-détection : scripts npm `test`/`lint`/`build`, pytest si projet Python) et émet un JSON sur stdout : un verdict PASS/FAIL/INFO/SKIP par étape avec, pour chaque échec, le détail des erreurs. Options utiles : `--skip=<noms>`, `--strict` (rend bloquantes les étapes informatives), `--list` (voir les étapes résolues sans les lancer).

## Étape 2 — Interpréter et afficher le verdict

Parser le JSON et afficher un verdict **compact**, une ligne par étape résolue :

```
## Gate — <PASS ✅ | FAIL ❌>

| Étape | Verdict | Détail |
|---|---|---|
| <name> | PASS/FAIL/INFO/SKIP | <résumé de l'étape — erreurs si FAIL> |
```

- `INFO` = étape non bloquante en échec (ex. lint informatif) — la signaler, pas la traiter comme un échec.
- `SKIP` (étape sautée ou cwd absent) — l'afficher comme telle, pas comme un échec.
- Ne JAMAIS annoncer PASS sans avoir vu le JSON le confirmer (skill `forge:verification-before-completion` — la preuve avant l'affirmation).

## Étape 3 — Si FAIL : proposer le fix-up

1. Construire un **payload d'échecs** : pour chaque étape FAIL, la liste exacte des erreurs (fichier, message, test name).
2. Proposer à l'utilisateur de dispatcher l'agent **developer** en mode fix-up :
   - `Agent` avec `subagent_type: "developer"`, prompt = « Mode fix-up : faire passer le gate. Échecs : <payload>. Corriger la cause, pas le symptôme — ne jamais supprimer/skipper un test pour le faire passer. Respecter la politique de tests pragmatique (rule testing du plugin forge). »
3. Après le retour de l'agent, **relancer le gate** (Étape 1) pour confirmer. Boucler au maximum 2 fois ; au-delà, escalader vers l'utilisateur avec le diagnostic au lieu d'insister.

## Sur erreur du script

- Si le gate rapporte « aucune étape résolue » → proposer `/forge:init` pour configurer `gate.steps`.
- Si `gate.mjs` lui-même plante (exit code anormal, JSON invalide), rapporter l'erreur brute et STOP — ne pas deviner un verdict. Suggérer `/forge:lint` si le problème vient du plugin.
