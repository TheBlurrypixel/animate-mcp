import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import {Controller} from './controller.js';
import {config,configPath} from '../config.js';
export async function desktop(){
 if(process.platform!=='win32')throw Error('The CEP runtime controller currently supports Windows only.');
 // OS-owned exclusive socket avoids stale PID files and cross-panel duplicate launches.
 const lock=net.createServer(socket=>socket.destroy());
 await new Promise((resolve,reject)=>{lock.once('error',()=>reject(Error('Another panel controller is already open, or port 32125 is occupied.')));lock.listen({host:'127.0.0.1',port:32125,exclusive:true},resolve);});
 let controller;try{config(true);controller=new Controller({dir:path.dirname(configPath)});}catch(e){lock.close();throw e;}
 // Register only after acquiring the controller lock. No credentials in this locator.
 fs.writeFileSync(path.join(path.dirname(configPath),'runtime-path.txt'),process.execPath+'\r\n',{mode:0o600});
 let lastHeartbeat=Date.now(),closing=false,buffer='',chain=Promise.resolve();
 const send=v=>{if(!process.stdout.destroyed)process.stdout.write(JSON.stringify(v)+'\n');};
 async function shutdown(){if(closing)return;closing=true;clearInterval(watch);await chain.catch(()=>{});try{await controller.shutdown();}catch{}lock.close();process.exit(0);}
 const watch=setInterval(()=>{if(Date.now()-lastHeartbeat>15000)shutdown();},1000);
 process.stdin.setEncoding('utf8');
 process.stdin.on('data',chunk=>{
  buffer+=chunk;if(buffer.length>16384){shutdown();return;}
  let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);let msg;try{msg=JSON.parse(line);}catch{continue;}
   if(msg.action==='heartbeat'){lastHeartbeat=Date.now();continue;}
   if(closing)continue;
   chain=chain.then(async()=>{
    try{
     let result;
     if(msg.action==='save')result=await controller.save(msg.data||{});
     else if(msg.action==='forget')result=controller.forget();
     else if(msg.action==='start')await controller.start(msg.name);
     else if(msg.action==='stop')await controller.stop(msg.name);
     else if(msg.action!=='state')throw Error('Unknown action.');
     send({id:msg.id,ok:true,result:result||await controller.state()});
    }catch(e){send({id:msg.id,ok:false,error:e.message});}
   });
  }
 });
 process.stdin.on('end',shutdown);process.stdin.on('error',shutdown);process.stdout.on('error',shutdown);
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
 send({event:'ready'});
}
