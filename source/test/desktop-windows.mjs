// Integration smoke test for the packaged Windows host, DPAPI and job cleanup.
import {spawn,execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const bin=path.resolve(process.argv[2]);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'Animate MCP host '));
const host=spawn(path.join(bin,'runtime-host.exe'),[],{env:{...process.env,APPDATA:dir,ANIMATE_MCP_CONFIG:path.join(dir,'AnimateMCP','config.json')},stdio:['pipe','pipe','pipe']});
let seq=0,buffer='',pending=new Map(),readyResolve,readyReject;
const ready=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
let errorOutput='';host.stderr.on('data',b=>errorOutput+=b);
host.on('error',readyReject);host.on('exit',code=>readyReject(Error('Host exited '+code+': '+errorOutput)));
host.stdout.on('data',b=>{buffer+=b;let i;while((i=buffer.indexOf('\n'))>=0){let msg=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(msg.event==='ready')readyResolve();else if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id);}}});
async function call(action,name,data){const id=++seq;const p=new Promise(resolve=>pending.set(id,resolve));host.stdin.write(JSON.stringify({id,action,name,data})+'\n');const r=await Promise.race([p,delay(20000).then(()=>{throw Error('IPC timeout: '+action);})]);assert.equal(r.ok,true,r.error);return r.result;}
const heartbeat=setInterval(()=>{if(host.stdin.writable)host.stdin.write('{"action":"heartbeat"}\n');},2000);host.stdin.on('error',()=>{});
try {
 await Promise.race([ready,delay(10000).then(()=>{throw Error('Host never became ready');})]);
 await call('save',null,{tunnelId:'tunnel_'+'a'.repeat(32),apiKey:'test-only-not-a-real-key',allowJsfl:false});
 assert.equal(fs.readFileSync(path.join(dir,'AnimateMCP','desktop-settings.json'),'utf8').includes('test-only-not-a-real-key'),false);
 await call('start','bridge');await call('start','bridge');
 let state;for(let i=0;i<20;i++){state=await call('state');if(state.bridge.ready)break;await delay(250);}
 assert.equal(state.bridge.running,true);assert.equal(state.bridge.ready,true);
 // Abrupt host termination must close the job and kill the bridge, without /T.
 execFileSync('taskkill.exe',['/PID',String(host.pid),'/F']);
 const cfg=JSON.parse(fs.readFileSync(path.join(dir,'AnimateMCP','config.json')));
 let alive=true;for(let i=0;i<20;i++){try{await fetch(`http://127.0.0.1:${cfg.port}/status`,{headers:{authorization:'Bearer '+cfg.token},signal:AbortSignal.timeout(500)});}catch{alive=false;break;}await delay(250);}
 assert.equal(alive,false,'Job Object did not clean up bridge');
 console.log('Packaged Windows host, credentials, duplicate start and abrupt cleanup passed.');
}finally{clearInterval(heartbeat);if(host.exitCode===null)try{execFileSync('taskkill.exe',['/PID',String(host.pid),'/T','/F'],{stdio:'ignore'});}catch{}fs.rmSync(dir,{recursive:true,force:true});}
