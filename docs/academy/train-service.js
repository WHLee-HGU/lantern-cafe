import {levels} from './economy.js';
import {coachCount,lapLength,nearTrain,railExit,trainPose,trainSeat,trainSpeed} from './train-route.js';

const clearAfter=5000,claimTimeout=45000,checkEvery=200,syncEvery=3000;

// Test in the tangent frame of the nose, including the braking distance.
// An avatar alongside a carriage must be able to jump on without braking it.
function inFront(p,nose){
 const dx=p.x-nose.x,dz=p.z-nose.z;
 const forward=dx*nose.tx+dz*nose.tz;
 return forward>=-2.4&&forward<=2.6&&Math.abs(dx*nose.tz-dz*nose.tx)<=1.8;
}

// One source of authority for the classroom and the isolated student preview.
// The train moves along an arc, never accepting a client position, clock or XP.
// Only state changes need persistence. The next frame is computed on each device.
export function railway({players,emit,relocated=()=>{},save=()=>{},restored}){
 const online=new Set(players().map(p=>p.id));
 const riders=new Set((restored?.riders||[]).filter(id=>online.has(id)));
 let driver=riders.has(restored?.driver)?restored.driver:null;
 let distance=online.size?(restored?.distance??0):0,running=!!driver&&!!restored.running;
 let lease=restored?.lease??0;
 let timer,last=Date.now(),lastSync=last;
 const blocked=new Map(),cleared=new Map();
 const snapshot=()=>({distance,driver,riders:[...riders],running,blocked:[...blocked.keys()]});
 function publish(persist=true){
  const train=snapshot();
  if(persist)save({...train,lease});
  emit({type:'train',train});
  lastSync=Date.now();
 }
 function dispose(){
  clearTimeout(timer);timer=undefined;
 }
 function schedule(){
  dispose();
  if(running)timer=setTimeout(tick,checkEvery);
  else if(driver)timer=setTimeout(()=>{park(true);publish()},Math.max(0,lease-Date.now()));
 }
 function park(release){
  running=false;blocked.clear();cleared.clear();
  if(release)driver=null;
  lease=driver?Date.now()+claimTimeout:0;
  schedule();
 }
 function moveAside(p,origin,obstruction){
  const {x,z}=railExit(origin,distance);
  Object.assign(p,{x,z});
  if(obstruction)cleared.set(p.id,Date.now()+1000);
  relocated(p);
  emit({type:'move',id:p.id,x,z,dir:p.dir,rail:true});
 }
 function checkTrack(people,now){
  const nose=trainPose(distance+3);
  const ahead=new Set();
  let changed=false;
  for(const p of people){
   if(p.seat||p.hovering||riders.has(p.id)||!inFront(p,nose))continue;
   if(!blocked.has(p.id)){blocked.set(p.id,now);changed=true}
   if(now-blocked.get(p.id)>=clearAfter)moveAside(p,p,true);
   else ahead.add(p.id);
  }
  for(const id of blocked.keys())if(!ahead.has(id)){blocked.delete(id);changed=true}
  for(const [id,until] of cleared)if(until<=now)cleared.delete(id);
  return changed;
 }
 function tick(){
  const now=Date.now(),people=players();
  if(!people.some(p=>p.id===driver)){
   riders.delete(driver);park(true);publish();return;
  }
  // A suspended preview tab or a delayed timer cannot sweep through a pedestrian.
  const elapsed=Math.max(0,Math.min(350,now-last));last=now;
  const waiting=blocked.size>0;
  const changed=checkTrack(people,now);
  if(!blocked.size&&!waiting){
   distance+=trainSpeed*elapsed/1000;
   if(distance>=lapLength){
    distance=0;park(true);publish();return;
   }
  }
  if(changed||now-lastSync>=syncEvery)publish(false);
  schedule();
 }
 function command(p,action){
  // Use the position at receipt, not the previous timer sample. Otherwise a
  // simultaneous rush to board could pull the train back by a metre per rider.
  if(running&&Date.now()>last)tick();
  const id=p.id,moving=running&&!blocked.size;
  let jump=false;
  if(action==='board'||action==='drive'){
   if(action==='drive'){
    if(!(p.xp>=levels[9]))return 'trainDriver';
    if(driver)return 'trainBusy';
   }
   if(!riders.has(id)){
    const coaches=coachCount(riders.size-(driver?1:0));
    if(p.seat||p.hovering||!nearTrain(p,distance,coaches))return 'trainNear';
    if(moving&&!(p.xp>=levels[2]))return 'trainJump';
    riders.add(id);blocked.delete(id);jump=moving;
   }else if(action==='board')return 'invalid';
   if(action==='drive'){driver=id;park(false)}
  }else if(action==='leave'){
   if(!riders.has(id))return 'invalid';
   if(moving&&!(p.xp>=levels[2]))return 'trainJump';
   const origin=trainSeat(distance,[...riders],driver,id);
   riders.delete(id);jump=moving;
   if(driver===id)park(true);
   moveAside(p,origin,false);
  }else{
   if(!['start','stop','release'].includes(action))return 'invalid';
   if(driver!==id)return 'forbidden';
   if(action==='start'){
    if(running)return 'invalid';
    running=true;last=Date.now();lease=0;
    checkTrack(players(),last);schedule();
   }else{
    if(action==='stop'&&!running)return 'invalid';
    park(action==='release');
   }
  }
  publish();
  if(jump)emit({type:'action',id,action:'jump'});
 }
 function depart(id){
  cleared.delete(id);
  const riding=riders.delete(id);
  if(!riders.size&&(distance||riding)&&!players().length){
   distance=0;park(true);publish();return;
  }
  if(!riding)return;
  if(id===driver)park(true);
  publish();
 }
 function restrict(id,{type,action,x,z}){
  if(riders.has(id)&&(type==='move'||type==='stand'||type==='sit'||type==='collect'||type==='action'&&action==='hover'))return 'trainRide';
  // Late walking packets can still carry the position from before a forced step aside.
  if((type==='move'||type==='stand')&&cleared.get(id)>Date.now()&&inFront({x,z},trainPose(distance+3)))return 'railClear';
 }
 if(driver&&!running&&lease<=last)driver=null;
 schedule();
 return {snapshot,command,depart,restrict,dispose};
}
