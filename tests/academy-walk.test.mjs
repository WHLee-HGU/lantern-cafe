import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../docs/vendor/three.module.min.js';
import {rooms,indoorSeats} from '../docs/academy/inn-map.js';
import {units} from '../docs/academy/lessons.js';

// Keep the real cameras, mesh construction, pointer ray casting, quest state,
// movement and DOM visibility logic. The only rendering substitutes are a
// no-op canvas context and an observer in place of the WebGL driver.
class Element{
 constructor(tag){
  this.tag=tag;
  this.children=[];this.style={};this.dataset={};this.attributes={};
  this.className='';this.hidden=false;this.textContent='';
  this.classList={toggle(){},add(){},remove(){}};
 }
 setAttribute(name,value){this.attributes[name]=value}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(el=>el!==this)}
 append(...children){for(const c of children){this.children.push(c);c.parent=this}}
 replaceChildren(...children){this.children=[];this.append(...children)}
 matches(){return false}
 addEventListener(name,cb){this['on'+name]=cb}
 setPointerCapture(){}
 getContext(){
  const gradient=()=>({addColorStop(){}});
  const canvas=this;
  return new Proxy({canvas,createLinearGradient:gradient,createRadialGradient:gradient,
   getImageData:()=>({data:new Uint8ClampedArray(360*360*4).fill(255)})},
   {get:(o,key)=>o[key]??(()=>{})});
 }
}
test('real campus, room and field-quest scene transitions with pointer input and responsive cameras',async t=>{
 const ids=Object.fromEntries('panel body tools alert gloss close field tags hud pin quest dock'.split(' ').map(key=>[key,new Element(key)]));
 const {field,tags,quest,dock}=ids;
 dock.getBoundingClientRect=()=>field.clientHeight===360?
  {left:416,top:61,right:730,bottom:106,width:314,height:45}:
  {left:field.clientWidth-90,top:185,right:field.clientWidth-14,bottom:555,width:76,height:370};
 const doc=new Element('document');doc.getElementById=id=>ids[id];doc.createElement=k=>new Element(k);
 const events={},sent=[];
 let frame,scene,cam,time=0;
 const resize=(w,h,guideHeight)=>{
  field.clientWidth=w;field.clientHeight=h;
  quest.offsetHeight=guideHeight;quest.offsetWidth=h<=540?.3*w:Math.min(635,.95*w);
  events.resize?.();
 };
 resize(1366,768,195);
 const stick={x:0,y:0,reset(){this.x=this.y=0}};
 Object.assign(globalThis,{
  window:{cafeStick:stick},document:doc,innerWidth:1366,devicePixelRatio:1,matchMedia:()=>({matches:false}),
  requestAnimationFrame:cb=>{frame=cb},addEventListener:(type,callback)=>events[type]=callback,
  Image:class{set src(v){this.naturalWidth=360;this.naturalHeight=420;this.onload()}},
  inspectFrame:(s,c)=>{scene=s;cam=c;s.updateMatrixWorld()}
 });
 const deps=new URL('../docs/vendor/three.module.min.js',import.meta.url).href;
 const hook=registerHooks({resolve(spec,context,next){
  if(spec!=='../vendor/three.module.min.js'||!context.parentURL.endsWith('/walk.js'))return next(spec,context);
  const mock='export * from '+JSON.stringify(deps)+';export class WebGLRenderer{setSize(){}setPixelRatio(){} render(s,c){globalThis.inspectFrame(s,c)}}';
  return {url:'data:text/javascript,'+encodeURIComponent(mock),shortCircuit:true};
 }});
 let start;
 try{({start}=await import('../docs/academy/walk.js'))}finally{hook.deregister()}
 const {fieldTrips}=await import('../docs/academy/quest.js');
 const me={id:'student',nick:'Me',role:'student',dir:1,x:0,z:0,avatar:'cat',mode:'chat',xp:1000};
 const friend={...me,id:'friend',nick:'Guide',role:'ta2',x:1,z:-.5,avatar:'staff',mode:'focus',xp:10};
 const state={people:new Map([[me.id,me],[friend.id,friend]]),personal:{theme:'sage',journal:{}},open:units.map((u,i)=>i)};
 let trips,selected,entered,unit=11;
 const hall=start({state,me:()=>me,send:e=>sent.push(e),seat:p=>selected=p,
  visit(){},openPortal:id=>{entered=id},exitRoom(){me.x=me.z=0},desk:{home(){},shop(){}},lessons(){},near:()=>trips.near(),
  evening:false,unlocked:()=>true,blocked:()=>false,onLost(){}});
 trips=fieldTrips({state,me:()=>me,send:e=>sent.push(e),travel(){},here:()=>({id:units[unit].site}),
  status(){},reset:hall.reset,flat:()=>false,review(){}});
 function draw(n=1){
  for(let j=0;j<n;j++){
   frame(time+=34);
   assert.ok(cam.projectionMatrix.elements.every(Number.isFinite));
   assert.ok(cam.position.toArray().every(Number.isFinite));
  }
 }
 const project=(x,y,z)=>{
  const p=new T.Vector3(x,y,z).project(cam);
  return [(p.x+1)*field.clientWidth/2,(1-p.y)*field.clientHeight/2];
 };
 const click=(x,y,z)=>{
  const [clientX,clientY]=project(x,y,z);
  assert.ok(clientX>0&&clientX<field.clientWidth&&clientY>0&&clientY<field.clientHeight);
  const event={clientX,clientY,pointerId:1,button:0};
  field.onpointerdown(event);field.onpointerup(event);
 };
 const visible=cl=>tags.children.filter(n=>!n.hidden&&n.className.split(' ').includes(cl));
 const actors=()=>scene.children.filter(n=>n.isGroup&&n.visible&&n.children.length===3&&n.children[2].isGroup&&n.children[0]?.material?.map?.isCanvasTexture);
 draw();
 assert.ok(scene.getObjectByName('Highbell Valley'));
 assert.equal(visible('guide').length,1);
 assert.equal(actors().length,2);
 assert.ok(Math.abs(cam.position.x)<.001&&Math.abs(cam.position.z-5.6)<.001);
 assert.ok(actors().some(a=>a.children[2].visible),'XP companion visible');
 const behind={...friend,id:'behind',nick:'Mochi',x:0,z:-8};
 state.people.set(behind.id,behind);
 me.hovering=true;draw(20);
 const obstructingTag=tags.children.find(a=>a.textContent.includes('Mochi'));
 assert.ok(obstructingTag.hidden,'grounded students and signs do not obscure the aerial view');
 assert.ok(cam.position.y>30&&visible('spot').length===0);
 hall.climb(5);hall.lookDown();draw(20);
 assert.equal(me.altitude,39);
 assert.ok(cam.position.y>45&&cam.getWorldDirection(new T.Vector3()).y<-.95);
 assert.ok(sent.some(m=>m.type==='move'&&m.altitude===39));
 me.x=0;me.z=-32;
 events.keydown({code:'ArrowUp',preventDefault(){}});draw(22);events.keyup({code:'ArrowUp'});
 assert.ok(me.z<-40,'flies over the academy roof');
 events.keydown({code:'ArrowUp',preventDefault(){}});draw(35);events.keyup({code:'ArrowUp'});assert.equal(me.z,-49);
 hall.sunset(2);state.escort=true;draw(5);
 assert.ok(scene.getObjectByName('Starbound humpback').parent.visible);
 assert.equal(me.altitude,27);
 const head=scene.getObjectByName('Starbound humpback').position;
 assert.ok(Math.abs(Math.hypot(me.x-head.x,me.z-head.z)-Math.hypot(9.4,4.6))<.001);
 events.keydown({code:'ArrowRight',preventDefault(){}});draw(2);events.keyup({code:'ArrowRight'});
 assert.equal(state.escort,false);
 me.hovering=false;delete me.altitude;me.x=0;me.z=0;hall.sunset(0);draw(60);
 assert.ok(scene.getObjectByName('Starbound humpback').parent.visible);
 assert.equal(scene.getObjectByName('Whale stardust').visible,false);
 const outdoor=scene,regular=cam,pilot={...me},bird=scene.getObjectByName('Starbound humpback');
 const {whaleSight,lens}=await import('../docs/academy/sky-sight.js');
 const {whalePath}=await import('../docs/academy/flight-route.js');
 for(const phase of [0,1,2]){
  hall.sunset(phase);
  for(const seconds of [0,22,45,68,89]){
   const {az,alt}=whaleSight(seconds),path=whalePath(seconds);
   hall.observe({width:390,height:844,dt:.033,seconds,az,alt,zoom:1});
   assert.equal(scene,outdoor);assert.notEqual(cam,regular);
   assert.equal(scene.getObjectByName('Starbound humpback'),bird);
   assert.equal(scene.getObjectByName('Apricot sky').material.uniforms.night.value,phase===2);
   assert.equal(scene.getObjectByName('Slow clouds').visible,phase!==2);
   assert.equal(scene.getObjectByName('Whale stardust').visible,phase!==0);
   assert.equal(bird.position.x,path.x);assert.equal(bird.position.z,path.z);
   assert.deepEqual(cam.position.toArray(),[lens.x,lens.y,lens.z]);
   cam.updateMatrixWorld(); // The test renderer skips the WebGL camera update.
   const point=new T.Vector3(path.x-3*path.tx,path.y,path.z-3*path.tz).project(cam);
   assert.ok(Math.abs(point.x)+Math.abs(point.y)<.0001,'lens tracks the whale across the full orbit');
  }
 }
 assert.deepEqual(me,pilot);
 hall.sunset(0);draw();
 assert.equal(cam,regular);
 assert.ok(cam.position.y<2);
 friend.x=-1.86;friend.z=-3.8;resize(740,360,165);
 behind.x=1.43;behind.z=-4.6;draw(20);
 const badge=visible('visitor').find(a=>a.dataset.self==='yes');
 badge.offsetWidth=66;obstructingTag.offsetWidth=90;draw();
 assert.equal(obstructingTag.style.visibility,'','landscape keeps the neighboring question badge visible');
 const [,bx,by]=obstructingTag.style.transform.match(/translate\((\d+)px,(\d+)px\)/).map(Number);
 assert.ok(bx>=370+33+45+4&&by-48>106,'badge clears the player and the horizontal menu');
 state.people.delete(behind.id);friend.x=1;friend.z=-.5;resize(1366,768,195);draw(20);
 events.keydown({code:'ArrowUp',preventDefault(){}});draw(4);events.keyup({code:'ArrowUp'});
 assert.ok(me.z<-.5);assert.ok(sent.some(m=>m.type==='move'));
 hall.sunset(true);
 me.x=2.45;me.z=-29.5;state.open=[];draw();
 events.keydown({code:'KeyE',preventDefault(){}});assert.equal(entered,undefined);
 state.open=units.map((_,i)=>i);draw();
 events.keydown({code:'KeyE',preventDefault(){}});assert.equal(entered,'academy');
 entered=null;click(2.45,1.35,-30.83);assert.equal(entered,'academy');
 for(const r of rooms){
  me.x=r.x;me.z=r.z;me.seat=null;draw();
  assert.ok(scene.getObjectByName(r.name));
  assert.equal(visible('guide').length,0);assert.equal(actors().length,1);
  assert.ok(actors()[0].children[2].visible,'XP companion follows into '+r.name);
  assert.ok(Math.abs(cam.position.x-r.x)<.001&&Math.abs(cam.position.z-r.z-5.6)<.001);
  const [u,v]=project(r.x,1.4,r.z);
  assert.ok(Math.abs(u-683)<1&&Math.abs(v-384)<1);
  friend.x=r.x+1;friend.z=r.z-.5;draw();
  assert.equal(visible('guide').length,r.id==='home'?0:1);
  assert.equal(actors().length,r.id==='home'?1:2);
  if(r.id==='home'){
   state.personal.theme='rose';draw();
   assert.equal(scene.getObjectByName('Rose study').visible,true);
  }else{
   const chair=indoorSeats.filter(s=>s.site===r.id&&s.z<=r.z).sort((a,b)=>Math.hypot(a.x-r.x,a.z-r.z)-Math.hypot(b.x-r.x,b.z-r.z))[0];
   click(chair.x,.46,chair.z);assert.equal(selected?.id,chair.id);
   me.seat=chair.id;me.x=chair.x;me.z=chair.z;draw();
   assert.ok(visible('visitor').some(n=>n.textContent.includes('Studying')));
   if(r.id==='library'){
    const seated={...me},library=scene,before=sent.length,dusk=outdoor.fog.color.getHex();
    const night=outdoor.getObjectByName('Apricot sky').material.uniforms.night;
    ids.panel.matches=selector=>selector.includes('.cinema');
    const shot={index:0,progress:.3,seconds:7,dt:.033};
    hall.cinematic({...shot,phase:0});
    assert.equal(scene,outdoor);assert.notEqual(cam,regular);
    assert.notEqual(outdoor.fog.color.getHex(),dusk);assert.equal(night.value,false);
    hall.cinematic({...shot,phase:2});
    assert.equal(night.value,true);
    const lens=cam;
    draw(4);assert.equal(cam,lens,'the walk loop must not overwrite the cinematic frame');
    ids.panel.matches=()=>false;draw();
    assert.equal(scene,library);assert.equal(cam,regular);
    assert.equal(outdoor.fog.color.getHex(),dusk);assert.equal(night.value,false);
    assert.deepEqual(me,seated);assert.equal(sent.length,before);
   }
   me.seat=null;
  }
  me.x=r.x;me.z=r.z;draw();
  // Face the exit and follow the actual projected sign back outside.
  field.onpointerdown({pointerId:2,clientX:100,clientY:100});
  const turn={pointerId:2,clientX:100+Math.PI/.006,clientY:100};
  field.onpointermove(turn);field.onpointerup(turn);draw();
  const door=visible('spot').find(el=>el.textContent.startsWith('Outside'));
  assert.ok(door,'visible exit in '+r.name);
  door.onclick();draw();
  assert.ok(scene.getObjectByName('Highbell Valley'));assert.equal(visible('guide').length,0);
 }
 friend.x=1;friend.z=-.5;draw();
 assert.equal(actors().length,2);
 assert.equal(visible('guide').length,1);
 const count=sent.length;
 for(const [width,height,boxH] of [[1366,768,195],[390,844,218],[844,390,260],[320,568,237],[568,320,261]]){
  // Each size must play the whole route from scratch, like a fresh sign-in.
  trips.clearStudy();
  resize(width,height,boxH);
  const side=height<=540?quest.offsetWidth+8:0,top=side?0:quest.offsetHeight+14;
  let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity;
  for(unit=0;unit<units.length;unit++){
   trips.start(unit);draw();
   assert.ok(scene.getObjectByName('Quest · '+units[unit].site));
   assert.equal(actors().length,1);assert.equal(visible('guide').length,0);
   const q=state.quest,runes=visible('rune');
   assert.equal(runes.length,q.board.pads.length,'all quest labels visible '+unit);
   for(const p of q.board.pads){
    const [u,v]=unit===3?project(p.x+Math.sign(p.x)*1.32,.18,p.z):project(p.x,1.63,p.z);
    xMin=Math.min(xMin,u);xMax=Math.max(xMax,u);yMin=Math.min(yMin,v);yMax=Math.max(yMax,v);
    assert.ok(u>side+15&&u<width-15&&v>top+25&&v<height,'quest pane clearance '+[width,height,unit,u,v]);
    assert.ok(runes[p.id].style.transform.includes(Math.round(u)+'px,'+Math.round(v)+'px'));
   }
   // Take the first legal move at each step through the whole puzzle.
   const before=sent.length;
   for(let step=0;step<q.board.total*2&&!q.board.done;step++){
    const dest=q.board.pads[q.board.valid[0]];
    assert.ok(dest,'reachable goal in unit '+unit);
    if(unit===19&&q.board.scan<4&&+dest.label>5){
     q.commit(dest.id,false);draw();continue;
    }
    click(dest.x,.46,dest.z);
    assert.equal(q.target?.id,dest.id);
    for(let frame=0;frame<170&&q.target;frame++)draw();
    if(unit!==15&&dest.id!==6&&q.hand==null)assert.equal(q.h.at(-1),dest.id);
    assert.equal(q.target,null,'walk reached its target in unit '+unit+' on step '+step);
    assert.ok(Math.hypot(q.actor.x-dest.x,q.actor.z-dest.z)<.32);
   }
   assert.ok(q.board.done);
   assert.deepEqual(sent.slice(before),[{type:'journal',kind:'quest',unit,score:100}]);
   trips.leave();draw();
   trips.start(unit);draw();
   assert.ok(state.quest.board.done,'the same session resumes a finished field');
   assert.equal(sent.length,before+1,'resuming never gives a second stamp');
   trips.leave();draw();
   assert.equal(visible('rune').length,0);assert.equal(actors().length,2);
   assert.equal(cam.view.enabled,false);
   assert.equal(visible('guide').length,1);
  }
  t.diagnostic(width+'x'+height+' rune anchor bounds '+[xMin,xMax,yMin,yMax].map(Math.round).join(', '));
 }
 trips.clearStudy();
 assert.equal(sent.filter(p=>p.type!=='journal').length,count,'a solo quest does not broadcast actor movement');
 assert.equal(me.x,0);assert.equal(me.z,0);
 const initialPackets=sent.length;
 assert.ok(hall.feedView(.033,{x:0,y:0}));
 assert.ok(scene.getObjectByName('Floating crumbs').visible);
 assert.equal(sent.length,initialPackets,'feeding never sends a packet');
 draw();
 state.train={distance:140,riders:[me.id,friend.id],driver:me.id,running:false,blocked:[]};
 draw(25);
 const {trainSeat}=await import('../docs/academy/train-route.js');
 const seat=trainSeat(140,state.train.riders,me.id,me.id);
 assert.ok(actors().some(a=>Math.hypot(a.children[0].position.x-seat.x,a.children[0].position.z-seat.z)<.01));
 assert.ok(Math.hypot(cam.position.x-seat.x,cam.position.z-seat.z)<10);
 assert.equal(sent.length,initialPackets,'the moving camera never posts a player move');
});
