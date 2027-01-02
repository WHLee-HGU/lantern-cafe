import * as T from '../vendor/three.module.min.js';
import {clearPath,airPoint,heightOf,floorHeight,ceilingHeight,whaleHeight} from './flight-route.js';
import {nightPassage,wings} from './night-passage.js?v=18';
import {railway} from './train-art.js';
import {nearTrain} from './train-route.js';
import {trainDistance,inMotion,riding,aboard,cars} from './train-motion.js';
import {paperShoal,cove,openWater} from './paper-fish.js';
import {shotAt} from './cinema-route.js';
import {lens,viewAngle} from './sky-sight.js';
import {campusBoard} from './campus-board.js?v=20';
import {companionWorld} from './companion-world.js';
import {buildInn} from './inn.js';
import {buildField} from './quest-stage.js';
import {onBridge} from './quest-actions.js';
import {gateways} from './lanterns.js';
import {units} from './lessons.js?v=13';
import {statusBadge} from './play.js?v=16';
import {restAngle,resting,restSeats,benches,nearby,noticeBoard,keepsakes} from './valley.js';
import {level} from './economy.js';
import {roomAt,indoorWalk,indoorCamera,indoorSeats} from './inn-map.js';
import {lapRug} from './valley-art.js?v=15';
import {buildLand} from './land.js?v=21';
import {sites,seats,walkable,cameraRoom} from './land-map.js?v=21';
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
export function start({state,me,album,send,seat,rest,inspect,board,library,contact,visit,openPortal,exitRoom,desk,lessons,near,evening,unlocked,blocked,onLost}){
 const canvas=document.getElementById('field'),labels=document.getElementById('tags');
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<740;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'});
 const outdoor=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.08,360);
 let scene=outdoor,room,field,sky=evening;
 const halls=new Map(),land=buildLand(outdoor,{mobile,reduced});
 const line=railway(outdoor,{mobile,reduced}),shoal=paperShoal(outdoor,{reduced});
 let railDistance=0,trainAngle=null,atPlatform=false;
 const passenger=()=>!state.quest&&riding(state,me()?.id);
 function animateCampus(dt,phase=sky){
  railDistance=trainDistance(state);
  line.tick(railDistance,inMotion(state.train),spent,phase,cars(state.train));
  shoal.tick(dt);
 }
 const wall=campusBoard(outdoor),feathers=wings();
 // Continue the paper meadow to the mountain skirts when the view looks down beyond the paths.
 const foothills=new T.Mesh(new T.CircleGeometry(130,96),new T.MeshLambertMaterial({color:0x8cad79}));
 foothills.rotation.x=-Math.PI/2;foothills.position.y=-.17;outdoor.add(foothills);
 let arrivalYaw,passage,whale,aloft=false,tracking=false,trackYaw=0,lift=0,flightAngle=0;
 const flying=()=>!!me()?.hovering&&!me().seat&&!state.quest&&scene===outdoor;
 const interactive=new T.Group();outdoor.add(interactive);
 const friends=album&&companionWorld(interactive,album,reduced);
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
 const portals=gateways(interactive,sites,units,{reduced,screen,label,open:openPortal});
 const placards=[];
 const boardSign=label('spot');boardSign.textContent='Post-its';boardSign.dataset.ko='포스트잇 게시판';boardSign.onclick=board;
 const stepAllowed=(x,z)=>state.quest?Math.hypot(x,z)<8.7&&(units[state.quest.i].site!=='lake'||onBridge(state.quest.board,x,z)):room?indoorWalk(x,z):walkable(x,z)&&clearPath(x,z);
 function showRoom(pos){
  const next=state.quest?null:roomAt(pos.x,pos.z);
  if(next===room&&state.quest?.i===field?.unit)return;
  room=next;reset();
  if(!state.quest&&lastOffset){camera.clearViewOffset();lastOffset=''}
  for(const {tag} of placards)tag.remove();placards.length=0;
  field?.art.dispose();field=null;
  if(state.quest){
   const unit=state.quest.i,site=units[unit].site;
   scene=new T.Scene();
   field={unit,art:buildField(scene,{unit,site,mobile,reduced,screen,label})};
   field.art.sunset(sky);return;
  }
  if(!room){scene=outdoor;return}
  if(!halls.has(room.id)){
   const hall=new T.Scene();halls.set(room.id,{scene:hall,art:buildInn(hall,{room,mobile,reduced})});
  }
  const hall=halls.get(room.id);scene=hall.scene;hall.art.sunset(sky);
  function sign(pos,title,ko,action){
   const tag=label('spot');tag.textContent=title;tag.dataset.ko=ko;tag.onclick=action;placards.push({pos,tag});
  }
  sign(room.door,'Outside ↗','캠퍼스로 나가기',exitRoom);
  if(room.id==='library'&&library)sign({x:room.x-8.18,z:room.z-18.06},'Library Q&A','질문 자료실 · 주차별로 읽기',library);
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
   const rider=scene===outdoor&&aboard(state.train,railDistance,remote.id);
   const p=rider?{...remote,x:rider.x,z:rider.z}:self?player:remote;
   const a=figures.get(p.id)||actor(p);
   if(a.group.parent!==scene)scene.add(a.group);
   a.group.visible=!(tracking&&!self&&p.hovering&&dist(p,player)<1.5);paint(a,p);
   const dx=p.x-a.x,dz=p.z-a.z,snap=rider||player===p||p.seat||Math.hypot(dx,dz)>5;
   // Jump from the actual last rendered position to the moving seat (or verge).
   // Only the visual arc is interpolated. Boarding itself is server-authoritative.
   const seated=!!rider;
   if(a.onTrain!==seated){
    a.arc=!reduced&&a.onTrain!==undefined&&scene===outdoor&&Math.hypot(dx,dz)<16
     ?{t,x:a.x,z:a.z,y:a.onTrain?1.2:0}:null;
    a.onTrain=seated;
   }
   if(a.arc&&(t-a.arc.t>=720||scene!==outdoor||p.seat||p.hovering))a.arc=null;
   let deckHeight=rider?.y||0;
   if(a.arc){
    const u=clamp((t-a.arc.t)/720,0,1),k=u*u*(3-2*u);
    a.x=a.arc.x+(p.x-a.arc.x)*k;a.z=a.arc.z+(p.z-a.arc.z)*k;
    deckHeight=a.arc.y+(deckHeight-a.arc.y)*k;
   }else{
    const blend=snap?1:1-Math.exp(-dt*14);
    a.x+=dx*blend;a.z+=dz*blend;
   }
   const moving=!rider&&Math.abs(dx)+Math.abs(dz)>.01;
   a.t+=moving?dt*11:0;
   const jump=a.arc?(t-a.arc.t)*.001:p.jump&&!reduced?Math.max(0,(t-p.jump)*.001):1;
   const dance=t-p.dance<2900&&!reduced;
   const step=reduced?0:moving?Math.abs(Math.sin(a.t))*.105:dance?Math.abs(Math.sin(t*.011))*.22:Math.sin(t*.002)*.012;
   const wave=t-p.wave<1750&&!reduced;
   const airborne=!!p.hovering&&!p.seat&&!state.quest&&!room;
   const target=airborne?heightOf(p):0;
   a.altitude=self?lift:reduced||snap?target:(a.altitude||0)+(target-(a.altitude||0))*(1-Math.exp(-dt*5));
   const bob=airborne&&!reduced?.13*Math.sin(t*.003):0;
   const elevation=deckHeight+a.altitude+bob+(jump<.72?5.9*jump*(.72-jump):0);
   const h=rider?1.46:p.seat?1.32:p.role==='professor'?2.04:1.8;
   a.cut.scale.set(h*.857*p.dir,h,1);
   a.cut.position.set(a.x,h*.5+(p.seat?.42:.025)+elevation+step,a.z);
   if(resting(p.seat)){
    if(!a.rug){a.rug=quilt.clone();a.group.add(a.rug)}
    a.rug.visible=true;a.rug.position.set(a.x,0,a.z);
   }else if(a.rug)a.rug.visible=false;
   a.buddy.visible=!rider&&(friends?.walking(a,p.companion)||level(p.xp)>=15);
   if(a.buddy.visible){
    const reach=airborne?1.65:.87;
    a.buddy.position.set(a.x+reach*Math.cos(yaw),a.cut.position.y+(airborne?.08:.54)+(reduced?0:.12*Math.cos(t*.003)),a.z-reach*Math.sin(yaw));
    a.buddy.rotation.set(0,yaw,reduced?0:.24*Math.sin(t*.005));
   }
   a.cut.material.depthTest=!state.quest;a.cut.renderOrder=state.quest?10:0;
   if(state.quest)a.cut.rotation.set(-pitch*.66,yaw,0,'YXZ');
   else if(airborne||aloft)a.cut.rotation.set(-flightAngle,yaw,wave&&!reduced?.15*Math.sin(t*.014):0,'YXZ');
   else a.cut.rotation.set(0,yaw,wave?Math.sin(t*.014)*.22:dance?Math.cos(t*.012)*.28:!reduced&&moving?Math.cos(a.t)*.06:0,'YXZ');
   if(airborne&&!a.wings){
    a.wings=feathers.clone();a.wings.position.z=-.06;a.cut.add(a.wings);
   }
   if(a.wings){
    a.wings.visible=airborne;
    a.wings.scale.set(1/(.857*h),1/h,1);
    for(const half of a.wings.children)half.rotation.z=reduced?0:.23*Math.sin(t*.004)*half.scale.x;
   }
   a.shade.position.set(a.x,.047,a.z);a.shade.visible=!rider&&!p.seat&&elevation<3;
   const shadeScale=Math.max(.2,1-.29*elevation);a.shade.scale.set(shadeScale*1.56,shadeScale,1);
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
   const distance=player?dist(a,aboard(state.train,railDistance,player.id)||player):Infinity;
   a.tag.classList.toggle('distant',!self&&distance>10);
   if(state.quest||rider&&self||distance>19||airborne!==aloft||aloft&&(self||tracking&&distance<2.5))a.tag.hidden=true;
   else screen(a.tag,a.x,a.cut.position.y+h*.52,a.z,self?-1:distance,self?a.cut.position.y-h*.5:null);
  }
  portals.tick(player,state,t,yaw,scene===outdoor&&!aloft&&!passenger());
  if(scene!==outdoor||aloft||passenger()||!player||dist(player,noticeBoard)>10)boardSign.hidden=true;
  else screen(boardSign,noticeBoard.x,2.44,noticeBoard.z,30);
  for(const {pos,tag} of placards)screen(tag,pos.x,2.24,pos.z);
  sites.forEach((s,i)=>{
   if(room||state.quest||aloft||passenger()||!player||dist(s,player)>31)placeTags[i].hidden=true;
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
 function reset(heading){
  if(Number.isFinite(heading))arrivalYaw=heading;
  yaw=state.quest?0:restAngle(me()?.seat);pitch=state.quest?.86:room?.16:.075;radius=state.quest?11:5.6;
  tracking=false;trainAngle=null;atPlatform=false;dirty=false;stop();
  if(flying()){pitch=.84;radius=8.4}
 }
 function lookDown(){pitch=1.29;yaw=0;radius=9;goal=null}
 function detach(){
  if(!state.escort)return;
  tracking=false;state.escort=false;
  radius=Math.min(11,radius);near(me(),true);
 }
 function climb(by){
  if(!flying()||blocked())return;
  detach();
  me().altitude=clamp(heightOf(me())+by,floorHeight,ceilingHeight);
  dirty=true;near(me());
 }
 function zoom(change){radius=clamp(radius+change,aloft?4:2.5,aloft?32:12)}
 function stop(){keys.clear();pointers.clear();goal=null;stick.reset()}
 addEventListener('blur',stop);
 addEventListener('keydown',e=>{
  if(!me()||blocked()||passenger())return;
  if(flying()&&(e.code==='KeyR'||e.code==='KeyF')&&!(e.ctrlKey||e.altKey||e.metaKey)){
   e.preventDefault();climb(e.code==='KeyR'?2:-2);return;
  }
  if(flying()&&e.code==='KeyE')return;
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
  e.preventDefault();zoom(e.deltaY*.009);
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
   zoom(.022*(dist2(a.x,a.y,b)-dist2(e.clientX,e.clientY,b)));a.d=b.d=25;
  }else{
   yaw-=dx*.006;pitch=clamp(pitch+dy*.005,aloft?-.55:-.05,aloft?1.48:1.03);
  }
  a.x=e.clientX;a.y=e.clientY;a.d+=Math.abs(dx)+Math.abs(dy);
 };
 function dist2(x,y,b){return Math.hypot(x-b.x,y-b.y)}
 canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.onpointerup=e=>{
  const a=pointers.get(e.pointerId);pointers.delete(e.pointerId);
  if(!a||a.d>7||!me()||blocked()||passenger())return;
  ray.setFromCamera({x:e.clientX/canvas.clientWidth*2-1,y:1-e.clientY/canvas.clientHeight*2},camera);
  if(flying()){
   const pt=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
   if(pt){detach();goal=airPoint(pt.x,pt.z)}
   return;
  }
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
   const hit=pt&&state.quest.board.pads.filter(p=>dist(p,pt)<1.18).sort((a,b)=>dist(a,pt)-dist(b,pt))[0];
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
  if(spot&&scene===outdoor&&dist(me(),spot)<15&&openWater(spot.x,spot.z)){
   goal=null;shoal.feed(spot.x,spot.z);return;
  }
  if(spot&&(state.quest||!me().seat)&&stepAllowed(spot.x,spot.z))goal=spot;
 };
 // One whale, one clock, one outdoor scene. The observatory only changes the lens.
 const telescope=new T.PerspectiveCamera(54,1,.08,360);
 telescope.position.set(lens.x,lens.y,lens.z);
 let lighting=sky;
 function lightFor(phase){
  if(lighting===phase)return;
  lighting=phase;land.sunset(phase);
 }
 function swim(seconds,phase=sky){
  passage??=nightPassage(outdoor,reduced);
  whale=passage.tick(seconds,phase);
 }
 // The tour borrows the outdoor scene, even when the player is seated indoors.
 // Keep its lens, sky selection and playback clock independent of the walk controls.
 const dolly=new T.PerspectiveCamera(48,1,.08,360);
 function cinematic({index,progress,seconds,dt,phase=sky}){
  if(keys.size||pointers.size||goal||stick.x||stick.y)stop();
  dolly.aspect=canvas.clientWidth/canvas.clientHeight;
  const {eye,aim,fov}=shotAt(index,progress,dolly.aspect,seconds);
  dolly.fov=fov;dolly.position.set(...eye);dolly.lookAt(...aim);dolly.updateProjectionMatrix();
  lightFor(phase);spent+=dt;land.tick(reduced?0:spent);swim(seconds,phase);
  animateCampus(dt,phase);renderLandscape(dolly);
 }
 function renderLandscape(lens){
  const hidden=[interactive];
  for(const {group} of figures.values())if(group.parent===outdoor&&group.visible)hidden.push(group);
  for(const group of hidden)group.visible=false;
  try{renderer.render(outdoor,lens)}
  finally{for(const group of hidden)group.visible=true}
 }
 const pond=new T.PerspectiveCamera(48,1,.05,100);
 function feedView(dt,where){
  if(keys.size||pointers.size||goal||stick.x||stick.y)stop();
  lightFor(sky);
  pond.aspect=canvas.clientWidth/canvas.clientHeight;
  const h=Math.min(9,Math.max(5.6,4.2/pond.aspect));
  pond.position.set(cove.x,h,cove.z+.47*h);pond.lookAt(cove.x,0,cove.z);
  pond.updateProjectionMatrix();pond.updateMatrixWorld();
  let fed=false;
  if(where){
   ray.setFromCamera(where,pond);
   const pt=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
   fed=pt&&shoal.feed(pt.x,pt.z);
  }
  spent+=dt;land.tick(reduced?0:spent);shoal.tick(dt);renderLandscape(pond);
  return fed;
 }
 function observe({az,alt,zoom,width,height,seconds,dt}){
  if(keys.size||pointers.size||goal||stick.x||stick.y)stop();
  lightFor(sky);
  telescope.aspect=width/height;
  telescope.fov=viewAngle(telescope.aspect,zoom);
  telescope.rotation.set(alt*Math.PI/180,-az*Math.PI/180,0,'YXZ');
  telescope.updateProjectionMatrix();
  spent+=dt;
  land.tick(reduced?0:spent);
  swim(seconds);
  animateCampus(dt);renderer.render(outdoor,telescope);
 }
 function skyFrame(p,dt,wait){
  const up=flying();
  if(scene===outdoor&&(!wait||!whale))swim(Date.now()*.001);
  if(aloft!==up){
   aloft=up;reset();
   if(!p||state.quest||room)lift=0;
  }
  if(up&&sky===2&&state.escort&&whale){
   if(!tracking){
    tracking=true;goal=null;pitch=-.06;trackYaw=yaw=whale.yaw;
    radius=10;
    lift=whaleHeight;
   }
   // Preserve the pilot’s manual orbit offset while the whale turns.
   yaw+=Math.atan2(Math.sin(whale.yaw-trackYaw),Math.cos(whale.yaw-trackYaw));
   trackYaw=whale.yaw;
  }else tracking=false;
  const desired=up?(tracking?whaleHeight:heightOf(p)):0;
  lift=room||state.quest||!p?0:reduced?desired:lift+(desired-lift)*(1-Math.exp(-dt*4.2));
  if(Math.abs(lift-desired)<.04)lift=desired;
 }
 function move(p,t,dt){
  if(p.seat||passenger()){goal=null;dirty=false;return}
  let right=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  let forward=-stick.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  let x=Math.cos(yaw)*right-Math.sin(yaw)*forward,z=-Math.sin(yaw)*right-Math.cos(yaw)*forward;
  let speed=(aloft?14:state.quest?8.4:5.3)*dt;
  if(x||z){goal=null;if(aloft)detach();if(state.quest)state.quest.target=null}
  else if(state.quest?.target){
   const q=state.quest,point=q.route?.[0]||q.target,d=dist(p,point);goal=null;
   if(d<.25){
    if(q.route?.length>1)q.route.shift();else q.commit(q.target.id);
    return;
   }
   x=(point.x-p.x)/d;z=(point.z-p.z)/d;right=Math.cos(yaw)*x-Math.sin(yaw)*z;speed=Math.min(speed,d);
  }else if(goal){
   const d=dist(p,goal);
   if(d<.04)goal=null;
   else{x=(goal.x-p.x)/d;z=(goal.z-p.z)/d;right=Math.cos(yaw)*x-Math.sin(yaw)*z;speed=Math.min(speed,d)}
  }
  const mag=Math.max(1,Math.hypot(x,z)),oldX=p.x,oldZ=p.z;
  const dx=x*speed/mag,dz=z*speed/mag;
  if(!aloft&&!room&&!state.quest&&(dx||dz)&&threshold(p.x+dx,p.z+dz,unlocked)&&!threshold(p.x,p.z,unlocked)){
   goal=null;
   if(t-lastGate>3600){lastGate=t;toast('This area opens with its first lesson.','해당 수업이 공개되면 열립니다.')}
   return;
  }
  if(aloft){
   Object.assign(p,tracking?whale.escort:airPoint(p.x+dx,p.z+dz));
  }else{
   if(state.quest&&stepAllowed(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
   else{
    if(stepAllowed(p.x+dx,p.z))p.x+=dx;
    if(stepAllowed(p.x,p.z+dz))p.z+=dz;
   }
  }
  if(Math.abs(right)>.1)p.dir=right>0?1:-1;
  if(p.x===oldX&&p.z===oldZ)goal=null;else dirty=true;
  if(state.quest){dirty=false;return}
  if(dirty&&t-lastMove>(tracking?200:92)){
   dirty=false;lastMove=t;send({type:'move',x:p.x,z:p.z,dir:p.dir,...(aloft?{altitude:heightOf(p)}:{})});
  }
 }
 function update(t){
  requestAnimationFrame(update);
  const player=state.quest?.actor||me(),wait=blocked()||!player;
  if(document.hidden||document.getElementById('panel').matches('[open].study,[open].observatory,[open].cinema,[open].pond')||t-prev<(wait?85:mobile?28:13))return;
  lightFor(sky);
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
  skyFrame(player,dt,wait);
  if(arrivalYaw!=null){
   yaw=arrivalYaw;arrivalYaw=undefined;
   if(!aloft)lift=0;
  }
  if(!wait)move(player,t,dt);
  if(player&&t-lastSight>160){lastSight=t;near(player)}
  if(scene===outdoor)animateCampus(dt);
  const ride=passenger()&&aboard(state.train,railDistance,player.id);
  if(ride){
   const follow=Math.atan2(-ride.tz-.64*ride.tx,ride.tx-.64*ride.tz);
   if(trainAngle===null){yaw=follow;pitch=.42;radius=6.35}
   else yaw+=Math.atan2(Math.sin(follow-trainAngle),Math.cos(follow-trainAngle));
   trainAngle=follow;
  }else trainAngle=null;
  const platform=!!player&&!ride&&!aloft&&!state.quest&&!room&&Math.abs(player.x)<8&&player.z>34.6&&player.z<39.45;
  if(platform&&!atPlatform){
   yaw=player.x>2.5?-.49:-.87;pitch=camera.aspect<.9?.69:.57;radius=camera.aspect<.9?11:9.9;
  }
  atPlatform=platform;
  const pos=state.quest?{x:0,z:0}:ride||player||{x:0,z:0};
  const angle=player?yaw:-.13,turn=Math.sin(angle),front=Math.cos(angle);
  let offset=player?radius:7.1;
  if(player&&!state.quest&&!aloft&&!ride)for(let k=.36;k<offset;k+=.19){
   if(!(room?indoorCamera:cameraRoom)(pos.x+turn*k,pos.z+front*k)){offset=Math.max(room?.28:1,k-.14);break}
  }
  if(!room&&!ride&&!state.quest&&!aloft&&player&&nearTrain(player,railDistance,cars(state.train))){
   // Keep the low walking camera out of the locomotive and carriage walls.
   pitch=Math.max(.42,pitch);
  }
  if(state.quest){
   pitch=clamp(pitch,.62,1.03);
   const range=clamp(radius/11,.8,1.12)*Math.max(14,frameQuest());
   offset=range*Math.cos(pitch);
  }
  const aim=state.quest?.65:player?1.4:2.35,height=player?offset*Math.tan(pitch):.65;
  // Tilt the view up while keeping the avatar’s feet and path on screen.
  const horizon=scene===outdoor&&sky===2?Math.min(offset*.166,resting(player?.seat)?.57:1):0;
  if(aloft){
   // Leave room for the flukes and the right-hand toolbar even on a tall phone.
   const span=2*camera.aspect*Math.tan(camera.fov*Math.PI/360);
   const fit=tracking?clamp(22/span-5.4,10,53):10;
   const side=tracking?Math.min(6.6,1.87+.205*(fit-10)):0;
   const focusY=lift+(tracking?2.9:1.24);
   const range=radius*fit/10;
   const back=range*Math.cos(pitch);
   camera.position.set(pos.x+turn*back+front*side,focusY+range*Math.sin(pitch),pos.z+front*back-turn*side);
   camera.lookAt(pos.x+front*side,focusY,pos.z-turn*side);
   flightAngle=pitch;
  }else if(ride){
   const tilt=clamp(pitch,.14,1.08),arm=clamp(radius,3.4,10)*Math.cos(tilt);
   camera.position.set(pos.x+turn*arm,2+Math.sin(tilt)*radius,pos.z+front*arm);
   camera.lookAt(pos.x+ride.tx*.85,1.8,pos.z+ride.tz*.85);
  }else{
   camera.position.set(pos.x+turn*offset,room?Math.min(5.4,aim+height):aim+height+lift,pos.z+front*offset);
   camera.lookAt(pos.x,aim+horizon+lift,pos.z);
   flightAngle=0;
  }
  camera.updateMatrixWorld();
  spent+=dt;
  const view=state.quest?field.art:room?halls.get(room.id).art:land;
  if(room?.id==='home'&&view.theme!==state.personal?.theme){
   view.theme=state.personal?.theme;view.decorate(Math.max(0,['sage','rose','sky','amber'].indexOf(view.theme)));
  }
  if(room?.id==='academy'&&view.lesson!==(state.live?.unit??-1)){
   view.lesson=state.live?.unit??-1;view.present(units[view.lesson]?.title||'');
  }
  if(scene===outdoor){wall.update(state.notes);friends?.tick(player,t)}
  if(state.quest)view.tick(reduced?0:spent,state.quest,t);else view.tick(reduced?0:spent);
  renderPeople(player,dt,t);
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',onLost);
 requestAnimationFrame(update);
 return {reset,stop,climb,lookDown,observe,cinematic,feedView,sunset:v=>{sky=v;lightFor(v);for(const hall of halls.values())hall.art.sunset(v);field?.art.sunset(v)}};
}
