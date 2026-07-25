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

# Only inspect commit / push commands — they're what actually persists secrets
if ($cmd -notmatch '\bgit\s+(commit|push)\b') { exit 0 }

# Collect content to scan
$scanText = ''
try {
  # For commit: scan staged diff
  if ($cmd -match '\bgit\s+commit\b') {
    $scanText = & git diff --cached --no-color 2>$null | Out-String
  }
  # For push: scan commits that would be pushed (commits ahead of upstream)
  elseif ($cmd -match '\bgit\s+push\b') {
    $range = & git rev-list '@{u}..HEAD' 2>$null
    if ($range) {
      $scanText = & git log -p '@{u}..HEAD' --no-color 2>$null | Out-String
    }
  }
} catch {
  exit 0
}

if (-not $scanText) { exit 0 }

# Secret patterns — high-confidence only (low false-positive rate)
$patterns = @(
  @{ name = 'AWS Access Key';    re = 'AKIA[0-9A-Z]{16}' }
  @{ name = 'AWS Secret Key';    re = 'aws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*[''"][A-Za-z0-9/+=]{40}[''"]' }
  @{ name = 'GitHub PAT (ghp_)'; re = 'ghp_[A-Za-z0-9]{36}' }
  @{ name = 'GitHub PAT (gho_)'; re = 'gho_[A-Za-z0-9]{36}' }
  @{ name = 'GitHub PAT (ghs_)'; re = 'ghs_[A-Za-z0-9]{36}' }
  @{ name = 'Google API Key';    re = 'AIza[0-9A-Za-z\-_]{35}' }
  @{ name = 'Slack token';       re = 'xox[baprs]-[0-9A-Za-z-]{10,}' }
  @{ name = 'Private key block'; re = '-----BEGIN (RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----' }
  @{ name = 'Generic API key';   re = '(?i)api[_-]?key\s*[:=]\s*[''"][A-Za-z0-9_\-]{32,}[''"]' }
  @{ name = 'Generic password';  re = '(?i)\b(password|passwd|secret)\s*[:=]\s*[''"][^''"\s]{8,}[''"]' }
)

$hits = @()
foreach ($p in $patterns) {
  if ($scanText -match $p.re) {
    $hits += $p.name
  }
}

if ($hits.Count -gt 0) {
  $list = ($hits | Select-Object -Unique) -join ', '
  $reason = "Potential secret(s) detected in staged content: $list. Review the diff and remove the secret. If this is a false positive (test fixture, documentation), ask the user explicitly to bypass."
  $output = @{
    decision = 'block'
    reason   = $reason
  }
  $json = $output | ConvertTo-Json -Compress
  Write-Output $json
  exit 2
}

exit 0
