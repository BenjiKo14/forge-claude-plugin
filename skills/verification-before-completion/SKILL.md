---
name: verification-before-completion
description: À utiliser quand tu t'apprêtes à déclarer un travail « terminé », « corrigé » ou « vert », avant tout commit ou PR. Exige d'exécuter la commande de vérification et de lire sa sortie AVANT toute affirmation de succès. Des preuves avant les affirmations, toujours.
---

# Verification Before Completion

## Vue d'ensemble

Déclarer un travail terminé sans vérification, c'est de la malhonnêteté, pas de l'efficacité.

**Principe :** des preuves avant les affirmations, toujours.

**Violer la lettre de cette règle, c'est violer son esprit.**

## La loi d'airain

```
AUCUNE AFFIRMATION DE SUCCÈS SANS PREUVE DE VÉRIFICATION FRAÎCHE
```

Si tu n'as pas lancé la commande de vérification **dans ce message**, tu ne peux pas affirmer que ça passe.

## La fonction de gate

```
AVANT de déclarer un statut ou d'exprimer une satisfaction :

1. IDENTIFIER : quelle commande prouve cette affirmation ?
2. LANCER : exécuter la commande COMPLÈTE (fraîche, entière)
3. LIRE : toute la sortie, vérifier l'exit code, compter les échecs
4. VÉRIFIER : la sortie confirme-t-elle l'affirmation ?
   - NON : énoncer le statut réel avec les preuves
   - OUI : énoncer l'affirmation AVEC les preuves
5. SEULEMENT ALORS : faire l'affirmation

Sauter une étape = mentir, pas vérifier
```

## La commande de vérification

La commande de vérification de référence est **le gate** :

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs
```

Il lit les étapes dans `.claude/forge.json` → `gate.steps` (test/lint/build...) et rend un verdict JSON. Sans profil, il auto-détecte. Si le profil ou la tâche définit une commande de vérification plus ciblée, c'est elle qui prouve l'affirmation.

| Affirmation | Commande qui la prouve |
|---|---|
| « Les tests passent » | L'étape `test` du gate (ou la commande de test du profil) → 0 failures |
| « Le lint est clean » | L'étape `lint` du gate → 0 errors |
| « Le build passe » | L'étape `build` du gate → exit 0 |
| « La slice est complète » | `node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs` → verdict PASS |
| « Le bug est corrigé » | Rejouer la reproduction originale → elle passe |
| « Le test de régression marche » | Cycle red-green vérifié (échoue sans le fix, passe avec) |
| « L'agent a terminé » | `git diff` montre les changements attendus |
| « Les exigences sont remplies » | Checklist ligne par ligne contre la spec/le plan |

## Ce qui NE suffit PAS

| Affirmation | Insuffisant |
|---|---|
| Tests verts | Un run précédent, « ça devrait passer », le rapport d'un agent |
| Build OK | Le lint qui passe (lint ≠ compilation), « les logs ont l'air bons » |
| Bug corrigé | Le code a changé, donc c'est supposé corrigé |
| Régression couverte | Le test passe une fois (sans avoir vérifié qu'il échoue sans le fix) |
| Agent terminé | L'agent dit « success » (vérifier le diff soi-même) |

## Red flags — STOP

- « should », « probably », « ça devrait », « normalement »
- Satisfaction avant vérification (« Parfait ! », « Terminé ! », « C'est bon ! »)
- Sur le point de committer/pusher/PR sans vérification
- Faire confiance au rapport de succès d'un sous-agent
- Vérification partielle (un seul fichier de test au lieu de la suite)
- « Juste cette fois »
- Fatigue et envie d'en finir
- **TOUTE formulation impliquant le succès sans vérification exécutée**

## Prévention des rationalisations

| Excuse | Réalité |
|---|---|
| « Ça devrait marcher maintenant » | LANCE la vérification |
| « Je suis confiant » | Confiance ≠ preuve |
| « Juste cette fois » | Pas d'exception |
| « Le lint est passé » | Lint ≠ compilation ≠ tests |
| « L'agent a dit success » | Vérifie indépendamment |
| « Une vérification partielle suffit » | Le partiel ne prouve rien |
| « Formulé autrement, la règle ne s'applique pas » | L'esprit prime sur la lettre |

## Patterns clés

**Tests :**
```
✅ [commande de test] [Vu : 312/312 pass] « Tous les tests passent »
❌ « Ça devrait passer maintenant » / « Le code a l'air correct »
```

**Test de régression (red-green) :**
```
✅ Écrire → run (pass) → revert du fix → run (DOIT ÉCHOUER) → restore → run (pass)
❌ « J'ai écrit un test de régression » (sans vérification red-green)
```

**Build :**
```
✅ [commande de build] [Vu : exit 0] « Le build passe »
❌ « Le lint est passé » (le lint ne compile pas)
```

**Délégation à un agent :**
```
✅ L'agent rapporte success → git diff → vérifier les changements → rapporter l'état réel
❌ Faire confiance au rapport
```

## Quand appliquer

**TOUJOURS avant :**

- Toute variation d'affirmation de succès/complétude
- Toute expression de satisfaction
- Commit, création de PR, complétion de tâche
- Passer à la tâche suivante
- Marquer une slice ✅ dans la roadmap
- Rapporter à l'utilisateur

La règle s'applique aux phrases exactes, aux paraphrases, aux synonymes, aux implications — TOUTE communication suggérant la complétude ou la correction.

## Le mot de la fin

**Pas de raccourci pour la vérification.**

Lance la commande. Lis la sortie. ENSUITE affirme le résultat.

Non négociable.
