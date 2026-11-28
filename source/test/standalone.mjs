import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
for(const raw of [false,true]){
 const t=new StdioClientTransport({command:process.argv[2],args:['mcp',...(raw?['--allow-jsfl']:[])],env:{...process.env,ANIMATE_MCP_ALLOW_RAW:'0'}});
 const c=new Client({name:'package-test',version:'1'});
 try{await c.connect(t);const {tools}=await c.listTools();assert.equal(tools.length,raw?10:9);assert.equal(tools.some(t=>t.name==='run_jsfl'),raw);}finally{await c.close();}
}
console.log('Packaged MCP discovery passed (9 standard tools / 10 with JSFL).');
