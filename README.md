## ChatGPT Desktop without a tunnel

Version 0.4.0 adds a GitHub marketplace plugin and credential-free Desktop mode.
See [desktop setup](DESKTOP-PLUGIN.md) and [ZXP packaging](ZXP-PACKAGING.md).

# Browser / tunnel setup (optional)

## User experience

For use with ChatGPT in a browser, install the signed ZXP with your supported ZXP
installer, restart Animate, and open Window > Extensions > Animate MCP Bridge.
Only one panel controller may be open at a time. Users do not install Node or npm.

You will need a tunnel ID and an API key.
Create a tunnel at https://platform.openai.com/settings/organization/tunnels
and a runtime key at https://platform.openai.com/settings/organization/api-keys.
The runtime key needs Tunnels Read + Use in the appropriate organization and
workspace. Never distribute your personal tunnel/key or use an admin API key.

Open ChatGPT and open the plugins tab. Go to Add > Add a Custom MCP Server.

Refresh the ChatGPT plugin tools after changing the general JSFL setting.




1. Paste your Tunnel ID and **runtime** API key into the panel. Enable general
   JSFL only if you want the run_jsfl tool. Save settings.
2. Start bridge. The panel connects automatically; wait for "Connected".
3. Start tunnel. This launches the bundled stdio MCP server. Wait for "Ready —
   connected to OpenAI", not merely "Running".
4. Add/configure the custom plugin in ChatGPT using that user's Tunnel ID while
   the tunnel is ready. The extension cannot automatically grant ChatGPT access.
5. Stop tunnel stops its MCP child too. Stop bridge stops the tunnel first.
   Closing/unloading the panel stops all owned processes. A docked panel merely
   hidden by Animate may remain loaded; use Stop bridge when you want it off.
6. For ChatGPT Browser, you will also need to Open the Plugins tab, Add a
   Custom MCP Server and make sure to enter you tunnel ID and other info.
   Refresh ChatGPT.
7. You will interact with Animate from ChatGPT. Enter "@Adobe Animate" followed
   by your prompt. For example, "@Adobe Animate On Layer_1 create a red square
   that is 100px in width and height with a yellow stroke that is 10px wide."

## Developer build

Use Windows x64 with Node **24.22.3**, Windows PowerShell 5.1 and .NET Framework
4.x (the C# compiler at Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe).
From the repository root in PowerShell:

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

GitHub Actions "Build Windows CEP bundle" runs native Windows tests, builds and
uploads this unsigned folder. It does not publish a release or sign a ZXP.

## Sign the ZXP

Use your Adobe ZXPSignCmd and your signing certificate outside the repository.
Example, substituting your private certificate location:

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
newFilename=$(echo $versionsContent | sed -E 's|.*(animate-mcp_v[0-9]+_[0-9]+_[0-9]+).*|\1|')

output=$(echo $(pwd) | sed -e 's/^\///' -e 's/\//\\\\/g' -e 's/^./\0:/')  
zipfile="$output\\\\zip\\\\$newFilename"
zipfileStr="$output\\zip\\$newFilename"
commandArgs="\"Compress-Archive -Force \"$output\\\\source\\\\dist\\\\animate-mcp.zxp\" \"$zipfile\"\""  
echo $commandArgs

psCommand="powershell.exe -Command "  
fullCommand="$psCommand$commandArgs"
mkdir -p zip  
eval "$fullCommand"
echo -e "\nIf successful file created at: $zipfileStr"
```

ZXPSignCmd receives its password as an argument; use a controlled build machine.
Prefer your signing system's secret injection over interactive use for releases.
Do not commit certificates/passwords. Authenticode-sign bundled EXEs before ZXP
signing if your distribution policy requires it, then regenerate SHA256SUMS.txt.
The ZXP signature does not Authenticode-sign its contained executables.
Keep the extension IDs unchanged for upgrades. The old MXI/ExManCmd scripts are
not used by this workflow; adapt your installer to the staged ZXP above.

## Credentials and ownership

The API key is encrypted with Windows DPAPI **CurrentUser**, persisted in
`%APPDATA%/AnimateMCP/desktop-settings.json`, outside the extension. This is DPAPI
storage, not Windows Credential Manager. The UI never reads the saved plaintext
back. A blank key preserves the saved key. "Forget key" removes it after stopping
the tunnel. Save/forget are disabled while the tunnel is running.

Plaintext exists briefly in process memory and anonymous pipes and is supplied
to the tunnel through its child-process environment, never command arguments,
logs, Git or ZXP. DPAPI protects data at rest; other software running as the same
Windows user may still access it. The local bridge authentication token remains
in the existing config.json. No credentials are sent to the plugin developer.

The controller uses exclusive loopback port **32125** as a single-instance lock;
the bridge uses its configured port (32124 by default). It rejects an already
running external bridge rather than adopting/killing it. Panel heartbeats and
stdin closure trigger cleanup; a Job Object additionally cleans up descendants
on abrupt controller/host termination. Runtime settings and health output live in
AppData, never the read-only extension install directory. Raw child output is
not displayed or persisted, avoiding accidental credential leakage.

## Release smoke test on Windows / Animate

- Install on a Windows account without Node/npm; test from a path containing spaces.
- Save a real runtime key, restart panel, start bridge and tunnel, confirm Ready.
- In ChatGPT read the current document, then test an explicitly requested JSFL edit
  on a disposable document. Do not automatically retry a timed-out mutation.
- Try an invalid key/ID and disconnected network. Running must not imply Ready.
- Double-click Start; open a second panel. Verify only one owned process tree.
- Stop tunnel; confirm tunnel and stdio MCP processes exit. Stop bridge too.
- Close panel, exit Animate, and terminate the controller: verify no child processes
  remain. Open it again and confirm restart works without stale locks.
- Forget the key; inspect settings for ciphertext only, and check the staged ZXP
  contains no user settings, profiles, certificates or personal credentials.

Live Animate/ChatGPT and signed ZXP installation tests require your Windows machine
and credentials. Automated tests cannot establish those integrations alone.

# FURTHER DOCUMENTATION

# CEP-integrated runtime (0.3.0)

The CEP panel can now save per-user tunnel credentials, start/stop the local bridge
and tunnel-managed MCP server, and show connection readiness. Build the staged
extension before signing your ZXP; the source panel alone omits its executables.

See [ZXP packaging and user setup](ZXP-PACKAGING.md). Windows CI produces an unsigned
CEP bundle. No Node/npm installation is needed on end-user machines.

The older standalone CLI instructions below remain applicable to manual use.

# Animate MCP standalone CLI 0.2.0 — Windows x64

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
