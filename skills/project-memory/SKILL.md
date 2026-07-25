---
name: project-memory
description: "À utiliser quand il faut consigner ou retrouver de la mémoire projet — fin de session, décision architecturale, piège/bug surprenant, ou question « qu'avait-on décidé sur X ? ». Décrit le memoryDir du profil (JOURNAL, DECISIONS, GOTCHAS), sa restitution au démarrage et sa curation."
---

# Mémoire projet

Chaque projet équipé de forge maintient une mémoire persistante en markdown, versionnée dans le repo du projet. Elle garde ce que le code et les conventions ne disent pas encore : contexte de session, décisions, pièges actifs, prochaines étapes.

## Layout

La mémoire vit dans le `memoryDir` du profil `.claude/forge.json` (défaut : `docs/memory`) :

```text
<memoryDir>/
|-- JOURNAL.md    # sessions, nouvelles entrées en haut
|-- DECISIONS.md  # décisions architecturales durables
`-- GOTCHAS.md    # pièges actifs et comment les éviter
```

Créer seulement le fichier nécessaire au premier besoin.

## Quand écrire quoi

| Situation | Fichier |
|---|---|
| Fin de session, slice, reprise ou handoff | `JOURNAL.md` |
| Décision structurante avec contexte et raison | `DECISIONS.md` |
| Bug/piège qui risque de revenir | `GOTCHAS.md` |

## Formats

### JOURNAL.md

Entrer les sessions en ordre antichronologique, juste sous le titre principal.

```markdown
## 2026-07-09 — Slice export-csv terminée

**Résumé** : pipeline d'export corrigé, 5 tests verts, gate PASS.

**Décisions prises** :
- Garder le flux d'événements comme seule source de vérité pour les sorties.

**Problèmes rencontrés** :
- Le premier fix touchait aussi une ressource partagée ; lane parallèle annulée.

**Prochaines étapes** :
- Lancer `/forge:check` après la prochaine intégration.
```

### DECISIONS.md

```markdown
## Paralléliser les slices seulement avec isolation

**Contexte** : plusieurs slices peuvent avancer vite, mais deux agents sur le même index git créent des conflits silencieux.

**Décision** : toute slice parallèle utilise un workspace/fork/worktree et une branche dédiée.

**Pourquoi** : l'orchestrateur peut intégrer par diff, vérifier le non-chevauchement puis lancer le gate global.
```

Trois sections obligatoires : **Contexte**, **Décision**, **Pourquoi**. Une décision remplacée est annotée, jamais effacée à chaud.

### GOTCHAS.md

```markdown
- La DB de staging/prod doit être identifiée avant toute écriture — vérifier l'isolation dynamiquement et éviter les tests destructifs sans accord.
- Déclarer les mocks avant les imports du module testé — sinon ils ne mockent rien.
```

Format : `- piège — comment l'éviter`.

## Restitution au démarrage

Le hook du plugin `${CLAUDE_PLUGIN_ROOT}/hooks/session-start.mjs` s'active si `.claude/forge.json` ou le `memoryDir` existe, et injecte au démarrage :

- branche git et nombre de fichiers modifiés ;
- titres récents du journal ;
- gotchas actifs ;
- rappel des commandes `/forge:*`.

Implications :

- Les titres JOURNAL doivent être auto-porteurs.
- Les gotchas les plus importants restent en haut.
- Si le digest mentionne un gotcha dans la zone de travail, lire `GOTCHAS.md` avant de coder.

## Capture

- `/forge:journal` : capture de fin de session.
- `/forge:remember` : capture ponctuelle d'une décision ou d'un piège.

Proposer une capture après une feature livrée, une slice terminée, une décision prise, un bug retors résolu ou une intégration parallèle significative.

## Curation

L'agent `memory-curator` :

- compresse les vieilles entrées du JOURNAL ;
- purge les gotchas obsolètes ;
- annote les décisions remplacées ;
- promeut les patterns récurrents vers DECISIONS/GOTCHAS.

Ne pas purger en passant. La curation est une action explicite.

## Règles

- Écrire en français (ou dans la langue de travail du projet si son CLAUDE.md en décide autrement).
- Committer la mémoire avec `docs(memory): ...` (préfixe `commitPrefix` du profil devant si défini) — voir `forge:commit-conventions`.
- Ne pas dupliquer les conventions du projet : si une mémoire devient permanente, la migrer vers le CLAUDE.md du projet, puis la purger lors d'une curation.
