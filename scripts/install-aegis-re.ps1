# Legacy alias for install-quarscope-re.ps1. Kept so existing pilot links work.
[CmdletBinding()]
param(
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'QuarScopeRE'),
  [string]$ZipPath,
  [string]$Sha256,
  [switch]$SkipSelfTest
)
& (Join-Path $PSScriptRoot 'install-quarscope-re.ps1') @PSBoundParameters
