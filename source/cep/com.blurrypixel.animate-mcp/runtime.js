(function(){
'use strict';var nr=typeof require==='function'?require:window.cep_node.require,path=nr('path'),cp=nr('child_process'),proc=nr('process');
var child,heartbeat,refresh,launchError='',runtimeStderr='',buffer='',seq=0,pending={},loaded=false,polling=false,changing=false,$=function(id){return document.getElementById(id);},controls=['save','startBridge','stopBridge'];
function notice(s){$('notice').textContent=s;}function disable(v){controls.forEach(function(id){$(id).disabled=v;});}
function launchDetails(message){return message+'\nExecutable: '+exe+'\nWorking directory: '+path.dirname(exe)+'\nCEP extension path: '+root;}
function stopTimers(){clearInterval(heartbeat);clearInterval(refresh);Object.keys(pending).forEach(function(id){clearTimeout(pending[id].timer);});pending={};}
function request(action,data,cb){if(!child||!child.stdin.writable){notice('Runtime unavailable. Close and reopen the extension.');return;}var id=++seq;pending[id]={cb:cb||function(){},timer:setTimeout(function(){if(pending[id]){delete pending[id];changing=false;notice('Operation timed out. Check connection status before retrying.');}},30000)};var m={id:id,action:action};if(action==='save')m.data=data;else m.name=data;child.stdin.write(JSON.stringify(m)+'\n');}
function render(s){if(!s||!s.settings)return;if(!loaded){$('allowJsfl').checked=s.settings.allowJsfl;loaded=true;}$('bridgeState').textContent=s.bridge.running?(s.bridge.ready?'Running':'Starting…'):s.bridge.message;disable(changing);if(!changing){$('startBridge').disabled=s.bridge.running;$('stopBridge').disabled=!s.bridge.running;}if(s.bridge.running&&s.bridge.ready&&!polling){$('connect').click();polling=true;}if(!s.bridge.running&&polling){$('disconnect').click();polling=false;}}
function act(action,name){changing=true;disable(true);request(action,name,function(err,result){changing=false;notice(err||'');if(result&&result.settings)render(result);else request('state',null,function(e,s){if(!e)render(s);});});}
disable(true);try{
if(proc.platform!=='win32')throw Error('This package supports Windows x64 only.');
var root=window.__adobe_cep__.getSystemPath('extension');if(/^file:/i.test(root))root=decodeURI(root.replace(/^file:\/\//i,''));
// CEP may return /C:/... even without a file URI prefix.
if(/^\/[A-Za-z]:[\\/]/.test(root))root=root.slice(1);
var exe=path.join(root,'bin','win-x64','runtime-host.exe'),env={};Object.keys(proc.env).forEach(function(k){if(k!=='ANIMATE_MCP_CONFIG')env[k]=proc.env[k];});
child=cp.spawn(exe,[],{env:env,cwd:path.dirname(exe),windowsHide:true,stdio:['pipe','pipe','pipe']});
child.stdin.on('error',function(e){if(!launchError)notice(launchDetails('Runtime input closed: '+(e.code||'')+' '+e.message));});
child.on('error',function(e){stopTimers();disable(true);launchError=launchDetails('Bundled runtime could not start: '+(e.code||'')+' '+e.message);notice(launchError);});
child.stderr.on('data',function(b){runtimeStderr=(runtimeStderr+b.toString()).slice(-8192);});
child.on('exit',function(){stopTimers();disable(true);$('disconnect').click();});
child.on('close',function(code,signal){stopTimers();disable(true);notice(launchError||launchDetails('Runtime stopped. Exit code: '+code+(signal?' Signal: '+signal:'')+(runtimeStderr?'\nRuntime error output:\n'+runtimeStderr:'')));child=null;});
child.stdout.on('data',function(b){buffer+=b.toString();var i;while((i=buffer.indexOf('\n'))>=0){var line=buffer.slice(0,i);buffer=buffer.slice(i+1);try{var v=JSON.parse(line);if(v.event==='ready'){notice('');request('state',null,function(e,s){if(!e)render(s);});}else if(pending[v.id]){var p=pending[v.id];delete pending[v.id];clearTimeout(p.timer);p.cb(v.ok?null:v.error,v.result);}}catch(e){notice('Could not read runtime response.');}}});
heartbeat=setInterval(function(){if(child&&child.stdin.writable)child.stdin.write('{"action":"heartbeat"}\n');},2000);
refresh=setInterval(function(){if(!changing&&!Object.keys(pending).length)request('state',null,function(e,s){if(!e)render(s);});},2500);
}catch(e){notice(e.message);return;}
$('save').onclick=function(){act('save',{allowJsfl:$('allowJsfl').checked});};$('startBridge').onclick=function(){act('start','bridge');};$('stopBridge').onclick=function(){act('stop','bridge');};
window.addEventListener('unload',function(){clearInterval(heartbeat);clearInterval(refresh);if(child)child.stdin.end();});
})();
