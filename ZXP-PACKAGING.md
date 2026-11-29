# Windows CEP distribution (0.3.0)

## User experience

Install the signed ZXP with your supported ZXP installer, restart Animate 2024,
and open Window > Extensions > Animate MCP Bridge. Only one panel controller
may be open at a time. Users do not install Node or npm.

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

Create a tunnel at https://platform.openai.com/settings/organization/tunnels
and a runtime key at https://platform.openai.com/settings/organization/api-keys.
The runtime key needs Tunnels Read + Use in the appropriate organization and
workspace. Never distribute your personal tunnel/key or use an admin API key.
Refresh the ChatGPT plugin tools after changing the general JSFL setting.

## Developer build

Use Windows x64 with Node **24.22.3**, Windows PowerShell 5.1 and .NET Framework
4.x (the C# compiler at Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe).
From the repository root in PowerShell:

```powershell
cd source
npm ci
npm test
node scripts/build-standalone.mjs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
.\dist\animate-mcp.exe --version
node test/standalone.mjs ./dist/animate-mcp.exe
cd ..
.\source\scripts\stage-cep.ps1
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

```powershell
$env:ZXP_SIGNING_PASSWORD = Read-Host 'Certificate password'
& 'C:\Tools\ZXPSignCmd.exe' -sign `
  '.\source\dist\cep\com.blurrypixel.animate-mcp' `
  '.\source\dist\animate-mcp-0.3.0.zxp' `
  'C:\Private\publisher.p12' $env:ZXP_SIGNING_PASSWORD
Remove-Item Env:ZXP_SIGNING_PASSWORD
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
