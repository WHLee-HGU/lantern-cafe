import * as T from '../vendor/three.module.min.js';
import {campusBoard} from './campus-board.js';
import {companionWorld} from './companion-world.js';
import {buildInn} from './inn.js';
import {buildGlade} from './glade.js?v=15';
import {lanterns,gateways} from './lanterns.js';
import {units} from './lessons.js?v=13';
import {statusBadge} from './play.js?v=14';
import {restAngle,resting,restSeats,benches,nearby,noticeBoard,keepsakes} from './valley.js';
import {level} from './economy.js';
import {roomAt,indoorWalk,indoorCamera,indoorSeats} from './inn-map.js';
import {lapRug} from './valley-art.js';
import {buildLand} from './land.js?v=15';
import {sites,seats,walkable,cameraRoom} from './land-map.js';
import {threshold} from './districts.js';
import {toast} from './ui.js';
import {portrait,sticker,roles} from './art.js?v=14';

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
export function start({state,me,album,send,seat,rest,inspect,board,contact,visit,openPortal,exitRoom,desk,lessons,near,evening,unlocked,blocked,onLost}){
 const canvas=document.getElementById('field'),labels=document.getElementById('tags');
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<740;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'});
 const outdoor=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.08,360);
 let scene=outdoor,room,glade,stones,sky=evening;
 const halls=new Map(),land=buildLand(outdoor,{mobile,reduced});
 const wall=campusBoard(outdoor);
 const friends=album&&companionWorld(outdoor,album,reduced);
 land.sunset(evening);
 let quality=1,frameAverage=17,lastOffset='';
 function frameQuest(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const hud=document.getElementById('quest');
  const left=h<=540?hud.offsetWidth+16:0,top=left?0:hud.offsetHeight+24;
  const key=[w,h,left,top].join('/');
  if(lastOffset!==key){
   lastOffset=key;camera.setViewOffset(w,h,-left/2,-top/2,w,h);
  }
  const scale=Math.max(13.3/Math.max(180,w-left-50),11.9/Math.max(175,h-top-60));
  return 3+scale*h*.5/Math.tan(camera.fov*Math.PI/360);
 }
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(mobile?1.35:1.7,devicePixelRatio)*quality);
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=h>w?68:58;camera.updateProjectionMatrix();
 }
 size();addEventListener('resize',size);
 const quilt=lapRug(T);
 const figures=new Map(),shadow=shadows(),plane=new T.PlaneGeometry(1,1);
 function label(cl){
  const tag=document.createElement('span');tag.className=cl;labels.append(tag);return tag;
 }
 const portals=gateways(outdoor,sites,units,{reduced,screen,label,open:openPortal});
 const placards=[];
 const boardSign=label('spot');boardSign.textContent='Post-its';boardSign.dataset.ko='포스트잇 게시판';boardSign.onclick=board;
 const clearOfProps=(x,z)=>!(Math.abs(x-noticeBoard.x)<1.3&&Math.abs(z-noticeBoard.z)<.39)
   &&!benches.some(b=>Math.abs(x-b.x)<1.54&&Math.abs(z-b.z)<.52);
 const stepAllowed=(x,z)=>state.quest?Math.hypot(x,z)<8.7:room?indoorWalk(x,z):walkable(x,z)&&clearOfProps(x,z);
 function showRoom(pos){
  const next=state.quest?null:roomAt(pos.x,pos.z);
  if(next===room)return;
  room=next;reset();
  if(!state.quest&&lastOffset){camera.clearViewOffset();lastOffset=''}
  for(const {tag} of placards)tag.remove();placards.length=0;
  if(state.quest){
   if(!glade){
    scene=new T.Scene();
    glade={scene,art:buildGlade(scene,{mobile,reduced})};
    stones=lanterns(scene,{screen,label,reduced});
   }
   scene=glade.scene;glade.art.sunset(sky);return;
  }
  stones?.tick(null,0);
  if(!room){scene=outdoor;return}
  if(!halls.has(room.id)){
   const hall=new T.Scene();halls.set(room.id,{scene:hall,art:buildInn(hall,{room,mobile,reduced})});
  }
  const hall=halls.get(room.id);scene=hall.scene;hall.art.sunset(sky);
  function sign(pos,title,ko,action){
   const tag=label('spot');tag.textContent=title;tag.dataset.ko=ko;tag.onclick=action;placards.push({pos,tag});
  }
  sign(room.door,'Outside ↗','캠퍼스로 나가기',exitRoom);
  if(room.desk)sign(room.desk,'My desk','꾸미기와 일기',desk.home);
  if(room.counter)room.id==='academy'?sign(room.counter,'Lectern','수업 목록',lessons):sign(room.counter,'Order here','음료 주문하기',desk.shop);
 }
 const placeTags=sites.map(p=>{
  const tag=label('spot');tag.textContent=p.name;tag.dataset.ko=p.ko;
  tag.onclick=()=>visit(p.id);return tag;
 });
 const starGeo=new T.OctahedronGeometry(.145),starMat=new T.MeshBasicMaterial({color:0xffd88b});
 const wingGeo=new T.SphereGeometry(.085,6,4),wingMat=new T.MeshBasicMaterial({color:0xfff9dc});
 function actor(p){
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,alphaTest:.08});
  const cut=new T.Mesh(plane,material),shade=new T.Mesh(plane,shadow);
  shade.rotation.x=-Math.PI/2;shade.scale.set(1.56,1,1);cut.visible=false;
  const group=new T.Group(),buddy=new T.Group();
  buddy.add(new T.Mesh(starGeo,starMat));
  for(const s of [-1,1]){
   const wing=new T.Mesh(wingGeo,wingMat);wing.scale.set(1.23,.55,.6);wing.position.set(.14*s,.07,0);wing.rotation.z=s*.7;buddy.add(wing);
  }
  group.add(cut,shade,buddy);scene.add(group);
  const a={cut,shade,buddy,group,tag:label(p.role==='student'?'visitor':'guide'),x:p.x,z:p.z,t:0};
  figures.set(p.id,a);return a;
 }
 function paint(a,p){
  const src=portrait(p);
  if(a.src===src&&a.mode===p.mode&&a.drink===p.drink)return;
  a.src=src;a.mode=p.mode;a.drink=p.drink;
  const pic=new Image();
  pic.onload=()=>{
   if(a.src!==src||a.mode!==p.mode||a.drink!==p.drink||figures.get(p.id)!==a)return;
   const map=new T.CanvasTexture(sticker(p,pic));map.colorSpace=T.SRGBColorSpace;
   a.cut.material.map?.dispose();a.cut.material.map=map;a.cut.material.needsUpdate=true;a.cut.visible=true;
  };
  pic.src=src;
 }
 const tmp=new T.Vector3(),pending=[],dock=document.getElementById('dock');
 const positionTag=(tag,x,y)=>tag.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
 function screen(tag,x,y,z,priority=100,feet){
  tmp.set(x,y,z).project(camera);
  tag.hidden=tmp.z>1||tmp.z<0||Math.abs(tmp.x)>.97||Math.abs(tmp.y)>.95;
  if(tag.hidden)return;
  const u=(tmp.x+1)*canvas.clientWidth/2,v=(1-tmp.y)*canvas.clientHeight/2;
  if(state.quest){positionTag(tag,u,v);return}
  const bottom=feet==null?null:(1-tmp.set(x,feet,z).project(camera).y)*canvas.clientHeight/2;
  pending.push({tag,x:u,y:v,priority,bottom});
 }
 // Reserve the player's silhouette, then stack nearby labels before distant signs.
 // Measure as a batch so adjusting one label does not reflow the others.
 function arrangeTags(){
  if(!pending.length)return;
  const w=canvas.clientWidth,bar=dock?.getBoundingClientRect(),used=bar?[bar]:[];
  for(const item of pending){
   item.half=(item.tag.offsetWidth||90)/2;
   item.height=item.tag.offsetHeight||48;
  }
  pending.sort((a,b)=>a.priority-b.priority);
  for(const {tag,x,y,priority,bottom,half,height} of pending){
   const self=priority===-1;
   let v=Math.max(y,height+5);
   if(bar&&bar.width>bar.height&&Math.abs(y-height-bar.bottom)<10)v=bar.bottom+height+5;
   const edge=bar&&v>bar.top&&v-height<bar.bottom?bar.left-5:w-5;
   let u=clamp(x,half+5,Math.max(half+5,edge-half));
   // A short sideways nudge keeps adjacent badges close to their own heads.
   if(!self)for(const box of used){
    if(v<=box.top-5||v-height>=box.bottom+5||u-half>=box.right+4||u+half<=box.left-4)continue;
    const side=x<w/2?box.left-half-5:box.right+half+5;
    if(side-half>=4&&side+half<=edge&&Math.abs(x-side)<=42)u=side;
   }
   const left=u-half,right=u+half;
   for(const box of used){
    if(left<box.right+4&&right>box.left-4&&v>box.top-5&&v-height<box.bottom+5)v=box.top-5;
   }
   if(!self&&(v<height+4||y-v>72||Math.abs(x-u)>Math.max(39,half))){
    tag.style.visibility='hidden';continue;
   }
   tag.style.visibility='';
   positionTag(tag,u,v);
   if(self){
    const radius=Math.max(20,(bottom-y)*.32);
    used.push({left:x-radius,right:x+radius,top:y,bottom});
   }
   used.push({left,right,top:v-height,bottom:v});
   used.sort((a,b)=>b.top-a.top);
  }
  pending.length=0;
 }
 function renderPeople(player,dt,t){
  for(const [id,a] of figures)if(!state.people.has(id)){
   a.group.removeFromParent();a.tag.remove();a.cut.material.map?.dispose();a.cut.material.dispose();figures.delete(id);
  }
  for(const remote of state.people.values()){
   const self=player?.id===remote.id;
   if(!self&&(state.quest||room?.id==='home'||roomAt(remote.x,remote.z)!==room)){
    const old=figures.get(remote.id);if(old){old.group.visible=false;old.tag.hidden=true}continue;
   }
   const p=self?player:remote;
   const a=figures.get(p.id)||actor(p);
   if(a.group.parent!==scene)scene.add(a.group);
   a.group.visible=true;paint(a,p);
   const dx=p.x-a.x,dz=p.z-a.z,snap=player===p||p.seat||Math.hypot(dx,dz)>5;
   const blend=snap?1:1-Math.exp(-dt*14);
   a.x+=dx*blend;a.z+=dz*blend;
   const moving=Math.abs(dx)+Math.abs(dz)>.01;
   a.t+=moving?dt*11:0;
   const jump=p.jump&&!reduced?Math.max(0,(t-p.jump)*.001):1;
   const dance=t-p.dance<2900&&!reduced;
   const step=reduced?0:moving?Math.abs(Math.sin(a.t))*.105:dance?Math.abs(Math.sin(t*.011))*.22:Math.sin(t*.002)*.012;
   const wave=t-p.wave<1750&&!reduced;
   const airborne=!!(p.hovering||t-p.hover<5000)&&!p.seat&&!state.quest;
   const flight=airborne?1:0;
   a.altitude=reduced?flight:(a.altitude||0)+(flight-(a.altitude||0))*(1-Math.exp(-dt*8));
   const lift=a.altitude*(1.05+(reduced?0:.13*Math.sin(t*.005)))+(jump<.72?5.9*jump*(.72-jump):0);
   const h=p.seat?1.32:p.role==='professor'?2.04:1.8;
   a.cut.scale.set(h*.857*p.dir,h,1);
   a.cut.position.set(a.x,h*.5+(p.seat?.42:.025)+lift+step,a.z);
   if(resting(p.seat)){
    if(!a.rug){a.rug=quilt.clone();a.group.add(a.rug)}
    a.rug.visible=true;a.rug.position.set(a.x,0,a.z);
   }else if(a.rug)a.rug.visible=false;
   a.buddy.visible=friends?.walking(a,p.companion)||level(p.xp)>=15;
   if(a.buddy.visible){
    a.buddy.position.set(a.x+.87*Math.cos(yaw),a.cut.position.y+.54+(reduced?0:.12*Math.cos(t*.003)),a.z-.87*Math.sin(yaw));
    a.buddy.rotation.set(0,yaw,reduced?0:.24*Math.sin(t*.005));
   }
   if(state.quest)a.cut.rotation.set(-pitch*.66,yaw,0,'YXZ');
   else a.cut.rotation.set(0,yaw,wave?Math.sin(t*.014)*.22:dance?Math.cos(t*.012)*.28:!reduced&&moving?Math.cos(a.t)*.06:0,'YXZ');
   a.shade.position.set(a.x,.047,a.z);a.shade.visible=!p.seat;
   const shadeScale=1-.29*lift;a.shade.scale.set(shadeScale*1.56,shadeScale,1);
   const tagName=(wave?'👋 ':airborne?'✧ ':'')+(p.role==='student'&&level(p.xp)===30?'Scholar · ':'')+(p.role==='student'?'':roles[p.role]+' · ')+p.nick+(resting(p.seat)?' · Resting':p.seat?' · Studying':'')+(p.drink?' ☕':'');
   if(a.name!==tagName||a.badgeMode!==p.mode){
    a.name=tagName;a.badgeMode=p.mode;
    a.tag.textContent=tagName;
    a.tag.append(statusBadge(p.mode||'focus',true));
    a.tag.dataset.self=self?'yes':'no';
    const ask=p.mode==='question',reach=ask||(!self&&p.mode==='chat');
    a.tag.tabIndex=reach?0:-1;a.tag.dataset.contact=reach?'yes':'no';
    if(reach){
     a.tag.setAttribute('role','button');
     a.tag.setAttribute('aria-label',self?'Post a question':(ask?'Questions from ':'Message ')+p.nick);
     a.tag.dataset.ko=self?'질문 올리기':p.nick+(ask?'님의 질문 보기':'님과 1:1 대화');
     a.tag.onclick=()=>{if(!blocked())contact?.(p.id)};
     a.tag.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();a.tag.onclick()}};
    }else{
     a.tag.removeAttribute?.('role');a.tag.removeAttribute?.('aria-label');
     delete a.tag.dataset.ko;a.tag.onclick=a.tag.onkeydown=null;
    }
   }
   const distance=player?dist(a,player):Infinity;
   a.tag.classList.toggle('distant',!self&&distance>10);
   if(state.quest||distance>19)a.tag.hidden=true;
   else screen(a.tag,a.x,a.cut.position.y+h*.52,a.z,self?-1:distance,self?a.cut.position.y-h*.5:null);
  }
  portals.tick(player,state,t,yaw,scene===outdoor);
  if(scene!==outdoor||!player||dist(player,noticeBoard)>10)boardSign.hidden=true;
  else screen(boardSign,noticeBoard.x,2.44,noticeBoard.z,30);
  for(const {pos,tag} of placards)screen(tag,pos.x,2.24,pos.z);
  sites.forEach((s,i)=>{
   if(room||state.quest||!player||dist(s,player)>31)placeTags[i].hidden=true;
   else{
    const tag=placeTags[i],locked=!unlocked(s.id),title=s.name+(locked?' · Locked':'');
    if(tag.textContent!==title){tag.textContent=title;tag.classList.toggle('locked',locked)}
    screen(tag,s.x,3.7,s.z-2,101+dist(s,player));
   }
  });
  arrangeTags();
 }
 const stick=window.cafeStick,keys=new Set(),pointers=new Map(),ray=new T.Raycaster();
 let lastGate=-4000,yaw=0,pitch=.075,radius=5.6,goal=null,lastMove=0,dirty=false,prev=0,lastSight=0,spent=0,frames=0;
 const reset=()=>{yaw=restAngle(me()?.seat);pitch=state.quest?.91:room?.16:.075;radius=state.quest?11:5.6;dirty=false;stop()};
 function stop(){keys.clear();pointers.clear();goal=null;stick.reset()}
 addEventListener('blur',stop);
 addEventListener('keydown',e=>{
  if(!me()||blocked())return;
  if(e.code==='KeyE'&&!e.repeat&&scene===outdoor){
   const local=nearby(me()),friend=album?.nearby(me());
   if(friend)album.collect(friend);
   else if(local.egg)inspect(local.egg);
   else if(local.board)board();
   else if(local.bench)rest(local.bench);
   else if(!portals.tryEnter(me()))return;
   e.preventDefault();return;
  }
  if(!taps.has(e.code))return;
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
  if(scene===outdoor&&dist(me(),noticeBoard)<=10&&wall.hit(ray)){board();return}
  if(scene===outdoor&&friends&&!me().seat){
   const h=friends.hit(ray);
   if(h&&album.available(h.unit)){
    if(album.nearby(me())===h)album.collect(h);
    else goal={x:h.x,z:h.z+.65};
    return;
   }
  }
  if(scene===outdoor&&portals.tryEnter(me(),ray))return;
  const pt=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.46),new T.Vector3());
  if(state.quest){
   const hit=pt&&state.quest.board.pads.find(p=>dist(p,pt)<1.22);
   if(hit){state.quest.choose(hit.id);return}
   state.quest.target=null;
  }
  if(scene===outdoor&&pt){
   const seat=restSeats.find(s=>dist(s,pt)<.8&&dist(s,me())<12);
   if(seat){rest(benches[seat.bench],seat);return}
   const target=keepsakes.find(k=>dist(k,pt)<.8&&dist(me(),k)<2.2);
   if(target){inspect(target);return}
  }
  const chair=!state.quest&&pt&&(room?indoorSeats:seats).find(q=>dist(q,pt)<.76&&dist(q,me())< (room?40:17));
  if(chair){seat(chair);return}
  const spot=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  if(spot&&!me().seat&&stepAllowed(spot.x,spot.z))goal=spot;
 };
 function move(p,t,dt){
  if(p.seat){goal=null;dirty=false;return}
  let right=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let forward=-stick.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let x=Math.cos(yaw)*right-Math.sin(yaw)*forward,z=-Math.sin(yaw)*right-Math.cos(yaw)*forward;
  let speed=(state.quest?8.4:5.3)*dt;
  if(x||z){goal=null;if(state.quest)state.quest.target=null}
  else if(state.quest?.target){
   const q=state.quest,d=dist(p,q.target);goal=null;
   if(d<.32){q.commit(q.target.id);return}
   x=(q.target.x-p.x)/d;z=(q.target.z-p.z)/d;right=Math.cos(yaw)*x-Math.sin(yaw)*z;speed=Math.min(speed,d);
  }else if(goal){
   const d=dist(p,goal);
   if(d<.04)goal=null;
   else{x=(goal.x-p.x)/d;z=(goal.z-p.z)/d;right=Math.cos(yaw)*x-Math.sin(yaw)*z;speed=Math.min(speed,d)}
  }
  const mag=Math.max(1,Math.hypot(x,z)),oldX=p.x,oldZ=p.z;
  const dx=x*speed/mag,dz=z*speed/mag;
  if(!room&&!state.quest&&(dx||dz)&&threshold(p.x+dx,p.z+dz,unlocked)&&!threshold(p.x,p.z,unlocked)){
   goal=null;
   if(t-lastGate>3600){lastGate=t;toast('This area opens with its first lesson.','해당 수업이 공개되면 열립니다.')}
   return;
  }
  if(stepAllowed(p.x+dx,p.z))p.x+=dx;
  if(stepAllowed(p.x,p.z+dz))p.z+=dz;
  if(Math.abs(right)>.1)p.dir=right>0?1:-1;
  if(p.x===oldX&&p.z===oldZ)goal=null;else dirty=true;
  if(state.quest){dirty=false;return}
  if(dirty&&t-lastMove>92){
   dirty=false;lastMove=t;send({type:'move',x:p.x,z:p.z,dir:p.dir});
  }
 }
 function update(t){
  requestAnimationFrame(update);
  const player=state.quest?.actor||me(),wait=blocked()||!player;
  if(document.hidden||document.getElementById('panel').matches('[open].study,[open].observatory')||t-prev<(wait?85:mobile?28:13))return;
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
  showRoom(player||{x:0,z:0});
  if(!wait)move(player,t,dt);
  if(player&&t-lastSight>160){lastSight=t;near(player)}
  const pos=state.quest?{x:0,z:0}:player||{x:0,z:0};
  const angle=player?yaw:-.13,turn=Math.sin(angle),front=Math.cos(angle);
  let offset=player?radius:7.1;
  if(player&&!state.quest)for(let k=.36;k<offset;k+=.19){
   if(!(room?indoorCamera:cameraRoom)(pos.x+turn*k,pos.z+front*k)){offset=Math.max(room?.28:1,k-.14);break}
  }
  if(state.quest){
   pitch=clamp(pitch,.62,1.03);
   const range=clamp(radius/11,.8,1.12)*Math.max(14,frameQuest());
   offset=range*Math.cos(pitch);
  }
  const aim=state.quest?.65:player?1.4:2.35,height=player?offset*Math.tan(pitch):.65;
  // Tilt the view up while keeping the avatar’s feet and path on screen.
  const horizon=scene===outdoor&&sky===2?Math.min(offset*.166,resting(player?.seat)?.57:1):0;
  camera.position.set(pos.x+turn*offset,room?Math.min(5.4,aim+height):aim+height,pos.z+front*offset);
  camera.lookAt(pos.x,aim+horizon,pos.z);camera.updateMatrixWorld();
  spent+=dt;
  const view=state.quest?glade.art:room?halls.get(room.id).art:land;
  if(room?.id==='home'&&view.theme!==state.personal?.theme){
   view.theme=state.personal?.theme;view.decorate(Math.max(0,['sage','rose','sky','amber'].indexOf(view.theme)));
  }
  if(room?.id==='academy'&&view.lesson!==(state.live?.unit??-1)){
   view.lesson=state.live?.unit??-1;view.present(units[view.lesson]?.title||'');
  }
  if(state.quest){
   view.bloom(state.quest.h.length/state.quest.board.total);stones.tick(state.quest,t);
  }
  if(scene===outdoor){wall.update(state.notes);friends?.tick(player,t)}
  view.tick(reduced?0:spent);renderPeople(player,dt,t);
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',onLost);
 requestAnimationFrame(update);
 return {reset,stop,sunset:v=>{sky=v;land.sunset(v);for(const hall of halls.values())hall.art.sunset(v);glade?.art.sunset(v)}};
}
