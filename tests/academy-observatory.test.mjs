import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {catalogue,wrap,aligned,nightLog} from '../docs/academy/celestial.js';
import {skyLight} from '../docs/academy/land-sky.js';

test('the circular chart is consistent across the seam and all five objects have bilingual clues',()=>{
 assert.equal(wrap(359),-1);
 assert.equal(new Set(catalogue.map(p=>p.id)).size,5);
 assert.equal(aligned(0,60),null);
 for(const p of catalogue){
  assert.equal(aligned(p.az+720,p.alt),p);
  assert.equal(aligned(p.az-360,p.alt-2),p);
  assert.equal(aligned(p.az+8,p.alt),null);
  for(const pair of [p.name,p.note,p.hint]){
   assert.match(pair[0],/[a-z]/i);assert.match(pair[1],/[가-힣]/);
  }
 }
});
test('discovery records are idempotent, scoped by player, and still work when storage is disabled',()=>{
 const id=catalogue[0].id,bad={getItem(){throw Error()},setItem(){throw Error()}};
 const a=nightLog('local-a',bad);
 assert.equal(a.record(id),true);assert.equal(a.record(id),false);
 assert.equal(a.record('unknown'),false);
 assert.equal(nightLog('local-a',bad).found.size,1);
 assert.equal(nightLog('local-b',bad).found.size,0);
 const stored={getItem:()=>JSON.stringify([id,'invalid',id])};
 assert.deepEqual([...nightLog('local-c',stored).found],[id]);
});
function mockPage(t){
 const old=globalThis.document;const width=globalThis.innerWidth;
 class El{
  constructor(tag){
   this.tag=tag;this.dataset={};this.children=[];this.textContent='';this.className='';
   this.clientWidth=390;this.clientHeight=440;this.isConnected=true;
  }
  setAttribute(k,v){this[k]=v}
  append(...children){this.children.push(...children)}
  replaceChildren(...nodes){this.children=nodes}
  addEventListener(){}
  showModal(){this.open=true}
  close(){this.open=false}
  focus(){}
  getContext(){
   const gradient=()=>({addColorStop(){}});
   return new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(obj,k)=>obj[k]??(()=>{})});
  }
  find(css){
   if(this.className===css)return this;
   for(const c of this.children){const child=c.find?.(css);if(child)return child}
  }
 }
 const ids=Object.fromEntries(['panel','body','tools','gloss','alert','close','panelTitle'].map(k=>[k,new El(k)]));
 globalThis.document={getElementById:k=>ids[k],createElement:tag=>new El(tag),addEventListener(){}};
 globalThis.innerWidth=390;
 t.after(()=>{globalThis.document=old;globalThis.innerWidth=width});
 return ids;
}
test('three sky modes restore their colours and lights, using the same skydome after repeated switches',t=>{
 mockPage(t);
 const scene=new T.Scene(),dusk={value:0};
 const light=skyLight(scene,{value:0},dusk,true);
 const sky=scene.getObjectByName('Apricot sky').material.uniforms;
 const day=scene.fog.color.getHex(),size=scene.children.length;
 light.set(true);
 const evening=scene.fog.color.getHex();assert.notEqual(evening,day);
 light.set(2);
 assert.notEqual(scene.fog.color.getHex(),evening);
 assert.equal(dusk.value,1);assert.equal(sky.night.value,true);
 const chart=sky.atlas.value;
 assert.ok(chart.isCanvasTexture);
 assert.equal(scene.getObjectByName('Firefly stars').visible,true);
 light.set(0);
 assert.equal(sky.night.value,false);assert.equal(scene.fog.color.getHex(),day);
 assert.equal(scene.getObjectByName('Firefly stars').visible,false);
 light.set(2);assert.equal(sky.atlas.value,chart);assert.equal(scene.children.length,size);
});
test('keyboard discovery works for all five targets, saves stamps and allows an immediate return to day',async t=>{
 const {body,panel,tools}=mockPage(t);
 const {observatory}=await import('../docs/academy/observatory.js');
 const changes=[];
 observatory({mode:0,change:v=>changes.push(v),user:'mock',observe:true});
 assert.deepEqual(changes,[2]);
 const canvas=body.find('scope-view').children[0];
 const key=key=>canvas.onkeydown({key,preventDefault(){},stopPropagation(){}});
 for(let i=0;i<5;i++){
  body.find('scope-hint').onclick();
  assert.equal(body.find('scope-record').disabled,true);
  key('ArrowLeft');key('ArrowLeft');key('ArrowLeft');
  assert.equal(body.find('scope-record').disabled,false);
  key('Enter');
  assert.equal(body.find('scope-record').hidden,true);
 }
 assert.match(body.find('scope-count').textContent,/All five/);
 for(const b of body.find('scope-stamps').children)assert.equal(b.dataset.known,true);
 tools.children[0].onclick();
 assert.equal(panel.dataset.page,'sky-clock');
 body.find('clock-swatches').children[0].onclick();
 assert.deepEqual(changes,[2,0]);assert.equal(panel.open,false);
});
