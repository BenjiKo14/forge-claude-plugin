---
name: receiving-code-review
description: À utiliser dès qu'un retour de code review arrive (humain ou agent reviewer du plugin), AVANT d'appliquer quoi que ce soit. Protocole en 5 étapes — lire, reformuler, vérifier contre le codebase, juger le mérite technique, répondre. Interdit le yes-man (appliquer sans vérifier) ET le rejet silencieux. Skip ONLY quand aucune review n'a été reçue.
---

# Receiving Code Review

Une review est une **entrée**, pas un verdict. Appliquer chaque suggestion sans esprit critique est aussi nocif que les ignorer. Ce skill impose une boucle d'évaluation disciplinée : chaque retour est soit accepté avec preuve, soit réfuté avec raisonnement.

## Principe central

Le reviewer est faillible. Toi aussi. Le but est de converger vers la réponse correcte, pas de gagner ni de céder. **L'accord sans vérification est le même mode d'échec que le rejet sans réflexion.**

## Déclencheurs

- « Le reviewer dit… », « Voici le retour de la review »
- Findings retournés par `code-reviewer`, `spec-reviewer` ou `security-reviewer` (Phase 3 de `forge:running-a-slice`)
- Commentaires de PR GitHub
- « Je dois appliquer ce feedback ? »

## Quand NE PAS activer

- Aucune review reçue → voir `forge:requesting-code-review` d'abord.
- La « review » est un simple 👍 sans contenu actionnable.
- Commentaire de style trivial avec un fix d'un caractère (l'appliquer directement).

## Protocole — 5 étapes, dans l'ordre

### 1. Lire sans réagir

Lire la review **en entier** avant de toucher quoi que ce soit. Ne pas commencer à corriger l'item 1 pendant que l'item 4 est encore non lu — l'item 4 peut changer le sens de l'item 1.

Résister à deux réflexes :
- Le réflexe défensif (« il n'a pas compris le contexte »)
- Le réflexe complaisant (« c'est le reviewer, j'applique »)

Les deux court-circuitent l'étape 2.

### 2. Reformuler chaque item

Pour chaque commentaire, reformuler avec tes propres mots :

> « Le reviewer affirme que `X` cause `Y` parce que `Z`, et propose `W` comme fix. »

Si tu ne peux pas reformuler, tu n'as pas compris. Demander une clarification avant d'agir. Ne jamais inventer une interprétation.

### 3. Vérifier contre le codebase

Pour chaque affirmation, vérifier le code réel, les tests réels, le comportement réel :

- Le fichier/la ligne référencés disent-ils ce que le reviewer affirme ?
- Le changement proposé passe-t-il les tests existants ?
- Le bug allégué est-il reproductible ?
- Le pattern suggéré est-il déjà utilisé ailleurs dans le projet, ou introduirait-il une incohérence avec les conventions du projet (CLAUDE.md + profil) ou les rules du plugin ?

La vérification bat l'autorité. Un reviewer confiant peut regarder du code périmé.

### 4. Juger le mérite technique

Classer chaque item :

| Verdict | Sens | Action |
|---|---|---|
| **Correct + utile** | L'affirmation tient et le fix améliore le code | Appliquer |
| **Correct mais faible valeur** | L'affirmation tient mais le fix est cosmétique ici | Appliquer si pas cher, sinon différer avec rationale |
| **Incorrect** | L'affirmation ne tient pas (tu as vérifié) | Pushback avec preuves |
| **Hors scope** | Vrai mais sans rapport avec ce changement | Acknowledger, tracker à part (backlog journal), ne pas gonfler la slice |

En contexte `running-a-slice`, ce classement se mappe sur BLOCKER (fix immédiat si correct), MAJOR (fix ou justification écrite au journal), MINOR (backlog).

### 5. Répondre — accepter avec preuve ou réfuter avec raisonnement

Pour chaque item, laisser une trace :

- **Accepté** → référencer le commit/la ligne qui le traite, idéalement avec le test qui le couvre désormais.
- **Réfuté** → citer le code, le test, la rule ou la spec qui contredit l'affirmation. Factuel, concis, sans défensive.
- **Différé** → expliquer pourquoi et où c'est tracké (journal, backlog).

Après les fixes : re-lancer le gate (`node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs`) avant de déclarer les items clos — `forge:verification-before-completion`.

## Pushback — la bonne façon

Format invariable :

1. **Reformuler** le point du reviewer.
2. **Citer** la preuve qui le contredit (fichier, ligne, test, rule, spec).
3. **Proposer** une résolution — ta version, la sienne, ou une troisième voie.

### Exemples

**Un reviewer demande un test pour un changement purement CSS :**

> « Tu demandes un test pour un changement d'arrondi sur les cards du dashboard. La politique de tests (`forge:test-driven-development`, section "Quand on n'écrit PAS de test") exclut explicitement les changements purement visuels — classes CSS, espacements, couleurs. Un tel test ne pourrait échouer que sur un détail d'implémentation, ce que la même politique interdit. Je propose une vérification visuelle (ou un smoke test UI si le composant est sur un parcours critique). OK ? »

**Un reviewer propose un fix qui viole un invariant documenté du projet :**

> « Tu proposes de traiter la réponse HTTP directement pour afficher le résultat plus vite. Le CLAUDE.md du projet documente que le flux d'événements est la seule source de vérité pour ces sorties — la requête ne fait que déclencher le pipeline. Traiter la réponse HTTP créerait un double affichage. Je ne l'applique pas ; si la latence est le vrai sujet, ouvrons un item dédié. »

**Un reviewer signale à raison un champ sensible exposé :**

> « Vérifié : `getRoom()` retourne bien l'objet complet sans destructurer, `passwordHash` compris. C'est un BLOCKER légitime (anti-pattern listé au CLAUDE.md du projet). Corrigé en `{ passwordHash: _ph, ...rest }` + test `expect(body).not.toHaveProperty("passwordHash")` — commit abc123. »

Ne jamais dire « tu as tort » sans preuve. Ne jamais dire « bien vu » sans avoir vérifié.

## Anti-patterns

- **Le yes-man** — applique tout pour éviter la friction. Le code dérive vers les préférences du reviewer, pas vers la correction. Coût caché : l'intention de design se perd.
- **Le rejeteur silencieux** — marque les commentaires résolus sans répondre. Le reviewer apprend que son feedback est ignoré et arrête d'investir.
- **Le défenseur** — conteste tout sans vérifier. Perd le temps des deux parties et signale de la mauvaise foi.
- **Le shotgun fixer** — applique tous les diffs suggérés d'un coup sans tests entre chaque. L'un casse quelque chose ; impossible de savoir lequel.
- **Le lecteur sélectif** — traite les commentaires faciles, laisse les durs pour un « plus tard » qui n'arrive jamais.
- **L'escaladeur** — transforme un désaccord technique en conflit de statut. Rester sur le code, pas sur les personnes.

## Renvois

- L'autre côté de la conversation → `forge:requesting-code-review`
- Avant de déclarer les items clos → `forge:verification-before-completion`
- Si un item réfuté révèle une ambiguïté de spec → `forge:writing-specs` pour capturer la résolution
- Si les fixes acceptés dépassent quelques lignes → `forge:writing-plans` pour les séquencer
- Même BLOCKER renvoyé deux fois après un fix → escalade per `forge:running-a-slice`
