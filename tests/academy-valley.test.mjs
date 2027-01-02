import {test} from 'node:test';
import {readFileSync} from 'node:fs';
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
  constructor(){this.dataset={};this.style={};this.children=[];this.attrs={}}
  setAttribute(k,v){this.attrs[k]=v}addEventListener(){}showModal(){this.open=true}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
 }
 const ids={},storage=new Map();
 const old={document:globalThis.document,localStorage:Object.getOwnPropertyDescriptor(globalThis,'localStorage')};
 globalThis.document={getElementById:id=>ids[id]??=new Element(),createElement:()=>new Element(),createElementNS:()=>new Element(),addEventListener(){}};
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},configurable:true});
 t.after(()=>{
  globalThis.document=old.document;
  if(old.localStorage)Object.defineProperty(globalThis,'localStorage',old.localStorage);else delete globalThis.localStorage;
 });
 const {fieldNotes}=await import('../docs/academy/field-notes.js');
 const p={x:0,z:0,id:'Scout'},state={preview:false};let sky;
 let pos,flat=false;
 const journal=fieldNotes({state,me:()=>p,sky:(...args)=>sky=args,approach:point=>pos=point,flat:()=>flat});
 const all=(root,cls)=>[...(root.className?.split(' ').includes(cls)?[root]:[]),...root.children.flatMap(n=>all(n,cls))];
 journal.load();journal.list();
 const cards=all(ids.body,'field-card');
 assert.equal(cards.length,keepsakes.length);
 assert.equal(all(ids.body,'field-go').length,keepsakes.length);
 for(const [i,k] of keepsakes.entries()){
  const card=cards[i],img=all(card,'field-photo')[0].children[0];
  assert.ok(img.src.endsWith('/field-guide/'+k.id+'.webp'));
  assert.equal(readFileSync(new URL(img.src)).toString('ascii',8,12),'WEBP');
  assert.ok(img.alt.includes(k.name));
  all(card,'field-go')[0].onclick();
  assert.ok(!nearby(pos).egg,'the guide stops short of the prize');
  assert.equal(pos.dir,1);
  // Up from the suggested viewpoint must work before any units open.
  const forward=d=>({x:pos.x-d*Math.sin(pos.yaw),z:pos.z-d*Math.cos(pos.yaw)});
  for(let d=0;d<=3.3;d+=.08){
   const {x,z}=forward(d);
   assert.ok(walkable(x,z),k.id);
   assert.equal(threshold(x,z,()=>false),null,k.id);
   assert.ok(![...benches,noticeBoard].some(b=>Math.abs(b.x-x)<1.54&&Math.abs(b.z-z)<.52),k.id);
  }
  assert.equal(nearby(forward(2.7)).egg,k);
  assert.ok(!journal.has(k));
 }
 all(cards[0],'field-view')[0].onclick();
 assert.equal(all(ids.body,'field-pin').length,keepsakes.length);
 for(const [i,k] of keepsakes.entries()){
  all(ids.body,'field-pin')[i].onclick();
  assert.equal(ids.panelTitle.textContent,k.name);
  assert.equal(all(ids.body,'field-pin')[i].attrs['aria-pressed'],'true');
  flat=true;
  all(ids.body,'field-go')[0].onclick();
  assert.equal(nearby(pos).egg,k,'the no-WebGL choice reaches Inspect without awarding a find');
  assert.ok(!journal.has(k));
 }
 journal.inspect(keepsakes[0]);assert.ok(!journal.has(keepsakes[0]));
 for(const k of keepsakes){
  p.x=k.x;p.z=k.z;journal.inspect(k);journal.inspect(k);assert.ok(journal.has(k));
 }
 journal.list();
 assert.equal(all(ids.body,'field-read').length,keepsakes.length);
 ids.body.children.find(b=>b.textContent==='View the Lost Kite').onclick();
 assert.deepEqual(sky,[true,'kite']);
 p.id='peer';journal.load();assert.ok(!keepsakes.some(journal.has));
 p.id='Scout';journal.load();assert.ok(keepsakes.every(journal.has));
 state.preview=true;journal.load();assert.ok(!keepsakes.some(journal.has));
});
