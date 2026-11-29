param([string]$OutputDirectory = "")
$ErrorActionPreference = 'Stop'
$SourceRoot = Split-Path $PSScriptRoot -Parent
$RepoRoot = Split-Path $SourceRoot -Parent
if (!$OutputDirectory) { $OutputDirectory = Join-Path $SourceRoot 'dist/cep/com.blurrypixel.animate-mcp' }
$Exe = Join-Path $SourceRoot 'dist/animate-mcp.exe'
if (!(Test-Path $Exe)) { throw 'Build dist/animate-mcp.exe first.' }
if (Test-Path $OutputDirectory) { throw "Output exists: $OutputDirectory. Remove old staging output explicitly before rebuilding." }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
# Explicit allowlist: never copy user settings, profiles, signing keys or the entire repo.
$Panel = Join-Path $SourceRoot 'cep/com.blurrypixel.animate-mcp'
foreach ($Name in @('index.html','panel.js','runtime.js','CSXS')) {
 Copy-Item (Join-Path $Panel $Name) $OutputDirectory -Recurse
}
$Bin = Join-Path $OutputDirectory 'bin/win-x64'
New-Item -ItemType Directory -Path $Bin -Force | Out-Null
Copy-Item $Exe $Bin
$Compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
& $Compiler /nologo /target:exe /platform:x64 ("/out:" + (Join-Path $Bin 'runtime-host.exe')) (Join-Path $SourceRoot 'windows/RuntimeHost.cs')
if ($LASTEXITCODE -ne 0) { throw 'Runtime host compilation failed.' }
$Zip = Join-Path $RepoRoot 'src/tunnel-client-v0.0.15-windows-amd64.zip'
$Hash = (Get-FileHash $Zip -Algorithm SHA256).Hash.ToLower()
$Expected = (Get-Content (Join-Path $PSScriptRoot 'tunnel-archive.sha256')).Split(' ')[0]
if ($Hash -ne $Expected) { throw 'Tunnel archive hash mismatch. Review and pin any upgrade before packaging.' }
$Temp = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
try {
 Expand-Archive $Zip $Temp
 Copy-Item (Join-Path $Temp 'tunnel-client.exe') $Bin
 $Licenses = Join-Path $OutputDirectory 'licenses'
 Copy-Item (Join-Path $RepoRoot 'licenses') $Licenses -Recurse
 $TunnelLicenses = Join-Path $Licenses 'tunnel-client'
 New-Item -ItemType Directory -Path $TunnelLicenses -Force | Out-Null
 foreach ($Name in @('LICENSE','NOTICE','tunnel-client-v0.0.15-windows-amd64-licenses.txt','tunnel-client-v0.0.15-windows-amd64.spdx.json')) {
  Copy-Item (Join-Path $Temp $Name) $TunnelLicenses
 }
 # Check the actual pinned client supports the flags used by the panel.
 $Help = (& (Join-Path $Bin 'tunnel-client.exe') run --help 2>&1 | Out-String)
 if ($LASTEXITCODE -ne 0) { throw 'Bundled tunnel client help failed.' }
 foreach ($Flag in @('mcp.command','health.listen-addr','health.url-file')) {
  if (!$Help.Contains($Flag)) { throw "Bundled tunnel client lacks required flag: $Flag" }
 }
} finally { Remove-Item $Temp -Recurse -Force -ErrorAction SilentlyContinue }
Get-ChildItem $Bin -Filter '*.exe' | ForEach-Object { $H=(Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(); "$H  $($_.Name)" } | Set-Content (Join-Path $Bin 'SHA256SUMS.txt')
Write-Host "CEP staged at $OutputDirectory"
