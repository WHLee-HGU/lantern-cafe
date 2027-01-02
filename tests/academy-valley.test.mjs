import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restSeats,resting,benches,keepsakes,noticeBoard,nearby} from '../docs/academy/valley.js';
import {walkable,seats} from '../docs/academy/land-map.js';
import {threshold} from '../docs/academy/districts.js';
import {indoorSeats} from '../docs/academy/inn-map.js';

test('outdoor rest seats have free exits and all discoveries work before lessons open',()=>{
 const unlocked=()=>false;
 assert.equal(benches.length,12);assert.equal(restSeats.length,24);
 assert.equal(new Set([...restSeats,...indoorSeats,...seats].map(s=>s.id)).size,244);
 for(const b of benches){
  const pair=restSeats.filter(s=>s.bench===b.i);
  assert.equal(pair.length,2);
  for(const s of pair){
   assert.ok(resting(s.id));
   assert.equal(nearby({x:s.x,z:s.z+.86}).bench,b);
   for(const z of [s.z,s.z+.86]){
    assert.equal(walkable(s.x,z),true);
    assert.equal(threshold(s.x,z,unlocked),null);
   }
  }
 }
 assert.ok([...seats,...indoorSeats].every(s=>!resting(s.id)));
 assert.equal(nearby({...noticeBoard,z:noticeBoard.z+1}).board,true);
 assert.equal(new Set(keepsakes.map(k=>k.id)).size,7);
 for(const k of keepsakes){
  assert.ok(k.story&&k.storyKo&&k.clue&&k.clueKo);
  assert.equal(nearby(k).egg,k);
  assert.equal(nearby({...k,seat:'c1'}).egg,undefined);
  assert.equal(threshold(k.x,k.z,unlocked),null);
  assert.equal(walkable(k.x,k.z),true);
 }
});

test('walk up to complete the seven-part kite and keep discoveries local to each user',async t=>{
 class Element{
  constructor(tag){this.tag=tag;this.dataset={};this.children=[]}
  setAttribute(){}addEventListener(){}showModal(){this.open=true}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
 }
 const ids={},storage=new Map();
 const old={document:globalThis.document,localStorage:Object.getOwnPropertyDescriptor(globalThis,'localStorage')};
 globalThis.document={getElementById:id=>ids[id]??=new Element(),createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),addEventListener(){}};
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},configurable:true});
 t.after(()=>{
  globalThis.document=old.document;
  if(old.localStorage)Object.defineProperty(globalThis,'localStorage',old.localStorage);else delete globalThis.localStorage;
 });
 const {fieldNotes}=await import('../docs/academy/field-notes.js');
 const p={x:0,z:0,id:'Scout'},state={preview:false};let sky;
 const journal=fieldNotes({state,me:()=>p,sky:(...args)=>sky=args});
 const elements=root=>[root,...root.children.flatMap(elements)];
 const grid=()=>ids.body.children.find(n=>n.className==='field-grid').children;
 journal.load();journal.list();
 // Unfound keepsakes offer optional text clues only. Photos, maps and travel shortcuts spoil the hunt.
 assert.deepEqual(grid().map(n=>n.tag),keepsakes.map(()=>'details'));
 assert.deepEqual(grid().map(n=>n.children[1].textContent),keepsakes.map(k=>k.clue));
 assert.deepEqual(elements(ids.tools).filter(n=>n.tag==='button').map(n=>n.textContent),['Explore']);
 assert.ok(!elements(ids.body).some(n=>n.tag==='img'||n.tag==='button'||n.className==='field-map'));
 journal.inspect(keepsakes[0]);assert.ok(!journal.has(keepsakes[0]));
 for(const k of keepsakes){
  p.x=k.x;p.z=k.z;journal.inspect(k);journal.inspect(k);assert.ok(journal.has(k));
  assert.ok(elements(ids.body).some(n=>n.textContent===k.story));
  assert.ok(!elements(ids.body).some(n=>n.tag==='img'));
 }
 journal.list();
 ids.body.children.find(b=>b.textContent==='View the Lost Kite at night').onclick();
 assert.deepEqual(sky,[true,'kite']);
 assert.deepEqual(grid().map(n=>n.tag),keepsakes.map(()=>'button'));
 grid()[0].onclick();
 assert.ok(elements(ids.body).some(n=>n.textContent===keepsakes[0].story));
 p.id='peer';journal.load();assert.ok(!keepsakes.some(journal.has));
 p.id='Scout';journal.load();assert.ok(keepsakes.every(journal.has));
 state.preview=true;journal.load();assert.ok(!keepsakes.some(journal.has));
});
