---
name: systematic-debugging
description: À utiliser quand tu rencontres un bug, un test qui échoue ou un comportement inattendu, AVANT de proposer un fix. Impose la discipline reproduire → lire le code → UNE hypothèse → test ciblé → régression RED → fix minimal → vérifier. Interdit les changements en rafale.
---

# Systematic Debugging

Un bug est une hypothèse à réfuter, pas une énigme à brute-forcer. Ce skill impose une boucle qui garde le debug économe, traçable et sans modifications spéculatives.

## Déclencheurs (exemples)

- « Ça ne marche pas », « it doesn't work »
- « Le test X échoue », « ce test échoue depuis... »
- « J'ai cette erreur : ... », stack trace, assertion failure
- « Ça marchait avant, plus maintenant »
- « Comportement bizarre en preview/prod »
- « Pourquoi X arrive ? »
- « La donnée n'arrive pas côté client », « le webhook est rejoué », « le job ne se déclenche pas », « le compteur est faux »

## Quand NE PAS activer

- L'utilisateur a déjà le fix d'une ligne en main et veut juste l'appliquer.
- Question purement en lecture (« comment marche cette fonction ? »).
- Erreur de compilation avec fix explicite suggéré par le compilateur.
- Demande de feature, pas investigation de défaut.

## Délégation possible

Pour une investigation longue ou parallèle au travail en cours, dispatch l'agent `debugger` :

```
Agent({ subagent_type: "debugger", prompt: "<symptôme exact, commande de repro, fichiers suspects, sortie d'erreur verbatim>" })
```

Le debugger suit ce même protocole et rend : cause confirmée + test de régression RED + fix minimal proposé.

## Protocole

### 1. Reproduire — obtenir un déclencheur déterministe

Avant toute hypothèse, tu dois pouvoir faire apparaître le bug à la demande.

- Identifie la commande, l'input ou la séquence exacte qui le déclenche.
- Capture l'échec observable (message d'erreur, mauvaise sortie, side effect manquant).
- Re-lance au moins deux fois pour confirmer le déterminisme.
- Si non déterministe (fréquent avec le temps réel, les WebSockets, le timing, la concurrence), note le taux d'échec avant de continuer.

Si tu ne peux pas reproduire, le bug n'est pas « corrigé » — il est « caché ». Stop : collecte plus de données (logs de la plateforme, événements, version, env preview vs prod) avant de deviner.

### 2. Lire le code — UNE hypothèse à la fois

Lis réellement le code impliqué (pas en diagonale). Puis énonce **une seule** cause plausible en une phrase :

> « Je pense que le composant ne reçoit rien parce que la subscription est guardée par une condition de mode, et que le mode a basculé entre l'abonnement et la publication. »

Une hypothèse doit être :

- **Falsifiable** — il existe une observation qui la réfuterait.
- **Spécifique** — elle nomme une fonction, un fichier, une condition. Pas « quelque chose dans le pipeline ».
- **Singulière** — deux idées ? Teste d'abord la moins chère.

Jamais de modification de code sur un vague pressentiment. Si tu ne peux pas énoncer l'hypothèse, tu n'es pas en train de débugger — tu es encore en train d'investiguer.

### 3. Test ciblé — réfuter ou confirmer

Conçois la plus petite sonde qui distingue l'hypothèse de ses alternatives :

- Un log au point suspecté
- Un test unitaire qui asserte la valeur suspectée fausse
- Un diff entre l'état intermédiaire attendu et réel
- Pour un flux d'événements : logger les événements reçus côté consommateur avant d'accuser le producteur

Lance-la. Lis la sortie réelle. Deux issues :

- **Réfutée** → jette l'hypothèse, formules-en une nouvelle (retour à l'étape 2).
- **Confirmée** → étape 4.

Ne saute pas cette étape « parce que c'est évident ». Les bugs évidents sont ceux qui prennent trois jours.

### 4. Régression RED + fix minimal + vérifier

Une fois la cause confirmée :

1. Écris un test RED qui reproduit le bug au niveau unitaire (voir `forge:test-driven-development` — conventions de test du projet). Regarde-le échouer.
2. Applique le **plus petit** changement qui le passe au GREEN.
3. Re-lance la reproduction originale de l'étape 1 — elle doit maintenant passer.
4. Re-lance la suite concernée (commande de test du profil, chaque zone touchée) — rien d'autre ne doit casser. Voir `forge:verification-before-completion`.

Le test de régression est non négociable : sans lui, le même bug reviendra et tu ne le verras pas.

## Anti-patterns

- **Shotgun debugging** — changer plusieurs choses à la fois et relancer. Si ça passe, tu ne sais pas pourquoi ; si ça casse, tu ne sais pas quel changement.
- **Multi-hypothèses** — « c'est soit A, soit B, soit C, je corrige les trois ». Non : une hypothèse, un test, dans l'ordre du moins cher.
- **Print-and-pray** — des logs partout sans hypothèse. Tu vas te noyer dans le bruit.
- **« Je vais juste essayer X »** — X est une hypothèse. Nomme-la avant de taper.
- **Fix sans repro** — déclarer corrigé sans avoir jamais vu le bug échouer dans ton shell.
- **Defensive coding** — ajouter un guard/try-catch qui cache la valeur fausse au lieu de la corriger à la source. Les échecs silencieux sont des bugs.
- **Corriger le symptôme** — `?? defaultValue` sur un null qui n'aurait jamais dû exister.
- **Skip de la régression** — « le fix est évident, pas besoin de test ». Le prochain refactor réintroduira le bug.

## Anti-anti-pattern

Ne transforme pas le debug en cérémonie. Une typo d'une ligne avec stack trace claire et déjà couverte par un test existant n'exige pas de section hypothèse formelle. Jugement : le protocole est obligatoire quand la cause est incertaine, optionnel quand elle ne l'est pas.

## Liens avec les autres skills

- Avant de déclarer le bug corrigé → `forge:verification-before-completion` (lance la repro, colle la sortie).
- Pour le test de régression → `forge:test-driven-development` (RED avant GREEN, même pour les bugfixes).
- Si l'investigation révèle une spec manquante → `forge:writing-specs`.
- Si le fix dépasse quelques lignes → `forge:writing-plans` pour le découper.
