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
