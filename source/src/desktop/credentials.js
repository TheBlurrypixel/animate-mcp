import {spawn} from 'node:child_process';
import path from 'node:path';
// Only ciphertext is persisted. Plaintext travels through anonymous pipes, never argv.
export function protect(value, decrypt = false) {
 if (process.platform !== 'win32') return Promise.reject(Error('Credential storage requires Windows.'));
 const method = decrypt ? 'Unprotect' : 'Protect';
 const script = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $r=[Security.Cryptography.ProtectedData]::${method}($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($r))`;
 return new Promise((resolve,reject)=>{
  const ps=spawn(path.join(process.env.SystemRoot || 'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['pipe','pipe','ignore']});
  let output='';const timer=setTimeout(()=>{ps.kill();reject(Error('Credential operation timed out.'));},15000);
  ps.stdout.on('data',b=>{output+=b;});ps.stdin.on('error',()=>{});
  ps.on('error',()=>{clearTimeout(timer);reject(Error('Windows credential protection unavailable.'));});
  ps.on('close',code=>{clearTimeout(timer);if(code!==0)return reject(Error('Could not access credentials for this Windows account.'));resolve(decrypt?Buffer.from(output.trim(),'base64').toString('utf8'):output.trim());});
  ps.stdin.end(decrypt?value:Buffer.from(value,'utf8').toString('base64'));
 });
}
