#!/usr/bin/env node
// forge plugin — auto-vérification du plugin (backend de /forge:lint).
// Node ESM, aucune dépendance npm. Vérifie depuis la racine du plugin (dirname du script /..) :
//   1. agents/*.md          → frontmatter avec name (= nom de fichier), description non vide, tools
//   2. skills/*/SKILL.md    → frontmatter avec name (= nom du dossier), description non vide
//   3. commands/*.md        → frontmatter avec description
//   4. hooks/hooks.json     → JSON valide + chaque ${CLAUDE_PLUGIN_ROOT}/hooks/<fichier> existe
//   5. références croisées  → forge:<skill> → skills/<skill>/ ; /forge:<cmd> → commands/<cmd>.md ;
//                             subagent_type → agents/<agent>.md
//   6. templates/           → spec, plan, journal, memory-entry, forge.json présents
//
// Usage :
//   node ${CLAUDE_PLUGIN_ROOT}/scripts/lint-plugin.mjs
//
// Sortie stdout : { verdict: "PASS"|"FAIL", issues: [{ severity: "error"|"warning", file, message }] }
// Exit code : 0 si aucune erreur (warnings seuls = exit 0), 1 sinon.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_TEMPLATES = ['spec.md', 'plan.md', 'journal.md', 'memory-entry.md', 'forge.json'];

// subagent_type intégrés à Claude Code — pas des agents du plugin.
const BUILTIN_SUBAGENTS = new Set(['general-purpose', 'Explore', 'Plan', 'claude', 'claude-code-guide']);

// ---- Collecte des issues (dédupliquée) ---------------------------------------

const issues = [];
const seen = new Set();

function pushIssue(severity, file, message) {
  const key = `${severity}|${file}|${message}`;
  if (seen.has(key)) return;
  seen.add(key);
  issues.push({ severity, file, message });
}

const error = (file, message) => pushIssue('error', file, message);
const warning = (file, message) => pushIssue('warning', file, message);

// ---- Helpers FS ---------------------------------------------------------------

function read(absPath) {
  return readFileSync(absPath, 'utf8');
}

function mdFilesIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => extname(n) === '.md');
}

function dirsIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory());
}

function mdFilesRecursive(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(abs).isDirectory()) {
      out.push(...mdFilesRecursive(abs, rel));
    } else if (extname(name) === '.md') {
      out.push({ rel, abs });
    }
  }
  return out;
}

// ---- Frontmatter YAML-lite -----------------------------------------------------

// Parse le bloc « --- … --- » en tête de fichier. Retourne { clé: valeur } ou null.
// Les valeurs en bloc (listes, indentation) sont concaténées sur la clé courante,
// ce qui suffit pour les checks de présence / non-vacuité.
export function parseFrontmatter(content) {
  const lines = content.split(/\r?\n/);
  if ((lines[0] ?? '').trim() !== '---') return null;
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') { end = i; break; }
  }
  if (end === -1) return null;

  const fields = {};
  let currentKey = null;
  for (let i = 1; i < end; i++) {
    const line = lines[i];
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (m && !/^\s/.test(line)) {
      currentKey = m[1];
      fields[currentKey] = m[2].trim().replace(/^['"]|['"]$/g, '').trim();
    } else if (currentKey !== null && line.trim() !== '') {
      const chunk = line.trim();
      fields[currentKey] = fields[currentKey] ? `${fields[currentKey]} ${chunk}` : chunk;
    }
  }
  return fields;
}

// ---- Checks ---------------------------------------------------------------------

function checkAgents() {
  const dir = join(PLUGIN_ROOT, 'agents');
  const names = new Set();
  if (!existsSync(dir)) {
    error('agents/', 'dossier agents/ introuvable à la racine du plugin');
    return names;
  }
  for (const fileName of mdFilesIn(dir)) {
    const rel = `agents/${fileName}`;
    const expected = basename(fileName, '.md');
    names.add(expected);
    const fm = parseFrontmatter(read(join(dir, fileName)));
    if (!fm) { error(rel, 'frontmatter YAML manquant (bloc --- … --- en tête de fichier)'); continue; }
    if (!fm.name) error(rel, 'champ frontmatter `name` manquant ou vide');
    else if (fm.name !== expected) error(rel, `\`name: ${fm.name}\` ≠ nom de fichier attendu « ${expected} »`);
    if (!fm.description) error(rel, 'champ frontmatter `description` manquant ou vide');
    if (!('tools' in fm)) error(rel, 'champ frontmatter `tools` manquant');
  }
  return names;
}

function checkSkills() {
  const dir = join(PLUGIN_ROOT, 'skills');
  const names = new Set();
  if (!existsSync(dir)) {
    error('skills/', 'dossier skills/ introuvable à la racine du plugin');
    return names;
  }
  for (const skillDir of dirsIn(dir)) {
    names.add(skillDir);
    const rel = `skills/${skillDir}/SKILL.md`;
    const abs = join(dir, skillDir, 'SKILL.md');
    if (!existsSync(abs)) { error(rel, 'SKILL.md manquant dans le dossier de la skill'); continue; }
    const fm = parseFrontmatter(read(abs));
    if (!fm) { error(rel, 'frontmatter YAML manquant'); continue; }
    if (!fm.name) error(rel, 'champ frontmatter `name` manquant ou vide');
    else if (fm.name !== skillDir) error(rel, `\`name: ${fm.name}\` ≠ nom du dossier « ${skillDir} »`);
    if (!fm.description) error(rel, 'champ frontmatter `description` manquant ou vide');
  }
  return names;
}

function checkCommands() {
  const dir = join(PLUGIN_ROOT, 'commands');
  const names = new Set();
  if (!existsSync(dir)) {
    error('commands/', 'dossier commands/ introuvable à la racine du plugin');
    return names;
  }
  for (const fileName of mdFilesIn(dir)) {
    const rel = `commands/${fileName}`;
    names.add(basename(fileName, '.md'));
    const fm = parseFrontmatter(read(join(dir, fileName)));
    if (!fm) { error(rel, 'frontmatter YAML manquant'); continue; }
    if (!fm.description) error(rel, 'champ frontmatter `description` manquant ou vide');
  }
  return names;
}

function checkHooks() {
  const rel = 'hooks/hooks.json';
  const abs = join(PLUGIN_ROOT, 'hooks', 'hooks.json');
  if (!existsSync(abs)) {
    error(rel, 'hooks/hooks.json introuvable');
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(read(abs));
  } catch (e) {
    error(rel, `JSON invalide : ${e.message}`);
    return;
  }
  // Collecte récursive de toutes les valeurs `command`.
  const commands = [];
  (function walk(node) {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (node && typeof node === 'object') {
      if (typeof node.command === 'string') commands.push(node.command);
      Object.values(node).forEach(walk);
    }
  })(parsed);
  if (commands.length === 0) {
    warning(rel, 'aucune commande de hook trouvée dans hooks.json');
  }
  const refRe = /\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/([A-Za-z0-9._-]+)/g;
  for (const cmd of commands) {
    let m;
    const re = new RegExp(refRe.source, 'g');
    while ((m = re.exec(cmd)) !== null) {
      if (!existsSync(join(PLUGIN_ROOT, 'hooks', m[1]))) {
        error(rel, `la commande référence hooks/${m[1]} qui n'existe pas`);
      }
    }
  }
}

// Références croisées dans commands/ et skills/ :
//   - `forge:<nom>` sans slash → doit être une skill (skills/<nom>/)
//   - `/forge:<nom>`           → doit être une commande (commands/<nom>.md)
//   - `subagent_type: <nom>`   → doit être un agent (agents/<nom>.md) ou un builtin
function checkCrossRefs(agents, skills, commands) {
  const files = [
    ...mdFilesIn(join(PLUGIN_ROOT, 'commands')).map((n) => ({
      rel: `commands/${n}`,
      abs: join(PLUGIN_ROOT, 'commands', n),
    })),
    ...mdFilesRecursive(join(PLUGIN_ROOT, 'skills'), 'skills').map((f) => ({ rel: f.rel, abs: f.abs })),
  ];

  // (?![a-z0-9:-]) : exige une fin de nom nette — empêche les matchs partiels
  // par backtracking et exclut les identifiants composés type `forge:room:{id}`.
  const skillRefRe = /(\/?)forge:([a-z][a-z0-9-]*)(?![a-z0-9:-])/g;
  const subagentRe = /subagent_type\s*[:=]\s*['"`]?([A-Za-z][\w:-]*)/g;

  for (const f of files) {
    const content = read(f.abs);

    let m;
    const sr = new RegExp(skillRefRe.source, 'g');
    while ((m = sr.exec(content)) !== null) {
      const [, slash, name] = m;
      if (slash === '/') {
        if (!commands.has(name)) {
          error(f.rel, `/forge:${name} ne correspond à aucune commande commands/${name}.md`);
        }
      } else if (skills.has(name)) {
        // OK — skill existante
      } else if (commands.has(name)) {
        warning(f.rel, `forge:${name} ressemble à une commande — écrire /forge:${name}`);
      } else {
        error(f.rel, `forge:${name} ne correspond à aucun dossier skills/${name}/`);
      }
    }

    const ar = new RegExp(subagentRe.source, 'g');
    while ((m = ar.exec(content)) !== null) {
      const name = m[1].replace(/^forge:/, '');
      if (!agents.has(name) && !BUILTIN_SUBAGENTS.has(name)) {
        error(f.rel, `subagent_type « ${name} » ne correspond à aucun agent agents/${name}.md`);
      }
    }
  }
}

function checkTemplates() {
  for (const t of REQUIRED_TEMPLATES) {
    if (!existsSync(join(PLUGIN_ROOT, 'templates', t))) {
      error(`templates/${t}`, 'template requis manquant');
    }
  }
}

function checkManifestMirrors() {
  const pluginPath = join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json');
  const marketplacePath = join(PLUGIN_ROOT, '.claude-plugin', 'marketplace.json');
  if (!existsSync(pluginPath) || !existsSync(marketplacePath)) return;

  let plugin;
  let marketplace;
  try {
    plugin = JSON.parse(read(pluginPath));
  } catch (e) {
    error('.claude-plugin/plugin.json', `JSON invalide : ${e.message}`);
    return;
  }
  try {
    marketplace = JSON.parse(read(marketplacePath));
  } catch (e) {
    error('.claude-plugin/marketplace.json', `JSON invalide : ${e.message}`);
    return;
  }

  const pluginEntry = Array.isArray(marketplace.plugins)
    ? marketplace.plugins.find((entry) => entry && entry.name === plugin.name)
    : null;
  if (!pluginEntry) {
    error('.claude-plugin/marketplace.json', `aucune entree marketplace pour ${plugin.name}`);
    return;
  }

  if (pluginEntry.version !== plugin.version) {
    error('.claude-plugin/marketplace.json', `version marketplace ${pluginEntry.version ?? 'absente'} != plugin.json ${plugin.version ?? 'absente'}`);
  }

  if (pluginEntry.description !== plugin.description) {
    error('.claude-plugin/marketplace.json', 'description marketplace desynchronisee par rapport a plugin.json');
  }
}

// ---- Main -------------------------------------------------------------------------

function main() {
  const agents = checkAgents();
  const skills = checkSkills();
  const commands = checkCommands();
  checkHooks();
  checkCrossRefs(agents, skills, commands);
  checkManifestMirrors();
  checkTemplates();

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.length - errorCount;
  const verdict = errorCount > 0 ? 'FAIL' : 'PASS';

  process.stdout.write(
    JSON.stringify(
      {
        verdict,
        pluginRoot: PLUGIN_ROOT,
        checked: {
          agents: agents.size,
          skills: skills.size,
          commands: commands.size,
          errors: errorCount,
          warnings: warningCount,
        },
        issues,
      },
      null,
      2
    ) + '\n'
  );
  process.exit(verdict === 'PASS' ? 0 : 1);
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
