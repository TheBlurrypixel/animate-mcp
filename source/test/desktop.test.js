import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {Controller,validateSettings,runtimeEnvironment} from '../src/desktop/controller.js';
import {protect} from '../src/desktop/credentials.js';
const tunnelId='tunnel_'+'a'.repeat(32);
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'animate desktop '));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const exe=path.join(dir,'animate-mcp.exe');fs.writeFileSync(exe,'');fs.writeFileSync(path.join(dir,'tunnel-client.exe'),'');
 const calls=[],stops=[];
 const c=new Controller({dir,exe,seal:async(v,decode)=>decode?Buffer.from(v,'base64').toString():Buffer.from(v).toString('base64'),launch:(file,args,opts)=>{const p=new EventEmitter();p.pid=calls.length+100;p.exitCode=null;calls.push({file,args,env:{...opts.env},child:p});queueMicrotask(()=>p.emit('spawn'));return p;},killTree:async p=>{stops.push(p.pid);p.exitCode=0;p.emit('exit',0);},probe:async()=>({ok:true,json:async()=>({connected:true,busy:false})})});
 return {c,dir,calls,stops};
}
test('validation rejects injected tunnel IDs; child environment removes inherited credentials and config',()=>{
 assert.throws(()=>validateSettings({tunnelId:tunnelId+' & calc',allowJsfl:false}));
 const e=runtimeEnvironment({PATH:'ok',OPENAI_ADMIN_KEY:'secret',CONTROL_PLANE_BASE_URL:'bad',MCP_SERVER_URL:'bad',TUNNEL_CLIENT_PROFILE:'old',ANIMATE_MCP_ALLOW_RAW:'1'});
 assert.deepEqual(e,{PATH:'ok'});
});
test('settings encrypt before persistence, never return a key, and preserve/forget saved key',async t=>{
 const {c,dir}=fixture(t);const s=await c.save({tunnelId,apiKey:'test-private-key',allowJsfl:false});
 assert.equal(s.hasKey,true);assert.equal(JSON.stringify(s).includes('test-private-key'),false);assert.equal(fs.readFileSync(c.file,'utf8').includes('test-private-key'),false);
 await c.save({tunnelId,apiKey:'',allowJsfl:true});assert.equal(c.publicSettings().hasKey,true);
 c.forget();assert.equal(c.publicSettings().hasKey,false);
 c.seal=async()=>{throw Error('DPAPI unavailable');};await assert.rejects(c.save({tunnelId,apiKey:'secret',allowJsfl:false}));assert.equal(fs.readFileSync(c.file,'utf8').includes('secret'),false);
});
test('duplicate starts are idempotent, tunnel receives secret only in env, and bridge stop stops tunnel first',async t=>{
 const {c,dir,calls,stops}=fixture(t);
 await c.start('bridge');await c.start('bridge');assert.equal(calls.length,1);
 fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({port:32124,token:'test'}));
 await c.save({tunnelId,apiKey:'test-secret',allowJsfl:true});await c.start('tunnel');await c.start('tunnel');
 assert.equal(calls.length,2);assert.equal(calls[1].env.CONTROL_PLANE_API_KEY,'test-secret');assert.equal(calls[1].args.join(' ').includes('test-secret'),false);
 assert.ok(calls[1].args.includes('animate-mcp.exe mcp --allow-jsfl'));
 await assert.rejects(c.save({tunnelId,apiKey:'other',allowJsfl:false}),/Stop the tunnel/);
 await c.shutdown();assert.deepEqual(stops,[101,100]);assert.deepEqual(c.children,{});
});
test('external bridge is not adopted or killed; running is separate from readiness',async t=>{
 const {c,dir,stops}=fixture(t);fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({port:32124,token:'test'}));
 await assert.rejects(c.start('bridge'),/outside this panel/);assert.equal((await c.state()).bridge.running,false);await c.shutdown();assert.equal(stops.length,0);
});
test('Windows DPAPI roundtrip and ciphertext differs from plaintext',{skip:process.platform!=='win32'},async()=>{
 const key='test-key-'+Date.now();const encrypted=await protect(key);assert.notEqual(encrypted,key);assert.equal(await protect(encrypted,true),key);
});

test('desktop mode saves without credentials and never launches a tunnel',async t=>{
 const {c,dir,calls}=fixture(t);
 assert.equal(c.publicSettings().mode,'desktop');
 c.seal=async()=>{throw Error('Desktop mode must not access credential protection');};
 const settings=await c.save({mode:'desktop',allowJsfl:true});
 assert.equal(settings.hasKey,false);assert.equal(settings.mode,'desktop');
 await c.start('bridge');
 fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify({port:32124,token:'test'}));
 await assert.rejects(c.start('tunnel'),/Browser mode/);
 assert.equal(calls.length,1);await c.shutdown();
});
