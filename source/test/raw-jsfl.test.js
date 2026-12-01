import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {rawScript,rawResult} from '../src/raw-jsfl.js';
function run(code,context={}){return vm.runInNewContext(rawScript(code),{JSON:undefined,...context});}
test('missing JSON becomes a tool error rather than escaping JSFL',()=>{
 const result=run('JSON.stringify({a:1})');
 assert.equal(JSON.parse(result).ok,false);
 assert.throws(()=>rawResult(result),/Earlier changes may already have been applied/);
});
test('syntax errors are parsed inside the exception boundary',()=>{
 assert.equal(JSON.parse(run('var broken = ;')).ok,false);
});
test('completion values and escaped input survive without JSON in JSFL',()=>{
 const value='quotes " slashes \\ newline\n\u2028\u2029';
 assert.equal(rawResult(run(JSON.stringify(value))),value);
 assert.equal(rawResult(run('var x=3; x+4')), '7');
 assert.equal(rawResult(run('void 0')), 'undefined');
});
test('caught errors do not imply rollback and thrown strings are supported',()=>{
 const doc={count:0};const result=run('doc.count++; throw "oops\\nquoted\\\""',{doc});
 assert.equal(doc.count,1);assert.throws(()=>rawResult(result),/oops/);
});
test('unstructured CEP failure is reported as unknown outcome',()=>{
 assert.throws(()=>rawResult('EvalScript error.'),/outcome is unknown/);
});
