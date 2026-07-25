---
name: finishing-a-development-branch
description: À utiliser quand l'implémentation est terminée et tous les tests verts, pour décider comment intégrer le travail — merge vers la branche de travail, PR, ou garder la branche. Rappel absolu — JAMAIS workBranch → mainBranch sans demande explicite de l'utilisateur.
---

# Finishing a Development Branch

Guider la fin d'un chantier en présentant des options claires et en exécutant le choix.

**Principe :** vérifier les tests → présenter les options → exécuter le choix → nettoyer → journal + mémoire.

**Annonce au démarrage :** « J'utilise le skill forge:finishing-a-development-branch pour clore ce chantier. »

Les branches viennent du profil `.claude/forge.json` : `mainBranch` (défaut `main`) et `workBranch` (défaut `dev`).

## Règle absolue

```
JAMAIS merger workBranch → mainBranch sans demande EXPLICITE de l'utilisateur.
mainBranch = production. Un push sur mainBranch déploie/publie.
feat/* = branches feature du chantier courant.
workBranch = intégration/staging pour validation.
```

**Garde-fou non négociable :** une fusion `feat/* → workBranch`, un push vers `workBranch`, une PR vers `workBranch` ou tout déploiement exige une demande explicite, actuelle et précise de l'utilisateur. Le mode autonome, « finis tout », « go » ou la fin d'une slice ne sont jamais une autorisation d'intégration.

Ce skill gère l'intégration vers `workBranch` (ou la branche d'intégration du chantier, ex. `feat/<chantier>`). Le passage en production est une décision de l'utilisateur, jamais une option par défaut.

## Étape 1 : Vérifier les tests

**Avant toute option, preuve fraîche (`forge:verification-before-completion`) :**

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs
```

Le gate enchaîne les étapes du profil (test, lint, build...). Sans profil, il auto-détecte.

**Si ça échoue :**

> Tests en échec (<N> failures). À corriger avant de clore :
> [montrer les échecs]
> Impossible de merger/PR tant que ce n'est pas vert.

Stop. Ne pas passer à l'étape 2.

## Étape 2 : Déterminer la branche de base

```bash
git merge-base HEAD <workBranch>
```

Cas standards :
- Branche de travail = `workBranch` directement → pas de merge à faire, proposer seulement push/garder.
- Branche `feat/*` → base = `workBranch` (ou la branche d'intégration du chantier).

En cas de doute : « Cette branche est partie de `<workBranch>`, c'est correct ? »

## Étape 3 : Demande explicite obligatoire

Ne jamais choisir ni exécuter une intégration vers `workBranch` de manière autonome. Sans une demande actuelle autorisant précisément le merge, le push ou la PR, conserver la branche et demander la direction de l'utilisateur.

## Étape 4 : Présenter les options

Présente exactement ces options, sans délayer :

```
Implémentation terminée, tests verts. Que veux-tu faire ?

1. Merger dans <workBranch> localement (+ push → staging si le projet en a un)
2. Pusher et créer une Pull Request vers <workBranch>
3. Garder la branche telle quelle (tu t'en occupes)
4. Jeter ce travail

Quelle option ?
```

(Note : « merger vers `mainBranch` » n'est PAS une option proposée. Si l'utilisateur le demande explicitement, confirmer une fois : « Tu confirmes le déploiement en production ? » puis exécuter.)

## Étape 5 : Exécuter uniquement le choix explicitement autorisé

### Option 1 : Merge local vers workBranch

```bash
git checkout <workBranch>
git pull
git merge <branche-feature>
node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs   # re-vérifier sur le résultat mergé
git branch -d <branche-feature>
git push origin <workBranch>
```

Si le gate échoue sur le merge → ne pas pusher, corriger d'abord.

### Option 2 : Push + PR

```bash
git push -u origin <branche-feature>
gh pr create --base <workBranch> --title "<titre>" --body "$(cat <<'EOF'
## Summary
<2-3 bullets de ce qui change>

## Test Plan
- [ ] gate PASS (tests + lint + build)
- [ ] <vérifications manuelles éventuelles>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

La PR cible **`workBranch`**, jamais `mainBranch`.

### Option 3 : Garder telle quelle

Rapporter : « Branche `<nom>` conservée. Rien n'a été mergé ni supprimé. » Pas de nettoyage.

### Option 4 : Jeter

**Confirmation obligatoire d'abord :**

```
Ceci supprimera définitivement :
- La branche <nom>
- Tous les commits : <liste>

Tape 'discard' pour confirmer.
```

Attendre la confirmation exacte. Puis :

```bash
git checkout <workBranch>
git branch -D <branche-feature>
```

## Étape 6 : Journal final + mémoire

Pour les options 1, 2 (et 4 avec mention de l'abandon) :

1. **Entrée journal finale** dans `<memoryDir>/JOURNAL.md` (via `/forge:journal`) : date de clôture, option choisie, range de commits, verdicts des gates/reviews, leçons du chantier.
2. **Dispatch memory-curator** :
   ```
   Agent({ subagent_type: "memory-curator", prompt: "<journal-path=<memoryDir>/JOURNAL.md>" })
   ```
   Il extrait les apprentissages réutilisables (pièges rencontrés, patterns validés) vers la mémoire (voir `forge:project-memory`).
3. Vérifier que `doc-keeper` est déjà passé en fin de slice. Si ce n'est pas prouvé, le dispatcher avant la clôture pour mettre la documentation, la roadmap et le journal à jour, ou obtenir une justification « doc inchangée ».

## Erreurs courantes

| Erreur | Fix |
|---|---|
| Skipper la vérification des tests | Toujours vérifier AVANT de présenter les options |
| Question ouverte (« on fait quoi ? ») | Présenter exactement les 4 options structurées |
| Merger sans re-tester le résultat du merge | Gate sur le merge avant push |
| Supprimer sans confirmation | Exiger le mot 'discard' tapé |
| Proposer mainBranch comme cible | mainBranch n'est jamais une option par défaut |

## Red flags

**Jamais :**
- Avancer avec des tests rouges.
- Merger `workBranch` → `mainBranch` sans demande explicite.
- Force-push sur `workBranch` ou `mainBranch`.
- Supprimer du travail sans confirmation tapée.
- Oublier l'entrée journal et le memory-curator (c'est ce qui capitalise le chantier).

## Liens

- Appelé en fin de plan par `forge:running-a-slice` (dernière slice ✅).
- Preuves de tests → `forge:verification-before-completion`.
- Messages de commit/PR → `forge:commit-conventions`.
- Mémoire et journal → `forge:project-memory`.
