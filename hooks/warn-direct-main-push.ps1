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

$cmd = $data.tool_input.command
if (-not $cmd) { exit 0 }

# Only inspect git push commands
if ($cmd -notmatch '\bgit\s+push\b') { exit 0 }

# Determine target branch
$targetBranch = $null

# Explicit form: `git push <remote> <branch>` or `git push <remote> HEAD:<branch>`
if ($cmd -match '\bgit\s+push\s+\S+\s+(?:HEAD:)?(\S+)') {
  $targetBranch = $matches[1] -replace '^refs/heads/', '' -replace ':.*$', ''
}
# Implicit form: `git push` — use current branch (assumes simple/upstream push)
else {
  try {
    $targetBranch = (& git rev-parse --abbrev-ref HEAD 2>$null).Trim()
  } catch {
    exit 0
  }
}

if (-not $targetBranch) { exit 0 }

# Protected branches: mainBranch from the forge profile if present, plus common defaults.
$protected = @('main', 'master', 'production', 'prod')
try {
  $dir = (Get-Location).Path
  while ($dir) {
    $profilePath = Join-Path $dir '.claude\forge.json'
    if (Test-Path $profilePath) {
      $forgeProfile = Get-Content -Raw $profilePath | ConvertFrom-Json
      if ($forgeProfile.mainBranch) { $protected = @($forgeProfile.mainBranch) }
      break
    }
    $parent = Split-Path -Parent $dir
    if ($parent -eq $dir) { break }
    $dir = $parent
  }
} catch {
  # Profile unreadable — keep defaults
}

if ($targetBranch -in $protected) {
  $warning = "WARNING: pushing directly to '$targetBranch'. Prefer a feature branch + pull request. If this is intentional (hotfix, release tag), proceed."
  # Emit a non-blocking notice via hookSpecificOutput.additionalContext (visible to Claude),
  # AND echo a stderr warning (visible to the user in transcript).
  $payload = @{
    hookSpecificOutput = @{
      hookEventName     = 'PreToolUse'
      additionalContext = $warning
    }
  }
  $json = $payload | ConvertTo-Json -Compress -Depth 6
  Write-Output $json
  [Console]::Error.WriteLine($warning)
}

exit 0
