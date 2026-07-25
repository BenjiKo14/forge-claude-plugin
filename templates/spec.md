---
slug: <slug>
date: YYYY-MM-DD
status: draft-awaiting-user-review
author: <nom>
---

# <Feature> — Design Document

## 1. Goal

<Une phrase : le problème résolu et pour qui.>

## 2. Scope (in / out)

**In :**
- …

**Out :**
- …

## 3. Non-goals

<Ce qu'on choisit délibérément de NE PAS faire, même si c'est tentant — et pourquoi.>

## 4. Architecture

<Vue d'ensemble : où ça vit dans l'arborescence du projet, interactions avec l'existant (auth, données, services externes — voir le CLAUDE.md du projet). 2-5 phrases + schéma ASCII si utile. Chaque élément en scope cite son analogue existant (**Parité existant** : `file:line`) ou une D-decision justifiant la nouveauté.>

## 5. Components

<Par composant / module : responsabilité, fichier, props ou signature publique. Une ligne ou un petit bloc chacun.>

| Composant | Fichier | Responsabilité |
|---|---|---|
| | | |

## 6. Data flow

<Le chemin d'une requête : client → API → lib → DB / service externe → retour. Signaler explicitement toute source de vérité non évidente (event bus, canal temps réel, cache) — voir le CLAUDE.md du projet pour les contrats en place.>

## 7. Error handling

<Modes de panne et comportement attendu : fallbacks, rate limiting, validation des entrées, codes d'erreur. Pas d'échec silencieux.>

## 8. Testing

> **Politique pragmatique (rule `testing.md` du plugin forge)** : TDD obligatoire (red → green) pour logique métier, routes API, libs, hooks custom, webhooks, auth, validation. **Pas de tests** pour le purement visuel, les textes/traductions, le réordonnancement de markup. Tests useless interdits (test qui ne vérifie que son mock, test d'implémentation, snapshots fragiles, doublons).

- Fichiers de test prévus : <selon les conventions du projet — copier l'emplacement d'un test voisin>
- Cas clés (Given/When/Then) :
  - Given … When … Then …
- Hors périmètre de test (visuel/textes) : …

## 9. Open questions

<Questions encore ouvertes nécessitant l'arbitrage de l'utilisateur. Si aucune : `_Aucune._`>
