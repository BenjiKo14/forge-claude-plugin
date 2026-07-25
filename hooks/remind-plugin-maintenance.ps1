param()
$ErrorActionPreference = 'Stop'

# Read PreToolUse JSON payload from stdin
$inputRaw = [Console]::In.ReadToEnd()
if (-not $inputRaw) { exit 0 }

try {
  $data = $inputRaw | ConvertFrom-Json
} catch {
  exit 0
}

# Edit / Write / MultiEdit / NotebookEdit carry the target in tool_input.file_path
$fp = $data.tool_input.file_path
if (-not $fp) { exit 0 }

# Only fire when the edit targets an artifact of the FORGE plugin itself — not client-project files.
# Detection: walk up from the edited file looking for a plugin manifest
# (.claude-plugin/plugin.json or plugin.json) whose content mentions "forge".
$isPluginArtifact = $false
try {
  $dir = Split-Path -Parent $fp
  while ($dir) {
    foreach ($candidate in @(
      (Join-Path $dir '.claude-plugin\plugin.json'),
      (Join-Path $dir 'plugin.json')
    )) {
      if (Test-Path $candidate) {
        $manifest = Get-Content -Raw $candidate -ErrorAction SilentlyContinue
        if ($manifest -and $manifest -match 'forge') {
          $isPluginArtifact = $true
        }
        break
      }
    }
    if ($isPluginArtifact) { break }
    $parent = Split-Path -Parent $dir
    if ($parent -eq $dir) { break }
    $dir = $parent
  }
} catch {
  exit 0
}

if (-not $isPluginArtifact) { exit 0 }

$reminder = @(
  "You are editing a forge plugin artifact. Follow the skill forge:maintaining-the-plugin:",
  "1) If this adds/removes/renames an agent, skill, hook, command, or script, propagate the counts and lists across plugin.json, README.md and CHANGELOG.md.",
  "2) Run node scripts/lint-plugin.mjs (must exit 0) and use its printed counts.",
  "3) Decide the version (fold into unreleased WIP; bump only if the current version is released).",
  "4) Commit cleanly per forge:commit-conventions - inspect the staged index first so a bare 'git commit' does not sweep in unrelated WIP."
) -join " "

# Non-blocking notice: visible to Claude via additionalContext, and to the user via stderr.
$payload = @{
  hookSpecificOutput = @{
    hookEventName     = 'PreToolUse'
    additionalContext = $reminder
  }
}
$json = $payload | ConvertTo-Json -Compress -Depth 6
Write-Output $json
[Console]::Error.WriteLine("NOTE: editing a forge plugin artifact - see forge:maintaining-the-plugin (propagate counts, lint, version, commit cleanly).")

exit 0
