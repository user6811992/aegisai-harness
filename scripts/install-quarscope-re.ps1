# scripts/install-quarscope-re.ps1
# Installs QuarScope RE static triage for the current user. No admin rights, no
# PATH changes, no telemetry. Downloads a pinned source tag; use -ZipPath on an
# air-gapped machine.
[CmdletBinding()]
param(
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'QuarScopeRE'),
  [string]$ZipPath,
  [string]$Sha256,
  [switch]$SkipSelfTest
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$Version = '2.0.0'
# Rename the GitHub repository to this before the public v2.0.0 release.
$Repo = 'user6811992/quarscope-re'
$MinNode = [version]'22.13.0'

if ($env:OS -ne 'Windows_NT') { throw 'This installer is for Windows. Use the source command on other platforms.' }

# --- Node.js -----------------------------------------------------------------
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw "Node.js $MinNode or newer is required. Install the LTS build from https://nodejs.org, reopen the terminal, then rerun this script."
}
$nodeVersionText = (& node -p "process.versions.node" 2>$null | Out-String).Trim()
try { $nodeVersion = [version]$nodeVersionText } catch { throw "Could not read the Node.js version (got '$nodeVersionText')." }
if ($nodeVersion -lt $MinNode) {
  throw "Node.js $nodeVersionText is too old. Install $MinNode or newer from https://nodejs.org, then rerun."
}
Write-Host "Node.js $nodeVersionText detected." -ForegroundColor Green

# --- Fetch -------------------------------------------------------------------
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('quarscope-re-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  if ($ZipPath) {
    $zip = (Resolve-Path -LiteralPath $ZipPath).Path
    Write-Host "Using local archive: $zip"
  } else {
    $zip = Join-Path $tmp "quarscope-re-$Version.zip"
    $url = "https://github.com/$Repo/archive/refs/tags/v$Version.zip"
    Write-Host "Downloading $url"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
  }

  $actualSha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($Sha256) {
    $expected = $Sha256.Trim().ToLowerInvariant()
    if ($actualSha -ne $expected) {
      throw "SHA-256 mismatch.`n expected: $expected`n actual:   $actualSha"
    }
    Write-Host 'Archive checksum verified.' -ForegroundColor Green
  } else {
    Write-Host "Archive SHA-256: $actualSha"
  }

  $expanded = Join-Path $tmp 'expanded'
  Expand-Archive -LiteralPath $zip -DestinationPath $expanded -Force
  $root = Get-ChildItem -LiteralPath $expanded -Directory | Select-Object -First 1
  if (-not $root -or -not (Test-Path (Join-Path $root.FullName 'src\re_triage.js'))) {
    throw 'Archive layout was not recognised (src/re_triage.js missing).'
  }

  # --- Install ---------------------------------------------------------------
  New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
  $srcDest = Join-Path $InstallDir 'src'
  if (Test-Path $srcDest) { Remove-Item -LiteralPath $srcDest -Recurse -Force }
  Copy-Item -LiteralPath (Join-Path $root.FullName 'src') -Destination $srcDest -Recurse -Force
  foreach ($dir in 'bin', 'schemas') {
    $fromDir = Join-Path $root.FullName $dir
    if (Test-Path -LiteralPath $fromDir) {
      $destDir = Join-Path $InstallDir $dir
      if (Test-Path $destDir) { Remove-Item -LiteralPath $destDir -Recurse -Force }
      Copy-Item -LiteralPath $fromDir -Destination $destDir -Recurse -Force
    }
  }
  foreach ($file in 'package.json', 'README.md', 'LICENSE', 'CHANGELOG.md') {
    $from = Join-Path $root.FullName $file
    if (Test-Path $from) { Copy-Item -LiteralPath $from -Destination $InstallDir -Force }
  }
  Set-Content -LiteralPath (Join-Path $InstallDir 'VERSION') -Value $Version -Encoding ascii

  $hasStandalone = Test-Path (Join-Path $InstallDir 'bin\quarscope-re.js')
  $triageEntry = if ($hasStandalone) { 'bin\quarscope-re.js' } else { 'src\index.js' }
  $triageArgs = if ($hasStandalone) { 'triage --print' } else { '--re-triage' }
  $triageLine = 'node "%~dp0' + $triageEntry + '" ' + $triageArgs + ' %*'
  $wrapper = Join-Path $InstallDir 'quarscope-triage.cmd'
  $legacyWrapper = Join-Path $InstallDir 'aegis-triage.cmd'
  $wrapperText = @"
@echo off
setlocal
set "QUARSCOPE_DATA_DIR=%~dp0data"
set "AEGISAI_DATA_DIR=%~dp0data"
if "%~1"=="" (
  echo usage: quarscope-triage ^<file^>
  exit /b 2
)
$triageLine
"@
  $wrapperText | Set-Content -LiteralPath $wrapper -Encoding ascii
  $wrapperText | Set-Content -LiteralPath $legacyWrapper -Encoding ascii

  # --- Self-test -------------------------------------------------------------
  if (-not $SkipSelfTest) {
    $sample = Join-Path $env:WINDIR 'System32\notepad.exe'
    if (-not (Test-Path -LiteralPath $sample)) { $sample = (Get-Command node).Source }
    $dataDir = Join-Path $InstallDir 'data'
    $env:QUARSCOPE_DATA_DIR = $dataDir
    $env:AEGISAI_DATA_DIR = $dataDir
    $probe = Join-Path $InstallDir '_selftest.txt'
    # cmd.exe keeps node's stderr status line from becoming a PowerShell error
    # under $ErrorActionPreference = 'Stop'.
    $cmdLine = 'node "' + (Join-Path $InstallDir $triageEntry) + '" ' + $triageArgs + ' "' + $sample + '" > "' + $probe + '" 2>&1'
    Push-Location $InstallDir
    try {
      & cmd.exe /d /c $cmdLine
      if ($LASTEXITCODE -ne 0) { throw "Self-test failed (exit $LASTEXITCODE). See $probe" }
      $evidence = Get-ChildItem -LiteralPath (Join-Path $dataDir 're-evidence') -Filter '*.json' -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime | Select-Object -Last 1
      if (-not $evidence) { throw 'Self-test produced no evidence file.' }
      Remove-Item -LiteralPath $probe -Force -ErrorAction SilentlyContinue
      Write-Host "Self-test passed: $(Split-Path -Leaf $evidence.Name)" -ForegroundColor Green
    } finally {
      Pop-Location
    }
  }

  $resolved = (Resolve-Path -LiteralPath $InstallDir).Path
  Write-Host ''
  Write-Host "QuarScope RE v$Version installed to $resolved" -ForegroundColor Cyan
  Write-Host "Triage a file:  `"$resolved\quarscope-triage.cmd`" C:\path\to\sample.exe"
  Write-Host "Evidence:       $resolved\data\re-evidence"
  Write-Host 'No PATH changes were made. The sample is never executed or uploaded.'
} finally {
  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
