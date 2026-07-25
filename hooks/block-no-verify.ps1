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

# Block: git commit / git push / git merge / git rebase with --no-verify
# Also block the -n shorthand on git commit
$pattern = '\bgit\s+(commit|push|merge|rebase|cherry-pick|revert|am)\b.*?(--no-verify|--no-gpg-sign|\s-n(\s|$))'
if ($cmd -match $pattern) {
  $reason = "Use of --no-verify (or -n on git commit) is blocked. Git hooks exist to catch issues before they reach the remote -- if a hook is failing, fix the underlying cause. If you really need to bypass, ask the user explicitly first."
  $output = @{
    decision = 'block'
    reason   = $reason
  }
  $json = $output | ConvertTo-Json -Compress
  Write-Output $json
  exit 2
}

exit 0
