# Build the Windows ZXP

From the repository root in PowerShell, with Node 24.22.3 installed:

```powershell
npm.cmd ci --prefix source
npm.cmd test --prefix source
Push-Location source
try { node scripts/build-standalone.mjs } finally { Pop-Location }
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
.\source\dist\animate-mcp.exe --version
node source/test/standalone.mjs ./source/dist/animate-mcp.exe
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\source\scripts\stage-cep.ps1
```

Staging refuses to overwrite an existing
`source/dist/cep/com.blurrypixel.animate-mcp` folder. Remove only that generated
folder before re-staging. Sign that folder with your ZXP signing tool and private
certificate, producing `animate-mcp-0.4.1.zxp`. Do not put the certificate or password
in the repository. Close Animate before installing the resulting ZXP.

## Plugin package 0.4.2 and CEP panel 0.4.1

Stage the updated CEP panel alongside the existing MCP executable, then sign the staged
folder as usual (use `animate-mcp-0.4.1.zxp` for the output filename). The GitHub
marketplace plugin is version 0.4.2 and displays as **Adobe Animate**. The panel's
tunnel connection is labeled **Adobe Animate (Browser)**. Install the updated ZXP to
see the new panel label. Desktop mode requires no credentials; Browser mode and its
tunnel remain optional. The staging script still includes the tunnel executable for
users who select Browser. See [DESKTOP-PLUGIN.md](DESKTOP-PLUGIN.md) for the GitHub
marketplace, installation, PR testing and process ownership.
