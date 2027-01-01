import {sites,seats,paths,walkable} from './land-map.js';
import {roles,titles,portrait} from './art.js';
import {available} from './districts.js';
import {classrooms} from './classroom.js?v=2';
import {studio,level} from './studio.js';
import {commons} from './commons.js';
import {$,node,btn,body,panel,tools,openPage,page,toast,close,row,desc,pic,tool} from './ui.js';

const endpoint='wss://hgu-lantern-cafe.nicole-family-27da2896.workers.dev/academy';
const state={people:new Map(),notes:[],chat:[],live:null,open:[],personal:null};
const form=$('access'),tabs=$('joinTabs').children;
const tokenKey='highbell:session';
let token,socket,uid,world,waiting=false,tries=0,reconnect,timeout,lastPing,evening=false,lastPlace,flat=false,online=false;
const me=()=>state.people.get(uid);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Share an arrival point while keeping simultaneous arrivals legible.
function arrival(origin){
 const others=[...state.people.values()].filter(p=>p.id!==uid&&dist(p,origin)<10);
 if(!others.some(p=>dist(p,origin)<1.2))return origin;
 for(let i=1;i<=64;i++){
  const theta=2.4*i;
  const target={x:origin.x+1.12*Math.sqrt(i)*Math.sin(theta),z:origin.z+1.12*Math.sqrt(i)*Math.cos(theta)};
  if(walkable(target.x,target.z)&&others.every(p=>dist(p,target)>1.15)&&
     (!origin.id||dist(target,origin)<5.6))return target;
 }
 return origin;
}
const at=id=>sites.find(p=>p.id===id);
const chairOf=p=>seats.find(s=>s.id===p?.seat);
const busy=s=>[...state.people.values()].find(p=>p.seat===s.id);
function here(){
 const p=me();if(!p)return null;
 if(p.seat)return at(chairOf(p)?.site);
 return sites.find(s=>dist(p,s)<5.85||(['cafe','stars','library'].includes(s.id)&&Math.abs(p.x-s.x)<9&&p.z<=s.z&&p.z>s.z-10)||s.id==='lake'&&((p.x-39)/15.4)**2+((p.z+21)/11.2)**2<1)||null;
}
function send(data){
 if(socket?.readyState!==1||!online){toast('Reconnecting · Please retry.','다시 연결한 뒤 시도해 주세요.');return false}
 socket.send(JSON.stringify(data));return true;
}
const shared={state,me,send,travel,here,logout};
const study=classrooms(shared),social=commons(shared),desk=studio(shared);
const unlocked=id=>available(id,study);
const messages={
 'offline':'Unable to reach the classroom. Please try again. · 연결을 확인하세요.',
 'credentials':'Check your school ID and password. · 학번과 비밀번호를 확인하세요.',
 'registered':'This ID has enrolled. Sign in instead. · 이미 등록된 번호입니다.',
 'takenRole':'This staff code is in use. · 사용 중인 교직원 코드입니다.',
 'code':'Check the class code and its case. · 수업 코드를 확인하세요.',
 'invalid':'Check every field. Keep IDs and @ out of nicknames. · 입력 내용을 확인하세요.',
 'expired':'Please sign in again. · 다시 로그인해 주세요.',
 'replaced':'Signed in on another device. · 다른 기기에서 로그인했습니다.',
 'slow':'Please wait before trying again. · 잠시 후 다시 시도하세요.',
 'full':'This classroom is full. · 수업 공간이 가득 찼습니다.',
 'profile':'Choose a different picture or nickname. · 그림과 닉네임을 확인하세요.',
 'closed':'This unit has not been released. · 아직 열리지 않은 단원입니다.',
 'focus':'Leave focus mode to chat. · 방해 금지 모드를 해제하세요.',
 'taken':'Someone is sitting there. · 다른 사람이 앉아 있습니다.',
 'coins':'You need more coins. · 코인이 모자랍니다.',
 'locked':'This reward is still locked. · 레벨이 더 필요합니다.',
 'attempt':'Complete the mission first. · 미션을 먼저 완료하세요.',
 'forbidden':'Professor access only. · 교수자만 사용할 수 있습니다.'
};
function saveSession(value){
 token=value;
 try{if(value)sessionStorage.setItem(tokenKey,value);else sessionStorage.removeItem(tokenKey)}catch{}
}
function gate(enroll){
 $('newFields').hidden=$('privacy').hidden=!enroll;
 for(const input of $('newFields').querySelectorAll('input'))input.disabled=!(input.required=enroll);
 $('loginBox').classList.toggle('enroll',enroll);
 form.elements.password.autocomplete=enroll?'new-password':'current-password';
 [...tabs].forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===enroll)));
 $('enter').textContent=enroll?'Create account':'Enter campus';
 $('enter').dataset.ko=enroll?'계정 만들기':'학교에 들어가기';
 $('reason').textContent='';
}
function lock(v){
 waiting=v;$('enter').disabled=v;for(const b of tabs)b.disabled=v;
}
function abandon(reason){
 clearTimeout(timeout);clearTimeout(reconnect);saveSession(null);
 const old=socket;socket=null;old?.close();lock(false);online=false;
 uid=null;state.people.clear();state.chat=[];state.notes=[];state.personal=null;state.live=null;social.reset();
 world?.reset();close();lastPlace=null;
 $('hud').hidden=true;$('gate').hidden=false;
 form.reset();gate(false);
 $('reason').textContent=messages[reason]||'';
}
function logout(){
 if(online)send({type:'logout'});
 abandon('logout');
}
function connect(auth){
 clearTimeout(reconnect);lock(true);online=false;
 const old=socket,ws=socket=new WebSocket(endpoint);old?.close();
 timeout=setTimeout(()=>{if(ws===socket&&!online)ws.close()},18000);
 ws.onopen=()=>{if(ws!==socket)return;ws.send(JSON.stringify(auth));auth=null};
 ws.onmessage=e=>{if(socket===ws){lastPing=Date.now();receive(JSON.parse(e.data))}};
 ws.onclose=()=>{
  if(socket!==ws)return;
  online=false;clearTimeout(timeout);
  if(token&&++tries<6){
   $('count').textContent='Reconnecting…';$('reason').textContent='Reconnecting…';
   reconnect=setTimeout(()=>connect({type:'resume',token}),Math.min(700*2**tries,7500));
  }else abandon('offline');
 };
}
setInterval(()=>{
 if(!online)return;
 if(Date.now()-lastPing>95000)socket.close();
 else send({type:'ping'});
},29000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&online)send({type:'ping'})});
function receive(m){
 if(m.type==='error'){
  if(m.reason==='expired'||!online){
   const enroll=!$('newFields').hidden&&m.reason!=='registered'&&m.reason!=='takenRole';
   const draft=enroll?Object.fromEntries(new FormData(form)):null;
   abandon(m.reason);
   if(draft){gate(true);for(const k of ['nick','number','name','email','code'])form.elements.namedItem(k).value=draft[k]||'';$('reason').textContent=messages[m.reason]||messages.invalid}
   return;
  }
  toast(messages[m.reason]||messages.invalid);return;
 }
 if(m.type==='logout')return abandon(m.reason);
 if(m.type==='welcome'){
  const resuming=!!me(),last=me();
  clearTimeout(timeout);tries=0;saveSession(m.token);uid=m.id;online=true;
  state.people=new Map(m.players.map(p=>[p.id,p]));
  Object.assign(state,{notes:m.notes,personal:m.private,live:m.live,open:m.open});
  form.reset();$('gate').hidden=true;$('hud').hidden=false;
  lock(false);status();near(me(),true);
  if(!resuming){
   if(!me().seat&&me().x===0&&me().z===0&&state.people.size>1){
    const spawn=arrival(me());if(spawn!==me())relocate(spawn);
   }
   toast(me().role==='professor'?'Open Lessons to present or release a unit.':'Walk with arrows or the joystick. Open Map to travel.','마우스로 시점 회전 · 길게 눌러 한국어 보기');
  }else{
   if(last?.seat&&!me().seat&&!busy(chairOf(last)))send({type:'sit',seat:last.seat});
   else if(!me().seat&&last&&!last.seat)relocate(last);
   study.resync();social.refresh('player');social.refresh('notes');toast('Back online','다시 연결했습니다.');
  }
  return;
 }
 if(!me())return;
 const p=state.people.get(m.id);
 switch(m.type){
  case 'player':{
   const self=m.player.id===uid,oldSeat=me().seat,oldMode=me().mode;
   state.people.set(m.player.id,m.player);
   if(self&&m.player.seat&&oldSeat!==m.player.seat){
    world?.reset();if(!panel.open||page('seats'))study.courses();
   }
   if(self&&me().mode!==oldMode)toast(modeName(me().mode));
   status();social.refresh('player');break;
  }
  case 'move':
   if(p)Object.assign(p,{x:m.x,z:m.z,dir:m.dir});break;
  case 'leave':state.people.delete(m.id);status();break;
  case 'private':{
   const diff=m.private.xp-state.personal.xp;
   state.personal=m.private;
   if(diff>0)toast('+'+diff+' XP · '+m.private.coins+' coins','학습 기록 저장 완료');
   if(page('shop'))desk.shop();
   study.refresh();status();break;
  }
  case 'release':{
   const newly=m.open.find(i=>!state.open.includes(i));
   state.open=m.open;study.refresh();near(me(),true);
   if(page('map'))atlas();
   toast(newly!==undefined?'Unit '+String(newly).padStart(2,'0')+' is open · See Lessons':'Course access updated','단원 공개 설정이 변경되었습니다.');break;
  }
  case 'present':state.live=m.live;study.onPresent();status();break;
  case 'chat':state.chat.push(m);if(state.chat.length>80)state.chat.shift();social.refresh('chat');break;
  case 'notes':state.notes=m.notes;social.refresh('notes');break;
  case 'action':if(p)p[m.action]=performance.now();break;
 }
}
function modeName(mode){return ({focus:'Focus',question:'Questions',chat:'Chat'})[mode]}
function status(){
 const self=me();if(!self)return;
 const count=[...state.people.values()].filter(p=>p.seat).length;
 $('count').textContent=state.people.size+' online · '+count+' studying';
 $('area').dataset.ko='접속 '+state.people.size+'명 · 공부 중 '+count+'명 · 접속자와 순위 보기';
 const live=$('broadcast');
 live.hidden=!state.live;
 if(state.live){live.textContent='● Live  ·  '+String(state.live.unit).padStart(2,'0');live.dataset.ko='교수자의 시연에 참여하기'}
 $('stick').hidden=!!self.seat||flat;
 const box=$('self'),src=portrait(self);
 if(box.firstElementChild.getAttribute('src')!==src)box.firstElementChild.src=src;
 box.querySelector('strong').textContent=self.nick;
 box.querySelector('small').textContent='Lv. '+level(self.xp)+' · '+state.personal.coins+' coins · '+modeName(self.mode);
 box.dataset.ko='캐릭터와 보상 · '+titles[self.role];
 if(page('roster'))roster();
 if(page('seats'))seatList();
 near(self,true);
}
function near(p,force=false){
 const spot=here(),name=spot?.name||'Highbell Meadow';
 const key=(spot?.id||'meadow')+(p.seat||'');
 if(!force&&lastPlace===key)return;
 lastPlace=key;
 $('where').textContent='⌖  '+name;
 $('where').dataset.ko=(spot?.ko||'종탑 초원')+' · 지도 열기';
 const pin=$('pin');pin.replaceChildren();
 if(p.seat){
  pin.append(btn('Review','강의 복습',()=>study.courses(),'solid'),btn('Stand','일어서기',()=>send({type:'stand'})));
  return;
 }
 if(!spot)return;
 if(chairOfSite(spot.id).length)pin.append(btn('Take a seat','이곳에 자리 잡기',()=>seatList(spot.id),'solid'));
 if(['cafe','stars'].includes(spot.id))pin.append(btn('Drinks','음료 주문',desk.shop));
 if(study.has(spot.id))pin.append(btn('Explore lessons','이 구역의 학습 활동',()=>study.courses(spot.id),'solid'));
}
const chairOfSite=id=>seats.filter(s=>s.site===id);
function relocate(pos){
 const p=me();
 if(!p||!walkable(pos.x,pos.z))return;
 const type=p.seat?'stand':'move';p.seat=null;
 const update={x:pos.x,z:pos.z,dir:pos.dir||1};
 Object.assign(p,update);send({type,...update});world?.reset();status();
}
function travel(id){
 const place=at(id);if(!place||!me()||!online)return;
 if(!unlocked(id))return toast('This area opens with its first lesson.','담당 단원이 열리면 입장할 수 있습니다.');
 close();relocate(arrival(place));
}
function seat(s){
 if(!me())return;
 if(busy(s))return toast(messages.taken);
 send({type:'sit',seat:s.id});
}
let activePlace='cafe';
function seatList(which){
 if(which)activePlace=which;
 openPage('seats','Study seats','카페와 도서관 좌석');
 const tabs=node('div','bar');
 for(const id of ['cafe','stars','library']){
  const all=chairOfSite(id);
  tabs.append(btn(at(id).name+'  '+all.filter(s=>!busy(s)).length+'/'+all.length,at(id).ko+' · 빈자리',()=>seatList(id),id===activePlace?'selected':''));
 }
 body.append(tabs,node('p','', 'Choose any open seat to study and review.','빈자리에 앉으면 공부 중으로 표시되고 강의 목록이 열립니다.'));
 const set=node('div','grid');
 for(const s of chairOfSite(activePlace)){
  const visitor=busy(s),number=String(+s.id.slice(1)+1).padStart(2,'0');
  const b=btn(number+' · '+(visitor?visitor.nick:'Available'),visitor?'사용 중':'빈자리에 앉기',()=>seat(s),visitor?'':'solid');
  b.disabled=!!visitor;set.append(b);
 }
 body.append(set);
}
function roster(){
 const top=body.scrollTop;
 openPage('roster','Campus directory','접속자와 순위');
 body.append(desc('Online now · Ranked by XP. Mission counts appear only when shared. Ratings and reflection notes are private.','현재 접속자 XP 순위입니다. 미션 완료 수는 선택 공개이며 자기평가와 메모는 본인만 볼 수 있습니다.'));
 const list=[...state.people.values()].sort((a,b)=>b.xp-a.xp);
 for(const [i,p] of list.entries()){
  const seat=chairOf(p);
  const activity=seat?'Studying · '+at(seat.site).name:'Exploring';
  const r=row((i+1)+'.  '+p.nick+'   ·   '+roles[p.role]+(p.section?' '+p.section:''),activity+'  ·  '+modeName(p.mode)+(p.progress!==null?'  ·  '+p.progress+' missions':''),titles[p.role],seat?'공부 중':'이동 중');
  r.prepend(pic(portrait(p),roles[p.role]));r.append(node('strong','',p.xp+' XP'));body.append(r);
 }
 body.scrollTop=top;
}

// Paper map shares the same paths and destination coordinates as the 3D campus.
function chart(){
 const ns='http://www.w3.org/2000/svg';
 function shape(name,attrs,parent){
  const n=document.createElementNS(ns,name);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  parent?.append(n);return n;
 }
 const root=shape('svg',{viewBox:'-71 -55 142 105',id:'chart','aria-label':'Campus map'});
 shape('rect',{x:-70,y:-55,width:140,height:102,rx:4,fill:'#dce4c9'},root);
 shape('ellipse',{cx:39,cy:-21,rx:15.5,ry:11.4,fill:'#91c7c9'},root);
 for(const path of paths)shape('polyline',{points:path.points.map(p=>p.x+','+p.z).join(' '),fill:'none',stroke:'#fff3ce','stroke-width':2.1},root);
 for(const site of sites){
  const g=shape('g',{role:'button',tabindex:0,'aria-label':site.name,transform:'translate('+site.x+' '+site.z+')','data-ko':site.ko},root);
  const select=()=>travel(site.id);
  g.onclick=select;g.onkeydown=e=>{if(e.key==='Enter')select()};
  shape('path',{d:'M-2.8 0V-3L0-5L2.8-3V0Z',fill:unlocked(site.id)?'#9a5634':'#9b9c8f',stroke:'#fff8e5','stroke-width':.4},g);
  shape('text',{y:4,'text-anchor':'middle',fill:'#224a3f',stroke:'#f6f5dc','stroke-width':.9,'paint-order':'stroke'},g).textContent=site.name;
 }
 shape('circle',{cx:me().x,cy:me().z,r:1.55,fill:'#a34230',stroke:'white','stroke-width':.6},root);
 return root;
}
function atlas(){
 openPage('map','Campus map','학교 지도');
 body.append(chart(),node('p','micro','Select a landmark to travel. Your current position is marked in red.','장소를 누르면 이동합니다. 현재 위치는 붉은 점으로 표시됩니다.'));
 const grid=node('div','grid');
 for(const s of sites){
  const b=btn(s.name+(unlocked(s.id)?'':' · Locked'),s.ko+(unlocked(s.id)?'':' · 수업 후 공개 예정'),()=>travel(s.id));
  if(s.id===here()?.id)b.className='selected';grid.append(b);
 }
 body.append(grid);
}
function help(){
 openPage('help','Welcome to Highbell','종탑 아카데미 안내');
 for(const [role,info,ko] of [
  ['professor','Presents a lesson and releases it to both classes.','강의를 시연하고 두 분반에 자료와 미션을 공개합니다.'],
  ['ta1','Teaching assistant · Can preview units and moderate the board.','조교 1 · 수업 자료를 미리 살펴보고 게시판을 관리합니다.'],
  ['ta2','Teaching assistant · Can preview units and moderate the board.','조교 2 · 수업 자료를 미리 살펴보고 게시판을 관리합니다.']
 ]){
  const r=row(roles[role],info,titles[role],ko);r.prepend(pic(portrait({role}),roles[role]));body.append(r);
 }
 for(const [a,b,c,d] of [
  ['Move','Use WASD, arrows, the joystick or tap the ground. Drag to look around. Pinch or scroll to zoom.','이동','방향키, WASD, 조이스틱 또는 바닥 터치로 이동하고 화면을 끌어 시점을 바꿉니다.'],
  ['Class','Open Lessons to present with the arrow keys. Students can follow Live or study later, once the unit is released.','수업','Lessons에서 시연하고 화살표로 진행합니다. 학생은 Live를 누르거나 단원 공개 후 복습할 수 있습니다.'],
  ['Practice','Travel to a topic to start your first mission. Review from a study seat. Save your confidence and private notes in Journal.','연습','첫 미션은 해당 장소에서 시작합니다. 자리에서 복습하고 수첩에 이해도와 메모를 남기세요.'],
  ['Community','Focus mode blocks messages and adds headphones. Use Chat to switch modes. Choose your character for rewards and settings.','소통','방해 금지 모드에서는 헤드셋이 표시되며 채팅이 차단됩니다. Chat에서 상태를 변경하고 캐릭터를 눌러 보상을 확인하세요.'],
  ['Korean help','Hover or hold the English text for Korean.','번역','영어 텍스트에 마우스를 올리거나 길게 누르세요.']
 ])body.append(row(a,b,c,d));
}
$('skyButtons').append(tool('music','Music','로파이 음악',social.music,false),
 tool('sun','Day or sunset','낮과 노을 전환',()=>{evening=!evening;world?.sunset(evening)},false),
 tool('focus','Reset camera','시점 초기화',()=>world?.reset(),false),tool('help','Help','도움말',help,false));
$('dock').append(tool('map','Map','월드 지도',atlas),tool('lessons','Lessons','강의와 미션',()=>study.courses()),
 tool('journal','Journal','학습 수첩과 자기평가',study.journal),tool('seat','Seats','카페와 도서관 좌석',()=>seatList()),
 tool('chat','Chat','대화와 집중 상태',social.chat),tool('board','Board','공동 게시판',social.board));
$('area').onclick=roster;$('where').onclick=atlas;$('broadcast').onclick=study.follow;$('self').onclick=desk.profile;
for(const role of ['ta1','professor','ta2']){
 const img=pic(portrait({role}),roles[role]);img.dataset.ko=titles[role];img.title=roles[role];$('faculty').append(img);
}
tabs[0].onclick=()=>gate(false);tabs[1].onclick=()=>gate(true);gate(false);
form.onsubmit=e=>{
 e.preventDefault();if(waiting)return;
 const inputs=Object.fromEntries(new FormData(form));
 if(inputs.code)inputs.code=inputs.code.trim();
 $('reason').textContent='Connecting…';
 connect({type:$('newFields').hidden?'login':'register',...inputs});
};
try{token=sessionStorage.getItem(tokenKey)}catch{}
if(token)connect({type:'resume',token});
function fallback(){
 flat=true;$('stick').hidden=true;
 toast('Use Map, Seats and Lessons without 3D.','3D를 사용할 수 없어 지도와 학습 기능으로 연결했습니다.');
}
import('./walk.js?v=2').then(({start})=>{
 world=start({state,me,send,seat,visit:travel,near,evening,unlocked,blocked:()=>panel.open||!online,onLost:fallback});
}).catch(error=>{console.warn('Campus rendering unavailable',error.name);fallback()});
