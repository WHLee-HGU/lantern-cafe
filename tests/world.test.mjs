import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {createTrails} from '../docs/trails.js';
import {seats,blocks,tables} from '../docs/pavilion.js';
import {islandBlocks} from '../docs/archipelago.js';
const paths=createTrails(tables,seats,blocks,islandBlocks);
const stops=[{x:0,z:2.3},{x:31,z:.35},{x:-31,z:.35},...seats.map(s=>({x:s.ax,z:s.az}))];
test('all 169 walking routes reach their destinations without crossing a table or falling',()=>{
 for(const a of stops)for(const b of stops){
  const path=paths.path(a,b);
  assert.deepEqual(path.at(-1),b);
  let p=a;
  for(const q of path){
   for(let i=0;i<100;i++){
    assert.ok(paths.canWalk(p.x+(q.x-p.x)*i/100,p.z+(q.z-p.z)*i/100));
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
 const view=createWorld({canvas,chairs,nav:{nearest:(x,y)=>({x,y})},announce(){},walk(){},reduced:{matches:false}});
 const p={id:'aa',x:575,y:650,phase:0,dir:1,tag:elem(),sprite:{pic:{},box:[5,7,140,144],ratio:1}};
 const people=new Map([[p.id,p]]);
 view.resize(1200,740);view.spawn(p);
 const draw=()=>view.draw(0,1/60,people,p);
 draw();
 assert.equal(p.tag.hidden,false);
 assert.ok(globalThis.rendered.children.length>8);
 const start=globalThis.cam.position.clone();
 events.pointerdown({pointerId:1,button:0,clientX:400,clientY:20});
 events.pointermove({pointerId:1,clientX:500,clientY:20});
 draw();assert.ok(start.distanceTo(globalThis.cam.position)>1);
 for(const dest of [{x:31,z:.35},{x:-31,z:.35},...seats.map(seat=>({seat}))]){
  assert.equal(view.route(p,dest),true);
  let n=0;
  while(!view.advance(p,.04,0,0).arrived)assert.ok(++n<500);
  draw();
  if(dest.seat){assert.ok(view.distance(p,dest.seat.id)<.001);p.seat=dest.seat.id;draw();p.seat=null}
 }
 globalThis.rendered.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
});
