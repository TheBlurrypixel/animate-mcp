// Serialized into Animate's legacy JSFL engine. Keep this function ES3-compatible.
function executeRaw(code) {
 function quote(value) {
  return '"'+String(value).replace(/[\\"\x00-\x1f\u2028\u2029]/g,function(c){
   return '\\u'+('0000'+c.charCodeAt(0).toString(16)).slice(-4);
  })+'"';
 }
 try {
  // Parse user code inside the try block so syntax errors are catchable too.
  // Preserve eval's completion value; do not require users to add a return.
  var value=eval(code);
  return '{"ok":true,"result":'+quote(String(value))+'}';
 } catch(error) {
  var message='JSFL execution failed',line=null;
  try {message=String(error);}catch(ignored){}
  try {if(error && error.lineNumber!==undefined)line=String(error.lineNumber);}catch(ignoredLine){}
  return '{"ok":false,"error":'+quote(message)+',"line":'+(line===null?'null':quote(line))+'}';
 }
}
export function rawScript(code) {
 return '('+executeRaw.toString()+')('+JSON.stringify(code).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+')';
}
export function rawResult(result) {
 let value;
 try {value=JSON.parse(result);}catch {throw Error('Animate did not return a valid JSFL result. Execution outcome is unknown; inspect the document before retrying.');}
 if(value.ok!==true)throw Error((value.error||'JSFL execution failed')+(value.line?' (JSFL line '+value.line+')':'')+'. Earlier changes may already have been applied; inspect the document before retrying.');
 return value.result;
}
