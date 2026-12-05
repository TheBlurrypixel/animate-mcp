param([string]$OutputDirectory = "")
$ErrorActionPreference = 'Stop'
$SourceRoot = Split-Path $PSScriptRoot -Parent
$RepoRoot = Split-Path $SourceRoot -Parent
if (!$OutputDirectory) { $OutputDirectory = Join-Path $SourceRoot 'dist/cep/com.blurrypixel.animate-mcp' }
$Exe = Join-Path $SourceRoot 'dist/animate-mcp.exe'
if (!(Test-Path $Exe)) { throw 'Build dist/animate-mcp.exe first.' }
if (Test-Path $OutputDirectory) { throw "Output exists: $OutputDirectory. Remove old staging output explicitly before rebuilding." }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$Panel = Join-Path $SourceRoot 'cep/com.blurrypixel.animate-mcp'
foreach ($Name in @('index.html','panel.js','runtime.js','CSXS')) { Copy-Item (Join-Path $Panel $Name) $OutputDirectory -Recurse }
$Bin = Join-Path $OutputDirectory 'bin/win-x64'
New-Item -ItemType Directory -Path $Bin -Force | Out-Null
Copy-Item $Exe $Bin
$Compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
& $Compiler /nologo /target:exe /platform:x64 ("/out:" + (Join-Path $Bin 'runtime-host.exe')) (Join-Path $SourceRoot 'windows/RuntimeHost.cs')
if ($LASTEXITCODE -ne 0) { throw 'Runtime host compilation failed.' }
Copy-Item (Join-Path $RepoRoot 'licenses') (Join-Path $OutputDirectory 'licenses') -Recurse
Get-ChildItem $Bin -Filter '*.exe' | ForEach-Object { $H=(Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(); "$H  $($_.Name)" } | Set-Content (Join-Path $Bin 'SHA256SUMS.txt')
Write-Host "CEP staged at $OutputDirectory"
