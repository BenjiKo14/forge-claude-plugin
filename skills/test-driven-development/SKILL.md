---
name: test-driven-development
description: À utiliser quand tu implémentes une feature ou un bugfix, AVANT d'écrire le code de production. TDD strict (red → green → refactor) pour la logique/API/lib/hooks/intégrations — avec la politique pragmatique : pas de test pour le purement visuel, interdiction des tests useless.
---

# Test-Driven Development

## Vue d'ensemble

Écris le test d'abord. Regarde-le échouer. Écris le code minimal qui le fait passer.

**Principe :** si tu n'as pas vu le test échouer, tu ne sais pas s'il teste la bonne chose.

**Violer la lettre de la règle, c'est violer son esprit.**

## Quand le TDD est OBLIGATOIRE

Red → green → refactor strict pour :

- Logique métier (libs, services, modules de domaine)
- Routes et endpoints API
- Hooks custom et utilitaires partagés
- Webhooks et intégrations externes
- Auth, validation, facturation, quotas — tout ce qui touche à l'argent ou aux droits
- Code backend

Le test échoue D'ABORD, le code minimal le fait passer ENSUITE.

## Quand on n'écrit PAS de test

- **Changements purement visuels** : classes CSS, espacements, couleurs, tailles, layout — vérification visuelle (ou smoke test UI si le projet en a) suffit.
- Textes et clés de traduction (ajout ou modification de contenus statiques).
- Réordonnancement de markup sans logique nouvelle.

Tu penses « ce changement de couleur mérite un test » ? Non. Tu penses « cette route API peut se passer de test » ? Non plus. Le critère est la nature du changement, pas ta fatigue.

## Tests useless — INTERDITS

- Un test qui ne vérifie que **son propre mock** (le mock retourne X, le test vérifie X — il ne teste rien).
- Tester **l'implémentation** au lieu du comportement observable (vérifier qu'une méthode interne a été appelée alors que la sortie suffit).
- **Snapshots fragiles** de gros arbres de rendu.
- **Doublon** d'un test existant sous un autre nom.
- Getters/setters/pass-through triviaux.

Un test useless coûte plus qu'il ne rapporte : il vieillit, casse au refactor et donne une fausse confiance.

## La loi d'airain

```
PAS DE CODE DE PRODUCTION SANS TEST QUI ÉCHOUE D'ABORD
(dans le périmètre TDD obligatoire ci-dessus)
```

Code écrit avant le test ? Supprime-le. Recommence.

- Ne le garde pas « en référence »
- Ne l'« adapte » pas en écrivant les tests
- Ne le regarde pas
- Supprimer veut dire supprimer

## Red — Green — Refactor

```
RED ──────► Vérifier l'échec ──────► GREEN ──────► Vérifier le PASS ──────► REFACTOR
écrire le    (échec attendu,          code           (tout vert,             nettoyer,
test qui      pas une erreur          minimal         sortie propre)         rester vert
échoue        de typo)                                    │                      │
  ▲                                                       ▼                      │
  └──────────────────────── tâche suivante ◄──────────────┴──────────────────────┘
```

### RED — écrire le test qui échoue

Un test minimal qui montre ce qui devrait se passer. Un comportement, un nom clair.

```
it("given a guest user, when the session ends, then only the host account is billed", ...)
```

### Vérifier RED — le regarder échouer

**OBLIGATOIRE. Jamais sauté.**

Lance la commande de test du projet sur le fichier concerné — celle du profil `.claude/forge.json` (`gate.steps` → étape `test`) ou celle documentée au CLAUDE.md du projet.

Confirme :
- Le test **échoue** (et n'erreur pas : un import cassé n'est pas un RED valide)
- Le message d'échec est celui attendu
- Il échoue parce que la feature manque (pas à cause d'une typo)

**Le test passe direct ?** Tu testes un comportement existant. Corrige le test.

### GREEN — code minimal

Le code le plus simple qui fait passer le test. Pas de features en plus, pas de refactoring d'autre code, pas d'« amélioration » au-delà du test. YAGNI.

### Vérifier GREEN — le regarder passer

**OBLIGATOIRE.** Relance le fichier de test, puis la suite concernée. Tout vert, sortie propre (pas de warnings nouveaux).

**Le test échoue ?** Corrige le code, pas le test.
**D'autres tests cassent ?** Corrige maintenant.

### REFACTOR — nettoyer

Après le vert seulement : supprimer la duplication, améliorer les noms, extraire des helpers. Les tests restent verts. Aucun comportement ajouté.

## Conventions de test du projet

Le framework, les patterns de mocks et l'emplacement des fichiers de test sont des faits du projet, pas de ce skill. Avant d'écrire le premier test :

- Lis le CLAUDE.md du projet et ses rules de test.
- Copie-adapte un test existant du même type (route, lib, composant) plutôt que d'inventer un pattern.
- Invariants universels :
  - **Jamais la vraie DB ni le vrai réseau** dans les tests unitaires — mocker les frontières.
  - Déclarer les mocks selon les exigences du framework (souvent AVANT les imports du module testé).
  - Réinitialiser les mocks entre les tests.
  - Nommage Given/When/Then ou équivalent lisible.

## Rationalisations courantes

| Excuse | Réalité |
|---|---|
| « Trop simple pour tester » | Le code simple casse aussi. Le test prend 30 secondes. |
| « Je testerai après » | Un test qui passe immédiatement ne prouve rien. |
| « J'ai déjà testé à la main » | Ad-hoc ≠ systématique. Pas de trace, pas de re-run. |
| « Supprimer X heures de travail, c'est du gâchis » | Sunk cost. Garder du code invérifié, c'est de la dette. |
| « Je le garde en référence » | Tu vas l'adapter. C'est du test-after. Supprime. |
| « Le TDD va me ralentir » | Le TDD est plus rapide que le debug en prod. |
| « C'est purement visuel » | Vérifie : si ça touche de la logique, ce n'est pas purement visuel. |

## Red flags — STOP et recommencer

- Code avant test (dans le périmètre obligatoire)
- Test qui passe immédiatement sans explication
- Incapacité d'expliquer pourquoi le test a échoué
- « Juste cette fois »
- Test ajouté pour faire joli sur un changement purement visuel
- Test qui asserte le retour d'un mock

## Checklist de vérification

Avant de marquer la tâche terminée :

- [ ] Chaque fonction/route nouvelle (périmètre TDD) a un test
- [ ] Chaque test a été vu en échec avant l'implémentation
- [ ] Échec pour la raison attendue (feature manquante, pas typo)
- [ ] Code minimal pour passer chaque test
- [ ] Suite complète verte (commande de test du profil, chaque zone touchée)
- [ ] Sortie propre (pas d'erreurs ni warnings nouveaux)
- [ ] Aucun test useless ajouté
- [ ] Changements visuels : vérification visuelle faite, pas de test inutile écrit

## Intégration debugging

Bug trouvé ? Test RED qui le reproduit, puis cycle TDD (voir `forge:systematic-debugging`). Jamais de fix de bug sans test de régression.

## Règle finale

```
Code de production (logique/API/lib/hooks/intégrations) → un test existe et a échoué d'abord
Changement purement visuel → pas de test, vérification visuelle
Sinon → ce n'est pas du TDD
```

Pas d'exception sans l'accord de l'utilisateur.
