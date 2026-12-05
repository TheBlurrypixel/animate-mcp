import {config, configPath, request} from './config.js';
async function main() {
 const args=process.argv.slice(2), command=args.shift() || 'help';
 if(command==='help'||command==='--help'||command==='-h') {
  console.log('Animate MCP 0.5.0\n\nUsage: animate-mcp.exe <command>\n\n  desktop          CEP-managed runtime controller (Windows)\n  bridge           Run the local bridge (Ctrl+C to stop)\n  desktop-mcp      Plugin-managed local MCP server\n  mcp [--allow-jsfl] Run the MCP server over stdio\n  status           Check the bridge and panel connection\n  init             Create per-user bridge configuration\n  --version        Print version\n\nInstall the CEP panel separately. Start bridge before connecting the panel.');return;
 }
 if(command==='--version'){console.log('0.5.0');return;}
 if(args.some(a=>a!=='--allow-jsfl') || (args.length && command!=='mcp')) throw Error('Unknown option. Run --help.');
 if(command==='desktop'){const {desktop}=await import('./desktop/main.js');await desktop();return;}
 if(command==='init'){config(true);console.log('Configuration ready: '+configPath);return;}
 if(command==='bridge'){await import('./bridge.js');return;}
 if(command==='status'){console.log(JSON.stringify(await request('/status'),null,2));return;}
 if(command==='desktop-mcp'){
  // Local plugin always advertises JSFL; each call checks the panel's saved opt-in.
  process.env.ANIMATE_MCP_DESKTOP='1';
  process.env.ANIMATE_MCP_ALLOW_RAW='1';
  await import('./server.js');return;
 }
 if(command==='mcp'){
  if(args.includes('--allow-jsfl'))process.env.ANIMATE_MCP_ALLOW_RAW='1';
  await import('./server.js');return;
 }
 throw Error('Unknown command: '+command+'. Run --help.');
}
main().catch(e=>{console.error('Animate MCP: '+e.message);process.exitCode=1;});
