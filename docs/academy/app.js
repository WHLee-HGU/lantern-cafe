import {reviewDesk} from './review-desk.js';
import {atReviewSeat} from './review-rule.js';
import {landingPoint} from './flight-route.js';
import {flightDeck} from './flight-deck.js';
import {workshop} from './workshop.js';
import {makeAlbum} from './album.js';
import {companions} from './keepsake-art.js';
import {observatory} from './observatory.js?v=21';
import {trainDeck} from './train-deck.js';
import {riding,trainDistance,jumpAction,aboard} from './train-motion.js';
import {trainPose,lapLength,railExit} from './train-route.js';
import {lakeView} from './lake-view.js';
import {cinema} from './cinema.js?v=22';
import {benches,restSeats,resting,nearby} from './valley.js';
import {fieldNotes} from './field-notes.js?v=18';
import {sites,seats as terrace,paths,walkable} from './land-map.js?v=21';
import {rooms,indoorSeats,roomAt,indoorWalk} from './inn-map.js';
import {fieldTrips} from './quest.js?v=23';
import {units} from './lessons.js?v=24';
import {level} from './economy.js';
import {roles,titles,portrait} from './art.js?v=14';
import {available} from './districts.js?v=21';
import {renderLeaderboard} from './leaderboard.js?v=13';
import {classrooms} from './classroom.js?v=24';
import {termPanel} from './term.js?v=1';
import {studio} from './studio.js?v=21';
import {commons} from './commons.js?v=23';
import {$,node,btn,body,panel,tools,openPage,page,toast,close,row,desc,pic,tool} from './ui.js';

import {controls,statuses,gestures} from './play.js?v=16';
import {shortcut} from './pin.js?v=22';
import {fullscreenButton,shortcutButton} from './display.js';
$('shortcut').onclick=shortcut;
$('gateTools').append(fullscreenButton(true));
const seats=[...terrace,...indoorSeats,...restSeats];
const valid=(x,z)=>indoorWalk(x,z)||walkable(x,z);
const inside=()=>me()&&roomAt(me().x,me().z);
const endpoint='wss://hgu-lantern-cafe.nicole-family-27da2896.workers.dev/academy';
const params=new URLSearchParams(globalThis.location?.search||'');
const preview=params.get('view')==='student';
let demo;
const state={preview,quest:null,stats:{},people:new Map(),notes:[],chat:[],live:null,open:[],personal:null};
const form=$('access'),tabs=$('joinTabs').children;
const tokenKey='highbell:session';
let token,socket,uid,world,waiting=false,tries=0,reconnect,timeout,lastPing,evening=params.get('sky')==='night'?2:params.get('sky')==='evening'?1:0,lastPlace,flat=false,online=false;
const me=()=>state.people.get(uid);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Share an arrival point while keeping simultaneous arrivals legible.
function arrival(origin){
 const others=[...state.people.values()].filter(p=>p.id!==uid&&dist(p,origin)<10);
 if(!others.some(p=>dist(p,origin)<1.2))return origin;
 for(let i=1;i<=64;i++){
  const theta=2.4*i;
  const target={x:origin.x+1.12*Math.sqrt(i)*Math.sin(theta),z:origin.z+1.12*Math.sqrt(i)*Math.cos(theta)};
  if(valid(target.x,target.z)&&others.every(p=>dist(p,target)>1.15)&&
     (!origin.id||dist(target,origin)<5.6))return target;
 }
 return origin;
}
const at=id=>sites.find(p=>p.id===id);
const chairOf=p=>seats.find(s=>s.id===p?.seat);
const busy=s=>[...state.people.values()].find(p=>p.seat===s.id);
function here(){
 const p=me();if(!p||p.hovering||riding(state,p.id))return null;
 if(inside())return inside();
 if(p.seat)return resting(p.seat)?null:at(chairOf(p)?.site);
 return sites.find(s=>dist(p,s)<5.85||(['cafe','stars','library'].includes(s.id)&&Math.abs(p.x-s.x)<9&&p.z<=s.z&&p.z>s.z-14)||s.id==='lake'&&((p.x-39)/15.4)**2+((p.z+21)/11.2)**2<1)||null;
}
function send(data){
 if(preview)return demo?.send(data)??false;
 if(socket?.readyState!==1||!online){toast('Reconnecting · Please retry.','다시 연결한 뒤 시도해 주세요.');return false}
 socket.send(JSON.stringify(data));return true;
}
async function slidePage(i,n,signal){
 if(preview)throw new Error('Class access required');
 const url=endpoint.replace('wss:','https:').replace('/academy','/page/')+i+'/'+n;
 const res=await fetch(url,{headers:{Authorization:'Bearer '+token},credentials:'omit',cache:'no-store',signal});
 if(!res.ok)throw new Error('Unavailable');
 return res.blob();
}
// Keep the existing level-20 action ID on the wire so older sessions can still land.
const train=trainDeck({state,me,send});
function fish(){lakeView(()=>flat?null:world?.feedView)}
function gesture(data){
 const p=me();
 if(data.action==='jump'){
  const action=jumpAction(state,p);
  if(action)return send({type:'train',action});
 }
 if(data.action==='hover'&&riding(state,uid))return toast(messages.trainRide);
 if(data.action==='hover'&&data.active){
  if(inside()||state.quest)return toast('Fly from the outdoor campus.','실내나 퀘스트에서 나온 뒤 비행해 주세요.');
  if(flat)return toast('3D flight needs WebGL.','비행에는 WebGL을 지원하는 브라우저가 필요해요.');
 }
 if(p?.hovering&&(data.action==='cancel'||data.action==='hover'&&!data.active)){
  data.landing={...landingPoint(p,unlocked),dir:p.dir};
 }
 return send(data);
}
const actions=controls({me,send:gesture});
function setSky(value){
 evening=value;
 if(value!==2)state.escort=false;
 world?.sunset(value);
 if(me())near(me(),true);
}
const deck=flightDeck({state,me,refresh:()=>near(me(),true),setSky,world:()=>world});
let pendingFlight=preview&&['flight','whale'].includes(params.get('screen'));
function launch(){
 if(!pendingFlight||!world||!me())return;
 pendingFlight=false;
 if(params.get('screen')==='whale')setSky(2);
 actions.trigger('hover');
}
const activities=key=>workshop(key,()=>study.courses());
const review=reviewDesk({state,me,send,lessons:()=>study.courses()});
const term=termPanel({state,me,send,lessons:()=>study.courses()});
const shared={state,me,send,termButton:term.button,reviewDesk:review,activities,album:()=>album.open(),trigger:actions.trigger,travel,here,logout,enter,slidePage,studyQuest:(reader,i)=>trips.study(reader,i),fieldQuest:(i,options)=>trips.start(i,options),leaderboard};
const trips=fieldTrips({...shared,status,reset:()=>world?.reset(),flat:()=>flat,review:()=>study.journal(),reopen:(i,tabletop)=>{
 review.choose(i,()=>{trips.restart(i);study.openQuest(i,tabletop)});
}});
const study=classrooms(shared),social=commons(shared),desk=studio(shared);
function watch(){cinema({mode:evening,view:()=>flat?null:world?.cinematic})}
function sky(observe=false,target){
 observatory({mode:evening,watch,change:setSky,observe,target,view:()=>flat?null:world?.observe});
}
const secrets=fieldNotes({state,me,sky});
const album=makeAlbum({state,me,send,study,flat:()=>flat,relocate:pos=>{trips.leave();relocate(pos)}});
const unlocked=id=>available(id,study);
const messages={
 trainNear:'Stand beside a carriage to board. · 기차 옆으로 다가가세요.',
 trainBusy:'Someone already has the controls. · 다른 사람이 먼저 운전을 시작했어요.',
 trainDriver:'Drive unlocks at level 10. · 레벨 10부터 운전할 수 있어요.',
 trainJump:'Jumping on or off unlocks at level 3. · 이동 중 승하차는 레벨 3부터 가능해요.',
 trainRide:'Leave the train first. · 먼저 기차에서 내려 주세요.',
 'reviewSeat':'Take a café or library seat to review this unit. · 이전 자료는 카페나 도서관에 앉아서 복습해 주세요.',
 'slotTaken':'That spot is taken. Try another square. · 다른 빈칸을 선택해 주세요.',
 'closer':'Step closer to meet your friend. · 친구에게 더 가까이 다가가세요.',
 'quiet':'This person has Focus on. · 상대가 방해 금지 중입니다.',
 'missingQuestion':'This post is no longer available. · 해당 글을 찾을 수 없습니다.',
 'awarded':'This post has already earned XP. · 이미 XP를 지급한 글입니다.',
 'notStudent':'Only student posts can earn XP. · 학생이 작성한 글만 XP를 받을 수 있습니다.',
 'away':'That student is offline. · 해당 학생은 지금 접속 중이 아닙니다.',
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
 'locked':'This reward is still locked. · 보상 조건을 먼저 확인해 주세요.',
 'attempt':'Complete the mission first. · 미션을 먼저 완료하세요.',
 'forbidden':'This action is unavailable for your account. · 이 계정에서는 사용할 수 없는 기능입니다.'
};
function saveSession(value){
 if(preview)return;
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
 trips.leave();trips.clearStudy();study.clearSession();review.clear();boardView=null;clearTimeout(boardTimeout);uid=null;actions.update();state.people.clear();state.chat=[];state.notes=[];state.personal=null;state.live=null;state.escort=false;train.reset();social.reset();album.reset();
 world?.reset();close();lastPlace=null;
 $('hud').hidden=true;$('gate').hidden=false;
 form.reset();gate(false);
 $('reason').textContent=messages[reason]||'';
}
function logout(){
 if(preview){demo?.dispose();social.reset();location.assign('./');return}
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
 if(preview||!online)return;
 if(Date.now()-lastPing>95000)socket.close();
 else send({type:'ping'});
},29000);
document.addEventListener('visibilitychange',()=>{if(!preview&&!document.hidden&&online)send({type:'ping'})});
function receive(m){
 if(m.type==='error'){
  if(m.reason==='expired'||!online){
   const enroll=!$('newFields').hidden&&m.reason!=='registered'&&m.reason!=='takenRole';
   const draft=enroll?Object.fromEntries(new FormData(form)):null;
   abandon(m.reason);
   if(draft){gate(true);for(const k of ['nick','number','name','email','code'])form.elements.namedItem(k).value=draft[k]||'';$('reason').textContent=messages[m.reason]||messages.invalid}
   return;
  }
  review.retry();if(m.reason==='reviewSeat')study.refresh();
  album.reset();social.refresh('error');toast(messages[m.reason]||messages.invalid);return;
 }
 if(m.type==='logout')return abandon(m.reason);
 if(m.type==='welcome'){
  const resuming=!!me(),last=me();
  clearTimeout(timeout);tries=0;saveSession(m.token);uid=m.id;online=true;
  state.people=new Map(m.players.map(p=>[p.id,p]));
  Object.assign(state,{notes:m.notes,personal:m.private,live:m.live,open:m.open,current:m.current,stats:m.stats||{}});
  train.update(m.train);
  state.week=m.week??1;
  social.questions(m.questions||[]);
  if(resuming)social.refresh('welcome');
  if(!resuming)secrets.load();
  form.reset();$('gate').hidden=true;$('hud').hidden=false;
  lock(false);social.autoplay();status();near(me(),true);
  const termNotice=term.welcome(m,resuming,params);
  if(state.quest&&me().role==='student'&&(!state.open.includes(state.quest.i)||state.quest.seatedReplay&&!atReviewSeat(me())))trips.leave();
  if(!resuming){
   if(!riding(state,uid)&&!me().seat&&me().x===0&&me().z===0&&state.people.size>1){
    const spawn=arrival(me());if(spawn!==me())relocate(spawn);
   }
   const query=params,lab=query.get('lab');
   if(preview&&/^\d{1,2}$/.test(lab)&&units[+lab])study.openLab(+lab,query.get('concept'));
   else if(preview&&query.get('overview'))study.openOverview(query.get('overview'));
   else if(preview&&query.get('screen')==='map'){atlas();panel.focus()}
   else if(preview&&query.get('screen')==='archive'){enter('library');social.library();panel.focus()}
   else if(preview&&query.get('screen')==='questions')social.ask();
   else if(preview&&query.get('screen')==='chat')social.chat();
   else if(preview&&query.get('screen')==='direct')social.direct('demo-2');
   else if(preview&&query.get('screen')==='collection')album.open();
   else if(preview&&query.get('screen')==='board')social.board();
   else if(preview&&query.get('screen')==='train')travel('rail');
   else if(preview&&query.get('screen')==='fish'){travel('lake');fish()}
   else if(preview&&query.get('screen')==='cinema')watch();
   else if(preview&&query.get('screen')==='telescope')sky(true,query.get('focus')==='whale'?'whale':undefined);
   else if(preview&&query.get('screen')==='secrets')secrets.list();
   else if(preview&&['workshop','team','challenge'].includes(query.get('screen')))activities(query.get('screen'));
   else if(pendingFlight)launch();
   else if(preview&&query.get('screen')==='benches')restList();
   else if(preview&&/^\d{1,2}$/.test(query.get('quest'))&&units[+query.get('quest')])study.openQuest(+query.get('quest'));
   else if(preview&&query.get('screen')==='leaderboard')leaderboard();
   else if(preview&&query.get('screen')==='tutorial')study.tutorial();
   else if(preview&&query.get('screen')==='lessons')study.courses();
   if(!preview&&!termNotice)toast(me().role==='professor'?'Open a lab in Lessons to teach live or release the unit.':'Walk with arrows or the joystick. Open Map to travel.','마우스로 시점 회전 · 길게 눌러 한국어 보기');
  }else{
   if(last?.seat&&!me().seat&&!busy(chairOf(last)))send({type:'sit',seat:last.seat});
   else if(!riding(state,uid)&&!me().seat&&last&&!last.seat&&!me().hovering)relocate(last.hovering?landingPoint(last,unlocked):last);
   if(!me().hovering)state.escort=false;
   trips.confirm();study.resync();album.reset();album.refresh();if(page('leaderboard'))leaderboard();social.refresh('player');social.refresh('notes');toast('Back online','다시 연결했습니다.');
  }
  return;
 }
 if(!me())return;
 const p=state.people.get(m.id);
 switch(m.type){
  case 'termReport':case 'termPulse':term.receive(m);break;
  case 'termInfo':term.welcome(m,true,params);if(page('term-pulse'))study.courses();break;
  case 'leaderboard':{
   if(!page('leaderboard')||!Array.isArray(m.members))break;
   clearTimeout(boardTimeout);boardNotice.hidden=true;
   if(boardView)boardView.update(m.members,state.people);
   else boardView=renderLeaderboard({body,members:m.members,people:state.people,me:me()});
   break;
  }
  case 'stats':state.stats=m.stats;status();break;
  case 'gift':desk.giftNotice(m);break;
  case 'player':{
   const self=m.player.id===uid,oldSeat=me().seat,oldMode=me().mode;
   const previous=state.people.get(m.player.id);
   for(const [key] of gestures){
    if(previous?.[key]!=null&&!(key==='hover'&&(m.player.seat||m.player.hovering!=null)))m.player[key]=previous[key];
   }
   if(self){
    if(!m.player.hovering)state.escort=false;
    else if(!previous?.hovering)state.escort=evening===2;
   }
   state.people.set(m.player.id,m.player);
   if(self&&oldSeat!==m.player.seat&&(m.player.seat||state.quest?.seatedReplay))trips.leave();
   if(self&&m.player.seat&&oldSeat!==m.player.seat){
    world?.reset();if(resting(m.player.seat)){
     if(page('rests')||page('seats'))close();
    }else if(!panel.open||page('seats')||page('rests'))study.courses();
   }
   if(review.active())review.refresh();
   else if(self&&oldSeat!==m.player.seat&&page('study'))study.refresh();
   if(self&&me().mode!==oldMode)toast(modeName(me().mode));
   status();social.refresh('player');break;
  }
  case 'train':{
   const before=riding(state,uid);
   train.update(m.train);
   if(before!==riding(state,uid)){
    world?.reset();status();
   }else near(me());
   break;
  }
  case 'move':
   if(p)Object.assign(p,{x:m.x,z:m.z,dir:m.dir,altitude:m.altitude});
   if(m.rail&&p===me()){
    world?.stop?.();
    if(state.train?.blocked.includes(uid))toast('Moved safely off the track.','선로 옆 안전한 곳으로 이동했어요.');
    near(p,true);
   }
   break;
  case 'leave':state.people.delete(m.id);review.refresh();social.refresh('player');status();break;
  case 'private':{
   const previous=state.personal,diff=m.private.xp-previous.xp;
   state.personal=m.private;trips.confirm();
   if(diff>0){
    const friend=album.newlyReady(previous);
    toast('+'+diff+' XP · '+m.private.coins+' coins'+(friend?' · '+friend.name+' is ready!':''),
     friend?'Map → Album에서 '+friend.ko+'의 단서를 보세요.':'학습 기록 저장 완료');
   }
   if(page('shop'))desk.shop();
   study.refresh();status();album.refresh(previous);break;
  }
  case 'release':{
   const newly=m.open.find(i=>!state.open.includes(i));
   state.open=m.open;state.current=m.current;if(state.quest&&me().role==='student'&&!m.open.includes(state.quest.i))trips.leave();study.refresh();album.refresh();near(me(),true);
   if(page('map'))atlas();
   toast(newly!==undefined?'Unit '+String(newly).padStart(2,'0')+' is open · See Lessons':'Course access updated','단원 공개 설정이 변경되었습니다.');break;
  }
  case 'present':{
   const refresh=state.live?.unit!==m.live?.unit;
   state.live=m.live;study.onPresent(refresh);if(refresh)status();break;
  }
  case 'questions':
   state.week=m.week??state.week;social.questions(m.questions);social.refresh('questions');break;
  case 'archive':social.archive(m);break;
  case 'featured':{
   const question=m.kind==='question';
   toast('Featured '+(question?'question':'answer')+' · +'+m.xp+' XP',
    '우수 '+(question?'질문':'답변')+' 선정 · 도서관에서 확인하세요.');
   break;
  }
  case 'direct':
  case 'chat':state.chat.push(m);if(state.chat.length>80)state.chat.shift();social.refresh('chat');break;
  case 'notes':state.notes=m.notes;social.refresh('notes');break;
  case 'action':actions.animate(p,m.action);break;
 }
}
function modeName(mode){return statuses[mode]?.[0]||''}
function status(){
 const self=me();if(!self)return;
 desk.refresh();actions.update();
 const count=[...state.people.values()].filter(p=>p.seat&&!resting(p.seat)).length;
 $('count').textContent=state.people.size+' online · '+count+' studying';
 $('visitors').textContent=(state.stats.visitors??state.people.size)+' visitors · '+(state.stats.visits??state.people.size)+' visits';
 $('visitors').dataset.ko='누적 방문자(계정) · 누적 방문 횟수';
 $('area').dataset.ko='접속 '+state.people.size+'명 · 공부 중 '+count+'명 · 접속자와 순위 보기';
 if(preview){
  $('schoolName').textContent='Student preview';
  $('count').textContent=(state.people.size-1)+' sample classmates';
  $('visitors').textContent='Local only · Resets on reload';
  $('visitors').dataset.ko='실제 수업과 분리된 체험입니다. 새로고침하면 초기화됩니다.';
  $('area').dataset.ko='학생 체험 · 예시 캐릭터 목록';
 }
 const live=$('broadcast');
 live.hidden=!state.live;
 if(state.live){live.textContent='● Live  ·  '+String(state.live.unit).padStart(2,'0');live.dataset.ko='교수자의 시연에 참여하기'}
 $('stick').hidden=(!!self.seat||riding(state,uid))&&!state.quest||flat;
 const box=$('self'),src=portrait(self);
 if(box.firstElementChild.getAttribute('src')!==src)box.firstElementChild.src=src;
 box.querySelector('strong').textContent=self.nick;
 box.setAttribute('aria-label',self.nick+' · Character and rewards');
 box.querySelector('small').textContent='Lv. '+level(self.xp)+(self.role==='professor'?' MAX':'')+' · '+state.personal.coins+' coins';
 box.dataset.ko='캐릭터와 보상 · '+titles[self.role];
 if(page('roster'))roster();
 if(page('seats'))seatList();
 if(page('rests'))restList();
 near(self,true);
}
function openPortal(id){
 const ids=units.flatMap((u,i)=>u.site===id&&(me().role!=='student'||state.open.includes(i))?[i]:[]);
 if(ids.length===1)study.openQuest(ids[0]);
 else if(ids.length)study.courses(id);
}
function near(p,force=false){
 const flying=!!p?.hovering&&!state.quest&&!flat&&!inside();
 $('hud').dataset.flying=flying?'yes':'no';
 if(state.quest){trips.near();return}
 if(flying){
  const key='sky/'+!!state.escort;
  if(force||lastPlace!==key){
   lastPlace=key;
   $('where').textContent=state.escort?'✧  Whale passage':'✧  Free flight';
   $('where').dataset.ko=state.escort?'하늘고래와 함께 유영하는 중 · 방향키로 자유롭게 날기':'자유 비행 · R과 F로 높이 조절 · 드래그로 둘러보기';
   $('pin').replaceChildren();deck.draw($('pin'));
  }else deck.sync();
  return;
 }
 const spot=here(),room=inside(),name=spot?.name||'Highbell Meadow';
 const {bench,egg,board}=nearby(p),friend=album.nearby(p);
 const key=(room?'in':'out')+(spot?.id||'meadow')+(p.seat||'')+'/'+(bench?.i??'')+'/'+(egg?.id||'')+'/'+(egg&&secrets.has(egg))+'/'+board+'/'+(friend?.unit??'');
 const pin=$('pin');
 if(!flat&&!room&&train.render(pin,key,normal,force)){
  const on=riding(state,uid),place=on?'train':'rails/'+key;
  if(lastPlace!==place){
   lastPlace=place;
   $('where').textContent=on?'Meadow Express':'⌖  '+name;
   $('where').dataset.ko=on?'들꽃 열차 탑승 중 · 지도 열기':(spot?.ko||'선로 옆')+' · 지도 열기';
  }
  return;
 }
 if(!force&&lastPlace===key)return;
 lastPlace=key;
 $('where').textContent='⌖  '+name;
 $('where').dataset.ko=(spot?.ko||'종탑 초원')+' · 지도 열기';
 pin.replaceChildren();normal();
 function normal(){
  const cafe=spot&&['cafe','stars'].includes(spot.id);
  if(resting(p.seat)){
   const b=benches[chairOf(p).bench];
   $('where').textContent='Resting · '+b.name;$('where').dataset.ko=b.ko+' · 휴식 중';
   pin.append(btn('Stargaze','별 관측하기',()=>sky(true)),btn('Stand','벤치에서 일어나기',()=>relocate({x:p.x,z:p.z+.86,dir:p.dir}),'solid'));
   return;
  }
  if(spot?.id==='library')pin.append(btn('Library Q&A','도서관 · 주차별 공개 질문과 우수 답변',social.library,'archive-link'));
  if(p.seat){
   if(cafe)pin.append(btn('Drinks','자리에서 음료 주문',desk.shop));
   pin.append(btn(atReviewSeat(p)?'Review':'Lessons',atReviewSeat(p)?'강의 복습':'수업 목록 · 이전 자료는 카페나 도서관에서 복습',()=>study.courses(),'solid'),btn('Stand','일어서기',()=>send({type:'stand'})));
   return;
  }
  if(friend)pin.append(btn('Meet '+companions[friend.unit].name,companions[friend.unit].ko+' 만나기 · E',()=>album.collect(friend),'treasure'));
  if(egg)pin.append(btn(secrets.has(egg)?'Read again':'✧ Inspect','반짝이는 물건 살펴보기 · E',()=>secrets.inspect(egg),'treasure'));
  if(board)pin.append(btn('Post-its','포스트잇 게시판 · E',social.board));
  if(bench)pin.append(btn('Rest','벤치에서 쉬기 · E',()=>rest(bench),'solid'));
  if(!spot)return;
  if(spot.id==='lake'&&!flat)pin.append(btn('Feed fish','종이 물고기에게 먹이 주기 · 나만의 감상',fish,'solid'));
  if(spot.id==='tower')pin.append(btn('Use telescope','별 관측하기',()=>sky(true)));
  if(room)pin.append(btn('Go outside','야외 캠퍼스로',exitRoom));
  else if(rooms.some(r=>r.id===spot.id))pin.append(btn('Enter','실내로 들어가기',()=>enter(spot.id),'solid'));
  if(spot.id==='home'){
   pin.append(btn('My desk','나의 서재 꾸미기와 일기',desk.home,'solid'),btn('Lessons','강의 목록 · 이전 자료는 카페나 도서관에서 복습',()=>study.courses()));return;
  }
  if(chairOfSite(spot.id).length)pin.append(btn('Take a seat','이곳에 자리 잡기',()=>seatList(spot.id,!!room),'solid'));
  if(cafe)pin.append(btn('Drinks','음료 주문',desk.shop));
  if(study.has(spot.id))pin.append(btn('3D quest','이곳의 3D 미션 시작',()=>openPortal(spot.id),'portalBtn'));
  if(study.has(spot.id))pin.append(btn('Explore lessons','이 구역의 학습 활동',()=>study.courses(spot.id),'solid'));
 }
}
const chairOfSite=id=>seats.filter(s=>s.site===id);
function relocate(pos){
 if(riding(state,uid))return toast(messages.trainRide);
 const p=me();
 if(!p||!valid(pos.x,pos.z))return;
 const type=p.seat||p.hovering?'stand':'move';p.seat=null;
 if(p.hovering){state.escort=false;p.hovering=false;delete p.altitude}
 const update={x:pos.x,z:pos.z,dir:pos.dir||1};
 Object.assign(p,update);send({type,...update});world?.reset(pos.yaw??0);status();
}
function exitRoom(){travel(inside()?.id==='home'?'academy':inside()?.id)}
function enter(id){
 const room=rooms.find(r=>r.id===id);if(!room||!me()||!online)return;
 close();relocate(id==='home'?room:arrival(room));
}
function travel(id,{keepStudy=false}={}){
 const place=at(id);if(!place||!me()||!online)return;
 if(!unlocked(id))return toast('This area opens with its first lesson.','담당 단원이 열리면 입장할 수 있습니다.');
 if(!keepStudy)close();
 relocate(arrival(id==='rail'?{...place,x:3.55,z:37.25}:place));
}
function seat(s){
 if(!me())return;
 if(busy(s))return toast(messages.taken);
 send({type:'sit',seat:s.id});
}
function rest(bench,side){
 const seats=restSeats.filter(s=>s.bench===bench.i&&!busy(s));
 const chosen=seats.find(s=>s.id===side?.id)||seats.sort((a,b)=>dist(me(),a)-dist(me(),b))[0];
 if(!chosen)return toast(messages.taken);
 seat(chosen);
}
function restList(){
 const scroll=page('rests')?body.scrollTop:0;
 openPage('rests','Rest benches','휴식 벤치');
 tools.append(btn('Study seats','학습 좌석',()=>seatList()),btn('Field notes','숨은 이야기 단서',secrets.list));
 body.append(desc('Choose a free spot to sit beside a friend. Resting pauses study time and earns no XP or coins.',
  '빈자리를 눌러 친구 옆에서 쉬어 보세요. 쉬는 동안 공부 시간, XP, 코인이 쌓이지 않습니다.'));
 for(const b of benches){
  const line=node('div','bench-row');
  line.append(node('strong','',b.name,b.ko));
  for(const s of restSeats.filter(s=>s.bench===b.i)){
   const visitor=busy(s),left=s.dir===1;
   const button=btn(visitor?visitor.nick:left?'Left seat':'Right seat',visitor?'사용 중':left?'왼쪽에 앉기':'오른쪽에 앉기',()=>seat(s));
   button.disabled=!!visitor;line.append(button);
  }
  body.append(line);
 }
 body.scrollTop=scroll;
}
let activePlace='cafe',interior=false;
function seatList(which,indoor=interior){
 if(which){activePlace=which;interior=which==='academy'||indoor}
 const list=id=>chairOfSite(id).filter(s=>s.id.startsWith('i')===interior);
 openPage('seats','Study seats','카페와 도서관 좌석');
 tools.append(btn('Rest benches','공부 표시 없이 쉬는 야외 벤치',restList,'solid'));
 const tabs=node('div','bar');
 const zones=node('div','bar');
 const choose=inRoom=>seatList(activePlace==='academy'&&!inRoom?'cafe':activePlace,inRoom);
 zones.append(btn('Indoors · 148','실내 좌석',()=>choose(true),interior?'selected':''),btn('Terraces · 72','야외 테이블',()=>choose(false),!interior?'selected':''));
 body.append(zones);
 for(const id of ['cafe','stars','library',...(interior?['academy']:[])]){
  const all=list(id);
  tabs.append(btn(at(id).name+'  '+all.filter(s=>!busy(s)).length+'/'+all.length,at(id).ko+' · 빈자리',()=>seatList(id),id===activePlace?'selected':''));
 }
 body.append(tabs,node('p','', 'Sit to study. Only café and library tables unlock earlier materials.','빈자리에 앉으면 공부 중으로 표시됩니다. 이전 자료는 카페와 도서관의 실내 및 테라스 좌석에서 복습할 수 있습니다.'));
 const set=node('div','grid');
 for(const s of list(activePlace)){
  const visitor=busy(s),number=String(+s.id.slice(interior?2:1)+1).padStart(2,'0');
  const b=btn(number+' · '+(visitor?visitor.nick:'Available'),visitor?'사용 중':'빈자리에 앉기',()=>seat(s),visitor?'':'solid');
  b.disabled=!!visitor;set.append(b);
 }
 body.append(set);
}
let boardView,boardNotice,boardTimeout;
function leaderboard(){
 openPage('leaderboard','Leaderboard','두 분반 XP 순위와 학습 진도');
 boardView=null;
 const refresh=btn('Refresh','현재 순위와 진도 다시 불러오기',requestBoard);
 tools.append(btn('Lessons','전체 강의',()=>study.courses()),btn('Online now','현재 접속자',roster),refresh);
 const insight=term.button();if(insight)tools.append(insight);
 if(preview)body.append(node('small','preview-label','Student preview · Sample classmates only.','학생 체험용 예시 순위입니다. 실제 수업 정보는 없습니다.'));
 boardNotice=node('p','micro');boardNotice.setAttribute('role','status');body.append(boardNotice);
 function requestBoard(){
  const notice=boardNotice;
  clearTimeout(boardTimeout);notice.hidden=false;refresh.disabled=true;
  notice.textContent='Loading class progress…';notice.dataset.ko='학습 현황을 불러오는 중입니다.';
  send({type:'leaderboard'});
  setTimeout(()=>{refresh.disabled=false},1100);
  boardTimeout=setTimeout(()=>{
   notice.textContent='Could not update the board. Select Refresh to retry.';
   notice.dataset.ko='목록을 갱신하지 못했습니다. Refresh를 눌러 다시 시도하세요.';
  },7500);
 }
 requestBoard();
}
function roster(){
 const top=body.scrollTop;
 openPage('roster','Campus directory','접속자와 순위');
 tools.append(btn('Leaderboard','오프라인 학생을 포함한 전체 XP 순위와 단원별 진도 보기',leaderboard,'solid'));
 if(preview)body.append(desc('These classmates and their study records are examples. This preview has no connection to your class.','학생과 기록은 예시입니다. 실제 수업에 접속하지 않는 체험입니다.'));
 else body.append(node('strong','', $('visitors').textContent,'누적 방문자 수는 계정 기준입니다. 방문 횟수는 집계 시작 전 계정당 1회에 이후 가입과 로그인을 더합니다.'),node('p','micro','Visitors are unique accounts. Visits count one per existing account, plus enrollments and sign-ins since tracking began.','재연결은 횟수에 포함되지 않습니다.'));
 if(!preview)body.append(desc('Online now · Open Leaderboard for both sections, including offline students. Answers, ratings and notes stay private.','현재 접속자 목록입니다. Leaderboard에서 오프라인 학생까지 단원별 진도를 확인하세요. 답안, 자기평가 점수와 메모는 비공개입니다.'));
 const list=[...state.people.values()].sort((a,b)=>Number(a.role!=='student')-Number(b.role!=='student')||b.xp-a.xp);
 for(const p of list){
  const seat=chairOf(p);
  const room=roomAt(p.x,p.z);
  const activity=riding(state,p.id)?(state.train.driver===p.id?'Driving':'Riding')+' · Meadow Express':p.hovering?'Flying · '+Math.round(p.altitude??34)+' m':seat?.rest?'Resting · '+benches[seat.bench].name:seat?'Studying · '+at(seat.site).name+(room?' · Inside':' · Terrace'):room?.name||'Exploring';
  const r=row(p.nick+'   ·   '+roles[p.role]+(p.section?' '+p.section:''),activity+'  ·  '+modeName(p.mode)+(p.progress!==null?'  ·  '+p.progress+' missions · '+(p.quests||0)+' quests':''),titles[p.role],p.hovering?'비행 중':seat?.rest?'휴식 중':seat?'공부 중':'이동 중');
  r.prepend(pic(portrait(p),roles[p.role]));
  if(p.id!==me().id){
   if(p.mode==='question')r.append(btn('Questions','이 친구의 질문 보기',()=>social.ask(p.id)));
   const dm=btn('Message','1:1 대화',()=>social.direct(p.id));dm.disabled=p.mode==='focus';r.append(dm);
  }
  r.append(node('strong','',p.xp+' XP'));body.append(r);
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
 // Keep labels in CSS pixels. Only the illustration scales with the map.
 const root=node('div');root.id='chart';
 root.setAttribute('role','group');root.setAttribute('aria-label','Campus map');
 const left=-66,top=-58,width=132,height=112;
 const paper=shape('svg',{viewBox:[left,top,width,height].join(' '),preserveAspectRatio:'none','aria-hidden':true},root);
 function position(el,p){
  el.style.left=(p.x-left)/width*100+'%';el.style.top=(p.z-top)/height*100+'%';
 }
 function pin(el,p){position(el,p);root.append(el)}
 shape('ellipse',{cx:39,cy:-21,rx:15.5,ry:11.4,fill:'#91c7c9'},paper);
 for(const path of paths)shape('polyline',{points:path.points.map(p=>p.x+','+p.z).join(' '),fill:'none',stroke:'#fff3ce','stroke-width':2.1,'stroke-linejoin':'round'},paper);
 if(state.train){
  const railPoints=Array.from({length:157},(_,i)=>{
   const p=trainPose(lapLength*i/156);return p.x.toFixed(2)+','+p.z.toFixed(2);
  }).join(' ');
  shape('polyline',{points:railPoints,fill:'none',stroke:'#816348','stroke-width':.92,'stroke-dasharray':'1.4 .74'},paper);
  const marker=shape('g',{},paper);
  shape('rect',{x:-2.6,y:-1.5,width:5.2,height:3,rx:1,fill:'#184b46',stroke:'#fff5ce','stroke-width':.47},marker);
  shape('circle',{cx:1.68,cy:0,r:.61,fill:'#ffd386'},marker);
  let last=-Infinity;
  function locate(time){
   if(!root.isConnected||!page('map'))return;
   if(time-last>120){
    last=time;
    const d=trainDistance(state),{x,z,tx,tz}=trainPose(d);
    marker.setAttribute('transform','translate('+x+' '+z+') rotate('+Math.atan2(tz,tx)*180/Math.PI+')');
    const seat=aboard(state.train,d,uid);
    if(seat)position(you,seat);
   }
   requestAnimationFrame(locate);
  }
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(locate);
 }
 for(const site of sites){
  const b=btn('',site.ko,()=>travel(site.id),'map-site');
  b.dataset.site=site.id;b.dataset.locked=String(!unlocked(site.id));
  const icon=shape('svg',{viewBox:'0 0 18 16','aria-hidden':true},b);
  shape('path',{d:'M1 7 9 1 17 7V15H11V10H7V15H1Z',fill:'currentColor',stroke:'#fff8e5','stroke-linejoin':'round'},icon);
  b.append(node('span','',site.name));pin(b,site);
 }
 const place=inside()?at(inside().id)||at('academy'):me();
 const you=node('i','map-you');pin(you,place);
 return root;
}
function atlas(){
 openPage('map','Campus map','학교 지도');
 tools.append(btn('Album','알고리즘 친구 도감',album.open,'solid'),btn('Rest benches','야외 휴식 벤치',restList),btn('Field notes','숨은 물건 찾기와 발견 수첩',secrets.list),btn('Telescope','별 관측하기',()=>sky(true)),btn('Cinematic view','시네마틱 감상',watch));
 const roomsBar=node('div','bar');
 for(const room of rooms)roomsBar.append(btn(room.name,room.ko+' 안으로 이동',()=>enter(room.id),room.id==='home'?'solid':''));
 const legend=node('p','micro','Select a landmark to travel. The red dot marks your position.','장소를 누르면 이동합니다. 현재 위치는 붉은 점으로 표시됩니다.');
 body.append(chart(),legend);
 if(state.train&&!riding(state,uid)&&!flat){
  const find=btn('Find train','현재 기차 옆으로 이동하기',()=>{
   const d=trainDistance(state),loc=trainPose(d);
   close();relocate({...railExit(loc,d),yaw:Math.atan2(-loc.tz,loc.tx)});
  });
  legend.append(' ',find);
 }
 body.append(node('span','caps','Step inside','실내 바로가기'),roomsBar);
 const grid=node('div','grid');
 for(const s of sites){
  const b=btn(s.name+(unlocked(s.id)?'':' · Locked'),s.ko+(unlocked(s.id)?'':' · 수업 후 공개 예정'),()=>travel(s.id));
  if(s.id===here()?.id)b.className='selected';grid.append(b);
 }
 body.append(grid);
}
function help(){
 openPage('help','Welcome to Highbell','종탑 아카데미 안내');
 tools.append(btn('Tutorial','학습 순서 익히기',()=>study.tutorial(),'solid'),btn('Add shortcut','홈 화면이나 바탕화면에 바로가기 추가',shortcut),fullscreenButton(true));
 for(const [role,info,ko] of [
  ['professor','Presents a lesson and releases it to both classes.','강의를 시연하고 두 분반에 자료와 미션을 공개합니다.'],
  ['ta1','Teaching assistant · Can preview units and moderate the board.','조교 1 · 수업 자료를 미리 살펴보고 게시판을 관리합니다.'],
  ['ta2','Teaching assistant · Can preview units and moderate the board.','조교 2 · 수업 자료를 미리 살펴보고 게시판을 관리합니다.']
 ]){
  const r=row(roles[role],info,titles[role],ko);r.prepend(pic(portrait({role}),roles[role]));body.append(r);
 }
 for(const [a,b,c,d] of [
  ['Step inside','Use Enter near a café, the library or the academy. Select My Study on the map to decorate your room and write a private diary.','실내 입장','Enter로 실내에 들어가세요. 지도에서 내 서재를 선택하면 방을 꾸미고 일기를 쓸 수 있습니다.'],
  ['3D quests','Choose 3D quest to walk into a challenge. Tap a rune or walk up and press E. Lab returns to the lesson. Tabletop lets you play by clicking tiles.','3D 미션','3D quest로 바로 입장하세요. 발판을 누르거나 걸어가 E를 누르세요. Lab으로 실습에 복귀하고 Tabletop으로 판을 보며 풀 수 있습니다.'],
  ['Take a break','Use Seats → Rest benches or sit beside a friend outdoors. Look for glowing diamonds and open Map → Field notes for clues.','쉬어 가기','Seats → Rest benches에서 쉬세요. 반짝이는 마름모와 Map → Field notes의 단서를 찾아보세요.'],
  ['Companions','Choose Map → Album for a clue. Finish a unit review, mission or 3D quest to meet a new friend. Collect all 23 for 200 XP.','알고리즘 친구','Map → Album에서 단서를 확인하세요. 단원별 복습, 미션, 3D 퀘스트 중 하나를 마치고 친구를 만나세요. 23명을 모두 모으면 200 XP를 받아요.'],
  ['Meadow Express','Choose Meadow Station on the map. Board when stopped. At level 3, jump on or off a moving carriage. From level 10, choose Drive, then Start. One driver at a time. A double horn warns anyone blocking the tracks. Step aside within five seconds.','들꽃 열차','들꽃 역에서 정차 중인 기차에 올라타세요. 레벨 3부터 운행 중 점프 승하차, 레벨 10부터 선착순으로 Drive → Start를 눌러 운전합니다. 선로에서 경적이 들리면 5초 안에 비켜 주세요.'],
  ['Paper fish','Choose Lantern Lake on the map, then Feed fish. Tap open water to scatter crumbs. Only you can see your feeding spot.','종이 물고기','등불 호수에서 Feed fish를 누르고 물 위를 터치해 보세요. 먹이를 주는 모습은 내 화면에서만 보입니다.'],
  ['Cinematic view','Choose Map → Cinematic view for a two-minute loop. Tap the view to hide or show controls. Space pauses, arrows skip scenes and Esc returns.','시네마틱 감상','지도에서 Cinematic view를 누르면 2분간 캠퍼스를 순환합니다. 화면을 누르면 메뉴를 숨기고 다시 표시할 수 있어요. Space로 일시 정지, ← →로 장면 전환, Esc로 돌아갑니다.'],
  ['Star Observatory','Map → Telescope looks over campus at your current time of day. Select Sky whale to follow it, or drag to explore.','별 관측소','지도 → 망원경에서 지금 캠퍼스의 하늘을 보세요. Sky whale로 고래를 따라가거나 화면을 끌어 둘러보세요.'],
  ['Move','Use WASD, arrows, the joystick or tap the ground. Drag to look around. Pinch or scroll to zoom.','이동','방향키, WASD, 조이스틱 또는 바닥 터치로 이동하고 화면을 끌어 시점을 바꿉니다.'],
  ['Class','Choose Open lab to work privately. Teach live shares your lab with students who join Live. Release unit lets both sections practice on their own.','수업','Open lab은 개인 실습입니다. Teach live를 시작하면 Live에 참여한 학생이 같은 화면을 봅니다. Release unit으로 두 분반의 자율 실습과 미션을 엽니다.'],
  ['Practice','Your avatar travels automatically for a mission. Review earlier units at a café or library table. Save your confidence and private notes in Journal.','연습','첫 미션 장소로 자동 이동합니다. 카페나 도서관 좌석에서 이전 자료를 복습하고 수첩에 이해도와 메모를 남기세요.'],
  ['Actions','Use the lower right buttons to wave, jump, dance or fly. At level 20, choose Fly outdoors. Drag to look around. Use R and F or the arrows beside the altitude to climb or descend. Sky whale starts a night swim. Steer to leave the whale. Land or Undo returns you to a path.','동작','레벨 20부터 야외에서 Fly로 날아보세요. 화면을 끌어 둘러보고 R·F나 높이 옆 화살표로 오르내려요. Sky whale로 고래를 따라가고 방향키로 자유 비행해요. Land나 Undo로 착륙해요.'],
  ['Library Q&A','Choose a week in Chat → Questions when you post. In Willow Library, open Library Q&A to search public discussions by week and find featured questions and answers.','도서관 질문 자료실','Chat → Questions에서 질문할 주차를 고르세요. 버들 도서관의 Library Q&A에서 주차별 공개 글과 우수 질문·답변을 찾아보세요.'],
  ['Community','Select a classmate’s Question badge to read their questions or their Chat badge for 1:1 messages. Focus mutes live messages. Choose a colour on Board and drag your note onto the cork.','소통','친구 머리 위 Question으로 질문을 읽고 Chat으로 1:1 메시지를 보냅니다. 방해 금지는 채팅을 차단합니다. Board에서 색을 고르고 포스트잇을 벽에 끌어 붙이세요.'],
  ['Korean help','Hover or hold the English text for Korean.','번역','영어 텍스트에 마우스를 올리거나 길게 누르세요.']
 ])body.append(row(a,b,c,d));
}
$('skyButtons').append(tool('music','Music','로파이 음악',social.music,false),
 tool('sun','Sky & telescope','낮·저녁·밤과 천체 관측',()=>sky(),false),
 tool('focus','Reset camera','시점 초기화',()=>world?.reset(),false),shortcutButton(shortcut),fullscreenButton(),tool('help','Help','도움말',help,false));
$('dock').append(tool('map','Map','월드 지도',atlas),tool('lessons','Lessons','강의와 미션',()=>study.courses()),
 tool('journal','Journal','학습 수첩과 자기평가',study.journal),tool('seat','Seats','카페와 도서관 좌석',()=>seatList(['cafe','stars','library','academy'].includes(here()?.id)?here().id:activePlace,!!inside()&&inside().id!=='home')),
 tool('chat','Chat','공개 대화 · 1:1 대화 · 질문과 답변',()=>social.chat()),tool('board','Board','포스트잇 게시판',social.board),tool('ranks','Ranks','두 분반 순위와 단원별 진도',leaderboard));
$('area').onclick=roster;$('where').onclick=atlas;$('broadcast').onclick=study.follow;$('self').onclick=desk.profile;
for(const role of ['ta1','professor','ta2']){
 const img=pic(portrait({role}),roles[role]);img.dataset.ko=titles[role];img.title=roles[role];$('faculty').append(img);
}
tabs[0].onclick=()=>gate(false);tabs[1].onclick=()=>gate(true);gate(false);
form.onsubmit=e=>{
 e.preventDefault();if(waiting)return;
 const inputs=Object.fromEntries(new FormData(form));
 if(inputs.code)inputs.code=inputs.code.trim();
 $('reason').textContent='Connecting…';social.autoplay();
 connect({type:$('newFields').hidden?'login':'register',...inputs});
};
if(preview){
 $('gate').hidden=true;
 import('./student.js?v=21').then(({createStudentPreview})=>{
  demo=createStudentPreview(receive,{sampleAlbum:params.get('sample')==='1'});demo.start();
 }).catch(()=>{
  $('gate').hidden=false;
  $('reason').textContent='Preview unavailable. Reload or visit the class entrance.';
  form.onsubmit=e=>{e.preventDefault();location.assign('./')};
 });
}else{
 try{token=sessionStorage.getItem(tokenKey)}catch{}
 if(token)connect({type:'resume',token});
}
function fallback(){
 flat=true;if(me()?.hovering)actions.trigger('hover');$('stick').hidden=true;$('tags').hidden=true;trips.fallback();
 toast('Use Map, Seats and Lessons without 3D.','3D를 사용할 수 없어 지도와 학습 기능으로 연결했습니다.');
}
import('./walk.js?v=23').then(({start})=>{
 world=start({state,me,album,send,seat,inspect:secrets.inspect,board:social.board,library:social.library,rest,openPortal,
  contact:id=>{
   const person=state.people.get(id);
   if(person?.mode==='question')social.ask(id===uid?undefined:id);
   else if(person?.mode==='chat'&&id!==uid)social.direct(id);
  },visit:id=>here()?.id===id&&rooms.some(r=>r.id===id)?enter(id):travel(id),exitRoom,desk,lessons:()=>study.courses(),near,evening,unlocked,blocked:()=>panel.open||!online,onLost:fallback});
 launch();
}).catch(error=>{console.warn('Campus rendering unavailable',error.name);fallback()});
