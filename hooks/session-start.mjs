#!/usr/bin/env node
/**
 * SessionStart hook - digest de session forge.
 *
 * S'active si `.claude/forge.json` OU le `memoryDir` du profil (defaut `docs/memory/`)
 * existe a la racine du cwd (sinon exit 0 silencieux). Emet un digest compact :
 * etat git, profil projet, dernieres entrees de journal, gotchas actifs,
 * rappel des commandes /forge:*.
 */
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const cwd = process.cwd();

function safeRead(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

function run(command) {
  try {
    return execSync(command, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}

const profilePath = join(cwd, ".claude", "forge.json");

let profile = null;
if (existsSync(profilePath)) {
  try {
    profile = JSON.parse(readFileSync(profilePath, "utf8"));
  } catch {
    profile = null;
  }
}

// Memoire projet : memoryDir du profil, fallback docs/memory (convention docs/).
const memDirRel = profile?.memoryDir ?? join("docs", "memory");
const memDir = join(cwd, memDirRel);

if (!existsSync(profilePath) && !existsSync(memDir)) process.exit(0);

const lines = [];
lines.push(`## ${profile?.project ?? "Projet"} - digest de session (plugin forge)`);

// --- Git ---------------------------------------------------------------------
const branch = run("git branch --show-current");
const dirty = run("git status --porcelain");
if (branch) {
  const dirtyCount = dirty ? dirty.split("\n").length : 0;
  lines.push(`- Branche : \`${branch}\`${dirtyCount ? ` (${dirtyCount} fichiers modifies non commites)` : " (clean)"}`);
}
const lastCommits = run("git log -3 --oneline");
if (lastCommits) {
  lines.push("- Derniers commits :");
  lines.push(...lastCommits.split("\n").map((l) => `  - ${l}`));
}

// --- Profil --------------------------------------------------------------------
if (profile) {
  const branches = [
    profile.mainBranch ? `main=\`${profile.mainBranch}\`` : null,
    profile.workBranch ? `travail=\`${profile.workBranch}\`` : null,
  ].filter(Boolean).join(", ");
  const gateSteps = Array.isArray(profile.gate?.steps)
    ? profile.gate.steps.map((s) => s?.name).filter(Boolean).join(", ")
    : "";
  lines.push(`- Profil \`.claude/forge.json\` : ${profile.project ?? "sans nom"}${branches ? ` (${branches})` : ""}${gateSteps ? ` - gate : ${gateSteps}` : " - gate : auto-detection"}`);
} else if (existsSync(profilePath)) {
  lines.push("- Profil `.claude/forge.json` : present mais illisible (JSON invalide)");
} else {
  lines.push("- Profil `.claude/forge.json` : absent - proposer `/forge:init` (le gate tourne en auto-detection)");
}

// --- Memoire ---------------------------------------------------------------------
const journal = safeRead(join(memDir, "JOURNAL.md"));
if (journal) {
  const entries = journal.match(/^## .+$/gm) ?? [];
  if (entries.length) {
    lines.push("- Journal (5 dernieres sessions) :");
    lines.push(...entries.slice(0, 5).map((entry) => `  - ${entry.replace(/^## /, "")}`));
  }
}

const gotchas = safeRead(join(memDir, "GOTCHAS.md"));
if (gotchas) {
  const items = gotchas.match(/^- .+$/gm) ?? [];
  if (items.length) {
    lines.push(`- Gotchas actifs (${items.length}) - lire \`${profile?.memoryDir ?? "docs/memory"}/GOTCHAS.md\` avant de coder :`);
    lines.push(...items.slice(0, 5).map((item) => `  ${item}`));
  }
}

// --- Rappels ---------------------------------------------------------------------
lines.push("- Commandes : /forge:status - /forge:slice --auto - /forge:check - /forge:review - /forge:journal");
lines.push("- Rules toujours actives : git, testing, security (plugin forge) + CLAUDE.md du projet");

console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: "SessionStart",
    additionalContext: lines.join("\n"),
  },
}));
