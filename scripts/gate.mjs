#!/usr/bin/env node
// forge plugin — gate mécanique config-driven.
// Étapes séquentielles lues depuis le profil projet `.claude/forge.json` (gate.steps),
// sinon auto-détectées (package.json scripts test/lint/build ; pytest si projet Python).
// Node ESM, aucune dépendance npm. Émet un JSON sur stdout, des lignes de progression sur stderr.
//
// Usage :
//   node ${CLAUDE_PLUGIN_ROOT}/scripts/gate.mjs [--skip=name1,name2] [--strict] [--list]
//
// Sortie stdout : { verdict: "PASS"|"FAIL", steps: [{ name, status, durationMs, summary, failOutput? }] }
//   status : PASS | FAIL | SKIP | INFO (INFO = étape `blocking: false` en échec — non bloquante)
// Exit code : 0 si verdict PASS, 1 sinon.
//
// Options :
//   --skip=a,b   sauter les étapes nommées
//   --strict     rend bloquantes les étapes informatives (blocking: false → FAIL en cas d'échec)
//   --list       imprime les étapes résolues (JSON) sans les lancer

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const TAIL_LINES = 50;
const SUMMARY_MAX = 200;

// ---- Helpers ---------------------------------------------------------------

function norm(s) {
  return s.replace(/\s+/g, ' ').trim();
}

function tail(text, n = TAIL_LINES) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const kept = lines.slice(-n);
  const omitted = lines.length - kept.length;
  const body = kept.join('\n').trim();
  return omitted > 0 ? `[… ${omitted} ligne(s) tronquée(s) …]\n${body}` : body;
}

// Dernière ligne non vide de la sortie combinée — résumé générique d'une commande.
export function lastMeaningfulLine(text) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => norm(l))
    .filter(Boolean);
  const last = lines[lines.length - 1] ?? null;
  return last ? last.slice(0, SUMMARY_MAX) : null;
}

function runCommand(command, cwd) {
  const t0 = Date.now();
  const res = spawnSync(command, {
    cwd,
    encoding: 'utf8',
    shell: true,
    maxBuffer: 64 * 1024 * 1024,
  });
  let stderr = res.stderr ?? '';
  if (res.error) {
    stderr += `\n[gate] erreur de lancement : ${res.error.message ?? String(res.error)}`;
  }
  return {
    exitCode: res.error ? 1 : (res.status ?? 1),
    stdout: res.stdout ?? '',
    stderr,
    durationMs: Date.now() - t0,
  };
}

// ---- Racine du projet --------------------------------------------------------

// Remonte depuis startDir jusqu'à trouver `.claude/forge.json` ; fallback : `.git`.
export function findProjectRoot(startDir) {
  const start = resolve(startDir);
  for (const marker of [join('.claude', 'forge.json'), '.git']) {
    let dir = start;
    for (;;) {
      if (existsSync(join(dir, marker))) return dir;
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return null;
}

export function loadProfile(root) {
  const profilePath = join(root, '.claude', 'forge.json');
  if (!existsSync(profilePath)) return null;
  try {
    return JSON.parse(readFileSync(profilePath, 'utf8'));
  } catch (e) {
    process.stderr.write(
      `[gate] AVERTISSEMENT : .claude/forge.json illisible (${e.message}) — bascule en auto-détection\n`
    );
    return null;
  }
}

// ---- Résolution des étapes -----------------------------------------------------

// Depuis le profil : gate.steps = [{ name, cwd, command, blocking }].
export function stepsFromProfile(profile) {
  const raw = profile?.gate?.steps;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const steps = [];
  for (const s of raw) {
    if (!s || typeof s.name !== 'string' || typeof s.command !== 'string') {
      process.stderr.write(
        `[gate] AVERTISSEMENT : étape de profil invalide ignorée (name et command requis) : ${JSON.stringify(s)}\n`
      );
      continue;
    }
    steps.push({
      name: s.name.trim(),
      cwd: typeof s.cwd === 'string' && s.cwd ? s.cwd : '.',
      command: s.command,
      blocking: s.blocking !== false,
    });
  }
  return steps.length > 0 ? steps : null;
}

// Interpréteur Python du projet : venv local d'abord, sinon python du PATH.
function resolvePython(root) {
  const candidates = [
    join(root, '.venv', 'Scripts', 'python.exe'),
    join(root, '.venv', 'bin', 'python'),
  ];
  const found = candidates.find((p) => existsSync(p));
  return found ? `"${found}"` : 'python';
}

function hasRequirementsFile(root) {
  try {
    return readdirSync(root).some((n) => /^requirements[^/\\]*\.txt$/i.test(n));
  } catch {
    return false;
  }
}

// Sans profil : auto-détection depuis les marqueurs du projet.
//   package.json scripts test/lint/build → étapes npm (lint non bloquant)
//   pyproject.toml | pytest.ini | requirements*.txt → étape pytest
export function autoDetectSteps(root) {
  const steps = [];

  const pkgPath = join(root, 'package.json');
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
      const scripts = pkg.scripts ?? {};
      if (scripts.test) steps.push({ name: 'test', cwd: '.', command: 'npm test', blocking: true });
      if (scripts.lint) steps.push({ name: 'lint', cwd: '.', command: 'npm run lint', blocking: false });
      if (scripts.build) steps.push({ name: 'build', cwd: '.', command: 'npm run build', blocking: true });
    } catch {
      process.stderr.write('[gate] AVERTISSEMENT : package.json illisible — étapes npm non détectées\n');
    }
  }

  if (
    existsSync(join(root, 'pyproject.toml')) ||
    existsSync(join(root, 'pytest.ini')) ||
    hasRequirementsFile(root)
  ) {
    steps.push({
      name: 'pytest',
      cwd: '.',
      command: `${resolvePython(root)} -m pytest -q`,
      blocking: true,
    });
  }

  return steps;
}

export function resolveSteps(root, profile) {
  const fromProfile = stepsFromProfile(profile);
  if (fromProfile) return { source: 'profile', steps: fromProfile };
  return { source: 'auto', steps: autoDetectSteps(root) };
}

// ---- Exécution d'une étape ------------------------------------------------------

function runStep(step, root, strict) {
  const cwd = resolve(root, step.cwd);
  if (!existsSync(cwd)) {
    return {
      name: step.name,
      status: 'SKIP',
      durationMs: 0,
      summary: `cwd « ${step.cwd} » introuvable — étape sautée`,
    };
  }
  const res = runCommand(step.command, cwd);
  const combined = `${res.stdout}\n${res.stderr}`;
  const summaryLine = lastMeaningfulLine(combined);

  if (res.exitCode === 0) {
    return {
      name: step.name,
      status: 'PASS',
      durationMs: res.durationMs,
      summary: summaryLine ?? `${step.command} — exit 0`,
    };
  }
  if (!step.blocking && !strict) {
    return {
      name: step.name,
      status: 'INFO',
      durationMs: res.durationMs,
      summary: `${summaryLine ?? `${step.command} — exit ${res.exitCode}`} — informatif, non bloquant (utiliser --strict pour rendre bloquant)`,
    };
  }
  return {
    name: step.name,
    status: 'FAIL',
    durationMs: res.durationMs,
    summary:
      (summaryLine ?? `${step.command} — exit ${res.exitCode}`) +
      (!step.blocking && strict ? ' (mode --strict)' : ''),
    failOutput: tail(combined),
  };
}

// ---- CLI --------------------------------------------------------------------

export function parseArgs(args) {
  const out = { skip: new Set(), strict: false, list: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--strict') { out.strict = true; continue; }
    if (a === '--list') { out.list = true; continue; }
    if (a.startsWith('--skip=')) { addSkips(out.skip, a.slice('--skip='.length)); continue; }
    if (a === '--skip' && args[i + 1]) { addSkips(out.skip, args[++i]); continue; }
    process.stderr.write(`[gate] flag inconnu ignoré : ${a}\n`);
  }
  return out;
}

function addSkips(set, csv) {
  for (const raw of csv.split(',')) {
    const name = raw.trim();
    if (name) set.add(name.toLowerCase());
  }
}

// ---- Main -------------------------------------------------------------------

function emit(report, exitCode) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exit(exitCode);
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  const root = findProjectRoot(process.cwd());
  if (!root) {
    process.stderr.write(
      `[gate] ERREUR : aucune racine de projet trouvée en remontant depuis ${process.cwd()} ` +
        `(cherche .claude/forge.json, puis .git). Lancer le gate depuis le projet, ` +
        `ou l'initialiser avec /forge:init.\n`
    );
    emit(
      {
        verdict: 'FAIL',
        error: `racine du projet introuvable depuis ${process.cwd()} (.claude/forge.json ou .git)`,
        steps: [],
      },
      1
    );
    return;
  }

  const profile = loadProfile(root);
  const { source, steps: resolved } = resolveSteps(root, profile);
  process.stderr.write(
    `[gate] racine du projet : ${root} (étapes : ${source === 'profile' ? 'profil .claude/forge.json' : 'auto-détection'})\n`
  );

  if (args.list) {
    emit({ root, source, steps: resolved }, 0);
    return;
  }

  if (resolved.length === 0) {
    process.stderr.write(
      '[gate] ERREUR : aucune étape résolue — ni gate.steps dans le profil, ni scripts npm test/lint/build, ' +
        'ni projet Python détectés. Configurer gate.steps via /forge:init.\n'
    );
    emit({ verdict: 'FAIL', error: 'aucune étape de gate résolue', steps: [] }, 1);
    return;
  }

  const known = resolved.map((s) => s.name.toLowerCase());
  for (const skipped of args.skip) {
    if (!known.includes(skipped)) {
      process.stderr.write(
        `[gate] étape inconnue dans --skip : « ${skipped} » (étapes : ${resolved.map((s) => s.name).join(', ')})\n`
      );
    }
  }

  const steps = [];
  for (const step of resolved) {
    if (args.skip.has(step.name.toLowerCase())) {
      steps.push({ name: step.name, status: 'SKIP', durationMs: 0, summary: 'sauté via --skip' });
      process.stderr.write(`[gate] ${step.name} — SKIP (--skip)\n`);
      continue;
    }
    process.stderr.write(`[gate] ${step.name} — démarrage… (${step.command})\n`);
    const result = runStep(step, root, args.strict);
    steps.push(result);
    process.stderr.write(
      `[gate] ${step.name} — ${result.status} (${(result.durationMs / 1000).toFixed(1)}s) ${result.summary}\n`
    );
  }

  const verdict = steps.some((s) => s.status === 'FAIL') ? 'FAIL' : 'PASS';
  process.stderr.write(`[gate] verdict : ${verdict}\n`);
  emit({ verdict, steps }, verdict === 'PASS' ? 0 : 1);
}

function isDirectInvocation() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = resolve(process.argv[1]);
  return process.platform === 'win32'
    ? self.toLowerCase() === invoked.toLowerCase()
    : self === invoked;
}

if (isDirectInvocation()) {
  main();
}
