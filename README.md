# Adobe Animate MCP 0.5.0

![Project Icon](source/assets/icon.png)

Windows x64 Desktop integration for Adobe Animate. Use the local Animate MCP bridge
from ChatGPT Desktop with @Adobe Animate. This release has no Browser or tunnel support,
API-key flow, or tunnel executable. Supporting Adobe Animate 2024 or above.

This version does not yet support ChatGPT Chat or ChatGPT Work. Please use the Codex tab
from the ChatGPT Desktop App.

This software is a third party utility and is not endorsd or produced by Adobe or OpenAI.
Please review the [disclaimer](#Disclaimer) below.

## Install on Windows x64

You should find the released archive in the "combined" folder 
Extract the outer archive, `animate-mcp_codex_plugin_v0_5_0.zip`. It contains two ZIP files:

| File | What to do with it |
| --- | --- |
| `adobe-animate-desktop_v0_5_0.zip` | Leave it zipped. Upload this file to ChatGPT Desktop. |
| `animate-mcp_v0_5_0.zip` | Extract `animate-mcp.zxp` and install it with a ZXP installer, such as [Anastasiy’s Extension Manager](https://install.anastasiy.com/). |

1. Close Adobe Animate before installing the ZXP. Reopen Animate, open a document,
   then go to **Window → Extensions → Animate MCP Bridge** and click **Start bridge**.
2. In ChatGPT Desktop, choose **Plugins → Add → Upload Plugin Archive**.
   Select the intact `adobe-animate-desktop_v0_5_0.zip`, not the outer archive,
   the ZXP archive, or an extracted folder.
3. Search for **Adobe Animate** in the Plugins tab and click **Install**.
4. In **Codex → This computer**, select **@Adobe Animate** and ask it to read the
   current document info. The connection works if the response reports the
   document you opened. You don't need to enable general JSFL for this check.

## Build

To rebuild from source, use Windows x64 with Node **24.22.3**, Windows
PowerShell 5.1, and .NET Framework 4.x (including the x64 C# compiler).
Run the following from the repository root in Git Bash:

```bash
#!/usr/bin/env bash
set -euo pipefail

cd source
if [ -d "dist" ]; then
  rm -rf "dist"
fi

npm.cmd ci
npm.cmd test
node scripts/build-standalone.mjs

./dist/animate-mcp.exe --version
node test/standalone.mjs ./dist/animate-mcp.exe

cd ..

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned \
  -File ./source/scripts/stage-cep.ps1
```

The staged extension is in `source/dist/cep/com.blurrypixel.animate-mcp/`.
It contains the CEP panel and manifest, license notices, and
`bin/win-x64/` with `animate-mcp.exe`, `runtime-host.exe`, and
`SHA256SUMS.txt`. No tunnel client is included. The runtime host uses a
Windows Job Object to stop the process tree if the controller exits.

**Sign the staged folder**, not `source/cep/` or the repository root.

## Build and Sign the ZXP

Staging refuses to overwrite an existing source/dist/cep/com.blurrypixel.animate-mcp folder.
Remove the generated folder before re-staging. Then sign the staged folder with your
ZXP signing tool and private certificate, producing `animate-mcp.zxp`.
Never put the certificate or password in the repository.
Close Animate before installing the resulting ZXP.

The ZXP contains animate-mcp.exe, runtime-host.exe, the CEP panel, and license notices.
No tunnel client is bundled or started. Keep the extension IDs unchanged when upgrading.

The example below signs the staged extension and packages it alongside the
plugin archive. Point `ZXP_CERT_PATH` to your certificate outside the
repository before running it in Git Bash.

```bash
#!/usr/bin/env bash
set -euo pipefail

: "${ZXP_CERT_PATH:?Set ZXP_CERT_PATH to your signing certificate path}"
trap 'unset ZXP_SIGNING_PASSWORD' EXIT

read -r -s -p 'Certificate password: ' ZXP_SIGNING_PASSWORD
printf "\n"

./source/zxp/ZXPSignCmd.exe -sign \
  './source/dist/cep/com.blurrypixel.animate-mcp' \
  './source/dist/animate-mcp.zxp' \
  "$ZXP_CERT_PATH" \
  "$ZXP_SIGNING_PASSWORD"

unset ZXP_SIGNING_PASSWORD

```

After signing, run this in Windows PowerShell from the repository root to
create the combined ZIP. It includes only the two ZIPs for the current version.

```powershell
$ErrorActionPreference = 'Stop'
$version = [regex]::Match(
    (Get-Content -Raw -LiteralPath 'source/version_numbers.txt'),
    'v\d+_\d+_\d+'
).Value
if (!$version) { throw 'Archive version not found in source/version_numbers.txt.' }

New-Item -ItemType Directory -Force -Path 'zipped', 'combined' | Out-Null
$zxpZip = "zipped/animate-mcp_${version}.zip"
$pluginZip = "zipped/adobe-animate-desktop_${version}.zip"
$readme = "source/README.md"
$bundle = "combined/animate-mcp_codex_plugin_${version}.zip"

Compress-Archive -Force -LiteralPath 'source/dist/animate-mcp.zxp' -DestinationPath $zxpZip
Compress-Archive -Force -Path 'plugins/adobe-animate-desktop/*' -DestinationPath $pluginZip
Compress-Archive -Force -LiteralPath @($zxpZip, $pluginZip, $readme) -DestinationPath $bundle
Write-Host "Created $bundle"
```

ZXPSignCmd receives its password as an argument; use a controlled build machine.
Prefer your signing system's secret injection over interactive use for releases.
Do not commit certificates/passwords. Authenticode-sign bundled EXEs before ZXP
signing if your distribution policy requires it, then regenerate SHA256SUMS.txt.
The ZXP signature does not Authenticode-sign its contained executables.
Keep the extension IDs unchanged for upgrades. The old MXI/ExManCmd scripts are
not used by this workflow; adapt your installer to the staged ZXP above.

### Diagnosing a panel runtime launch failure

The panel reports the launch error code and message, executable path, working
directory, and CEP extension path. If the runtime starts and then stops, it shows
its exit code and up to the last 8 KiB of runtime error output. Copy or screenshot
this message when reporting a launch problem. The panel does not log the process
environment or credentials. Rebuild the staging folder and sign/install the ZXP
to include updated panel diagnostics; updating only the ChatGPT plugin does not
update the CEP panel.

## Disclaimer

This software is a third party utility and is not endorsed or produced by Adobe or OpenAI.
This software is provided "as is," without warranty of any kind, express or implied, including
but not limited to the warranties of merchantability, fitness for a particular purpose, and
noninfringement. In no event shall the authors or copyright holders be liable for any claim,
damages, or other liability—whether in an action of contract, tort, or otherwise—arising from,
out of, or in connection with the software or the use or other dealings in the software.

## Advanced: standalone CLI on Windows x64

End users installing the ZXP and plugin archive don't need Node or npm.
The standalone executable includes Node.js 24.22.3 and the MCP runtime.
The instructions below are for running the bridge manually instead of
starting it from the CEP panel.

## Run

From PowerShell in the folder containing animate-mcp.exe:

    .\animate-mcp.exe bridge

Leave this console running; use Ctrl+C to stop. Don't also start a second
bridge from the CEP panel. To check bridge status, run this in another console:

    .\animate-mcp.exe status

The bridge creates/reuses %APPDATA%\AnimateMCP\config.json (port 32124 by default).
It generates a new token for each user; existing installations retain their token.
Do not distribute that configuration file. No administrator permissions are needed
for the CLI. ANIMATE_MCP_CONFIG overrides the config path for testing; the CEP panel
must use the same config location (its normal default is %APPDATA%\AnimateMCP).

## MCP client

Configure a local MCP client to launch:

    C:\Tools\animate-mcp\animate-mcp.exe mcp

To expose general JSFL explicitly:

    C:\Tools\animate-mcp\animate-mcp.exe mcp --allow-jsfl

The MCP command uses stdin/stdout for protocol messages. It does not start the
bridge automatically. ANIMATE_MCP_ALLOW_RAW=1 remains supported. JSFL can modify
projects and access files through Animate; it is disabled by default.

## Distribution / installer integration

Distribute animate-mcp.exe together with the licenses directory and this guide.
Only the EXE is required at runtime. Your installer can copy it to a stable location
and create a shortcut with argument `bridge`. Users still install the CEP panel.
Do not run the old Node bridge at the same time (same port).
The included original panel and installation scripts are reference source only;
INSTALL.cmd in source is the old developer install flow and still calls npm.

This EXE is unsigned. Before broad distribution, sign the final EXE with your
publisher certificate; signing changes its SHA256, so regenerate the checksum.
Select your own license for your application source before public redistribution;
third-party license notices are included, not a license grant for your own code.

## Rebuild (developer only)

Install Node.js 24.22.3 x64 on a Windows build machine, then run BUILD-WINDOWS.cmd
inside source. It installs locked build dependencies, bundles the CLI using esbuild,
and uses Node SEA + postject to embed it in the runtime. Output: dist/animate-mcp.exe.
If Node is installed elsewhere run:

    npm ci
    node scripts/build-standalone.mjs "C:/path/to/node.exe"

The target Node runtime must match the Node version producing the SEA blob.
When updating Node, rebuild and retest. No Node installation is required on users' PCs.

## Validation performed

- Official Windows runtime download checked against Node's published SHA256 manifest.
- Five source tests passed, including authentication, request serialization and edit guards.
- Native Linux SEA built from the same CLI: bridge roundtrip/authentication test passed.
- Native Linux SEA: MCP initialization/tool discovery passed, 9 tools normally and 10 with JSFL.
- Windows PE x64 EXE generated; Windows execution and live Animate integration are NOT
  tested in this Linux build environment. Test `--version`, `bridge`, `status`, and
  MCP tools on Windows before distribution.

Node SEA reference: https://nodejs.org/api/single-executable-applications.html
