# Adobe Animate MCP 0.5.0

## Install on Windows x64

Supporting Adobe Animate 2024 or above.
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
4. In **Codex → This computer**, select **`@Adobe Animate`** and ask it to read the
   current document info. The connection works if the response reports the
   document you opened. You don't need to enable general JSFL for this check.

## Disclaimer

This software is a third party utility and is not endorsed or produced by Adobe or OpenAI.
This software is provided "as is," without warranty of any kind, express or implied, including
but not limited to the warranties of merchantability, fitness for a particular purpose, and
noninfringement. In no event shall the authors or copyright holders be liable for any claim,
damages, or other liability—whether in an action of contract, tort, or otherwise—arising from,
out of, or in connection with the software or the use or other dealings in the software.