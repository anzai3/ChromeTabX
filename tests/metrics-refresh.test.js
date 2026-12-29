import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('new tabs load once, manual refresh works, hidden pages defer five-minute updates',async()=>{
 let calls=0,now=0,timer;
 const nodes=new Map();const listeners={};
 const document={hidden:false,getElementById:id=>{if(!nodes.has(id))nodes.set(id,{classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){}});return nodes.get(id);},addEventListener:(name,fn)=>listeners[name]=fn};
 const context=vm.createContext({document,location:{protocol:'chrome-extension:'},chrome:{runtime:{sendNativeMessage:async()=>{calls++;return {ok:true,memoryBytes:1024**3};}}},Date:{now:()=>now},setTimeout:(fn,ms)=>{timer={fn,ms};return 1;},clearTimeout:()=>{timer=null;}});
 vm.runInContext(readFileSync(new URL('../metrics.js',import.meta.url),'utf8').replace('export async function','async function'),context);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls,1);assert.equal(timer.ms,300000);
 now=1000;await nodes.get('refresh-metrics').onclick();assert.equal(calls,2);
 document.hidden=true;now=301000;timer.fn();assert.equal(calls,2);
 document.hidden=false;listeners.visibilitychange();await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,3);
 listeners.visibilitychange();assert.equal(calls,3);
 now=601000;timer.fn();await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,4);
});

test('native host errors explain setup and clear after retry',async()=>{
 const nodes=new Map();
 const document={hidden:false,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{classList:{add(){},remove(){}},setAttribute(){}});
  return nodes.get(id);
 }};
 const runtime={sendNativeMessage:async()=>{throw Error('Access to the specified native messaging host is forbidden.');}};
 const context=vm.createContext({document,location:{protocol:'chrome-extension:'},chrome:{runtime},setTimeout(){},clearTimeout(){}});
 vm.runInContext(readFileSync(new URL('../metrics.js',import.meta.url),'utf8').replace('export async function','async function'),context);
 await new Promise(resolve=>setImmediate(resolve));
 const memory=nodes.get('chrome-memory'),help=nodes.get('metrics-help');
 assert.equal(memory.textContent,'辅助程序未授权此扩展');
 assert.equal(help.hidden,false);
 runtime.sendNativeMessage=async()=>{throw Error('Specified native messaging host not found.');};
 await nodes.get('refresh-metrics').onclick();
 assert.equal(memory.textContent,'未找到辅助程序');
 runtime.sendNativeMessage=async()=>({ok:true,memoryBytes:2**30});
 await nodes.get('refresh-metrics').onclick();
 assert.equal(memory.textContent,'1.00 GB');
 assert.equal(help.hidden,true);
});
