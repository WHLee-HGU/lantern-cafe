(() => {
'use strict';
const $=id=>document.getElementById(id), stage=$('stage'),scene=$('scene'),ctx=scene.getContext('2d');
const el=(kind,klass='',label='')=>{const a=document.createElement(kind);a.className=klass;a.textContent=label;return a};
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const W=1672,H=941,nav=window.cafeNav,air=window.cafeAir;
const people=new Map(), chairs=new Map(), images=new Map(), keys=new Set();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const skin=a=>a.startsWith('data:image/png;')?a:'avatars/'+a+'.png';
const choose=a=>a[Math.floor(Math.random()*a.length)];
const getSeat=id=>chairs.get(id);
const occupant=s=>[...people.values()].find(p=>p.seat===s.id);
const halls=['서가홀','창가홀','다락홀'],prefixes=['','a2-','a3-','b1-','b2-','b3-'];
const venue=h=>h<3?'등불 카페':'별빛 카페';
const hallTitle=h=>venue(h)+' · '+halls[h%3];
const requestedHall=Number(new URL(location.href).searchParams.get('hall'));
const shortcutAtEntry=new URL(location.href).searchParams.get('shortcut')==='1';
let requestedUnit=new URL(location.href).searchParams.get('lesson');
let requestedTask=new URL(location.href).searchParams.get('mission');
let requestedReading=new URL(location.href).searchParams.get('reading');
let hall=Number.isInteger(requestedHall)&&requestedHall>=0&&requestedHall<6?requestedHall:0;
let mode='focus',commons,autoOpen=true,currentQuest=null;
let passport,rewards,wallet=null;
const pendingAwards=new Set();
function beginPass(){
 const key='lantern-cafe:pass:'+roomId;
 let stored;
 try{stored=localStorage.getItem(key)}catch{}
 passport=/^[0-9a-f]{32}$/.test(stored)?stored:crypto.randomUUID().replaceAll('-','');
 try{localStorage.setItem(key,passport)}catch{}
}
function claimNext(){
 if(!joined||!wallet||!pendingAwards.size)return;
 const [key]=pendingAwards;
 if(wallet.earned.includes(key)){pendingAwards.delete(key);return claimNext()}
 const [kind,unit]=key.split(':');
 send({type:'earn',kind,unit});
}
window.cafeEarn=(kind,unit)=>{
 if(!['routes','wall','merge','dp'].includes(unit))return;
 const key=kind+':'+unit;
 if(wallet?.earned.includes(key)||pendingAwards.has(key))return;
 pendingAwards.add(key);if(pendingAwards.size===1)claimNext();
};
function updateWallet(value){
 if(!value)return;
 wallet=value;rewards?.wallet(value);
 for(const key of value.earned)pendingAwards.delete(key);
 if(pendingAwards.size)setTimeout(claimNext,550);
}
setInterval(()=>{if(joined&&me?.seat)send({type:'study'})},30000);
const modeNames={focus:'방해 금지',chat:'일상 대화',question:'질문 모드'};
const islands=[{x:-42,z:16,r:6,id:'routes',name:'조수의 군도'},{x:42,z:16,r:6,id:'wall',name:'살아 있는 여백'},
 {x:-42,z:32,r:6,id:'merge',name:'두 물길의 축제'},{x:42,z:32,r:6,id:'dp',name:'기억의 천문대'}];
const hallAt=p=>p.hall??getSeat(p.seat)?.hall??0;
let scale=1,ox=0,oy=0,drag=null,viewWidth=0,viewHeight=0,follow=true;
let me=null,sock,joined=false,closing=false,serverDelta=0,tries=0,retry,returnTo=null;
const endpoint='wss://hgu-lantern-cafe.nicole-family-27da2896.workers.dev/ws';
let roomId,inviteUrl,createdRoom=false;
const stick=window.cafeStick||{x:0,y:0,reset(){}};
let tour=null,worldSession=null,wantsTour=new URL(location.href).searchParams.get('view')==='3d',switching=false;
function selectRoom(){
 const url=new URL('./',location.href);
 if(wantsTour)url.searchParams.set('view','3d');
 if(hall)url.searchParams.set('hall',hall);
 if(!location.hash){
  roomId=crypto.randomUUID().replaceAll('-','');
  createdRoom=true;
 }else{
  const match=/^#room=([A-Za-z0-9_-]{22,64})$/.exec(location.hash);
  if(!match)return false;
  roomId=match[1];
 }
 url.hash='room='+roomId;
 inviteUrl=url.href;
 if(inviteUrl!==location.href)history.replaceState(null,'',inviteUrl);
 addEventListener('hashchange',()=>location.reload());
 return true;
}
let path=[],goalSeat=null,waiting='',nextGoal=null,lastSent=0,lastMessage=0,dirty=false;
let hoverSeat=null,noticeTimer;
let profile={name:choose(['달빛','새벽','노을','별빛','구름','여름'])+choose(['여행자','항해사','책갈피','산책자'])+String(Math.floor(Math.random()*90)+10),avatar:'cat'};
try {
 const saved=JSON.parse(sessionStorage.getItem('lantern-cafe:self')||localStorage.getItem('lantern-cafe:drawing')||'null');
 if(saved && typeof saved.name==='string' && typeof saved.avatar==='string')profile={name:saved.name,avatar:saved.avatar};
}catch{}
function remember(p,permanent=false){
 profile={name:p.name,avatar:p.avatar};
 try{sessionStorage.setItem('lantern-cafe:self',JSON.stringify(profile)); if(permanent)localStorage.setItem('lantern-cafe:drawing',JSON.stringify(profile));}catch{}
 $('myPic').src=skin(p.avatar);$('myName').textContent=p.name;
}
remember(profile);
function announce(text,duration=2500){
 clearTimeout(noticeTimer); $('toast').textContent=text;$('toast').hidden=false;
 noticeTimer=setTimeout(()=>$('toast').hidden=true,duration);
}
function setTarget(s){
 if(goalSeat)goalSeat.btn.classList.remove('selected');
 goalSeat=s; if(s)s.btn.classList.add('selected');
}
function stopWalk(){path=[];setTarget(null);keys.clear();nextGoal=null;tour?.cancel()}
function send(data){
 if(sock?.readyState===WebSocket.OPEN){sock.send(JSON.stringify(data));return true}return false;
}
function unregister(id){people.get(id)?.tag.remove();people.delete(id)}
function updateHall(next){
 hall=next;
 $('venueName').textContent=venue(hall);
 $('hallName').textContent=halls[hall%3];
 $('cafe').classList.toggle('starlit',hall>=3);
 if(!tour){
  for(const s of chairs.values())s.btn.hidden=s.hall!==hall;
  for(const p of people.values())p.tag.hidden=hallAt(p)!==hall;
 }
 if(inviteUrl){
  const url=new URL(inviteUrl);
  if(hall)url.searchParams.set('hall',hall);else url.searchParams.delete('hall');
  inviteUrl=url.href;
  if(location.href!==inviteUrl)history.replaceState(null,'',inviteUrl);
 }
}
function openStudy(lesson,text){
 if(!window.cafeLessons)return;
 keys.clear();stick.reset();if(sheet.open)sheet.close();
 const s=getSeat(me?.seat);
 window.cafeLessons.open({lesson,text,seatName:s?hallTitle(s.hall)+' · '+s.name:'',
  onStand:s?()=>{window.cafeLessons.close();stand()}:undefined});
}
function player(p){
 let who=people.get(p.id);
 if(!who){
  const tag=el('div','nametag');tag.append(el('span','nm'),el('i','mind'),el('span','cup'),el('em','','공부 중'));$('labels').append(tag);
  who={...p,tag,rx:p.x,ry:p.y,phase:Math.random()*6.28,walk:0,bounce:0};
  people.set(p.id,who);
 }else{who.name=p.name;who.avatar=p.avatar}
 who.tag.firstChild.textContent=p.name;
 who.sprite=sprite(p.avatar);
 return who;
}
function setStatus(){
 const study=[...people.values()].filter(p=>p.seat).length;
 $('online').classList.toggle('on',joined);
 $('liveText').textContent=joined?'접속 '+people.size+' · 공부 중 '+study:'다시 연결 중';
 $('free').textContent='빈자리 '+(chairs.size-study)+' / '+chairs.size;
 updateHall(me?.hall??hall);
 for(const p of people.values()){
  p.tag.classList.toggle('mine',p===me);
  p.tag.classList.toggle('studying',!!p.seat);
  p.tag.dataset.mode=p.mode||'focus';
  p.tag.children[1].textContent=p.mode==='question'?'?':p.mode==='chat'?'…':'−';
  p.tag.title=modeNames[p.mode||'focus'];
  p.tag.children[2].textContent=p.drink?(window.cafeDrinkLabel?.(p.drink)||'☕'):'';
 }
 for(const s of chairs.values()){
  const guest=occupant(s);
  s.btn.dataset.busy=guest?'yes':'no';
  const title=guest?(guest===me?'일어나기':guest.name+' · 공부 중'):s.name+' 앉기';
  s.btn.lastChild.textContent=title;s.btn.setAttribute('aria-label',guest?s.name+' '+title:title);
 }
 $('focusBar').hidden=!me?.seat||!joined;
 $('stick').hidden=!!me?.seat;
 $('atlas').hidden=!!me?.seat;
 if(me?.seat){$('deskName').textContent=getSeat(me.seat).name;clock()}
 if($('sheet').open&&refreshSheet)refreshSheet();
 rewards?.rank();
}
function clock(){
 if(!me?.since)return;
 const t=Math.max(0,Math.floor((Date.now()+serverDelta-me.since)/1000));
 $('elapsed').textContent=(t>3599?Math.floor(t/3600)+':':'')+[Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':');
}
setInterval(clock,1000);
function receive(m){
 lastMessage=Date.now();
 if(m.now)serverDelta=m.now-lastMessage;
 if(m.type==='pong')return;
 if(m.type==='welcome'){
  for(const id of people.keys())unregister(id);
  for(const p of m.players)player(p);
  me=people.get(m.id);me.hall??=hall;mode=me.mode||mode;
  joined=true;tries=0;waiting='';stopWalk();remember(me);
  commons?.welcome(mode,m.revisions||[]);
  updateWallet(m.wallet);
  setStatus();resize(true);$('loading').hidden=true;
  if(tour){tour.spawn(me,returnTo?.world);pushMove(true)}
  if(requestedUnit||requestedTask||requestedReading){
   if(requestedTask)window.cafeCourse?.open('missions',requestedTask);
   else if(requestedReading)window.cafeCourse?.open('notes',requestedReading);
   else openStudy(requestedUnit);
   requestedUnit=requestedTask=requestedReading=null;
  }else if(returnTo) {
   const r=returnTo;returnTo=null;
   if(r.seat&&!occupant(getSeat(r.seat))){autoOpen=false;goSeat(getSeat(r.seat))}
   else if(!r.seat&&!tour){me.x=me.rx=r.x;me.y=me.ry=r.y;pushMove(true)}
   announce('카페에 다시 연결했어요.');
  }else if(createdRoom){
   announce('새 카페를 열었어요. 오른쪽 위 초대 버튼으로 친구를 불러 보세요.',5600);
   createdRoom=false;
  }else if(tour)announce('화면을 드래그해 둘러보세요. 위쪽 장소 이름을 누르면 걸어갑니다.',4700);
  else if(viewWidth<600)announce('빈 의자를 눌러 보세요. 화면은 좌우로 밀 수 있어요.',4400);
  return;
 }
 if(m.type==='error'){
  if(['coins','locked','reward'].includes(m.reason)){rewards?.error(m.reason);return}
  if(m.reason==='slow'){if(pendingAwards.size)setTimeout(claimNext,2500);if(rewards?.error(m.reason))return}
  if(['chat','slow','focus','conflict','board','mode','revise'].includes(m.reason)){commons?.error(m.reason);return}
  autoOpen=true;
  waiting='';nextGoal=null;setTarget(null);
  if(!joined&&m.reason==='profile'){remember({name:'손님'+Math.floor(Math.random()*999),avatar:'cat'},true);send({type:'join',...profile,mode,hall,passport});return}
  if(!joined&&m.reason==='full'){$('loading').lastChild.textContent='카페가 가득 찼어요. 잠시 후 다시 연결합니다.';sock.close();return}
  announce(({taken:'다른 친구가 먼저 앉았어요. 빈자리를 골라 주세요.',distance:'조금 더 가까이 가서 다시 시도해 주세요.',profile:'이름이나 그림을 저장하지 못했어요. 다시 시도해 주세요.'})[m.reason]||'잠시 후 다시 시도해 주세요.');
  return;
 }
 if(m.type==='wallet'){updateWallet(m);return}
 if(m.type==='rank'){
  const p=people.get(m.id);
  if(p){p.xp=m.xp;p.drink=m.drink;setStatus()}
  return;
 }
 if(m.type==='mode'){
  const p=people.get(m.id);if(!p||!modeNames[m.mode])return;
  p.mode=m.mode;if(me===p){mode=m.mode;commons?.setMode(mode)}
  setStatus();return;
 }
 if(m.type==='board'){commons?.board(m.revisions,m.id===me?.id);return}
 if(m.type==='chat'){if(mode!=='focus')commons?.message(m,m.id===me?.id);return}
 if(m.type==='player'){
  const p=player(m.player); if(p===me){remember(me,true);announce('내 캐릭터를 저장했어요.')}
  setStatus();
 }else if(m.type==='leave'){unregister(m.id);setStatus()}
 else if(m.type==='move'||m.type==='state'){
  const p=people.get(m.id); if(!p)return;
  const lastHall=hallAt(p);
  p.x=m.x;p.y=m.y;p.dir=m.dir;p.world=m.world||null;
  p.hall=m.hall??getSeat(m.seat)?.hall??lastHall;
  if(lastHall!==p.hall){
   p.rx=p.x;p.ry=p.y;
   if(!tour)p.tag.hidden=p.hall!==hall;
   if($('sheet').open&&refreshSheet)refreshSheet();
  }
  if(m.type==='state'){
   p.seat=m.seat;p.since=m.since;p.rx=p.x;p.ry=p.y;p.bounce=performance.now();p.walk=0;
   if(p===me){
    waiting='';air?.chime(p.seat?'sit':'stand');
    const resume=nextGoal;stopWalk();if(!p.seat&&resume)walk(resume);
    follow=true;
   }else if(p.seat&&p.seat===goalSeat?.id&&!waiting){
    stopWalk();announce('다른 친구가 먼저 자리를 잡았어요.');
   }
   setStatus();
   if(p===me&&p.seat){if(autoOpen&&!document.querySelector('dialog[open]'))openStudy();autoOpen=true}
  }
 }
}
function connect(){
 if(closing)return;
 clearTimeout(retry);
 const url=new URL(endpoint);url.searchParams.set('room',roomId);
 const s=new WebSocket(url); sock=s;
 let start=setTimeout(()=>s.close(),12000);
 s.onopen=()=>{lastMessage=Date.now();send({type:'join',...profile,mode,hall,passport})};
 s.onmessage=e=>{if(s!==sock)return;const m=JSON.parse(e.data);if(m.type==='welcome')clearTimeout(start);receive(m)};
 s.onclose=()=>{
  clearTimeout(start);if(s!==sock||closing)return;
  if(joined){returnTo={seat:me.seat,x:me.x,y:me.y,world:me.world};announce('연결이 끊겼어요. 다시 연결하고 있어요.',6000)}
  joined=false;stopWalk();waiting='';
  for(const id of people.keys())unregister(id);me=null;setStatus();
  if(!$('loading').hidden)$('loading').lastChild.textContent=tries<2?'카페에 다시 연결하는 중…':'연결이 지연되고 있어요. 인터넷 연결을 확인해 주세요. 자동으로 다시 시도합니다.';
  retry=setTimeout(connect,Math.min(8000,850*(2**Math.min(4,tries++))));
 };
}
setInterval(()=>{if(sock?.readyState===WebSocket.OPEN){
 if(Date.now()-lastMessage>46000)sock.close();else send({type:'ping'})
}},14000);
addEventListener('pagehide',()=>{closing=true;clearTimeout(retry);sock?.close()});
addEventListener('pageshow',e=>{if(e.persisted){closing=false;connect()}});
function pushMove(force=false){
 if(!joined||me.seat)return;
 const now=performance.now();if(!force&&now-lastSent<105){dirty=true;return}
 lastSent=now;dirty=false;send({type:'move',x:Math.round(me.x*10)/10,y:Math.round(me.y*10)/10,dir:me.dir,world:tour?me.world:undefined,hall:me.hall});
}
function stand(resume=null){
 if(!joined||waiting||!me.seat)return;
 nextGoal=resume;waiting='stand';const s=getSeat(me.seat);
 send({type:'stand',x:s.ax,y:s.ay,dir:s.ax>s.x?1:-1,world:tour?.approach(s.id),hall:s.hall});
}
function walk(goal){
 if(!joined||waiting)return;
 if(me.seat){stand(goal);return}
 follow=true;keys.clear();$('coach').classList.add('hide');
 const s=goal.seat;setTarget(s||null);
 if(tour){if(!tour.route(me,goal)){setTarget(null);announce('조금 더 가까운 바닥을 눌러 주세요.')}return}
 const next=s?.hall??goal.hall;
 if(next!==undefined&&next!==hall){
  me.hall=next;me.x=me.rx=575;me.y=me.ry=650;updateHall(next);pushMove(true);resize(true);
  announce(hallTitle(next)+'에 도착했어요.');
 }
 if(goal.hall!==undefined&&!s){path=[];return}
 path=nav.path(me.x,me.y,s?s.ax:goal.x,s?s.ay:goal.y);
 if(!path.length&&s)arrive();
}
function arrive(){
 if(!goalSeat||waiting)return;
 if(occupant(goalSeat)){announce('이미 누군가 앉아 있어요.');setTarget(null);return}
 if(tour){me.x=goalSeat.ax;me.y=goalSeat.ay}
 pushMove(true);waiting='sit';send({type:'sit',seat:goalSeat.id});
}
function goSeat(s){
 if(!joined||waiting)return;
 const p=occupant(s);
 if(p){if(p===me)stand();else announce(p.name+' 님이 공부하고 있어요.');return}
 walk({seat:s});
}
function move(dt){
 if(!me||!joined||waiting||me.seat)return;
 let dx=0,dy=0;
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 const ix=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x;
 const iy=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')+stick.y;
 const magnitude=Math.max(1,Math.hypot(ix,iy));
 const manual=!!(ix||iy);
 if(manual){
  if(path.length||goalSeat){path=[];setTarget(null)}
  follow=true;$('coach').classList.add('hide');
 }
 if(tour){
  const moved=tour.advance(me,dt,ix/magnitude,iy/magnitude);
  const next=tour.floor(me.world);
  if(next!==hall){me.hall=next;updateHall(next)}
  const quest=islands.find(s=>Math.hypot(s.x-me.world.x,s.z-me.world.z)<5.9);
  if(quest!==currentQuest){
   currentQuest=quest;
   $('atlasLabel').textContent=quest?quest.name+' 실습':'학습 지도';
   if(quest)announce(quest.name+'에 도착했어요. 아래 실습 버튼을 눌러 보세요.',3600);
  }
  if(goalSeat&&moved.arrived){arrive();return}
  if(moved.walking||dirty||moved.arrived)pushMove();
  return;
 }
 const step=dt*318*(.68+.00064*me.y);
 if(manual){
  dx=ix*step/magnitude;dy=iy*step*.84/magnitude;
  if(!nav.canWalk(me.x+dx,me.y+dy)){
   if(nav.canWalk(me.x+dx,me.y))dy=0;
   else if(nav.canWalk(me.x,me.y+dy))dx=0;
   else dx=dy=0;
  }
 }else if(path.length){
  const to=path[0];dx=to.x-me.x;dy=to.y-me.y;
  const dist=Math.hypot(dx,dy);
  if(dist<=step)path.shift();else{dx*=step/dist;dy*=step/dist}
 }
 if(Math.abs(dx)>.15)me.dir=dx>0?1:-1;
 me.x+=dx;me.y+=dy;me.rx=me.x;me.ry=me.y;
 me.walk=Math.hypot(dx,dy)>.01?1:0;
 if(!path.length&&goalSeat){me.walk=0;arrive();return}
 if(me.walk||dirty)pushMove();
}
const walkKeys=new Set(['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowLeft','ArrowRight','ArrowDown']);
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||!joined||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 if(walkKeys.has(e.code)){
  e.preventDefault();if(me.seat){if(!e.repeat)stand();return}
  if(!waiting){path=[];setTarget(null);keys.add(e.code);follow=true;$('coach').classList.add('hide')}
 }else if(e.code==='KeyE' || (e.code==='Space'&&e.target===document.body)){
  e.preventDefault();if(e.repeat)return;
  if(me.seat){stand();return}
  const dist=s=>tour?tour.distance(me,s.id):Math.hypot(s.ax-me.x,s.ay-me.y)+(s.hall===hall?0:Math.floor(s.hall/3)===Math.floor(hall/3)?2000:4000);
  const nearest=[...chairs.values()].filter(s=>!occupant(s)).sort((a,b)=>dist(a)-dist(b))[0];
  if(nearest)goSeat(nearest);else announce('지금은 빈자리가 없어요.');
 }else if(e.key==='Escape')stopWalk();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
function setCamera(x){
 ox=scale*W<=viewWidth?(viewWidth-scale*W)/2:clamp(x,viewWidth-scale*W,0);
 stage.style.left=ox+'px';stage.style.top=oy+'px';
}
function resize(center=false){
 viewWidth=$('cafe').clientWidth;viewHeight=$('cafe').clientHeight;
 if(tour){
  stage.style.width=viewWidth+'px';stage.style.height=viewHeight+'px';
  stage.style.left=stage.style.top='0px';tour.resize(viewWidth,viewHeight);return;
 }
 const portrait=viewHeight>viewWidth;
 scale=portrait?Math.min(viewHeight*.83/H,viewWidth/592):Math.min(viewWidth/W,viewHeight/H);
 oy=(viewHeight-H*scale)/2;
 stage.style.width=W*scale+'px';stage.style.height=H*scale+'px';
 setCamera(viewWidth/2-(me?.rx||600)*scale);
 for(const s of chairs.values()){
  s.btn.style.width=Math.max(32,93*scale*s.scale)+'px';
  s.btn.style.height=Math.max(34,97*scale*s.scale)+'px';
 }
 if(center)follow=true;
}
addEventListener('resize',()=>resize());
scene.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary)return;
 drag={x:e.clientX,y:e.clientY,ox,pan:false};scene.setPointerCapture(e.pointerId);
});
scene.addEventListener('pointermove',e=>{
 if(!drag||!e.isPrimary||scale*W<=viewWidth+1)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>7||drag.pan){follow=false;drag.pan=true;setCamera(drag.ox+dx)}
});
scene.addEventListener('pointerup',e=>{
 if(!drag||!e.isPrimary)return;
 const d=drag;drag=null;if(d.pan)return;
 const x=(e.clientX-ox)/scale,y=(e.clientY-oy)/scale;
 if(me?.seat&&Math.hypot(me.x-x,me.y-65-y)<85){stand();return}
 const chair=[...chairs.values()].find(s=>s.hall===hall&&!occupant(s)&&Math.abs(x-s.x)<48*s.scale&&y>s.y-94*s.scale&&y<s.y+26*s.scale);
 if(chair)goSeat(chair);else walk({x,y});
});
scene.onpointercancel=()=>drag=null;
function mountSeats(room){
 nav.init(room);
 for(const [h,prefix] of prefixes.entries())for(const seat of room.seats){
  const s={...seat,id:prefix+seat.id,hall:h};
  const b=el('button','chair');b.type='button';s.btn=b;chairs.set(s.id,s);
  b.style.left=100*s.x/W+'%';b.style.top=100*s.y/H+'%';
  const pin=el('span','pin','✦');pin.style.animationDelay=(-Math.random()*3)+'s';
  b.append(pin,el('span','tip',s.name+' 앉기'));
  b.onclick=()=>{b.blur();goSeat(s)};
  b.onpointerenter=()=>hoverSeat=s;b.onpointerleave=()=>hoverSeat=null;
  $('seatTargets').append(b);
 }
 resize(true);
}

// Render the paper sprites at game resolution. Respect each student's silhouette.
function sprite(avatar){
 if(images.has(avatar))return images.get(avatar);
 const img=new Image(), out={pic:null,ratio:1};
 if(!avatar.startsWith('data:'))images.set(avatar,out);
 img.onload=()=>{
  const a=document.createElement('canvas');a.width=a.height=384;
  const g=a.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';
  const factor=384/Math.max(img.naturalWidth,img.naturalHeight);
  g.drawImage(img,0,0,img.naturalWidth*factor,img.naturalHeight*factor);
  const pixels=g.getImageData(0,0,384,384).data;
  let l=384,r=0,t=384,b=0;
  for(let j=0;j<384;j++)for(let i=0;i<384;i++){
   if(pixels[(j*384+i)*4+3]>115){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(j,b)}
  }
  if(r<=l||b<=t){out.pic=a;out.box=[0,0,384,384];return}
  out.box=[l,t,r-l+1,b-t+1];out.ratio=out.box[2]/out.box[3];out.pic=a;
 };
 img.src=skin(avatar);return out;
}
const props={
 a:new Path2D('M463 330Q464 299 560 290Q674 283 706 321L706 351Q659 390 495 373Z'),
 b:new Path2D('M1343 426C1332 374 1571 370 1589 424L1590 449Q1500 491 1343 444Z'),
 c:new Path2D('M848 710C851 631 1213 626 1237 715L1236 758C1158 816 880 816 849 742Z'),
 lamp:new Path2D('M1019 678L1020 636Q963 629 1000 589L1018 576L1017 563L983 547L1015 544L1034 490L1026 483Q1037 467 1047 493L1066 531L1083 529L1044 565L1031 563L1031 580Q1084 609 1051 630L1030 635L1031 679Z')
};
function front(mask){
 ctx.save();ctx.clip(mask);ctx.drawImage($('room'),0,0,W,H);ctx.restore();
}
function paintPlayer(p,now,dt){
 const sit=p.seat&&getSeat(p.seat);
 if(p!==me&&!sit){
  const dx=p.x-p.rx,dy=p.y-p.ry,d=Math.hypot(dx,dy);
  const n=Math.min(1,dt*11);
  p.walk=d>1.2?1:0;
  p.rx+=dx*n;p.ry+=dy*n;
 }
 const x=p.rx,y=p.ry,amount=reduced.matches?0:1;
 const stride=amount*(p.walk&&!sit?1:0);
 p.phase+=dt*(stride?14:2.6);
 const hop=sit||now-p.bounce<270?Math.max(0,1-(now-p.bounce)/270):0;
 const sc=sit?sit.scale:(.61+.0009*y);
 const ratio=p.sprite.ratio;
 const h=(sit?139:158)*sc*Math.min(1,1.13/ratio)*(p.avatar==='bunny'?1.07:1);
 const w=h*ratio;
 const cx=x-(p.avatar==='cat'?w*.138*p.dir:0);
 const jump=amount*(hop*11+stride*10*Math.abs(Math.sin(p.phase)));
 const breath=amount*Math.sin(p.phase)*1.5;
 const by=y+(sit?3:1)-jump;
 ctx.save();ctx.translate(x,y);
 ctx.scale(sc*(sit?.84:1),sc);
 const glow=ctx.createRadialGradient(0,0,1,0,0,61);
 glow.addColorStop(0,'#26122597');glow.addColorStop(1,'#29102900');
 ctx.scale(1,.26);ctx.fillStyle=glow;ctx.fillRect(-62,-62,124,124);ctx.restore();
 if(p.sprite.pic){
  ctx.save();ctx.translate(cx,by);
  ctx.scale(p.dir,1);ctx.rotate(stride*.07*Math.sin(p.phase)+(sit?.035:.0));
  const tuck=sit?.135:0;
  if(sit){ctx.beginPath();ctx.rect(-w,-h*1.4,w*2,h*1.4);ctx.clip()}
  ctx.drawImage(p.sprite.pic,...p.sprite.box,-w*.5,-h+h*tuck+breath,w,h-breath);
  ctx.restore();
  const key=sit&&sit.id.split('-').at(-1);
  if(sit&&['a1','a3','b1','c1','c3'].includes(key))front(props[key[0]]);
 }
 const above=y-h*(sit?.865:1);
 return {p,tx:x*scale,ty:(above-13)*scale};
}
function tags(points){
 // Stack only labels which would otherwise overlap, without hiding other students.
 const placed=[];
 points.sort((a,b)=>b.ty-a.ty);
 for(const {p,tx,ty} of points){
  const tag=p.tag;
  const w=tag.offsetWidth,h=tag.offsetHeight;
  const x=clamp(tx-w/2,4,W*scale-w-4);
  let y=clamp(ty-h,4,H*scale-h-4);
  for(let k=0;k<6;k++){
   const hit=placed.find(r=>r.x<x+w+3&&r.x+r.w+3>x&&r.y<y+h+2&&r.y+r.h+2>y);
   if(!hit||hit.y<h+2)break;
   y=hit.y-h-2;
  }
  placed.push({x,y,w,h});
  tag.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
 }
}
function drawRoute(now){
 if(!path.length||!me)return;
 ctx.save();
 ctx.strokeStyle='#ffe3a3c4';ctx.fillStyle='#ffe6a9';ctx.lineWidth=3;ctx.lineCap='round';
 ctx.setLineDash([1,14]);ctx.lineDashOffset=reduced.matches?0:-now*.03;
 ctx.beginPath();ctx.moveTo(me.x,me.y);for(const p of path)ctx.lineTo(p.x,p.y);ctx.stroke();
 ctx.setLineDash([]);const goal=path.at(-1);
 const r=17+(reduced.matches?0:Math.sin(now/180)*3);
 ctx.beginPath();ctx.ellipse(goal.x,goal.y,r,r*.46,0,0,Math.PI*2);ctx.stroke();
 ctx.restore();
}
let then=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 if(now-then<15)return;
 const dt=Math.min(.075,(now-then)/1000);then=now;
 move(dt);
 if(tour){tour.draw(now,dt,people,me);return}
 if(follow&&me&&scale*W>viewWidth+.1&&!drag){
  const x=me.x*scale+ox,edge=.23*viewWidth;
  if(x<edge||x>viewWidth-edge)setCamera(ox+clamp(x,edge,viewWidth-edge)-x);
 }
 ctx.clearRect(0,0,W,H);
 air?.paint(ctx,now/1000,reduced.matches);
 drawRoute(now);
 const spots=[];
 const all=[...people.values()].filter(p=>hallAt(p)===hall).sort((a,b)=>a.ry-b.ry);
 let behind=false;
 for(const p of all){
  if(p.ry>685&&behind){front(props.lamp);behind=false}
  spots.push(paintPlayer(p,now,dt));
  if(p.ry<=685&&Math.abs(p.rx-1024)<164&&p.ry>470)behind=true;
 }
 if(behind)front(props.lamp);
 tags(spots);
}
let refreshSheet=null;
const sheet=$('sheet'),body=$('sheetBody');
function panel(title,render,live=false){
 keys.clear();stick.reset();$('sheetTitle').textContent=title;
 refreshSheet=live?render:null;body.replaceChildren();render();
 if(!sheet.open)sheet.showModal();
}
sheet.onclose=()=>refreshSheet=null;
$('closeSheet').onclick=()=>sheet.close();
sheet.addEventListener('click',e=>{if(e.target===sheet){
 const r=sheet.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
}});
$('profile').onclick=()=>{
 if(!joined)return announce('카페에 연결한 뒤에 그릴 수 있어요.');
 keys.clear();stick.reset();
 window.paperEditor.open({...profile,first:false,onSave:next=>{
  if(joined)send({type:'profile',...next});else{remember(next,true);announce('다시 연결하면 새 모습으로 입장합니다.')}
 }});
};
$('stand').onclick=()=>stand();
window.cafeStudy={open:openStudy,travel:id=>{
 const site=islands.find(s=>s.id===id);if(!site)return;
 if(tour)walk(site);else openStudy(id);
},canTravel:()=>Boolean(tour&&joined),pause:()=>{stopWalk();stick.reset();if(sheet.open)sheet.close()}};
$('homeDesk').onclick=()=>window.cafeCourse.open('room');
$('atlas').onclick=()=>openStudy(currentQuest?.id);
$('resumeStudy').onclick=()=>openStudy();
commons=window.initCommons?.({send,openStudy,announce,modeNames,
 pause:()=>{keys.clear();stick.reset();if(sheet.open)sheet.close()},
 online:()=>joined});
rewards=window.initRewards?.({send,people,getMe:()=>me,pause:window.cafeStudy.pause,announce});
$('crowd').onclick=()=>panel('함께 있는 친구들',()=>{
 body.replaceChildren();
 const census=[...people.values()];
 const count=h=>census.filter(p=>Math.floor(hallAt(p)/3)===h).length;
 body.append(el('p','census','전체 '+census.length+'명 · 등불 카페 쪽 '+count(0)+'명 · 별빛 카페 쪽 '+count(1)+'명'));
 for(const p of [...people.values()].sort((a,b)=>Number(b===me)-Number(a===me))){
  const row=el('div','guest'),img=el('img');img.src=skin(p.avatar);img.alt='';
  const here=hallAt(p),w=p.world;
  const away=w&&islands.find(s=>Math.hypot(s.x-w.x,s.z-w.z)<6.5);
  const place=away?.name||(w&&w.z<8&&Math.abs(w.x)>10?(w.x<-24?'달빛 정원':w.x>24?'별 관측소':'별빛 다리'):hallTitle(here));
  const status=el('span','',p.seat?hallTitle(here)+' · 공부 중':place);
  status.append(el('small','',modeNames[p.mode||'focus']));
  row.append(img,el('b','',p.name+(p===me?' (나)':'')),status);
  body.append(row);
 }
 if(!joined)body.append(el('p','','카페에 다시 연결하고 있어요.'));
},true);
$('halls').onclick=$('seats').onclick=()=>{
 let selected=hall;
 function render(){
 const n=body.scrollTop;
 const cafes=el('div','seg cafes'),areas=el('div','seg areas'),list=el('div','places');
 const all=[...chairs.values()];
 const freeAt=(start,end)=>all.filter(s=>s.hall>=start&&s.hall<end&&!occupant(s)).length;
 for(const h of [0,3]){
  const b=el('button','',venue(h));
  b.append(el('small','','빈자리 '+freeAt(h,h+3)+' / 30'));
  b.setAttribute('aria-pressed',String(Math.floor(selected/3)===h/3));
  b.onclick=()=>{selected=[h,h+1,h+2].find(a=>freeAt(a,a+1))??h;render()};
  cafes.append(b);
 }
 for(let i=0;i<3;i++){
  const h=Math.floor(selected/3)*3+i,b=el('button','',halls[i]+' '+freeAt(h,h+1));
  b.setAttribute('aria-pressed',String(selected===h));
  b.onclick=()=>{selected=h;render()};areas.append(b);
 }
 const go=el('button','visit',hallTitle(selected)+'로 이동');
 go.onclick=()=>{sheet.close();walk({hall:selected})};
 body.replaceChildren(cafes,areas,go,list);
 for(const s of all.filter(s=>s.hall===selected)){
  const p=occupant(s),item=el('button','place');
  item.disabled=!joined||!!(p&&p!==me);
  item.append(el('b','',s.name),el('span','',p?(p===me?'내 자리 · 일어나기':p.name+' · 공부 중'):'빈자리'));
  item.onclick=()=>{sheet.close();goSeat(s)};
  list.append(item);
 }
 const free=freeAt(0,6);
 body.append(el('small','',free?'의자를 고르면 도착한 뒤 공부할 내용을 볼 수 있어요.':'모든 자리가 찼어요. 산책하거나 학습 지도를 열어 공부할 수 있어요.'));
 if(tour){
  const routes=el('div','islandLinks');
  for(const s of islands){
   const b=el('button','visit',s.name+' ↗');b.onclick=()=>{sheet.close();walk(s)};routes.append(b);
  }
  body.append(el('h3','','학습 섬으로 걷기'),routes);
 }
 body.scrollTop=n;
 }
 panel('카페와 빈자리',render,true);
};
$('shortcut').onclick=()=>{
 window.cafeStudy.pause();
 window.cafeShortcut?.open(inviteUrl,hallTitle(hall));
};
$('invite').onclick=()=>panel('친구 초대',()=>{
 body.append(el('p','','아래 주소를 복사해 친구에게 보내세요. 같은 링크를 열면 어디서든 이 카페에 모일 수 있어요.'));
 const field=el('input');field.type='text';field.readOnly=true;field.value=inviteUrl;field.setAttribute('aria-label','카페 초대 주소');field.onclick=()=>field.select();
 const copy=el('button','major','복사'),row=el('div','copyRow');row.append(field,copy);
 copy.onclick=async()=>{
  field.focus();field.select();let ok=false;
  try{await navigator.clipboard.writeText(field.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}
  copy.textContent=ok?'복사 완료':'직접 복사';setTimeout(()=>copy.textContent='복사',1900);
 };
 const shortcut=el('button','major','바로가기 만들기 · QR');shortcut.onclick=$('shortcut').onclick;
 body.append(row,el('p','','다음에도 같은 방에서 만나려면 이 링크를 저장해 두세요.'),shortcut,el('small','','링크를 아는 누구나 들어와 별명과 그림, 공부 상태를 볼 수 있어요. 초대할 친구에게만 공유하고 실명은 쓰지 마세요.'));
});
$('sound').onclick=async()=>{
 try{
  const on=await air.toggleRain();
  $('sound').setAttribute('aria-pressed',String(on));
  $('sound').title=on?'빗소리 끄기':'빗소리 켜기';
  $('sound').setAttribute('aria-label',$('sound').title);
  $('soundMark').setAttribute('d',on?'M15 8Q20 12 15 16M18 5Q25 12 18 19':'m16 10 5 5m0-5-5 5');
 }catch{announce('이 브라우저에서는 빗소리를 재생할 수 없어요.')}
};
$('wide').hidden=!document.fullscreenEnabled;
$('wide').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{announce('전체 화면을 열 수 없어요.')}};
$('help').onclick=()=>panel('등불 카페 이용 방법',()=>{
 for(const [title,desc] of [
 ['두 분반의 카페','등불 카페와 별빛 카페는 각각 30석입니다. 홀 이름이나 빈자리 버튼을 눌러 카페와 홀을 선택하세요. 접속 인원은 두 카페와 섬을 합친 수예요.'],
 ['오늘의 공부','의자에 앉으면 네 가지 실습이 열립니다. 학습 지도는 서서도 열 수 있어요. 공동 노트에서는 질문이나 반례를 그림과 함께 남길 수 있어요.'],
 ['내 공간과 과제','집 모양 버튼을 누르면 개인 노트와 과제를 볼 수 있어요. 과제는 이 브라우저에 저장되니 제출할 때는 답안을 내려받으세요.'],
 ['AI에게 물어보기','자료에서 막힌 문장을 선택하거나 실습과 과제에서 AI에게 물어보기를 누르세요. 원하는 도움을 고른 뒤 마크다운을 복사해 개인 AI에 붙여넣으세요.'],
 ['공부 음악','오른쪽 위 음표를 눌러 곡을 선택하세요. 내 기기에서만 들려요. 빗소리도 함께 켜거나 따로 끌 수 있어요.'],
 ['레벨과 음료','왼쪽 레벨 버튼을 눌러 경험치와 코인, 현재 접속자 순위를 확인하세요. 학습을 통해 새 음료를 열고 주문할 수 있습니다.'],
 ['대화 상태','방해 금지(−)에는 대화가 오지 않아요. 질문 모드(?)나 일상 대화(…)를 고르면 두 카페의 대화에 참여합니다.'],
 ['함께 공부하기','오른쪽 위 초대 버튼으로 링크를 복사해 친구와 나눠요. 기본 주소를 열면 매번 새 방이 생겨요.'],
 ['바로가기','바로가기 버튼에서 휴대폰 홈 화면 또는 컴퓨터 바탕화면에 이 방을 저장하는 방법을 확인하세요. QR을 스캔하면 다른 기기로 같은 방에 입장할 수 있어요.'],
 ['나만의 캐릭터','왼쪽 아래의 캐릭터 그리기에서 별명을 바꾸거나 빈 종이에 그림을 그려 보세요. 저장한 그림은 이 브라우저에 남아요.'],
 ['산책하기','바닥을 누르거나 방향키, WASD, 터치 조이스틱으로 걸어요.'],
 ['3D 월드 투어','화면을 드래그해 시점을 돌리고 휠 또는 두 손가락으로 거리를 조절하세요. 나침반을 누르면 처음 시점으로 돌아와요. 위쪽 장소 이름을 누르면 다리를 건너 걸어가요.'],
 ['공부하기','반짝이는 의자나 빈자리 목록을 누르세요. E 키를 누르면 가까운 빈자리로 갑니다. 공부 시간은 내 화면에만 보여요.'],
 ['자리 비우기','일어나기 버튼이나 E 키를 누르세요. 다른 곳을 눌러 바로 이동할 수도 있어요. 창을 닫으면 자리도 비워져요.']
 ])body.append(el('b','',title),el('p','',desc));
});
async function changeView(on){
 if(switching)return;
 switching=true;stopWalk();stick.reset();
 let failed=false;
 try{
  if(on&&!worldSession){
   $('changeView').lastChild.textContent='섬을 여는 중…';
   const [module,art]=await Promise.all([import('./world.js?v=paper1'),import('./isles.js?v=paper1')]);
   worldSession=module.createWorld({canvas:$('world'),chairs,walk,announce,nav,reduced,
    extraIslands:islands,buildIsles:scene=>art.buildIsles(scene,islands),
    fallback:()=>changeView(false)});
  }
 }catch(error){console.error(error);failed=true;on=false}
 tour=on?worldSession:null;
 $('cafe').classList.toggle('touring',on);
 for(const id of ['world','trail','look'])$(id).hidden=!on;
 const label=on?'2D 카페로':'3D 월드 투어';
 $('changeView').lastChild.textContent=label;
 $('changeView').setAttribute('aria-label',label);$('changeView').setAttribute('aria-pressed',String(on));
 $('coach').textContent=on?'방향키로 이동 · 드래그로 회전 · 휠로 확대':'바닥을 눌러 이동 · 빈 의자를 눌러 공부하기';
 $('coach').classList.toggle('hide',!!me?.seat);
 const url=new URL('./',location.href);
 if(on)url.searchParams.set('view','3d');
 if(hall)url.searchParams.set('hall',hall);
 url.hash='room='+roomId;
 inviteUrl=url.href;history.replaceState(null,'',inviteUrl);
 resize(true);
 if(on){
  if(me)tour.spawn(me);
 }else{
  for(const s of chairs.values()){s.btn.hidden=false;s.btn.style.left=100*s.x/W+'%';s.btn.style.top=100*s.y/H+'%'}
  for(const p of people.values()){p.tag.hidden=false;p.tag.style.top='';p.tag.style.left='';p.rx=p.x;p.ry=p.y}
  if(me)me.world=null;
  currentQuest=null;$('atlasLabel').textContent='학습 지도';updateHall(hall);
 }
 if(me&&!me.seat)pushMove(true);
 if(failed)announce('이 기기에서는 3D를 열지 못했어요. 2D 카페에서 계속할 수 있어요.',6000);
 else if(on&&joined)announce('위쪽 장소 이름을 누르거나 양쪽 다리를 따라 걸어 보세요.',4200);
 switching=false;
}
$('changeView').onclick=()=>{if(joined&&!waiting)changeView(!tour)};
async function boot(){
 if(location.protocol==='file:')throw Error('브라우저에서 등불 카페 초대 링크를 열어 주세요.');
 if(!selectRoom()){
  $('loading').lastChild.textContent='초대 주소가 잘렸어요. 친구에게 전체 링크를 다시 받아 주세요.';
  return;
 }
 beginPass();
 const [room]=await Promise.all([fetch('room.json').then(r=>r.json()),$('room').decode()]);
 mountSeats(room);sprite(profile.avatar);
 if(wantsTour)await changeView(true);
 connect();requestAnimationFrame(frame);
 if(shortcutAtEntry&&!requestedTask&&!requestedReading&&!requestedUnit)$('shortcut').onclick();
 setTimeout(()=>{
  if(!joined&&!$('loading').hidden){
   $('loading').hidden=true;setStatus();
   announce('실시간 연결을 기다리는 동안 학습 지도와 내 공간을 사용할 수 있어요.',6500);
   if(requestedTask)window.cafeCourse?.open('missions',requestedTask);
   else if(requestedReading)window.cafeCourse?.open('notes',requestedReading);
   else if(requestedUnit)openStudy(requestedUnit);
   requestedTask=requestedUnit=requestedReading=null;
  }
 },8500);
}
boot().catch(err=>{$('loading').lastChild.textContent=location.protocol==='file:'?err.message:'카페를 불러오지 못했어요. 창을 새로고침해 주세요.';console.error(err)});
})();
