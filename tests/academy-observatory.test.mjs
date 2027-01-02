import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {catalogue,wrap} from '../docs/academy/celestial.js';
import {skyLight} from '../docs/academy/land-sky.js';

test('the panoramic sky wraps seamlessly and the eight views have distinct bilingual names',()=>{
 assert.equal(wrap(359),-1);
 assert.equal(wrap(-359),1);
 assert.equal(new Set(catalogue.map(p=>p.id)).size,8);
 for(const {az,alt,r,name} of catalogue){
  assert.equal(wrap(az+720),az);
  assert.ok(alt>r&&alt+r<90);
  assert.match(name[0],/[a-z]/i);assert.match(name[1],/[가-힣]/);
 }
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
 const day=scene.fog.color.getHex();
 light.set(true);
 const evening=scene.fog.color.getHex();assert.notEqual(evening,day);
 light.set(2);
 assert.notEqual(scene.fog.color.getHex(),evening);
 assert.equal(dusk.value,1);assert.equal(sky.night.value,true);
 const chart=sky.atlas.value,size=scene.children.length;
 const objects=scene.getObjectByName('Celestial objects');
 assert.equal(objects.geometry.index.count,catalogue.length*6);
 assert.ok(chart.isCanvasTexture);
 assert.equal(scene.getObjectByName('Firefly stars').visible,true);
 light.set(0);
 assert.equal(objects.visible,false);
 assert.equal(sky.night.value,false);assert.equal(scene.fog.color.getHex(),day);
 assert.equal(scene.getObjectByName('Firefly stars').visible,false);
 light.set(2);assert.equal(objects.visible,true);assert.equal(sky.atlas.value,chart);assert.equal(scene.children.length,size);
});
test('the observatory allows free viewing, keyboard navigation and drift without a discovery task',async t=>{
 const {body,panel,tools}=mockPage(t);
 const {observatory,nextScenery}=await import('../docs/academy/observatory.js');
 const changes=[];
 const settings={mode:0,change:v=>changes.push(v),user:'mock',observe:true};
 observatory(settings);
 assert.deepEqual(changes,[]);
 const canvas=body.find('scope-sky');
 const key=key=>canvas.onkeydown({key,preventDefault(){},stopPropagation(){}});
 const drift=body.find('scope-drift'),scope=body.find('scope');
 const [,less,more]=body.find('scope-bar').children;
 for(const cls of ['scope-cross','scope-guide','scope-record','scope-count','scope-hint','scope-stamps']){
  assert.equal(body.find(cls),undefined);
 }
 assert.equal(drift['aria-pressed'],'true');
 key('ArrowLeft');
 assert.equal(drift['aria-pressed'],'false');
 key(' ');
 assert.equal(drift['aria-pressed'],'true');
 assert.equal(less.disabled,true);
 key('+');assert.equal(less.disabled,false);
 key('-');assert.equal(less.disabled,true);
 for(let i=0;i<8;i++)more.onclick();
 assert.equal(more.disabled,true);
 key('h');assert.equal(scope.dataset.quiet,'true');
 key('Escape');assert.equal(scope.dataset.quiet,'false');
 let view=catalogue[0];
 for(let i=1;i<=catalogue.length;i++){
  view=nextScenery(view.az);
  assert.equal(view.id,catalogue[i%catalogue.length].id);
 }
 body.find('scope-next').onclick();
 key('Enter');
 const [day,evening,night]=tools.find('scope-clock').children;
 assert.equal(day['aria-pressed'],'true');
 evening.onclick();
 assert.equal(evening['aria-pressed'],'true');
 night.onclick();
 assert.equal(body.find('scope-whale')['aria-pressed'],'true');
 day.onclick();
 assert.equal(panel.dataset.page,'observatory');
 assert.deepEqual(changes,[1,2,0]);
 observatory({...settings,mode:2,target:'kite'});
 assert.equal(body.find('scope-drift')['aria-pressed'],'false');
 assert.equal(body.find('scope-step').disabled,false);
 assert.deepEqual(changes,[1,2,0]);
 // Entering through the world time picker inherits daylight and renders a live view.
 const frames=[];
 observatory({...settings,mode:1,observe:false,view:()=>data=>frames.push(data)});
 assert.equal(panel.dataset.page,'sky-clock');
 body.find('scope-invite').children.at(-1).onclick();
 assert.deepEqual(changes,[1,2,0]);
 assert.equal(body.find('scope').dataset.live,'true');
 assert.equal(frames.at(-1).mode,1);
 const follow=body.find('scope-whale');
 follow.onclick();
 const {whale,az,alt}=frames.at(-1);
 assert.ok(Math.abs(whale.az-az)<1e-5&&whale.alt===alt);
 body.find('scope-sky').onkeydown({key:'ArrowUp',preventDefault(){},stopPropagation(){}});
 assert.equal(follow['aria-pressed'],'false');
});
