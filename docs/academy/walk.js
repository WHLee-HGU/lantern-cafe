import * as T from '../vendor/three.module.min.js';
import {buildLand} from './land.js';
import {sites,seats,walkable,cameraRoom} from './land-map.js';
import {threshold} from './districts.js';
import {toast} from './ui.js';
import {portrait,sticker,roles} from './art.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(s,a,b)=>Math.max(a,Math.min(b,s));
const taps=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD']);
const shadows=()=>{
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);
 r.addColorStop(0,'rgba(44,38,41,.47)');r.addColorStop(1,'rgba(44,38,41,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
};
export function start({state,me,send,seat,visit,near,evening,unlocked,blocked,onLost}){
 const canvas=document.getElementById('field'),labels=document.getElementById('tags');
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<740;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.08,360);
 const land=buildLand(scene,{mobile,reduced});
 land.sunset(evening);
 let quality=1,frameAverage=17;
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(mobile?1.35:1.7,devicePixelRatio)*quality);
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=h>w?68:58;camera.updateProjectionMatrix();
 }
 size();addEventListener('resize',size);
 const figures=new Map(),shadow=shadows(),plane=new T.PlaneGeometry(1,1);
 function label(cl){
  const tag=document.createElement('span');tag.className=cl;labels.append(tag);return tag;
 }
 const placeTags=sites.map(p=>{
  const tag=label('spot');tag.textContent=p.name;tag.dataset.ko=p.ko;
  tag.onclick=()=>visit(p.id);return tag;
 });
 function actor(p){
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,alphaTest:.08});
  const cut=new T.Mesh(plane,material),shade=new T.Mesh(plane,shadow);
  shade.rotation.x=-Math.PI/2;shade.scale.set(1.56,1,1);cut.visible=false;
  scene.add(cut,shade);
  const a={cut,shade,tag:label(p.role==='student'?'visitor':'guide'),x:p.x,z:p.z,t:0};
  figures.set(p.id,a);return a;
 }
 function paint(a,p){
  const src=portrait(p);
  if(a.src===src&&a.mode===p.mode)return;
  a.src=src;a.mode=p.mode;
  const pic=new Image();
  pic.onload=()=>{
   if(a.src!==src||a.mode!==p.mode||!figures.has(p.id))return;
   const map=new T.CanvasTexture(sticker(p,pic));map.colorSpace=T.SRGBColorSpace;
   a.cut.material.map?.dispose();a.cut.material.map=map;a.cut.material.needsUpdate=true;a.cut.visible=true;
  };
  pic.src=src;
 }
 const tmp=new T.Vector3();
 function screen(tag,x,y,z){
  tmp.set(x,y,z).project(camera);
  tag.hidden=tmp.z>1||tmp.z<0||Math.abs(tmp.x)>.97||Math.abs(tmp.y)>.95;
  if(!tag.hidden)tag.style.transform='translate(-50%,-100%) translate('+Math.round((tmp.x+1)*canvas.clientWidth/2)+'px,'+Math.round((1-tmp.y)*canvas.clientHeight/2)+'px)';
 }
 function renderPeople(player,dt,t){
  for(const [id,a] of figures)if(!state.people.has(id)){
   scene.remove(a.cut,a.shade);a.tag.remove();a.cut.material.map?.dispose();a.cut.material.dispose();figures.delete(id);
  }
  for(const p of state.people.values()){
   const a=figures.get(p.id)||actor(p);paint(a,p);
   const dx=p.x-a.x,dz=p.z-a.z,snap=player===p||p.seat||Math.hypot(dx,dz)>5;
   const blend=snap?1:1-Math.exp(-dt*14);
   a.x+=dx*blend;a.z+=dz*blend;
   const moving=Math.abs(dx)+Math.abs(dz)>.01;
   a.t+=moving?dt*11:0;
   const jump=p.jump&&!reduced?Math.max(0,(t-p.jump)*.001):1;
   const dance=t-p.dance<2900&&!reduced;
   const step=reduced?0:moving?Math.abs(Math.sin(a.t))*.105:dance?Math.abs(Math.sin(t*.011))*.22:Math.sin(t*.002)*.012;
   const lift=jump<.72?5.9*jump*(.72-jump):0;
   const h=p.seat?1.32:p.role==='professor'?2.04:1.8;
   a.cut.scale.set(h*.857*p.dir,h,1);
   a.cut.position.set(a.x,h*.5+(p.seat?.42:.025)+lift+step,a.z);
   a.cut.rotation.set(0,yaw,dance?Math.cos(t*.012)*.28:!reduced&&moving?Math.cos(a.t)*.06:0,'YXZ');
   a.shade.position.set(a.x,.047,a.z);a.shade.visible=!p.seat;
   const tagName=(p.role==='student'?'':roles[p.role]+' · ')+p.nick+(p.mode==='question'?' ?':p.mode==='chat'?' …':'')+(p.seat?' · Studying':'')+(p.drink?' ☕':'');
   if(a.tag.textContent!==tagName)a.tag.textContent=tagName;
   if(!player||dist(a,player)>19)a.tag.hidden=true;else screen(a.tag,a.x,a.cut.position.y+h*.52,a.z);
  }
  sites.forEach((s,i)=>{
   if(!player||dist(s,player)>31)placeTags[i].hidden=true;
   else{
    const tag=placeTags[i],locked=!unlocked(s.id),title=s.name+(locked?' · Locked':'');
    if(tag.textContent!==title){tag.textContent=title;tag.classList.toggle('locked',locked)}
    screen(tag,s.x,3.7,s.z-2);
   }
  });
 }
 const stick=window.cafeStick,keys=new Set(),pointers=new Map(),ray=new T.Raycaster();
 let lastGate=-4000,yaw=0,pitch=.075,radius=5.6,goal=null,lastMove=0,dirty=false,prev=0,lastSight=0,spent=0,frames=0;
 const reset=()=>{yaw=0;pitch=.075;radius=5.6;goal=null};
 function stop(){keys.clear();pointers.clear();goal=null;stick.reset()}
 addEventListener('blur',stop);
 addEventListener('keydown',e=>{
  if(!me()||blocked()||!taps.has(e.code))return;
  e.preventDefault();keys.add(e.code);goal=null;
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();radius=clamp(radius+e.deltaY*.009,2.5,12);
 },{passive:false});
 canvas.onpointerdown=e=>{
  if(!me()||blocked())return;
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,d:0});
 };
 canvas.onpointermove=e=>{
  const a=pointers.get(e.pointerId);if(!a)return;
  const dx=e.clientX-a.x,dy=e.clientY-a.y;
  if(pointers.size>1){
   const b=[...pointers.values()].find(el=>el!==a);
   radius=clamp(radius+.022*(dist2(a.x,a.y,b)-dist2(e.clientX,e.clientY,b)),2.5,12);a.d=b.d=25;
  }else{
   yaw-=dx*.006;pitch=clamp(pitch+dy*.005,-.05,1.03);
  }
  a.x=e.clientX;a.y=e.clientY;a.d+=Math.abs(dx)+Math.abs(dy);
 };
 function dist2(x,y,b){return Math.hypot(x-b.x,y-b.y)}
 canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.onpointerup=e=>{
  const a=pointers.get(e.pointerId);pointers.delete(e.pointerId);
  if(!a||a.d>7||!me()||blocked())return;
  ray.setFromCamera({x:e.clientX/canvas.clientWidth*2-1,y:1-e.clientY/canvas.clientHeight*2},camera);
  const pt=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.46),new T.Vector3());
  const chair=pt&&seats.find(q=>dist(q,pt)<.76&&dist(q,me())<17);
  if(chair){seat(chair);return}
  const spot=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  if(spot&&!me().seat&&walkable(spot.x,spot.z))goal=spot;
 };
 function move(p,t,dt){
  if(p.seat){goal=null;dirty=false;return}
  let right=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let forward=-stick.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let x=Math.cos(yaw)*right-Math.sin(yaw)*forward,z=-Math.sin(yaw)*right-Math.cos(yaw)*forward;
  let speed=5.3*dt;
  if(x||z)goal=null;
  else if(goal){
   const d=dist(p,goal);
   if(d<.04)goal=null;
   else{x=(goal.x-p.x)/d;z=(goal.z-p.z)/d;right=Math.cos(yaw)*x-Math.sin(yaw)*z;speed=Math.min(speed,d)}
  }
  const mag=Math.max(1,Math.hypot(x,z)),oldX=p.x,oldZ=p.z;
  const dx=x*speed/mag,dz=z*speed/mag;
  if((dx||dz)&&threshold(p.x+dx,p.z+dz,unlocked)&&!threshold(p.x,p.z,unlocked)){
   goal=null;
   if(t-lastGate>3600){lastGate=t;toast('This area opens with its first lesson.','해당 수업이 공개되면 열립니다.')}
   return;
  }
  if(walkable(p.x+dx,p.z))p.x+=dx;
  if(walkable(p.x,p.z+dz))p.z+=dz;
  if(Math.abs(right)>.1)p.dir=right>0?1:-1;
  if(p.x===oldX&&p.z===oldZ)goal=null;else dirty=true;
  if(dirty&&t-lastMove>92){
   dirty=false;lastMove=t;send({type:'move',x:p.x,z:p.z,dir:p.dir});
  }
 }
 function update(t){
  requestAnimationFrame(update);
  const player=me(),wait=blocked()||!player;
  if(document.hidden||document.getElementById('panel').matches('[open].study')||t-prev<(wait?85:mobile?28:13))return;
  const elapsed=t-prev;prev=t;
  if(wait){if(keys.size||goal||pointers.size)stop()}
  else{
   if(++frames%70===0){
    const q=frameAverage>42?.73:frameAverage<24?1:quality;
    if(q!==quality){quality=q;size()}
   }
   frameAverage=frameAverage*.93+Math.min(80,elapsed)*.07;
  }
  const dt=Math.min(.048,elapsed*.001);
  if(!wait)move(player,t,dt);
  if(player&&t-lastSight>160){lastSight=t;near(player)}
  const pos=player||{x:0,z:0};
  const angle=player?yaw:-.13,turn=Math.sin(angle),front=Math.cos(angle);
  let offset=player?radius:7.1;
  if(player)for(let k=.6;k<offset;k+=.27){
   if(!cameraRoom(pos.x+turn*k,pos.z+front*k)){offset=Math.max(1,k-.17);break}
  }
  const aim=player?1.4:2.35,height=player?offset*Math.tan(pitch):.65;
  camera.position.set(pos.x+turn*offset,aim+height,pos.z+front*offset);
  camera.lookAt(pos.x,aim,pos.z);camera.updateMatrixWorld();
  spent+=dt;land.tick(reduced?0:spent);renderPeople(player,dt,t);
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',onLost);
 requestAnimationFrame(update);
 return {reset,stop,sunset:v=>land.sunset(v)};
}
