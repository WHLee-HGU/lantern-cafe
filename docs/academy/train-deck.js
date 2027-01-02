import {node,btn} from './ui.js';
import {level} from './economy.js';
import {sites} from './land-map.js';
import {nearTrain,trainPose,lapLength,trainSpeed} from './train-route.js';
import {cars,inMotion,trainDistance} from './train-motion.js';

const station=sites.find(s=>s.id==='rail');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A short call and a longer answer. The three pipes rise to pitch together.
function honk(ctx,volume){
 const now=ctx.currentTime;
 for(const [delay,length] of [[0,.19],[.29,.34]]){
  const start=now+delay,end=start+length;
  const envelope=ctx.createGain();
  envelope.gain.setValueAtTime(0,start);
  envelope.gain.linearRampToValueAtTime(volume,start+.027);
  envelope.gain.setValueAtTime(volume*.86,end-.065);
  envelope.gain.linearRampToValueAtTime(0,end);
  envelope.connect(ctx.destination);
  for(const pitch of [311,370,466]){
   const pipe=ctx.createOscillator();pipe.type='triangle';
   pipe.frequency.setValueAtTime(pitch*.965,start);
   pipe.frequency.linearRampToValueAtTime(pitch,start+.045);
   pipe.frequency.linearRampToValueAtTime(pitch*.99,end);
   pipe.connect(envelope);pipe.start(start);pipe.stop(end);
  }
 }
}

export function trainDeck({state,me,send}){
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 let sound,heard=false,lastHorn=-Infinity;
 function warn(){
  const t=state.train,p=me();
  if(heard||!t?.blocked.length||!p||document.hidden||state.quest||p.hovering||sound?.state!=='running')return;
  const aboard=t.riders.includes(p.id),onTrack=t.blocked.includes(p.id);
  const range=distance(p,trainPose(t.distance));
  if(!aboard&&!onTrack&&range>20&&!nearTrain(p,t.distance,cars(t)))return;
  heard=true;
  const now=performance.now();
  if(now-lastHorn<3500)return;
  lastHorn=now;
  honk(sound,aboard||onTrack ? .074 : Math.max(.018,.073-.0027*range));
 }
 function unlock(){
  if(sound?.state==='running')return;
  try{
   sound??=new Audio();
   if(sound.state==='running')warn();
   else sound.resume().then(warn).catch(()=>{});
  }catch{} // The visual track warning also works without Web Audio.
 }
 if(Audio)for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true);
 function update(train){
  state.train=train;state.trainTime=performance.now();
  if(!train?.blocked.length)heard=false;
  else warn();
 }

 const bar=node('div','train-deck float'),info=node('div','train-info'),actions=node('div','train-keys');
 const heading=node('strong'),detail=node('small');
 bar.setAttribute('role','group');bar.setAttribute('aria-label','Train controls');
 info.setAttribute('role','status');
 info.append(heading,detail);bar.append(info,actions);
 let place,layout;
 function label(el,en,ko){
  if(el.textContent!==en)el.textContent=en;
  if(el.dataset.ko!==ko)el.dataset.ko=ko;
 }
 function control(action,en,ko,primary=false,locked=0){
  const b=btn(en+(locked?' · Lv.'+locked:''),ko,()=>send({type:'train',action}),primary?'solid':'');
  b.dataset.trainAction=action;b.disabled=!!locked;actions.append(b);
 }
 function render(pin,key,normal,force=false){
  const p=me(),t=state.train;
  if(!t||!p||p.hovering||p.seat||state.quest)return false;
  const d=trainDistance(state),riding=t.riders.includes(p.id),driving=t.driver===p.id;
  const blocking=t.blocked.includes(p.id),blocked=t.blocked.length>0,moving=inMotion(t);
  const close=riding||nearTrain(p,d,cars(t));
  if(!close&&!blocking&&distance(p,station)>=5.85)return false;

  // Retain lesson, quest and discovery buttons on foot. Keep the same train
  // buttons under a finger while the server broadcasts the train's position.
  const context=riding?'aboard':'walk/'+key;
  if(pin.firstElementChild!==bar||place!==context||force){
   if(pin.firstElementChild!==bar)pin.replaceChildren(bar);
   else for(const child of [...pin.children].slice(1))child.remove();
   if(!riding)normal?.();
   place=context;
  }
  const count=t.riders.length,nick=state.people.get(t.driver)?.nick;
  const seconds=Math.ceil((lapLength-d)/trainSpeed);
  const metres=Math.round(distance(p,trainPose(d)));
  const [title,ko]=blocking?['Step off the track','선로에서 비켜 주세요.']:
   blocked?['Track blocked','선로에 사람이 있어 잠시 멈췄어요.']:
   !close&&moving?['Train in ~'+seconds+' s','기차가 약 '+seconds+'초 뒤에 도착해요.']:
   !close?['Stopped · '+metres+' m','기관차가 '+metres+'m 떨어진 곳에 멈춰 있어요.']:
   !count?['Train ready','기차에 탈 수 있어요.']:
   [moving?'Moving':'Stopped',moving?'운행 중':'정차 중'];
  const [note,hint]=blocking?['Auto-move after 5 s','5초 후 자동으로 선로 옆으로 이동해요.']:
   driving&&blocked?['Resumes when clear','선로가 비면 자동으로 다시 출발해요.']:
   driving&&!t.running?['Start within 45 s','45초간 출발하지 않으면 운전 권한이 해제돼요.']:
   driving?['You’re driving','운전 중입니다. 역에서 한 바퀴 운행을 마치면 운전 권한을 넘겨요.']:
   nick?['Driver · '+nick,'기관사 · '+nick]:
   !close?['Walk up to a car','객차 가까이 다가가면 탑승할 수 있어요.']:
   ['No driver','아직 기관사가 없어요. 10레벨부터 먼저 선택한 사람이 운전해요.'];
  const aboard=close&&!blocked&&count;
  label(heading,title+(aboard?' · '+count+' aboard':''),ko+(aboard?' · '+count+'명 탑승':''));
  label(detail,note,hint);
  const signal=blocked?'blocked':moving?'moving':'stopped';
  if(bar.dataset.signal!==signal)bar.dataset.signal=signal;
  const lv=level(p.xp);
  const next=[close,riding,driving,!!t.driver,t.running,moving,lv>=3,lv>=10].join('/');
  if(layout===next)return true;
  layout=next;actions.replaceChildren();
  if(!close)return true;
  if(driving){
   if(t.running)control('stop','Stop','운전 권한을 유지하고 정차하기',true);
   else control('start','Start','마을 외곽을 한 바퀴 돌아 들꽃 역으로 출발하기',true);
   control('release','Release','기차를 세우고 운전 권한을 넘긴 뒤 승객으로 남기');
  }
  if(!t.driver)control('drive','Drive','10레벨부터 선착순으로 운전하기',riding,lv<10?10:0);
  if(riding)control('leave',moving?'Jump off':'Leave',moving?'점프해서 내리기 · 3레벨부터':'기차에서 내리기',!driving&&!!t.driver,moving&&lv<3?3:0);
  else control('board',moving?'Jump on':'Board',moving?'점프해서 타기 · 3레벨부터':'기차 타기',true,moving&&lv<3?3:0);
  return true;
 }
 function reset(){
  state.train=null;state.trainTime=0;place=layout=null;
  heard=false;lastHorn=-Infinity;
  sound?.close().catch(()=>{});sound=null;
 }
 return {update,render,reset};
}
