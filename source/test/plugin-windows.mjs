// Exercise the exact marketplace launcher with redirected MCP stdio, no Node on user PATH.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'Animate plugin & spaces ! '));
const plugin=path.join(temp,'plugin cache');
fs.cpSync('plugins/adobe-animate',plugin,{recursive:true});
const dir=path.join(temp,'AnimateMCP');fs.mkdirSync(dir);
const exe=path.join(temp,'animate-mcp.exe');fs.copyFileSync(process.argv[2],exe);
fs.writeFileSync(path.join(dir,'runtime-path.txt'),exe+'\r\n');
fs.writeFileSync(path.join(dir,'desktop-settings.json'),JSON.stringify({mode:'desktop',allowJsfl:false}));
const manifest=JSON.parse(fs.readFileSync(path.join(plugin,'mcp.json'))).mcpServers['blurrypixel-animate-local'];
const transport=new StdioClientTransport({command:manifest.command,args:manifest.args,cwd:plugin,env:{...process.env,APPDATA:temp,ANIMATE_MCP_CONFIG:'invalid-inherited-config',ANIMATE_MCP_ALLOW_RAW:'1'}});
const client=new Client({name:'desktop-plugin-test',version:'1'});
try {
 await client.connect(transport);
 assert.equal((await client.listTools()).tools.length,10);
 let result=await client.callTool({name:'run_jsfl',arguments:{code:'1+1'}});
 assert.equal(result.isError,true);assert.match(result.content[0].text,/Enable general JSFL/);
 // Settings are checked per call, so changes do not require a plugin restart.
 fs.writeFileSync(path.join(dir,'desktop-settings.json'),JSON.stringify({mode:'desktop',allowJsfl:true}));
 result=await client.callTool({name:'run_jsfl',arguments:{code:'1+1'}});
 assert.equal(result.isError,true);assert.doesNotMatch(result.content[0].text,/Enable general JSFL/);
 result=await client.callTool({name:'bridge_status',arguments:{}});
 assert.equal(result.isError,true);assert.match(result.content[0].text,/Start bridge/);
 console.log('Desktop launcher MCP discovery, live JSFL opt-in, and disconnected bridge checks passed.');
} finally {await client.close();fs.rmSync(temp,{recursive:true,force:true});}
