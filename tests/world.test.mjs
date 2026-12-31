import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {createTrails} from '../docs/trails.js';
import {seats,blocks,tables,halls,hallFor} from '../docs/pavilion.js';
import {islandBlocks} from '../docs/archipelago.js';
import {buildIsles} from '../docs/isles.js';
const extraIslands=[
 {x:-42,z:16,r:6,id:'routes',name:'조수의 군도'},{x:42,z:16,r:6,id:'wall',name:'살아 있는 여백'},
 {x:-42,z:32,r:6,id:'merge',name:'두 물길의 축제'},{x:42,z:32,r:6,id:'dp',name:'기억의 천문대'}
];
const paths=createTrails(tables,seats,blocks,islandBlocks,extraIslands);
const stops=[{x:0,z:2.3},{x:31,z:.35},{x:-31,z:.35},...seats.map(s=>({x:s.ax,z:s.az})),
 ...extraIslands.map(({x,z})=>({x,z}))];
test('two cafés, six painted halls, 60 physically distinct chairs and valid exits',()=>{
 const painted=JSON.parse(readFileSync(new URL('../docs/room.json',import.meta.url),'utf8'));
 const prefixes=['','a2-','a3-','b1-','b2-','b3-'];
 assert.deepEqual(seats.map(s=>s.id),prefixes.flatMap(p=>painted.seats.map(s=>p+s.id)));
 assert.equal(new Set(seats.map(s=>s.x+','+s.z)).size,60);
 for(const café of [0,1])assert.equal(seats.filter(s=>Math.floor(s.hall/3)===café).length,30);
 for(const [i,h] of halls.entries()){
  assert.equal(hallFor(h),i);
  assert.equal(seats.filter(s=>s.hall===i).length,10);
 }
 for(const s of seats){
  assert.equal(hallFor(s),s.hall);
  assert.equal(hallFor({x:s.ax,z:s.az}),s.hall);
  assert.ok(paths.canWalk(s.ax,s.az));
  assert.ok(!paths.canWalk(s.x,s.z));
  assert.ok(Math.hypot(s.x-s.ax,s.z-s.az)<1.5);
 }
 for(const [x,z,expected] of [[-31,0,0],[31,0,0],[-10,16,1],[10,16,2],[0,24,3],
                             [-20,24,4],[20,24,5],[-42,16,1],[42,32,5]])
  assert.equal(hallFor({x,z}),expected);
});
test('all '+stops.length**2+' walking routes reach their destinations without crossing a table or falling',()=>{
 for(const a of stops)for(const b of stops){
  const path=paths.path(a,b);
  assert.deepEqual(path.at(-1),b);
  let p=a;
  for(const q of path){
   const steps=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.07));
   for(let i=0;i<steps;i++){
    assert.ok(paths.canWalk(p.x+(q.x-p.x)*i/steps,p.z+(q.z-p.z)*i/steps));
   }
   p=q;
  }
 }
 const p={x:17,z:0};paths.step(p,0,100);assert.ok(p.z>1&&p.z<1.5);
});
test('joystick scales input, ignores extra fingers, and stops on release and blur',()=>{
 const knob={style:{}},callbacks={};
 const pad={lastElementChild:knob,classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
  addEventListener:(k,f)=>callbacks[k]=f,setPointerCapture(){}};
 const script=readFileSync(new URL('../docs/controls.js',import.meta.url),'utf8');
 const w={};
 new Function('window','document','addEventListener',script)(w,{getElementById:()=>pad,addEventListener(){}},pad.addEventListener);
 const e={button:0,pointerId:1,clientX:100,clientY:50,preventDefault(){}};
 callbacks.pointerdown(e);assert.equal(w.cafeStick.x,1);
 callbacks.pointermove({...e,clientX:66});assert.ok(w.cafeStick.x>0&&w.cafeStick.x<1);
 callbacks.pointerup({pointerId:2});assert.ok(w.cafeStick.x>0);
 callbacks.pointerup(e);assert.equal(w.cafeStick.x,0);
 callbacks.pointerdown(e);callbacks.blur();assert.equal(w.cafeStick.x,0);
});
test('real 3D scene, walking, orbit, approach, and sit with a stubbed GPU and canvas',async()=>{
 const deps=new URL('../docs/vendor/three.module.min.js',import.meta.url).href;
 const h=registerHooks({resolve(spec,context,next){
  if(spec!=='./vendor/three.module.min.js'||!context.parentURL.endsWith('/world.js'))return next(spec,context);
  return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(
   'export * from '+JSON.stringify(deps)+';export class WebGLRenderer{setSize(){}setPixelRatio(){}render(scene,cam){scene.updateMatrixWorld();globalThis.rendered=scene;globalThis.cam=cam}}')};
 }});
 const {createWorld}=await import('../docs/world.js');h.deregister();
 const gradient=()=>({addColorStop(){}});
 const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]??(()=>{})});
 const elem=()=>({style:{},dataset:{},setAttribute(){},removeAttribute(){},blur(){},classList:{add(){}}});
 const buttons=[elem(),elem(),elem()];
 globalThis.window={devicePixelRatio:1};
 globalThis.document={getElementById:()=>({querySelectorAll:()=>buttons}),createElement:()=>({getContext:()=>ctx})};
 const events={},canvas={addEventListener:(key,fn)=>events[key]=fn,setPointerCapture(){}};
 const chairs=new Map(seats.map(s=>[s.id,{btn:elem()}]));
 let ticks=0;
 const view=createWorld({canvas,chairs,nav:{nearest:(x,y)=>({x,y})},announce(){},walk(){},reduced:{matches:false},
  extraIslands,buildIsles:scene=>{
   const animate=buildIsles(scene,extraIslands);
   return seconds=>{animate(seconds);ticks++};
  }});
 const p={id:'aa',x:575,y:650,phase:0,dir:1,tag:elem(),sprite:{pic:{},box:[5,7,140,144],ratio:1}};
 const people=new Map([[p.id,p]]);
 view.resize(1200,740);view.spawn(p);
 const draw=()=>view.draw(0,1/60,people,p);
 draw();
 assert.equal(p.tag.hidden,false);
 assert.equal(ticks,1);
 const materials=new Set();
 globalThis.rendered.traverse(o=>{
  if(o.material)for(const m of [o.material].flat())materials.add(m);
 });
 const paint=[...materials].filter(m=>m.isMeshLambertMaterial);
 assert.ok(paint.length>0&&paint.every(m=>m.name==='Pastel on paper'));
 assert.ok(![...materials].some(m=>m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshPhysicalMaterial));
 assert.ok([...materials].some(m=>m.isMeshBasicMaterial&&m.map?.image===p.sprite.pic));
 const isles=globalThis.rendered.getObjectByName('네 개의 학습 섬');
 assert.ok(isles.children.length>8&&isles.children.length<35);
 isles.traverse(mesh=>{if(mesh.instanceMatrix)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))});
 assert.equal(chairs.get('b1-a1').btn.hidden,true);
 for(const [hall,h] of halls.entries()){
  p.world=null;p.hall=hall;view.spawn(p);
  assert.equal(view.floor(p.world),hall);
  assert.equal(p.world.x,h.x);
  const previous={x:h.x-1,z:h.z};
  view.spawn(p,previous);assert.deepEqual(p.world,previous);
 }
 for(const previous of [{x:-31,z:.35},{x:42,z:32},{x:0,z:21}]){
  view.spawn(p,previous);assert.deepEqual(p.world,previous);
 }
 view.spawn(p,{x:0,z:2.3});draw();
 assert.ok(globalThis.rendered.children.length>8);
 const start=globalThis.cam.position.clone();
 events.pointerdown({pointerId:1,button:0,clientX:400,clientY:20});
 events.pointermove({pointerId:1,clientX:500,clientY:20});
 draw();assert.ok(start.distanceTo(globalThis.cam.position)>1);
 for(const dest of [{cafe:'B'},{cafe:'A'},...halls.map((_,hall)=>({hall})),
                    ...extraIslands,{x:31,z:.35},{x:-31,z:.35},...seats.map(seat=>({seat}))]){
  assert.equal(view.route(p,dest),true);
  let n=0;
  while(!view.advance(p,.04,0,0).arrived){
   assert.ok(++n<800);
   assert.equal(p.hall,view.floor(p.world));
   if(dest.cafe)draw();
  }
  draw();
  if(dest.cafe)assert.equal(p.hall,dest.cafe==='A'?0:3);
  if(dest.hall!==undefined)assert.equal(p.hall,dest.hall);
  if(dest.x!==undefined)assert.deepEqual(p.world,{x:dest.x,z:dest.z});
  if(dest.seat){assert.ok(view.distance(p,dest.seat.id)<.001);p.seat=dest.seat.id;draw();p.seat=null}
 }
 globalThis.rendered.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
});
