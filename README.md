# Adobe Animate MCP 0.5.0

Windows x64 Desktop integration for Adobe Animate. Use the local Animate MCP bridge
from ChatGPT Desktop with @Adobe Animate. This release has no Browser or tunnel support,
API-key flow, or tunnel executable.

## Install

1. Install the signed 0.5.0 ZXP and restart Animate.
2. Open Window → Extensions → Animate MCP Bridge and click Start bridge.
3. Add the Blurrypixel marketplace in ChatGPT Desktop:
   https://github.com/TheBlurrypixel/animate-mcp.git
4. Install Adobe Animate, start a local thread, and invoke @Adobe Animate.

The panel enables general JSFL only when that setting is saved. If you previously added
the Browser/Tunnel connection separately in ChatGPT, remove that custom app from
ChatGPT's Plugins settings; this repository cannot remove it.

## Build

Use Node 24.22.3, PowerShell 5.1, and .NET Framework 4.x. Run npm ci and npm test in
source, then source/scripts/build-standalone.mjs and source/scripts/stage-cep.ps1.
The staged folder contains animate-mcp.exe, runtime-host.exe, the CEP panel, and
license notices; it contains no tunnel client. See ZXP-PACKAGING.md and
DESKTOP-PLUGIN.md for details.
