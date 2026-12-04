# Adobe Animate Desktop plugin (Windows x64)

This GitHub marketplace plugin uses the executable installed by the Animate MCP ZXP.
No Node installation, OpenAI API key, Tunnel ID, OAuth configuration or hosted service
is required for the local connection. It requires a ChatGPT desktop/Codex surface
that supports local MCP plugins and locally running threads. It is not a browser plugin
or a public OpenAI directory listing.

## User setup

1. Install the **0.4.0 or newer ZXP**. Open its Animate MCP Bridge panel in Animate.
2. Select **ChatGPT Desktop (no credentials)**. Optionally enable general JSFL execution
   for drawing and arbitrary timeline edits; click **Save settings**. Click **Start bridge**.
3. In ChatGPT desktop, choose Plugins → Add → Add a marketplace and enter
   `https://github.com/TheBlurrypixel/animate-mcp.git`.
4. Choose the **Blurrypixel** marketplace and install **Adobe Animate Desktop**.
5. Start a local thread with that plugin and ask: “Check the bridge and read the current document.”

The marketplace must first be merged to the repository's default branch. To test a PR,
use a local checkout of the PR as a marketplace source, or use Codex CLI:

```bash
codex plugin marketplace add TheBlurrypixel/animate-mcp --ref feat/local-desktop-plugin
```

Then install the plugin in the desktop app. Disable the older tunnel-based Animate
plugin in the test conversation to avoid selecting the wrong connection.

## How the pieces connect

The panel starts its existing supervised bridge. After acquiring its exclusive lock,
it writes the installed executable's path to `%APPDATA%\AnimateMCP\runtime-path.txt`.
This file contains no credentials. The plugin's Windows launcher reads the locator and
starts that executable with `desktop-mcp`, preserving stdin/stdout for MCP.
The same Windows account's existing bridge token authenticates loopback requests.
No network downloads or installer hooks run during plugin startup.

ChatGPT owns the MCP process; the CEP controller owns the bridge and optional tunnel.
Closing Animate stops the bridge. A ChatGPT-owned MCP process may remain until its
session is closed, but calls cannot operate Animate without the panel. Stopping the
bridge does not kill unrelated ChatGPT processes. Reopening the panel and starting
the bridge restores access. General JSFL is advertised by the desktop plugin, but
requires the saved checkbox on every call; turning it off takes effect immediately.

Opening a newly installed panel refreshes the locator. If you move/reinstall the ZXP,
open the new panel before reconnecting the plugin. If the plugin was started before
installing/opening the panel, reconnect it after setup. Multiple Animate panels remain
unsupported: the controller lock permits one owner.

Existing users with saved tunnel settings stay in Browser mode until they switch.
Browser mode retains encrypted key storage and the previous tunnel workflow. New
installations default to Desktop mode and can save settings without credentials.

## Packaging and testing

Build and stage the ZXP as described in ZXP-PACKAGING.md. The plugin source is in
`plugins/adobe-animate/`; `.agents/plugins/marketplace.json` references this folder.
Commit both to GitHub. The executable stays in the ZXP, so the repository plugin
is small and does not contain a duplicate executable or user-specific paths.

Windows CI tests the exact launcher with MCP discovery, redirected stdin/stdout,
a path containing spaces and shell punctuation, and JSFL opt-in changes. Manually
verify a clean ZXP + ChatGPT desktop marketplace install before release. Public
OpenAI directory publication is a separate approval process.
