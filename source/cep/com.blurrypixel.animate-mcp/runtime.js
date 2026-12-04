(function () {
 'use strict';
 var nr=typeof require==='function'?require:window.cep_node.require;
 var path=nr('path'), cp=nr('child_process'), proc=nr('process');
 var child, heartbeat, refresh, buffer='', seq=0, pending={}, loaded=false, polling=false, changing=false;
 var $=function(id){return document.getElementById(id);};
 var controls=['save','forget','startBridge','stopBridge','startTunnel','stopTunnel'];
 function showMode(){var browser=$('mode').value==='browser';$('browserSettings').hidden=!browser;$('browserRuntime').hidden=!browser;$('desktopHelp').hidden=browser;}
 function notice(text){$('notice').textContent=text;}
 function disable(v){controls.forEach(function(id){$(id).disabled=v;});}
 function request(action,data,cb){
  if(!child||!child.stdin.writable){notice('Runtime unavailable. Close and reopen the extension.');return;}
  var id=++seq;pending[id]={cb:cb||function(){},timer:setTimeout(function(){if(pending[id]){delete pending[id];changing=false;notice('Operation timed out. Check connection status before retrying.');}},30000)};
  var m={id:id,action:action};if(action==='save')m.data=data;else m.name=data;
  child.stdin.write(JSON.stringify(m)+'\n');
 }
 function render(s){
  if(!s||!s.settings)return;
  if(!loaded){$('mode').value=s.settings.mode;showMode();$('tunnelId').value=s.settings.tunnelId;$('allowJsfl').checked=s.settings.allowJsfl;loaded=true;}
  $('keyStatus').textContent=s.settings.hasKey?'Key saved securely for this Windows account. Leave blank to keep it.':'No saved key';
  $('bridgeState').textContent=s.bridge.running?(s.bridge.ready?'Running':'Starting…'):s.bridge.message;
  $('tunnelState').textContent=s.tunnel.running?(s.tunnel.ready?'Ready — connected to OpenAI':'Running — awaiting readiness. Check key, tunnel permissions and network if this persists.'):s.tunnel.message;
  $('mode').disabled=changing||s.tunnel.running;
  disable(changing);
  if(!changing){$('startBridge').disabled=s.bridge.running;$('stopBridge').disabled=!s.bridge.running;$('startTunnel').disabled=s.tunnel.running||!s.bridge.ready||!s.settings.hasKey;$('stopTunnel').disabled=!s.tunnel.running;$('save').disabled=s.tunnel.running;$('forget').disabled=s.tunnel.running;}
  if(s.bridge.running&&s.bridge.ready&&!polling){$('connect').click();polling=true;}
  if(!s.bridge.running&&polling){$('disconnect').click();polling=false;}
 }
 function act(action,name){changing=true;disable(true);request(action,name,function(err,result){changing=false;notice(err||'');if(result&&result.settings)render(result);else request('state',null,function(e,s){if(!e)render(s);});});}
 disable(true);
 try {
  if(proc.platform!=='win32')throw Error('This package supports Windows x64 only.');
  var root=window.__adobe_cep__.getSystemPath('extension');
  if(/^file:/i.test(root))root=decodeURI(root.replace(/^file:\/\/\//i,''));
  var exe=path.join(root,'bin','win-x64','runtime-host.exe');
  var childEnv={};Object.keys(proc.env).forEach(function(k){if(k!=='ANIMATE_MCP_CONFIG')childEnv[k]=proc.env[k];});
  child=cp.spawn(exe,[],{env:childEnv,cwd:path.dirname(exe),windowsHide:true,stdio:['pipe','pipe','ignore']});
  child.stdin.on('error',function(){notice('Runtime connection closed. Reopen the panel.');});
  child.on('error',function(){disable(true);notice('Bundled runtime could not start. Check that bin/win-x64 contains the packaged executables.');});
  child.on('exit',function(){clearInterval(heartbeat);clearInterval(refresh);disable(true);$('disconnect').click();notice('Runtime stopped. Another panel may already be open. Close other panels, then reopen this extension.');Object.keys(pending).forEach(function(id){clearTimeout(pending[id].timer);});pending={};child=null;});
  child.stdout.on('data',function(b){buffer+=b.toString();var i;while((i=buffer.indexOf('\n'))>=0){var line=buffer.slice(0,i);buffer=buffer.slice(i+1);try{var v=JSON.parse(line);if(v.event==='ready'){notice('');request('state',null,function(e,s){if(!e)render(s);});}else if(pending[v.id]){var p=pending[v.id];delete pending[v.id];clearTimeout(p.timer);p.cb(v.ok?null:v.error,v.result);}}catch(e){notice('Could not read runtime response.');}}});
  heartbeat=setInterval(function(){if(child&&child.stdin.writable)child.stdin.write('{"action":"heartbeat"}\n');},2000);
  refresh=setInterval(function(){if(!changing&&Object.keys(pending).length===0)request('state',null,function(e,s){if(!e)render(s);});},2500);
 }catch(e){notice(e.message);return;}
 $('mode').onchange=showMode;
 $('save').onclick=function(){var key=$('apiKey').value;$('apiKey').value='';act('save',{mode:$('mode').value,tunnelId:$('tunnelId').value.trim(),apiKey:key,allowJsfl:$('allowJsfl').checked});};
 $('forget').onclick=function(){$('apiKey').value='';act('forget');};
 $('startBridge').onclick=function(){act('start','bridge');};
 $('startTunnel').onclick=function(){act('start','tunnel');};
 $('stopTunnel').onclick=function(){act('stop','tunnel');};
 $('stopBridge').onclick=function(){act('stop','bridge');};
 window.addEventListener('unload',function(){clearInterval(heartbeat);clearInterval(refresh);if(child)child.stdin.end();});
})();
