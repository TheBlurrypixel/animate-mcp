# Adobe Animate MCP 0.5.0

[Adobe Animate MCP](https://github.com/TheBlurrypixel/animate-mcp.git)

## Disclaimer

This software is a third party utility and is not endorsed or produced by Adobe or OpenAI.
This software is provided "as is," without warranty of any kind, express or implied, including
but not limited to the warranties of merchantability, fitness for a particular purpose, and
noninfringement. In no event shall the authors or copyright holders be liable for any claim,
damages, or other liability—whether in an action of contract, tort, or otherwise—arising from,
out of, or in connection with the software or the use or other dealings in the software.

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

## Validation performed

- Official Windows runtime download checked against Node's published SHA256 manifest.
- Five source tests passed, including authentication, request serialization and edit guards.
- Native Linux SEA built from the same CLI: bridge roundtrip/authentication test passed.
- Native Linux SEA: MCP initialization/tool discovery passed, 9 tools normally and 10 with JSFL.
- Windows PE x64 EXE generated; Windows execution and live Animate integration are NOT
  tested in this Linux build environment. Test `--version`, `bridge`, `status`, and
  MCP tools on Windows before distribution.

Node SEA reference: https://nodejs.org/api/single-executable-applications.html
