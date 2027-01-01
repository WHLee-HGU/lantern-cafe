import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {presets} from '../docs/academy/art.js';
import {drawFocus} from '../docs/academy/headphones.js';

const playlist=JSON.parse(readFileSync(new URL('../docs/music/playlist.json',import.meta.url),'utf8'));
const track=i=>'../music/'+playlist[i%playlist.length].file;
const node=tag=>({
 tag,dataset:{},style:{},attrs:{},classList:{toggle(){}},children:[],
 addEventListener(){},setAttribute(k,v){this.attrs[k]=v},
 append(...ns){this.children.push(...ns)},
 replaceChildren(...ns){this.children=ns},
 showModal(){this.open=true}
});
const flatten=n=>[n,...n.children.flatMap(flatten)];

test('radio chooses all four possible starts, repeats in order and honors autoplay, pause and repeat one',async t=>{
 const {Audio:originalAudio,document:originalDoc}=globalThis;
 const random=Math.random;
 t.after(()=>{
  Math.random=random;
  if(originalAudio===undefined)delete globalThis.Audio;else globalThis.Audio=originalAudio;
  if(originalDoc===undefined)delete globalThis.document;else globalThis.document=originalDoc;
 });
 const ids={},keys={};
 let sound,blocked=false;
 globalThis.document={
  createElement:node,getElementById:id=>ids[id]??=node('div'),
  addEventListener(type,fn){keys[type]=fn}
 };
 globalThis.Audio=class {
  constructor(){sound=this;this.currentTime=0;this.paused=true}
  async play(){if(blocked)throw new Error('Waiting for user activation');this.paused=false;this.onplay?.()}
  pause(){this.paused=true;this.onpause?.()}
  removeAttribute(key){delete this[key]}
  load(){}
 };
 const {commons}=await import('../docs/academy/commons.js');
 const radio=commons({me:()=>({id:'member'}),state:{people:new Map(),chat:[],notes:[],questions:[]},send:()=>true});
 const click=title=>flatten(ids.body).find(n=>n.tag==='button'&&n.textContent===title).onclick();
 assert.equal(playlist.length,4);
 for(let initial=0;initial<4;initial++){
  let draws=0;
  Math.random=()=>{draws++;return (initial+.5)/4};
  radio.autoplay();
  assert.equal(sound.loop,false);
  assert.equal(sound.src,track(initial));
  sound.currentTime=47;
  radio.music();radio.autoplay();radio.music();
  assert.equal(sound.currentTime,47);
  assert.equal(sound.src,track(initial));
  click('Pause');
  radio.autoplay();sound.onended();
  assert.ok(sound.paused);
  click('Play');
  assert.equal(sound.currentTime,47);
  click('Repeat one');
  assert.equal(sound.loop,true);
  sound.onended();assert.equal(sound.src,track(initial));
  click('Repeat one');assert.equal(sound.loop,false);
  for(let step=1;step<=8;step++){
   sound.paused=true;sound.onended();
   assert.equal(sound.src,track(initial+step));
   assert.equal(sound.paused,false);
  }
  click('Next');assert.equal(sound.src,track(initial+1));
  assert.equal(draws,1);
  const previous=sound;
  radio.reset();previous.onended();
  assert.ok(previous.paused);assert.equal(previous.src,undefined);
 }
 ids.panel.open=false;
 Math.random=()=>.75;
 blocked=true;radio.autoplay();await Promise.resolve();assert.equal(sound.paused,true);
 blocked=false;keys.pointerdown();assert.equal(sound.paused,false);
 assert.equal(sound.src,track(3));
 radio.reset();blocked=true;radio.autoplay();await Promise.resolve();
 radio.music();blocked=false;keys.keydown();
 assert.equal(sound.paused,true,'a Play keypress must not cause a second play/pause in the capture phase');
 click('Play');assert.equal(sound.paused,false);
 radio.reset();
});

function paint(player,w=265,h=350,...anchor){
 const ops=[],g={};
 for(const method of ['save','restore','translate','rotate','scale','beginPath','stroke','lineTo','moveTo','arc','bezierCurveTo','fill','roundRect']){
  g[method]=(...values)=>ops.push([method,...values]);
 }
 drawFocus(g,player,w,h,...anchor);
 for(const [, ...nums] of ops)assert.ok(nums.every(Number.isFinite));
 assert.equal(ops.filter(o=>o[0]==='save').length,ops.filter(o=>o[0]==='restore').length);
 return ops;
}
test('headbands follow individual silhouettes, native bunny phones and the dinosaur profile',()=>{
 const avatars=[...presets.map(avatar=>({role:'student',avatar})),...['professor','ta1','ta2'].map(role=>({role,avatar:'staff'}))];
 const centers=new Set();
 for(const p of avatars){
  const ops=paint(p);
  const pads=ops.filter(o=>o[0]==='roundRect');
  if(p.avatar==='bunny'){
   assert.equal(pads.length,0,'the illustrated pair must not get a second pair of headphones');
   assert.ok(ops.some(o=>o[0]==='arc'));continue;
  }
  assert.equal(pads.length,p.avatar==='dino'?2:4);
  centers.add(ops.find(o=>o[0]==='translate').join());
 }
 assert.equal(centers.size,avatars.length-1);
 assert.deepEqual(paint({role:'professor',avatar:'cat'}),paint({role:'student',avatar:'cat'}));
});
test('an uploaded picture or drawing gets a small pin on the contour, clear of the canvas edges',()=>{
 for(const [w,h,x,y] of [[292,292,146,0],[105,362,-45,0],[292,15,-137,2]]){
  const ops=paint({role:'ta2',avatar:'data:image/png;base64,QUJD'},w,h,x,y);
  const [,dx,dy]=ops.find(o=>o[0]==='translate');
  assert.ok(Math.abs(dx)+31<180&&412-h+dy>31);
  assert.equal(ops.filter(o=>o[0]==='rotate').length,0);
 }
});
