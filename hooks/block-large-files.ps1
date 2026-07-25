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

# Only inspect git add / git commit — they're what would track a large file
if ($cmd -notmatch '\bgit\s+(add|commit)\b') { exit 0 }

# Threshold: 5 MB
$thresholdBytes = 5MB

# Get list of staged files (after the requested command would have run, we approximate
# by looking at currently staged files — best-effort, hook runs PreToolUse)
# -c core.quotepath=false: keep UTF-8 names raw (avoid "caf\303\251.txt" octal-escaped output)
$stagedFiles = @()
try {
  $stagedFiles = & git -c core.quotepath=false diff --cached --name-only 2>$null
} catch {
  exit 0
}

# For `git add <files>`, also peek at the args (they're not staged yet)
$addCandidates = @()
if ($cmd -match '\bgit\s+add\s+(.+)$') {
  $argsList = $matches[1]
  # crude tokenization — skip flags
  foreach ($tok in ($argsList -split '\s+')) {
    if ($tok -and -not $tok.StartsWith('-')) {
      # ignore wildcards/dots — too broad to scan reliably
      if ($tok -notmatch '[\*\?]|^\.$') {
        $addCandidates += $tok
      }
    }
  }
}

function Test-FileSafe {
  param([string]$Path)
  if (-not $Path) { return $false }
  try {
    return (Test-Path -LiteralPath $Path) -and -not (Test-Path -LiteralPath $Path -PathType Container)
  } catch {
    return $false
  }
}

$allFiles = @($stagedFiles) + @($addCandidates) | Where-Object { Test-FileSafe $_ } | Select-Object -Unique

$offenders = @()
foreach ($f in $allFiles) {
  try {
    $size = (Get-Item -LiteralPath $f).Length
    if ($size -gt $thresholdBytes) {
      $sizeMb = [math]::Round($size / 1MB, 1)
      $offenders += "$f (${sizeMb} MB)"
    }
  } catch {
    continue
  }
}

if ($offenders.Count -gt 0) {
  $list = $offenders -join ', '
  $reason = "Large file(s) detected: $list. Threshold is 5 MB. Binaries / large assets don't belong in git -- consider git-lfs, .gitignore, or an external artifact store. If this is intentional, ask the user explicitly to bypass."
  $output = @{
    decision = 'block'
    reason   = $reason
  }
  $json = $output | ConvertTo-Json -Compress
  Write-Output $json
  exit 2
}

exit 0
