---
name: brainstorming
description: À utiliser AVANT tout travail créatif — nouvelle feature, nouveau composant, nouvelle route API, modification de comportement. Explore l'intention, les contraintes et le design via un dialogue avant toute implémentation.
---

# Brainstorming — transformer une idée en design validé

Transformer les idées en designs complets via un dialogue collaboratif naturel. Comprendre d'abord le contexte projet, poser les questions une par une, puis présenter le design et obtenir l'approbation de l'utilisateur.

<HARD-GATE>
N'invoque AUCUN skill d'implémentation, n'écris AUCUN code, ne scaffolde RIEN tant que tu n'as pas présenté un design et que l'utilisateur ne l'a pas approuvé. Ceci s'applique à TOUT projet, quelle que soit sa simplicité perçue.
</HARD-GATE>

## Mode cadrage initial de slice

Quand `forge:running-a-slice` invoque ce skill, utiliser le mode **cadrage initial de slice** au tout début du pipeline, avant `architect`, avant `plan-writer`, avant tout marquage 🟡 et avant RED/GREEN.

Objectif : cadrer simplement l'intention, les ambiguïtés et les risques. Ne pas réécrire la spec, ne pas écrire de plan, ne pas committer. Lire seulement le contexte nécessaire : demande utilisateur, slug, roadmap active, plan de la slice s'il existe déjà, spec associée si elle existe, et éventuellement quelques fichiers ou patterns si une hypothèse est risquée.

Une fois ce cadrage fait, le reste de la slice doit se dérouler automatiquement : `architect` si une spec manque, puis `plan-writer` si un plan manque, puis RED/GREEN/reviews. Ne pas relancer un second brainstorming dans Phase 0.

Sortie attendue :

```md
## Intent
<une phrase>

## Verdict
GO | GO-WITH-QUESTIONS | BLOCKED

## Questions
- <question ou _None_>

## Assumptions
- <assumption ou _None_>

## Risks
- <risque + impact ou _None_>

## Suggested next step
<action concrète pour l'orchestrateur>
```

- `GO` : la slice est claire, l'orchestrateur peut continuer.
- `GO-WITH-QUESTIONS` : en interactif, poser 1 à 3 questions courtes avant de continuer ; en autonome, transformer ces questions en assumptions explicites et les noter dans le journal.
- `BLOCKED` : ne pas commencer la slice ; il manque une décision, la spec contredit le plan, ou le plan permettrait d'implémenter la mauvaise chose.

Exception : si l'utilisateur demande explicitement de foncer (`fonce`, `go`, `sans brainstorming`, `skip brainstorming`, `--no-brainstorm`) ou si l'orchestrateur peut justifier que la demande est très claire et sans risque, le cadrage peut être sauté. Dans ce cas, noter la raison du skip dans le journal de slice.

## Anti-pattern : « C'est trop simple pour mériter un design »

Tout passe par ce processus. Un toggle dans un dashboard, une option de configuration structurante, une route API d'une ligne — tout. Les projets « simples » sont précisément ceux où les hypothèses non examinées coûtent le plus. Le design peut être court (quelques phrases), mais tu DOIS le présenter et obtenir l'approbation.

## Checklist

Crée une tâche pour chacun de ces items et complète-les dans l'ordre :

1. **Explorer le contexte projet** — fichiers concernés, conventions du projet (CLAUDE.md + profil `.claude/forge.json`), commits récents, patterns existants
2. **Poser les questions clarifiantes** — une à la fois : objectif, contraintes, critères de succès
3. **Proposer 2-3 approches** — avec trade-offs et ta recommandation
4. **Présenter le design** — par sections proportionnées à leur complexité, validation après chaque section
5. **Écrire la spec** — dans `docs/pipeline/specs/<sujet>.md` (format : `forge:writing-specs`) et committer
6. **Self-review de la spec** — placeholders, contradictions, ambiguïtés, scope (voir ci-dessous)
7. **L'utilisateur relit la spec** — demander la relecture du fichier avant de continuer
8. **Transition vers l'implémentation** — invoquer `forge:writing-plans`

## Flux

```
Explorer le contexte projet
        │
        ▼
Questions clarifiantes (une par une)
        │
        ▼
Proposer 2-3 approches + recommandation
        │
        ▼
Présenter le design par sections ◄────┐
        │                             │ non, réviser
        ▼                             │
L'utilisateur approuve ? ─────────────┘
        │ oui
        ▼
Écrire la spec (docs/pipeline/specs/) ◄──┐
        │                                   │ changements demandés
        ▼                                   │
Self-review → l'utilisateur relit ? ────────┘
        │ approuvé
        ▼
Invoquer forge:writing-plans   ← ÉTAT TERMINAL
```

**L'état terminal est l'invocation de `forge:writing-plans`.** Aucun autre skill d'implémentation n'est invoqué après le brainstorming.

## Le processus

**Comprendre l'idée :**

- Inspecte d'abord l'état du projet (fichiers, `docs/`, commits récents, anti-patterns des conventions du projet).
- Avant de poser des questions de détail, évalue le scope : si la demande couvre plusieurs sous-systèmes indépendants (ex. « refonte du dashboard + nouveau module de facturation + refonte des notifications »), signale-le immédiatement et aide à décomposer en sous-projets. Chaque sous-projet aura son propre cycle spec → plan → implémentation.
- Pose les questions **une par une**. QCM de préférence (plus facile à répondre), questions ouvertes acceptées.
- Une seule question par message — si un sujet en demande plusieurs, découpe.
- Focus : objectif, contraintes, critères de succès.

**Explorer les approches :**

- Propose 2-3 approches différentes avec leurs trade-offs.
- Présente-les de manière conversationnelle, en menant avec ta recommandation et son pourquoi.
- Pense aux spécificités du projet : invariants métier, contraintes d'infrastructure, contrats existants — tout ce que documentent le CLAUDE.md et le profil.

**Présenter le design :**

- Proportionne chaque section à sa complexité : quelques phrases si trivial, 200-300 mots si nuancé.
- Demande après chaque section si c'est correct jusque-là.
- Couvre : architecture, composants, flux de données, gestion d'erreurs, tests (selon la politique pragmatique de `forge:test-driven-development`).
- Sois prêt à revenir en arrière si quelque chose ne tient pas.

**Design pour l'isolation et la clarté :**

- Découpe en unités à responsabilité unique, interfaces nettes, testables indépendamment.
- Pour chaque unité : que fait-elle, comment l'utilise-t-on, de quoi dépend-elle ?
- Peut-on comprendre une unité sans lire ses internes ? Changer ses internes sans casser les consommateurs ? Sinon, les frontières sont à revoir.

**Dans le code existant :**

- Suis les patterns établis du projet (structure de dossiers, découpage par domaine, emplacement des accès données).
- Si du code existant pose problème pour le travail en cours (fichier devenu trop gros, frontières floues), inclus une amélioration ciblée dans le design.
- Ne propose pas de refactoring sans rapport. Reste focalisé sur l'objectif.

## Après le design

**Spec :** écris le design validé selon `forge:writing-specs` dans `docs/pipeline/specs/<sujet>.md` et committe-le (`<commitPrefix> docs(specs): ...` — voir `forge:commit-conventions`).

**Self-review de la spec :**

1. **Scan placeholders** : « TBD », « TODO », sections incomplètes, exigences vagues ? Corrige.
2. **Cohérence interne** : des sections se contredisent ? L'architecture correspond aux features décrites ?
3. **Scope** : assez focalisé pour un seul plan d'implémentation, ou à décomposer ?
4. **Ambiguïté** : une exigence interprétable de deux façons ? Tranche et rends-la explicite.

Corrige inline. Pas de re-review — corrige et avance.

**Gate utilisateur :**

> « Spec écrite et committée dans `<chemin>`. Relis-la et dis-moi si tu veux des changements avant qu'on passe au plan d'implémentation. »

Attends la réponse. Changements demandés → applique et re-self-review. N'avance qu'après approbation.

**Implémentation :** invoque `forge:writing-plans`. Aucun autre skill.

## Principes clés

- **Une question à la fois** — ne pas submerger.
- **QCM de préférence** — plus rapide à trancher.
- **YAGNI sans pitié** — éliminer les features inutiles de tous les designs.
- **Explorer les alternatives** — toujours 2-3 approches avant de trancher.
- **Validation incrémentale** — présenter, valider, avancer.
- **Flexibilité** — revenir en arrière dès qu'un point ne tient pas.
