import {test} from 'node:test';
import assert from 'node:assert/strict';
import {units} from '../docs/academy/lessons.js';
import {trial} from '../docs/academy/trials.js';
import {referencePages} from '../docs/academy/pages.js';
import {reference} from '../cloud/reference.js';

function run(i,choose=board=>board.valid[0]){
 const trace=[];
 let value=trial(i);
 for(let n=0;n<12&&!value.done;n++){
  assert.ok(value.valid.length,'no candidate at '+i+' / '+n);
  for(const id of value.valid)assert.ok(value.pads[id]);
  const id=choose(value);
  assert.ok(value.valid.includes(id));
  const before=value;
  trace.push(id);value=trial(i,trace);
  assert.deepEqual(trial(i,trace.slice(0,-1)),before);
 }
 assert.equal(value.done,true);
 return {trace,value};
}
test('all 23 field quests admit multi-step solutions, with deterministic undo and reachable positions',()=>{
 assert.equal(units.length,23);
 const titles=new Set();
 for(let i=0;i<units.length;i++){
  const {trace,value}=run(i);
  assert.ok(value.ko&&value.guide&&value.goal&&value.name);
  titles.add(value.name);
  assert.ok(trace.length>=2);
  for(const p of value.pads){
   assert.ok(p.label&&Math.hypot(p.x,p.z)<8.7);
   assert.ok(value.pads.every(q=>p===q||Math.hypot(q.x-p.x,q.z-p.z)>2));
  }
 }
 assert.equal(titles.size,23);
 assert.deepEqual(run(1).value.pads.map(p=>+p.label),[4,12,21,27,38]);
 assert.deepEqual(run(11).trace.map(i=>'rstuvwxy'[i]),[...'srwvtxuy']);
 assert.deepEqual(run(12).trace,[0,1,3,4,5,2]);
 assert.deepEqual(run(15).trace,[1,2,4]);
 assert.deepEqual(run(16).trace,[0,1,3,2,4]);
 assert.deepEqual(run(18).value.pads.map(p=>+p.label),[14,9,12,2,8,6,5]);
 assert.deepEqual(run(19).value.pads.map(p=>+p.label),[2,3,5,7,8]);
});
test('multiple feasible choices and getting stuck in a Hamiltonian search',()=>{
 for(const i of [8,9,10,13]){
  const left=run(i),right=run(i,b=>b.valid.at(-1));
  assert.notDeepEqual(left.trace,right.trace);
 }
 assert.deepEqual(trial(22,[0,4,3,1,2]).valid,[0]);
 assert.deepEqual(trial(22,[0,2,3,4]).valid,[]);
 assert.equal(trial(22,[0,1,2,3,4,0]).done,true);
});
test('private course page gateway allows only selected teaching pages with current access',async()=>{
 assert.equal(referencePages.length,23);assert.equal(referencePages.flat().length,663);
 assert.ok(!referencePages.some(s=>s.includes(1)));
 assert.ok(!referencePages[0].includes(27));
 const origin='https://whlee-hgu.github.io',token='a'.repeat(32)+'.'+'b'.repeat(64);
 const req=(p='11/2',headers={},method='GET')=>new Request('https://example.org/page/'+p,{headers,method});
 const headers={Authorization:'Bearer '+token};
 let permitted=false;
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
 const name='11-2.bin',plain=new Uint8Array([255,216,255,217]);
 const chunk=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(name)},key,plain);
 let requested;
 const env={ACADEMY:{idFromName:n=>n,get:()=>({verifyAccess:async(t,u,n)=>permitted&&t===token&&u===11&&n===2})},
  ACADEMY_PAGES_KEY:Buffer.from(raw).toString('base64'),
  PAGES:{fetch:request=>{requested=request;return new Response(new Blob([iv,chunk]))}}};
 assert.equal((await reference(req('0/27',headers),env,origin)).status,404);
 assert.equal((await reference(req(),env,origin)).status,401);
 assert.equal((await reference(req('11/2',{},'OPTIONS'),env,origin)).status,204);
 assert.equal((await reference(req('11/2',headers),env,origin)).status,403);
 assert.equal(requested,undefined);
 permitted=true;
 const result=await reference(req('11/2',headers),env,origin);
 assert.equal(result.status,200);
 assert.deepEqual(new Uint8Array(await result.arrayBuffer()),plain);
 assert.equal(requested.headers.has('Authorization'),false);
 assert.equal(result.headers.get('cache-control'),'private, no-store');
 assert.equal(result.headers.get('Access-Control-Allow-Origin'),origin);
})
