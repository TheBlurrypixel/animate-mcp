# Adobe Animate Desktop plugin (Windows x64)

Version 0.5.0 connects ChatGPT Desktop to the local Animate MCP bridge. It requires the
CEP extension and a surface supporting local MCP plugins. It does not support ChatGPT
in a browser, tunnels, API keys, or hosted MCP servers.

## Setup

1. Install the signed 0.5.0 ZXP, restart Animate, and open Window → Extensions →
   Animate MCP Bridge.
2. Click Start bridge. Enable general JSFL only if needed, then click Save settings.
3. Add the Blurrypixel marketplace in ChatGPT Desktop:
   https://github.com/TheBlurrypixel/animate-mcp.git
4. Install Adobe Animate, start a local thread, and use @Adobe Animate.

The panel displays its version and can be resized from 300 x 420 to 1100 x 1200 pixels.
The plugin launcher uses the installed CEP executable; no credentials or user paths are
packaged.

## Removed Browser/Tunnel support

Version 0.5.0 removes browser/tunnel mode, credential fields and storage, process
management, and the bundled tunnel client. On first launch, the new panel removes the
old tunnel ID and encrypted API key from desktop-settings.json while preserving the
JSFL preference. A separately created Browser custom MCP app in ChatGPT must be removed
from ChatGPT Plugins settings; it is not managed by this repository.

Refresh the marketplace with codex plugin marketplace upgrade blurrypixel, update
Adobe Animate, restart the host, and start a new local conversation. See
ZXP-PACKAGING.md for building and signing the extension.
