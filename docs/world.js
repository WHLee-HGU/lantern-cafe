import * as T from './vendor/three.module.min.js';
import {tables,seats,blocks,buildPavilion,halls,hallFor} from './pavilion.js?v=paper1';
export {hallFor};
import {islandBlocks,buildArchipelago} from './archipelago.js?v=paper1';
import {buildWhale} from './leviathan.js?v=paper1';
import {buildNight} from './night.js';
import {createTrails,lessonProps} from './trails.js';

const clamp=T.MathUtils.clamp;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const sites=[{x:-31,z:.35},{x:0,z:2.3},{x:31,z:.35}];
const positions=new Map(seats.map(s=>[s.id,s]));
const tallBlocks=blocks.filter((_,i)=>i%8!==7);
const landing=hall=>({x:halls[hall].x,z:halls[hall].z+2.3*halls[hall].sign});
const paintedHall=p=>Number.isInteger(p.hall)&&halls[p.hall]?p.hall:0;
const $=id=>document.getElementById(id);
const approach=id=>{const s=positions.get(id);return {x:s.ax,z:s.az}};
// A soft contact shadow keeps the edge of each drawn character legible on
// pale paper. All players reuse the same tiny texture and material.
function paperShadow(){
 const size=64,bytes=new Uint8Array(size*size*4).fill(255);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const d=Math.hypot(i+.5-size/2,j+.5-size/2)*2/size;
  bytes[(i+j*size)*4+3]=Math.round(255*(1-T.MathUtils.smoothstep(d,.2,.99)));
 }
 const map=new T.DataTexture(bytes,size,size);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return new T.MeshBasicMaterial({map,color:0x27172d,opacity:.53,transparent:true,depthWrite:false});
}

export function createWorld({canvas,chairs,walk,announce,nav,reduced,fallback,extraIslands=[],buildIsles}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.075,280);
 scene.background=new T.Color(0x262646);
 scene.fog=new T.FogExp2(0x64619b,.014);
 const ambient=new T.HemisphereLight(0xfff2e6,0xc3a6cb,1.82);
 const moon=new T.DirectionalLight(0xdce4ff,1.38);moon.position.set(7,15,-8);
 scene.add(ambient,moon);
 const localLights=[],lampPower=18;
 for(const x of [-4.6,4.6]){
  const light=new T.PointLight(0xffbd86,lampPower,12,2);
  light.position.set(x,3.5,-2.25);scene.add(light);localLights.push(light);
 }
 const trails=createTrails(tables,seats,blocks,islandBlocks,extraIslands);
 const landscape=[...islandBlocks,...lessonProps(extraIslands)];
 const pavilion=buildPavilion(scene);
 const updates=[buildNight(scene,camera),buildArchipelago(scene),buildWhale(scene),buildIsles?.(scene)||(()=>{})];
 const tokens=new Map(),viewPoint=new T.Vector3(),ndc=new T.Vector3();
 const marker=new T.Mesh(new T.RingGeometry(.28,.325,36),new T.MeshBasicMaterial({color:0xffdf83,side:T.DoubleSide,transparent:true}));
 marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
 const dots=new T.InstancedMesh(new T.CircleGeometry(.045,8),new T.MeshBasicMaterial({color:0xffdda1}),260);
 dots.count=0;dots.frustumCulled=false;scene.add(dots);
 const dot=new T.Object3D();dot.rotation.x=-Math.PI/2;
 const geo=new T.PlaneGeometry(1,1),disc=new T.CircleGeometry(1,32);
 const contact=paperShadow();
 const players=new T.Group();scene.add(players);
 let width=1,height=1,clock=0,heading=0,tilt=.29,zoom=6,actualZoom=6;
 let path=[],activeSite=1,frameMs=16,quality=1,target=new T.Vector3(0,1.36,2.3);
 let firstFrame=true,turnTo=null,currentHall=0;
 const navButtons=[...$('trail').querySelectorAll('button')];
 const visited=new Set([1]);
 function home(){
  turnTo=null;heading=currentHall>=3?Math.PI:0;tilt=.29;zoom=6;
 }
 function resize(w,h){
  width=Math.max(w,1);height=Math.max(h,1);
  renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1,1500/Math.max(width,height))*quality);
  renderer.setSize(width,height,false);
  camera.aspect=width/height;camera.fov=width<height?68:59;
  camera.updateProjectionMatrix();
 }
 function cancel(){path=[];turnTo=null;marker.visible=false;dots.count=0}
 function route(me,goal){
  const hall=goal.cafe==='A'?0:goal.cafe==='B'?3:goal.hall;
  const destination=goal.seat?approach(goal.seat.id):halls[hall]?landing(hall):goal;
  if(!Number.isFinite(destination.x)||!Number.isFinite(destination.z))return false;
  if(!me.world)me.world=landing(paintedHall(me));
  path=trails.path(me.world,destination);
  if(!path.length)return false;
  // Turn toward the requested room, leaving ordinary floor taps under the
  // visitor's camera control. Any drag or movement key takes over immediately.
  const navigate=halls[hall]||distance(me.world,destination)>14;
  turnTo=navigate?Math.atan2(me.world.x-destination.x,me.world.z-destination.z):null;
  if(hall===0||hall===3)turnTo=hall===3?Math.PI:0;
  if(reduced.matches&&turnTo!==null){heading=turnTo;turnTo=null}
  const last=path.at(-1);marker.position.set(last.x,.048,last.z);marker.visible=true;
  return true;
 }
 function advance(p,dt,x,y){
  const pos=p.world||(p.world=landing(paintedHall(p))),start={...pos};
  const step=dt*4.9;
  let arrived=false;
  if(x||y){
   cancel();
   const c=Math.cos(heading),s=Math.sin(heading);
   trails.step(pos,step*(x*c+y*s),step*(y*c-x*s));
  }else if(path.length){
   const next=path[0],d=distance(pos,next);
   if(d<=step){
    pos.x=next.x;pos.z=next.z;path.shift();
    if(!path.length){arrived=true;cancel()}
   }else{
    pos.x+=(next.x-pos.x)*step/d;pos.z+=(next.z-pos.z)*step/d;
   }
  }
  const moving=distance(start,pos)>.001;
  if(moving||arrived){
   p.hall=hallFor(pos);
   const h=halls[p.hall];
   const flat=nav.nearest(847+clamp(pos.x-h.x,-9.8,9.8)*51,555+clamp((pos.z-h.z)*h.sign,-7,7)*34);
   p.x=flat.x;p.y=flat.y;
   if(Math.abs(pos.x-start.x)>.003)p.dir=Math.sign(pos.x-start.x);
  }
  p.walk=+moving;
  return {walking:moving,arrived};
 }
 function spawn(p,previous){
  cancel();firstFrame=true;
  const saved=previous||p.world;
  const i=paintedHall(p),h=halls[i];
  const initial={x:h.x+clamp((p.x-575)/110,-1.8,1.8),z:h.z+h.sign*(2.3+(p.y-650)/90)};
  p.world=saved&&trails.canWalk(saved.x,saved.z)?{x:saved.x,z:saved.z}:
   p.seat&&positions.has(p.seat)?approach(p.seat):
   trails.canWalk(initial.x,initial.z)&&hallFor(initial)===i?initial:landing(i);
  currentHall=p.hall=hallFor(p.world);home();
 }
 function position(p){
  if(p.seat&&positions.has(p.seat))return positions.get(p.seat);
  if(p.world)return p.world;
  // A friend walking in the painted café appears inside the pavilion.
  const h=halls[paintedHall(p)];
  return {x:h.x+clamp((p.x-824)/62,-7,7),z:h.z+h.sign*clamp((p.y-542)/46,-6,6)};
 }
 function addToken(p){
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,alphaTest:.12,depthWrite:false});
  const cutout=new T.Mesh(geo,material);
  const shadow=new T.Mesh(disc,contact);
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(.64,.38,1);
  cutout.visible=false;players.add(cutout,shadow);
  const v=position(p);
  const token={cutout,shadow,x:v.x,z:v.z,step:0,dir:p.dir,asset:null,seat:p.seat};
  tokens.set(p.id,token);return token;
 }
 function setArt(t,sprite){
  const [l,top,w,h]=sprite.box,map=new T.CanvasTexture(sprite.pic);
  map.colorSpace=T.SRGBColorSpace;
  map.offset.set(l/384,1-(top+h)/384);map.repeat.set(w/384,h/384);
  t.cutout.material.map?.dispose();t.cutout.material.map=map;t.cutout.material.needsUpdate=true;
  t.asset=sprite;t.cutout.visible=true;
 }
 function project(el,x,y,z,range,label){
  ndc.set(x,y,z);
  const d=ndc.distanceTo(camera.position);
  ndc.project(camera);
  el.hidden=d>range||ndc.z>1||ndc.z<0||Math.abs(ndc.x)>1.03||Math.abs(ndc.y)>1.05;
  if(!el.hidden){
   el.style.left=Math.round((.5+.5*ndc.x)*width)+'px';el.style.top=Math.round((.5-.5*ndc.y)*height)+'px';
   if(label)el.style.transform='translate(-50%,-100%)';
  }
 }
 function drawPlayer(p,me,dt){
  const v=position(p);
  if(p!==me&&distance(v,target)>24){
   const t=tokens.get(p.id);
   if(t)t.shadow.visible=t.cutout.visible=false;
   p.tag.hidden=true;return;
  }
  const t=tokens.get(p.id)||addToken(p);
  if(p.sprite.pic&&t.asset!==p.sprite)setArt(t,p.sprite);
  t.cutout.visible=!!t.asset;
  const d=distance(v,t);
  const snap=p===me||t.seat!==p.seat||d>5.5;
  const f=snap?1:1-Math.exp(-dt*14),dx=(v.x-t.x)*f,dz=(v.z-t.z)*f;
  t.x+=dx;t.z+=dz;t.seat=p.seat;
  const across=dx*Math.cos(heading)-dz*Math.sin(heading);
  if(Math.abs(across)>.001)t.dir=Math.sign(across);
  const seated=!!p.seat,walk=!seated&&!reduced.matches&&d>.008;
  if(walk)t.step+=Math.hypot(dx,dz)*2.7;
  const phase=clock*2.1+p.phase;
  const h=(seated?1.23:1.66)*Math.min(1,1.16/p.sprite.ratio),w=h*p.sprite.ratio;
  const base=seated?.56:.012;
  const lift=reduced.matches?0:walk?.14*Math.abs(Math.sin(t.step)):.014*(1+Math.sin(phase));
  t.shadow.position.set(t.x,base+.012,t.z);t.shadow.visible=!seated;
  const face=t.cutout;
  face.position.set(t.x,base+lift+h/2,t.z);
  face.rotation.set(0,heading,walk?.06*Math.sin(t.step):0,'YXZ');
  face.scale.set(w*(seated?p.dir:t.dir),h,1);
  face.renderOrder=p===me?7:4;
  project(p.tag,t.x,base+h+lift+.11,t.z,22,true);
 }
 function clearGone(people){
  for(const [id,t] of tokens)if(!people.has(id)){
   players.remove(t.cutout,t.shadow);t.cutout.material.map?.dispose();t.cutout.material.dispose();tokens.delete(id);
  }
 }
 function renderRoute(p){
  if(!path.length||!p)return;
  let at=p,n=0;
  for(const goal of path){
   const d=distance(at,goal),count=Math.ceil(d/.43);
   for(let i=1;i<count&&n<260;i++){
    dot.position.set(at.x+(goal.x-at.x)*i/count,.042,at.z+(goal.z-at.z)*i/count);
    dot.updateMatrix();dots.setMatrixAt(n++,dot.matrix);
   }
   at=goal;
  }
  dots.count=n;dots.instanceMatrix.needsUpdate=true;
  marker.scale.setScalar(1+.12*Math.cos(clock*4));marker.material.opacity=.75+.2*Math.cos(clock*4);
 }
 function follow(v,dt){
  if(turnTo!==null){
   const delta=Math.atan2(Math.sin(turnTo-heading),Math.cos(turnTo-heading));
   heading+=delta*(1-Math.exp(-dt*5));
   if(Math.abs(delta)<.003)turnTo=null;
  }
  viewPoint.set(v.x,1.43,v.z);
  target.lerp(viewPoint,firstFrame?1:1-Math.exp(-dt*12));
  const dx=Math.sin(heading)*Math.cos(tilt), dz=Math.cos(heading)*Math.cos(tilt);
  // Pull the camera forward before it crosses a bookcase, window or tree.
  let limit=zoom;
  for(let n=.65;n<zoom;n+=.18){
   const x=target.x+dx*n,z=target.z+dz*n,h=target.y+Math.sin(tilt)*n;
   if((h<7.45&&tallBlocks.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b))||
      (h<5&&landscape.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<r*r*.79))){
    limit=clamp(n-.24,1.55,zoom);break;
   }
  }
  actualZoom=firstFrame?limit:T.MathUtils.damp(actualZoom,limit,limit<actualZoom?20:5,dt);
  camera.position.set(target.x+dx*actualZoom,target.y+Math.sin(tilt)*actualZoom,target.z+dz*actualZoom);
  camera.lookAt(target);camera.updateMatrixWorld();firstFrame=false;
 }
 function discover(x,z){
  const i=z>8?(Math.abs(x)>30?-1:1):x<-24?0:x>24?2:Math.abs(x)>10?-1:1;
  if(i===activeSite)return;
  activeSite=i;
  navButtons.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')});
  if(i<0||visited.has(i))return;
  visited.add(i);navButtons[i].classList.add('reached');
  announce(i===0?'달빛 정원에 도착했어요. 등나무 아래서 하늘을 올려다보세요.':'별 관측소에 도착했어요. 망원경 너머로 별고래가 돌아옵니다.',4000);
 }
 function draw(now,dt,people,me){
  if(!me){clearGone(people);return}
  const p=position(me);follow(p,dt);discover(p.x,p.z);
  currentHall=hallFor(p);
  const h=halls[currentHall];
  for(const [i,light] of localLights.entries()){
   light.position.set(h.x+(i?4.6:-4.6),3.5,h.z-2.25*h.sign);
   light.color.setHex(h.sign>0?0xffbd86:0xa4d9fb);
   light.intensity=lampPower*clamp((15-distance(p,h))*.2,0,1);
  }
  if(!reduced.matches)clock+=dt;
  pavilion(clock,p);
  for(const fn of updates)fn(clock);
  for(const s of seats){
   const btn=chairs.get(s.id)?.btn;
   if(!btn)continue;
   if(btn.dataset.busy==='yes'||distance(s,p)>12.5){if(!btn.hidden)btn.hidden=true;continue}
   project(btn,s.x,1.03,s.z,16,false);
  }
  clearGone(people);for(const guest of people.values())drawPlayer(guest,me,dt);
  renderRoute(me.world);
  renderer.render(scene,camera);
  if(dt>0)frameMs=frameMs*.97+dt*30;
  if(frameMs>36&&quality>.64){quality*=.8;frameMs=19;resize(width,height)}
 }
 const touches=new Map(),ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
 const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,total:0});
  if(touches.size>1)for(const t of touches.values())t.total=100;
 });
 canvas.addEventListener('pointermove',e=>{
  const t=touches.get(e.pointerId);if(!t)return;
  const last=touches.size===2?gap():0;
  const dx=e.clientX-t.x,dy=e.clientY-t.y;t.total+=Math.abs(dx)+Math.abs(dy);
  t.x=e.clientX;t.y=e.clientY;
  if(last)zoom=clamp(zoom*last/Math.max(gap(),1),2.6,11);
  else if(t.total>4){
   turnTo=null;heading-=dx*.006;tilt=clamp(tilt+dy*.004,-.09,1.07);
  }
 });
 canvas.addEventListener('pointerup',e=>{
  const t=touches.get(e.pointerId);touches.delete(e.pointerId);
  if(!t||t.total>6||touches.size)return;
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
  const p=ray.ray.intersectPlane(floor,new T.Vector3());
  if(p&&Math.abs(p.x)<150&&p.z>-11&&p.z<60)walk({x:p.x,z:p.z});
 });
 for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>touches.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),2.6,11)},{passive:false});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();announce('그래픽 연결이 끊겨 2D 화면으로 전환했어요.')});
 navButtons.forEach((b,i)=>b.onclick=()=>{b.blur();walk(sites[i])});
 $('look').onclick=()=>{home();$('look').blur()};
 return {resize,spawn,draw,advance,cancel,route,approach,floor:hallFor,distance:(p,id)=>distance(position(p),approach(id))};
}
