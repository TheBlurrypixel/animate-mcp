import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFile} from 'node:child_process';
import {protect} from './credentials.js';
export function validateSettings(s) {
 const mode=s.mode || 'browser';
 if(!['desktop','browser'].includes(mode))throw Error('Invalid connection mode.');
 if (mode==='browser' && !/^tunnel_(?:[a-z0-9]{4}_)?[a-z0-9]{32}$/.test(s.tunnelId || '')) throw Error('Enter a valid Tunnel ID.');
 if (typeof s.allowJsfl !== 'boolean') throw Error('Invalid JSFL option.');
 if(s.apiKey!==undefined && (typeof s.apiKey!=='string'||s.apiKey.length>4096||/[\r\n\0]/.test(s.apiKey)))throw Error('Invalid API key.');
 return {mode,tunnelId:mode==='browser'?s.tunnelId:'',allowJsfl:s.allowJsfl};
}
export function runtimeEnvironment(env) {
 const clean={...env};
 for(const k of Object.keys(clean))if(/^(OPENAI_|CONTROL_PLANE_|MCP_|TUNNEL_CLIENT_|ANIMATE_MCP_ALLOW_RAW)/.test(k))delete clean[k];
 return clean;
}
export class Controller {
 constructor({dir,exe=process.execPath,launch=spawn,seal=protect,probe=fetch,killTree}={}) {
  this.dir=dir;this.exe=exe;this.launch=launch;this.seal=seal;this.probe=probe;
  this.killTree=killTree || (child=>new Promise((resolve,reject)=>{
   if(child.exitCode!==null || !child.pid)return resolve();
   if(process.platform==='win32')execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{windowsHide:true},err=>err&&child.exitCode===null?reject(Error('Could not stop process tree.')):resolve());
   else {child.once('exit',resolve);child.kill('SIGTERM');}
  }));
  fs.mkdirSync(dir,{recursive:true});this.file=path.join(dir,'desktop-settings.json');
  this.settings=fs.existsSync(this.file)?JSON.parse(fs.readFileSync(this.file,'utf8')):{};
  this.children={};this.messages={};this.stopping=new Set();
 }
 publicSettings(){return {mode:this.settings.mode||(this.settings.tunnelId?'browser':'desktop'),tunnelId:this.settings.tunnelId||'',allowJsfl:!!this.settings.allowJsfl,hasKey:!!this.settings.encryptedKey};}
 async save(input){
  if(this.children.tunnel)throw Error('Stop the tunnel before changing settings.');
  const next={...validateSettings(input),encryptedKey:this.settings.encryptedKey};
  if(input.apiKey) next.encryptedKey=await this.seal(input.apiKey);
  if(next.mode==='browser'&&!next.encryptedKey)throw Error('Enter a runtime API key.');
  fs.writeFileSync(this.file+'.tmp',JSON.stringify(next),{mode:0o600});fs.renameSync(this.file+'.tmp',this.file);this.settings=next;return this.publicSettings();
 }
 forget(){if(this.children.tunnel)throw Error('Stop the tunnel before forgetting the key.');delete this.settings.encryptedKey;fs.writeFileSync(this.file,JSON.stringify(this.settings),{mode:0o600});return this.publicSettings();}
 async launchChild(name,exe,args,env){
  if(this.children[name])return;
  fs.accessSync(exe);this.messages[name]='Starting';
  const c=this.launch(exe,args,{cwd:path.dirname(exe),env,windowsHide:true,stdio:'ignore'});
  this.children[name]=c;
  c.once('exit',code=>{if(this.children[name]===c)delete this.children[name];this.messages[name]=this.stopping.has(name)?'Stopped':`Exited (${code}). Check configuration and restart.`;if(name==='bridge'&&this.children.tunnel)this.stop('tunnel').catch(()=>{this.messages.tunnel='Stop failed';});});
  await new Promise((resolve,reject)=>{c.once('spawn',resolve);c.once('error',()=>{delete this.children[name];this.messages[name]='Launch failed';reject(Error('Could not launch '+name+'.'));});});
 }
 async bridgeStatus(){
  try {const c=JSON.parse(fs.readFileSync(path.join(this.dir,'config.json'),'utf8'));const r=await this.probe(`http://127.0.0.1:${c.port}/status`,{headers:{authorization:'Bearer '+c.token},signal:AbortSignal.timeout(1200)});return r.ok?await r.json():null;}catch{return null;}
 }
 async start(name){
  if(!['bridge','tunnel'].includes(name))throw Error('Unknown process.');
  if(this.children[name])return;
  const env=runtimeEnvironment(process.env);env.ANIMATE_MCP_CONFIG=path.join(this.dir,'config.json');
  if(name==='bridge'){
   if(await this.bridgeStatus())throw Error('A bridge is already running outside this panel. Stop it first.');
   await this.launchChild(name,this.exe,['bridge'],env);return;
  }
  if(!this.children.bridge || !await this.bridgeStatus())throw Error('Start the bridge and wait until it is ready.');
  if(this.publicSettings().mode!=='browser')throw Error('Switch to Browser mode and save settings to use a tunnel.');
  validateSettings(this.settings);if(!this.settings.encryptedKey)throw Error('Save a runtime API key first.');
  const health=path.join(this.dir,'tunnel-health.url');fs.rmSync(health,{force:true});
  env.CONTROL_PLANE_API_KEY=await this.seal(this.settings.encryptedKey,true);
  env.CONTROL_PLANE_TUNNEL_ID=this.settings.tunnelId;
  // Relative command avoids shell parsing problems with spaces in the CEP installation path.
  env.MCP_COMMAND='animate-mcp.exe mcp'+(this.settings.allowJsfl?' --allow-jsfl':'');
  // Make the sibling executable discoverable, without relying on the user's PATH.
  env.PATH=path.dirname(this.exe)+path.delimiter+(env.PATH||env.Path||'');delete env.Path;
  try {await this.launchChild(name,path.join(path.dirname(this.exe),'tunnel-client.exe'),['run','--mcp.command',env.MCP_COMMAND,'--health.listen-addr','127.0.0.1:0','--health.url-file',health],env);}
  finally {delete env.CONTROL_PLANE_API_KEY;}
 }
 async stop(name){
  if(!['bridge','tunnel'].includes(name))throw Error('Unknown process.');
  if(name==='bridge')await this.stop('tunnel');
  const c=this.children[name];if(!c)return;
  this.stopping.add(name);
  try {await this.killTree(c);if(this.children[name]===c)delete this.children[name];this.messages[name]='Stopped';}finally{this.stopping.delete(name);}
 }
 async state(){
  const b=await this.bridgeStatus();let ready=false;
  if(this.children.tunnel)try {const url=fs.readFileSync(path.join(this.dir,'tunnel-health.url'),'utf8').trim();if(/^http:\/\/127\.0\.0\.1:\d+$/.test(url))ready=(await this.probe(url+'/readyz',{signal:AbortSignal.timeout(1200)})).ok;}catch{}
  return {settings:this.publicSettings(),bridge:{running:!!this.children.bridge,ready:!!b,connected:!!b?.connected,busy:!!b?.busy,message:this.messages.bridge||'Stopped'},tunnel:{running:!!this.children.tunnel,ready,message:this.messages.tunnel||'Stopped'}};
 }
 async shutdown(){await this.stop('bridge');}
}
