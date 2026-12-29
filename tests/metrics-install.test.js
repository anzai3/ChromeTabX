import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('macOS helper defaults to store, accepts explicit IDs and rejects invalid origins', {skip:process.platform!=='darwin'}, t=>{
 const home=mkdtempSync(join(tmpdir(),'metrics-test-'));
 t.after(()=>rmSync(home,{recursive:true,force:true}));
 const run=(...ids)=>spawnSync('python3',['native/install.py',...ids],{env:{...process.env,HOME:home}}).status;
 const origins=()=>JSON.parse(readFileSync(join(home,'Library/Application Support/Google/Chrome/NativeMessagingHosts/com.tabmatrix.metrics.json'),'utf8')).allowed_origins;
 const store='acbkebfcgboidgifghjkgiahhjicgfan',local='a'.repeat(32);
 const origin=id=>'chrome-extension://'+id+'/';
 assert.equal(run(),0);
 assert.deepEqual(origins(),[origin(store)]);
 assert.equal(run(store,local,local),0);
 assert.deepEqual(origins(),[origin(store),origin(local)]);
 assert.notEqual(run(store,'*'),0);
 assert.deepEqual(origins(),[origin(store),origin(local)]);
 assert.equal(run(local),0);
 assert.deepEqual(origins(),[origin(local)]);
});
