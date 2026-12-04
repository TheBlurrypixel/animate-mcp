import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFile} from 'node:child_process';
export function validateSettings(s){if(!s||typeof s.allowJsfl!=='boolean')throw Error('Invalid JSFL option.');return{allowJsfl:s.allowJsfl};}
export function runtimeEnvironment(env){const clean={...env};for(const k of Object.keys(clean))if(/^(OPENAI_|MCP_|ANIMATE_MCP_ALLOW_RAW)/.test(k))delete clean[k];return clean;}
function writeSettings(file,s){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(s),{mode:0o600});fs.renameSync(tmp,file);}
export class Controller{
 constructor({dir,exe=process.execPath,launch=spawn,probe=fetch,killTree}={}){
  this.dir=dir;this.exe=exe;this.launch=launch;this.probe=probe;
  this.killTree=killTree||(child=>new Promise((resolve,reject)=>{if(child.exitCode!==null||!child.pid)return resolve();if(process.platform==='win32')execFile(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{windowsHide:true},err=>err&&child.exitCode===null?reject(Error('Could not stop process tree.')):resolve());else{child.once('exit',resolve);child.kill('SIGTERM');}}));
  fs.mkdirSync(dir,{recursive:true});this.file=path.join(dir,'desktop-settings.json');
  const saved=fs.existsSync(this.file)?JSON.parse(fs.readFileSync(this.file,'utf8')):{};
  this.settings={allowJsfl:!!saved.allowJsfl};
  if(Object.hasOwn(saved,'tunnelId')||Object.hasOwn(saved,'encryptedKey')||saved.mode==='browser')writeSettings(this.file,this.settings);
  this.children={};this.messages={};this.stopping=new Set();
 }
 publicSettings(){return{allowJsfl:!!this.settings.allowJsfl};}
 save(input){const next=validateSettings(input);writeSettings(this.file,next);this.settings=next;return this.publicSettings();}
 async launchChild(exe,args,env){
  if(this.children.bridge)return;fs.accessSync(exe);this.messages.bridge='Starting';
  const child=this.launch(exe,args,{cwd:path.dirname(exe),env,windowsHide:true,stdio:'ignore'});this.children.bridge=child;
  child.once('exit',code=>{if(this.children.bridge===child)delete this.children.bridge;this.messages.bridge=this.stopping.has('bridge')?'Stopped':'Exited ('+code+'). Check configuration and restart.';});
  await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>{delete this.children.bridge;this.messages.bridge='Launch failed';reject(Error('Could not launch bridge.'));});});
 }
 async bridgeStatus(){try{const c=JSON.parse(fs.readFileSync(path.join(this.dir,'config.json'),'utf8'));const r=await this.probe('http://127.0.0.1:'+c.port+'/status',{headers:{authorization:'Bearer '+c.token},signal:AbortSignal.timeout(1200)});return r.ok?await r.json():null;}catch{return null;}}
 async start(name){if(name!=='bridge')throw Error('Unknown process.');if(this.children.bridge)return;if(await this.bridgeStatus())throw Error('A bridge is already running outside this panel. Stop it first.');const env=runtimeEnvironment(process.env);env.ANIMATE_MCP_CONFIG=path.join(this.dir,'config.json');await this.launchChild(this.exe,['bridge'],env);}
 async stop(name){if(name!=='bridge')throw Error('Unknown process.');const child=this.children.bridge;if(!child)return;this.stopping.add('bridge');try{await this.killTree(child);if(this.children.bridge===child)delete this.children.bridge;this.messages.bridge='Stopped';}finally{this.stopping.delete('bridge');}}
 async state(){const s=await this.bridgeStatus();return{settings:this.publicSettings(),bridge:{running:!!this.children.bridge,ready:!!s,connected:!!s?.connected,busy:!!s?.busy,message:this.messages.bridge||'Stopped'}};}
 async shutdown(){await this.stop('bridge');}
}
