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

# Whitelist: legitimate git deletions
if ($cmd -match '\bgit\s+(rm|clean|restore|worktree\s+remove|stash\s+drop|branch\s+-[dD])\b') {
  exit 0
}

# Detect rm / Remove-Item / del / erase as a standalone command token
# (avoid false positives like "npm-rm", "alarm", "term-rm")
$pattern = '(^|[\s;&|`])(rm|Remove-Item|ri|del|erase)([\s]|$)'
if ($cmd -match $pattern) {
  $reason = "Use ``trash`` instead of rm / Remove-Item. See ~/.claude/CLAUDE.md global rule. If a hard delete is truly required, ask the user explicitly first."
  $output = @{
    decision = 'block'
    reason   = $reason
  }
  $json = $output | ConvertTo-Json -Compress
  Write-Output $json
  exit 2
}

exit 0
