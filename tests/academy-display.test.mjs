import test from 'node:test';
import assert from 'node:assert/strict';

test('fullscreen follows the document across views, including browser exits and refusal',async t=>{
 class El {
  dataset={};attributes={};
  append(){} replaceChildren(){} addEventListener(){}
  setAttribute(key,val){this.attributes[key]=val}
 }
 const ids={},listeners={},controls=[];
 const root=new El();
 globalThis.document={
  documentElement:root,body:new El(),fullscreenElement:null,
  getElementById:id=>ids[id]??=new El(),
  createElement:()=>new El(),createElementNS:()=>new El(),
  querySelectorAll:()=>controls,
  addEventListener:(name,fn)=>listeners[name]=fn
 };
 t.mock.method(globalThis,'setTimeout',()=>{});
 const {fullscreenButton}=await import('../docs/academy/display.js');
 root.requestFullscreen=async()=>{document.fullscreenElement=root};
 document.exitFullscreen=async()=>{document.fullscreenElement=null};
 const gate=fullscreenButton(true),hud=fullscreenButton();
 controls.push(gate,hud);
 await gate.onclick();
 assert.equal(document.fullscreenElement,root);
 assert.equal(hud.attributes['aria-label'],'Exit fullscreen');
 const film=fullscreenButton();controls.push(film);
 assert.equal(film.attributes['aria-pressed'],'true');
 await film.onclick();
 assert.equal(gate.attributes['aria-pressed'],'false');
 await hud.onclick();
 document.fullscreenElement=null;
 listeners.fullscreenchange();
 assert.ok(controls.every(b=>b.title==='Fullscreen'));
 root.requestFullscreen=async()=>{throw new Error('Blocked by browser')};
 await film.onclick();
 assert.equal(hud.attributes['aria-pressed'],'false');
 assert.match(ids.alert.textContent,/Fullscreen unavailable/);
 delete root.requestFullscreen;
 root.webkitRequestFullscreen=()=>{document.webkitFullscreenElement=root};
 document.webkitExitFullscreen=()=>{document.webkitFullscreenElement=null};
 await gate.onclick();
 assert.equal(hud.attributes['aria-pressed'],'true');
 await hud.onclick();
 assert.equal(film.attributes['aria-pressed'],'false');
});
