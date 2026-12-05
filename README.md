# Adobe Animate MCP 0.5.0

Windows x64 Desktop integration for Adobe Animate. Use the local Animate MCP bridge
from ChatGPT Desktop with @Adobe Animate. This release has no Browser or tunnel support,
API-key flow, or tunnel executable.

This version does not yet support ChatGPT Chat or ChatGPT Work. Please use the Codex tab
from the ChatGPT Desktop App.

## Installation

First unzip animate-mcp_codex_plugin_v0_5_0.zip in the root combined folder
Two further zip files will be extracted.

First Extract the Codex Plugin Zip file adobe-animate-desktop_v0_5_0.zip.
1. Open the Plugins tab form the ChatGPT Desktop App.
2. Select Upload Plugin Archive from the Add dropdown menu.
3. Upload adobe-animate-desktop_v0_5_0.zip.
4. From the Search input enter Adobe Animate.
5. Locate the Adobe Animate plugin and click Install.

Extract and Install the ZXP file from animate-mcp_v0_5_0.zip
1. Extract ZXP from the zip file animate-mcp_v0_5_0.zip.
2. Install animate-mcp.zxp using a ZXP installer such as the included ExManCmd or
   [Anastasiy’s Extension Manager](https://install.anastasiy.com/).
3. Restart Animate.
4. Open Window → Extensions → Animate MCP Bridge and click Start bridge.
5. Click Start bridge. Enable general JSFL only if needed and Save.
6. From Codex in Desktop App or the Codex CLI invoke @Adobe Animate followed by a prompt.
7. To test, if it returns the current document data it is successful.
```
@Adobe Animate Read the current document info
```

## Build

If the zipped files in the combined folder are unusable, you can build the MCP Server
and CEP Panel yourself. Build and stage the Windows executable and CEP panel from
PowerShell with Node 24.22.3, PowerShell 5.1, and .NET Framework 4.x.
Below wil run npm ci and npm test in source, then run source/scripts/build-standalone.mjs
and source/scripts/stage-cep.ps1.

Use Windows x64 with Node **24.22.3**, Windows PowerShell 5.1 and .NET Framework
4.x (the C# compiler at Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe).
Use Node 24.22.3, PowerShell 5.1, and .NET Framework 4.x. Run npm ci and npm test in
source, then source/scripts/build-standalone.mjs and source/scripts/stage-cep.ps1.
The staged folder contains animate-mcp.exe, runtime-host.exe, the CEP panel, and
license notices; it contains no tunnel client.
From the repository root in Git Bash (must have PowerShell access) :

``` Git Bash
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

Stage output: `source/dist/cep/com.blurrypixel.animate-mcp/` containing the panel,
manifest, `bin/win-x64/{animate-mcp.exe,tunnel-client.exe,runtime-host.exe}` and
license notices. The runtime host uses a Windows Job Object to terminate the
entire process tree if the controller crashes or exits. No Windows service or
administrator privileges are needed to run the panel.

The script extracts the existing **v0.0.15** tunnel archive in `src/`, checks its
pinned SHA256, checks required CLI flags, and copies its LICENSE, NOTICE and
third-party notices. The pin protects against accidental replacement, not an
independent upstream authenticity verification. Review provenance when upgrading.
Cloudflared is not bundled: this integration uses the OpenAI tunnel path.
The panel source folder is intentionally not a ready-to-distribute extension;
**sign the staged output**, not source/cep or the repository root.

## Build and Sign the ZXP

Staging refuses to overwrite an existing source/dist/cep/com.blurrypixel.animate-mcp folder.
Remove the generated folder before re-staging. Then sign the staged folder with your
ZXP signing tool and private certificate, producing animate-mcp-0.5.0.zxp.
Never put the certificate or password in the repository.
Close Animate before installing the resulting ZXP.

The ZXP contains animate-mcp.exe, runtime-host.exe, the CEP panel, and license notices.
No tunnel client is bundled or started. Keep the extension IDs unchanged when upgrading.

Use your Adobe ZXPSignCmd and your signing certificate outside the repository.
The following Git Bash script will build the ZXP and sign it. A private certificate will
be required. Please replace the .p12 filename below with your own certifcate.
After signing the ZXP, it will be zipped along with plugin into the root combined folder.   
Example below, substitute your private certificate:

``` Git Bash
#!/usr/bin/env bash  
set -euo pipefail

trap 'unset ZXP_SIGNING_PASSWORD' EXIT

read -r -s -p 'Certificate password: ' ZXP_SIGNING_PASSWORD  
printf "\n"

./source/zxp/ZXPSignCmd.exe -sign \
  './source/dist/cep/com.blurrypixel.animate-mcp' \
  './source/dist/animate-mcp.zxp' \
  './source/publisher.p12' \
  "$ZXP_SIGNING_PASSWORD"

unset ZXP_SIGNING_PASSWORD

versionsContent=`cat ./source/version_numbers.txt`
versionStr=$(echo $versionsContent | sed -E 's|.*(v[0-9]+_[0-9]+_[0-9]+).*|\1|')

newFilename="animate-mcp_$versionStr"
pluginFilename="adobe-animate-desktop_$versionStr"
ZXPPluginFilename="animate-mcp_codex_plugin_$versionStr"

outputDir=$(echo $(pwd) | sed -e 's/^\///' -e 's/\//\\\\/g' -e 's/^./\0:/')  

zipfile="$outputDir\\\\zipped\\\\$newFilename"
pluginZipfile="$outputDir\\\\zipped\\\\$pluginFilename"
ZXPPluginZipfile="$outputDir\\\\combined\\\\$ZXPPluginFilename"

ZXPPluginZipfileStr="$outputDir\\combined\\$ZXPPluginFilename"

commandArgs="\"Compress-Archive -Force \"$outputDir\\\\source\\\\dist\\\\animate-mcp.zxp\" \"$zipfile\"\""  
pluginCommandArgs="\"Compress-Archive -Force \"$outputDir\\\\plugins\\\\adobe-animate-desktop\\\\*\" \"$pluginZipfile\"\""  
ZXPPluginCommandArgs="\"Compress-Archive -Force \"$outputDir\\\\zipped\\\\*\" \"$ZXPPluginZipfile\"\""  

psCommand="powershell.exe -Command "  
command1="$psCommand$commandArgs"
command2="$psCommand$pluginCommandArgs"
command3="$psCommand$ZXPPluginCommandArgs"
fullCommand="${command1}"$'\n'"${command2}"$'\n'"${command3}"

mkdir -p zipped
mkdir -p combined  

eval "$fullCommand"
echo -e "\nIf successful file created at: $ZXPPluginZipfileStr"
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


# FURTHER DOCUMENTATION

# CEP-integrated runtime (0.5.0)

The CEP panel can now save per-user tunnel credentials, start/stop the local bridge
and tunnel-managed MCP server, and show connection readiness. Build the staged
extension before signing your ZXP; the source panel alone omits its executables.

Windows CI produces an unsigned CEP bundle.
No Node/npm installation is needed on end-user machines.

The older standalone CLI instructions below remain applicable to manual use.

# Animate MCP standalone CLI 0.5.0 — Windows x64

The release executable includes Node.js 24.22.3 and all MCP runtime dependencies.
End users do not need Node, npm, JavaScript source, or node_modules.
Install the CEP panel separately using your panel installer. Animate 2024 is required.

## Run

From PowerShell in the folder containing animate-mcp.exe:

    .\animate-mcp.exe bridge

Leave this console running; use Ctrl+C to stop. Open the Animate MCP Bridge CEP
panel in Animate and click Connect. In another console:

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

For your existing browser tunnel, change its MCP launch command from
`node C:/Tools/animate-mcp/src/server.js` to
`C:/Tools/animate-mcp/animate-mcp.exe mcp --allow-jsfl` (omit the flag if unwanted).
Use the tunnel client's profile editing/setup commands for your installed version.
The tunnel client, tunnel account and credentials remain separate; this executable
does not include them. Refresh the plugin tool list after enabling/disabling JSFL.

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
