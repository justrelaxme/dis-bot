param(
  [string]$Tag = 'gigasuite-v0.2.0',
  [string]$Dir = (Join-Path $PSScriptRoot '..\public\downloads')
)

$ErrorActionPreference = 'Stop'
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Error 'Install GitHub CLI first: winget install GitHub.cli && gh auth login'
}
$files = Get-ChildItem -Path $Dir -Filter '*.exe' | Select-Object -ExpandProperty FullName
if (-not $files) { Write-Error "No .exe artifacts found in $Dir" }

$exists = $true
gh release view $Tag 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { $exists = $false }

if ($exists) {
  gh release upload $Tag $files --clobber
} else {
  gh release create $Tag $files --title "GigaSuite $Tag" --notes 'Automated portable Windows x64 Rust builds.'
}

$repo = (gh repo view --json nameWithOwner -q .nameWithOwner).Trim()
Write-Host "`nOptional bothost env overrides (to drop .exe files from git later):"
Get-ChildItem -Path $Dir -Filter '*.exe' | ForEach-Object {
  $key = ($_.BaseName.ToUpper() -replace '-', '_') + '_DOWNLOAD_URL'
  Write-Host "$key=https://github.com/$repo/releases/download/$Tag/$($_.Name)"
}
