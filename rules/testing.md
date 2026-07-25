# Rule — Tests : politique pragmatique (toujours active)

## Quand le TDD est OBLIGATOIRE (red → green → refactor)

Logique métier, routes/endpoints API, libs partagées, hooks custom, webhooks, auth, validation, tout code qui touche à l'argent ou aux quotas. Le test échoue D'ABORD, le code minimal le fait passer ENSUITE.

## Quand on n'écrit PAS de test

- **Changements purement visuels** : CSS, classes utilitaires, espacements, couleurs, tailles, layout — vérification visuelle (ou QA UI du projet) suffit.
- Textes / clés de traduction (ajout ou modification).
- Réordonnancement de markup sans logique nouvelle.

## Tests useless — INTERDITS

- Un test qui ne vérifie que son propre mock (le mock retourne X, le test vérifie X — il ne teste rien).
- Tester l'implémentation au lieu du **comportement observable** (ex. vérifier qu'une méthode interne a été appelée alors que la sortie suffit).
- Snapshots fragiles de gros arbres de rendu.
- Doublon d'un test existant sous un autre nom.
- Getters/setters/pass-through triviaux.

## Principes transverses (quel que soit le framework)

- **Jamais la vraie DB ni les vrais services externes** dans les tests unitaires — mocks/fakes systématiques.
- Nommage lisible en Given/When/Then (ou équivalent du projet).
- Mocks réinitialisés entre les tests (pas d'état qui fuit).
- Emplacement et conventions des fichiers de test = ceux du projet — copier un test voisin existant avant d'en inventer un.

## Conventions du projet

Le framework de test, les patterns de mock concrets et l'arborescence des fichiers de test sont des faits projet → voir le CLAUDE.md du projet (et les tests existants, qui font référence).
