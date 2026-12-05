# Build the Windows ZXP

Build and stage the Windows executable and CEP panel from PowerShell with Node 24.22.3,
PowerShell 5.1, and .NET Framework 4.x. Run npm ci and npm test in source, then run
source/scripts/build-standalone.mjs and source/scripts/stage-cep.ps1.

Staging refuses to overwrite an existing
source/dist/cep/com.blurrypixel.animate-mcp folder. Remove that generated folder
before re-staging. Sign the staged folder with your ZXP signing tool and private
certificate, producing animate-mcp-0.5.0.zxp. Never put the certificate or password
in the repository. Close Animate before installing the resulting ZXP.

The ZXP contains animate-mcp.exe, runtime-host.exe, the CEP panel, and license notices.
No tunnel client is bundled or started. Keep the extension IDs unchanged when upgrading.
See DESKTOP-PLUGIN.md for Desktop-only marketplace setup.

### Diagnosing a panel runtime launch failure

The panel reports the launch error code and message, executable path, working
 directory, and CEP extension path. If the runtime starts and then stops, it shows
its exit code and up to the last 8 KiB of runtime error output. Copy or screenshot
this message when reporting a launch problem. The panel does not log the process
 environment or credentials. Rebuild the staging folder and sign/install the ZXP
 to include updated panel diagnostics; updating only the ChatGPT plugin does not
 update the CEP panel.
