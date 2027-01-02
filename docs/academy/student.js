import {needsReviewSeat} from './review-rule.js';
import {validHeight} from './flight-route.js';
import {addCompanion,walkWith} from './companion-rules.js';
import {placeNote,changeNote} from './wall-state.js?v=20';
import {completion} from './study-steps.js';
import {restSeats,resting} from './valley.js';
import {seats,worldBound} from './land-map.js?v=21';
import {railway} from './train-service.js';
import {indoorSeats,furniture} from './inn-map.js';
import {drinks,levels} from './economy.js';
import {presets} from './art.js?v=14';
import {directMessage,postQuestion,postAnswer,removePost,archivePage,validWeek,questionLimit,questionXP,answerXP} from './question-board.js?v=20';

const open=Array.from({length:23},(_,i)=>i);
const current=open.at(-1);
const awards=new Map([['read',[15,5]],['mission',[60,20]],['makeup',[30,10]],['quest',[40,15]]]);
const chairs=new Map(seats.map(s=>[s.id,{...s,dir:Number(s.id.slice(1))%2?-1:1}]));
for(const s of restSeats)chairs.set(s.id,s);
for(const s of indoorSeats){
 const {angle}=furniture[s.site].chairs.find(c=>c.id===s.id);
 chairs.set(s.id,{...s,dir:angle<0?-1:1});
}
const entry=()=>({read:false,mission:false,makeup:false,quest:false,attempts:0,rating:null,score:null,note:''});
const position=({x,z,dir})=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=120&&Math.abs(z)<=120&&(dir===1||dir===-1);
const memo=text=>typeof text==='string'&&text.length<=1200&&[...text].length<=600;
function messageText(text){
 if(typeof text!=='string'||text.length>640)return '';
 const plain=text.normalize('NFC').replace(/\s+/gu,' ').replace(/\p{C}/gu,'').replaceAll('<','＜').replaceAll('>','＞').trim();
 return [...plain].length<=160?plain:'';
}
function drawing(points=[]){
 if(!Array.isArray(points)||points.length>360)return null;
 const out=[];
 for(const point of points){
  if(!Array.isArray(point)||point.length!==2)return null;
  const [x,y]=point;
  if(x===-1&&y===-1){
   if(out.length&&out.at(-1)[0]!==-1)out.push([-1,-1]);
  }else{
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>300||y<0||y>160)return null;
   out.push([Math.round(x*10)/10,Math.round(y*10)/10]);
  }
 }
 if(out.at(-1)?.[0]===-1)out.pop();
 return out;
}
const student=(id,nick,avatar,mode,x,z,dir=1)=>({
 id,nick,avatar,mode,x,z,dir,role:'student',section:'A',seat:null,hovering:false,xp:0,drink:null,progress:0,quests:0
});
function sit(player,{id,x,z,dir}){
 delete player.altitude;
 Object.assign(player,{x,z,dir,seat:id,hovering:false});
}
function classmates(){
 const friends=[
  student('demo-1','Fern','bunny','focus',-1.86,-3.8),
  student('demo-2','Pip','fox','question',1.43,-4.6,-1),
  student('demo-3','Mochi','puff','chat',-5.9,-5.8,1)
 ];
 for(const [seat,nick,avatar,mode] of [['ic19','Clover','sprout','focus'],['is20','Maple','bear','chat'],['il9','Pebble','otter','question']]){
  const friend=student('demo-'+seat,nick,avatar,mode);
  sit(friend,chairs.get(seat));friends.push(friend);
 }
 return friends;
}

// One isolated preview per entry. No account, storage, or remote transport.
// Copy the snapshot before queueing it: the renderer moves its own avatar
// optimistically and the editor records pending drafts after send() returns.
export function createStudentPreview(receive,{sampleAlbum=false}={}){
 const self=student('demo-self','Scout','cat','chat',0,0);
 const peers=classmates();
 // Synthetic records make section filters, tied ranks and offline progress
 // testable without sending classroom traffic or creating any accounts.
 const roster=[...peers,student('demo-away','Basil','owl','chat',0,0)].map((p,j)=>{
  const count=[13,8,5,12,10,6,8][j];
  const units=Array.from({length:count},(_,i)=>[i,i<count-2?63:i===count-2?7:1]);
  p.section=j%2?'B':'A';p.xp=(count-2)*145+115+15;
  p.progress=p.quests=count-1;
  return {id:p.id,nick:p.nick,section:p.section,xp:p.xp,units};
 });
 const personal={journal:{},collection:[],albumComplete:false,companion:null,xp:levels[19],coins:300,drink:null,theme:'sage',notes:{},studyMinutes:0};
 self.xp=personal.xp;
 if(sampleAlbum){
  // Explicit demo link only. Other previews start with an empty journal.
  for(const unit of [1,2,3,4,5,6,11])personal.journal[unit]={...entry(),read:true};
  personal.collection=[0,1,2,4];personal.companion=self.companion=4;
 }
 let online=false,disposed=false,notes=[],nextNote=0,studySince=null,studyTimer;
 for(const [i,slot,color,text] of [
  [0,0,0,'Meet me under the bell tower after class!'],
  [1,1,1,'What if the maze has two shortest paths?'],
  [2,3,2,'I found a tiny story near Lantern Café. Look for the glow.'],
  [3,4,3,'Study break tonight? Let’s watch the sky.']
 ])placeNote(notes,peers[i],{color,slot},{id:'sample-'+i,text,sketch:[]});
 function emit(message){
  const snapshot=JSON.stringify(message);
  queueMicrotask(()=>{if(!disposed)receive(JSON.parse(snapshot))});
 }
 const error=(reason='invalid')=>emit({type:'error',reason});
 const publish=()=>emit({type:'player',player:self});
 const train=railway({players:()=>[self,...peers],emit});
 function save(force=false){
  const entries=Object.values(personal.journal);
  const progress=entries.filter(r=>r.mission).length;
  const quests=entries.filter(r=>r.quest).length;
  const {xp,drink}=personal;
  if(force||xp!==self.xp||drink!==self.drink||progress!==self.progress||quests!==self.quests){
   Object.assign(self,{xp,drink,progress,quests});publish();
  }
  emit({type:'private',private:personal});
 }
 function credit(){
  if(!self.seat||resting(self.seat)||studySince===null)return false;
  const block=5*60000,count=Math.floor((Date.now()-studySince)/block);
  if(count<1)return false;
  studySince+=count*block;
  personal.studyMinutes+=5*count;personal.xp+=5*count;personal.coins+=2*count;
  return true;
 }
 // The preview never opens a socket, so it has no classroom heartbeat.
 // A seat change continues the same session. Stand and dispose end it.
 function startStudy(){
  studySince=Date.now();
  studyTimer=setInterval(()=>{if(online&&credit())save()},5*60000);
  studyTimer?.unref?.();
 }
 function stopStudy(){
  clearInterval(studyTimer);studyTimer=undefined;studySince=null;
 }
 function journal({unit,kind,score,answers,rating,note}){
  if(!open.includes(unit))return error();
  if(needsReviewSeat(self,open,current,unit,kind,personal.journal))return error('reviewSeat');
  const record=personal.journal[unit]??entry();
  if(kind==='work'){
   if(!Array.isArray(answers)||answers.length!==3||!answers.every(s=>typeof s==='string'&&s.length<=800))return error();
   record.answers=answers.map(s=>s.trim());
  }else if(kind==='assess'){
   if(rating==null&&note===undefined)return error();
   if(rating!=null&&(!Number.isInteger(rating)||rating<1||rating>4))return error();
   if(note!==undefined&&!memo(note))return error();
   if(rating!=null)record.rating=rating;
   if(note!==undefined)record.note=note.trim();
  }else if(kind==='quest'){
   if(score!==100)return error();
  }else if(['attempt','mission','makeup'].includes(kind)){
   if(!Number.isInteger(score)||score<0||score>100||(kind==='attempt'?score===100:score!==100))return error();
   if(kind==='makeup'&&!record.mission)return error('attempt');
   record.attempts++;record.score=score;
  }else if(kind!=='read')return error();
  const award=awards.get(kind);
  if(award&&!record[kind]){
   record[kind]=true;personal.xp+=award[0];personal.coins+=award[1];
  }
  personal.journal[unit]=record;save();
 }
 function home({theme,date,text}){
  if(theme===undefined&&date===undefined)return error();
  if(theme!==undefined){
   if(!['sage','sky','rose','amber'].includes(theme))return error();
   if(theme==='amber'&&personal.xp<levels[24])return error('locked');
  }
  if(date!==undefined||text!==undefined){
   if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
      new Date(date).toISOString().slice(0,10)!==date||!memo(text))return error();
   if(!text.trim())delete personal.notes[date];
   else{
    if(!(date in personal.notes)&&Object.keys(personal.notes).length>=366)return error('full');
    personal.notes[date]=text.trim();
   }
  }
  if(theme!==undefined)personal.theme=theme;
  save();
 }
 function profile({nick=self.nick,avatar=self.avatar}){
  if(typeof nick!=='string'||typeof avatar!=='string')return error('profile');
  nick=nick.trim().normalize('NFC');
  if(!nick||[...nick].length>16||/[<@>\p{C}\p{Zl}\p{Zp}]|\d{8}/u.test(nick))return error('profile');
  if(!presets.includes(avatar)&&(avatar.length>174786||!/^data:image\/png;base64,[a-zA-Z0-9+/]+={0,2}$/.test(avatar)))return error('profile');
  Object.assign(self,{nick,avatar});save(true);
 }
 function board(data){
  notes=notes.filter(n=>n.at+7*86400000>Date.now());
  if(data.type==='remove'||data.type==='moveNote'){
   const reason=changeNote(notes,self,data);if(reason)return error(reason);
  }else{
   const text=messageText(data.text),sketch=drawing(data.sketch);
   if(!sketch||(!text&&(!sketch.length||(data.text!==undefined&&data.text!==''))))return error();
   const reason=placeNote(notes,self,data,{id:'demo-note-'+(++nextNote),text,sketch});
   if(reason)return error(reason);
  }
  emit({type:'notes',notes});
 }
 // Example threads use the same week filters as the class. Keep every reply
 // local and leave the last question open for students to try a private answer.
 const questions=[],receipts=new Map(),week=8;
 let serial=0;
 const serialId=()=> 'example-'+(++serial);
 function example(who,when,prompt,respondent,reply,featured){
  const q=postQuestion(questions,serialId(),peers[who],prompt,when);
  q.at-=(week-when)*7*86400000;
  if(reply){
   postAnswer(q,serialId(),peers[respondent],reply);
   q.answers[0].at=q.at;
  }
  if(featured){
   const best=featured==='question'?q:q.answers[0];
   best.award={by:'Professor',at:q.at,xp:best===q?questionXP:answerXP};
  }
 }
 example(2,1,'Is counting seconds a fair way to compare algorithms?',0,'Count the same operation as input size grows. Wall time also depends on hardware.');
 example(4,2,'How can a loop with n iterations take more than linear time?',2,'If iteration i copies i items, the total is 1 + 2 + … + n. That grows quadratically.','question');
 example(3,4,'How do we test whether a sort is stable?',1,'Tag equal keys A and B. Sort [2A, 1, 2B] and check whether A still precedes B.');
 example(1,5,'Why does merge sort split the array in half?',3,'Balanced halves give logarithmic depth. Merging takes linear work per level.');
 example(5,7,'How can a greedy choice fail for coin change?',4,'Try coins 1, 3 and 4. For 6, greedy uses 4 + 1 + 1, but 3 + 3 uses only two coins.','answer');
 example(1,week,'Why does BFS find the shortest path in an unweighted graph?');
 const recent=()=>questions.slice(-questionLimit);
 function conversation(data){
  const {type,question}=data,q=questions.find(item=>item.id===question);
  const notify=()=>emit({type:'questions',questions:recent(),week});
  if(type==='removeQuestion'){
   if(!q)return error('missingQuestion');
   return removePost(questions,q,self,data.answer)?notify():error('forbidden');
  }
  if(self.mode==='focus')return error('focus');
  const text=messageText(data.text);
  if(!text)return error();
  if(type==='ask'){
   const when=data.week===undefined?week:data.week;
   if(!validWeek(when))return error();
   postQuestion(questions,serialId(),self,text,when);return notify();
  }
  if(type==='direct'){
   if(!data.to||data.to===self.id||question!==undefined)return error();
  }else{
   if(!q)return error('missingQuestion');
   if(q.author===self.id||data.to!==undefined)return error();
   if(type==='publishAnswer'){
    const record=receipts.get(data.answer);
    if(data.audience!=='class'||!record||record.receipt!==data.receipt||record.text!==text||record.question!==q.id)return error('forbidden');
    return postAnswer(q,data.answer,self,text)?notify():error();
   }
   if(data.audience==='class')return postAnswer(q,serialId(),self,text)?notify():error();
   if(data.audience!==undefined&&data.audience!=='private')return error();
  }
  const peer=peers.find(p=>p.id===(q?q.author:data.to));
  if(!peer)return error('away');
  if(peer.mode==='focus')return error('quiet');
  const packet=directMessage(self,peer,text,q);
  if(q){
   packet.answer=serialId();packet.receipt=serialId();
   receipts.set(packet.answer,packet);
   if(receipts.size>80)receipts.delete(receipts.keys().next().value);
  }
  emit(packet);
 }
 function dispatch(data){
  const {type,mode,action,x,z,dir,seat,drink}=data;
  const restricted=train.restrict(self.id,data);
  if(restricted==='railClear')return emit({type:'move',id:self.id,x:self.x,z:self.z,dir:self.dir,rail:true});
  if(restricted)return type==='move'?undefined:error(restricted);
  switch(type){
   case 'train':{
    const reason=train.command(self,action);
    if(reason)return error(reason);
    return;
   }
   case 'ping':
    if(credit())save();
    return emit({type:'pong'});
   case 'logout':
    stopStudy();train.dispose();online=false;return emit({type:'logout',reason:'logout'});
   case 'leaderboard':{
    const {id,nick,section,xp}=self;
    const units=Object.entries(personal.journal).map(([i,r])=>[Number(i),completion(r)]).filter(([,flags])=>flags);
    return emit({type:'leaderboard',members:[{id,nick,section,xp,units},...roster]});
   }
   case 'collect':case 'companion':{
    const reason=type==='collect'?addCompanion(personal,self,data.unit,open):walkWith(personal,data.unit);
    if(reason)return error(reason);
    self.companion=personal.companion;
    return save(type==='companion');
   }
   case 'profile':return profile(data);
   case 'journal':return journal(data);
   case 'home':return home(data);
   case 'mode':
    if(!['chat','focus','question'].includes(mode))return error();
    self.mode=mode;return publish();
   case 'move':
    // As in the classroom, movement is rendered immediately by this client.
    if(self.seat)return;
    if(!position(data))return error();
    if(data.altitude!==undefined){
     if(!self.hovering||!validHeight(data.altitude))return error();
     self.altitude=data.altitude;
    }
    Object.assign(self,{x,z,dir});return;
   case 'sit':{
    const chair=chairs.get(seat);
    if(!chair)return error();
    if(peers.some(p=>p.seat===seat))return error('taken');
    const earned=chair.rest&&credit();
    if(chair.rest)stopStudy();
    else if(!self.seat||resting(self.seat))startStudy();
    sit(self,chair);return earned?save(true):publish();
   }
   case 'stand':
    if(x!==undefined||z!==undefined||dir!==undefined){
     if(!position(data))return error();
     Object.assign(self,{x,z,dir});
    }
    const earned=credit();
    self.seat=null;self.hovering=false;delete self.altitude;stopStudy();
    return earned?save(true):publish();
   case 'action':
    if(action==='hover'&&data.active!==false&&self.seat)return error();
    if(self.hovering&&(action==='cancel'||action==='hover'&&data.active===false)){
     if(data.landing!=null){
      const l=data.landing;
      if(!position(l)||!worldBound(l.x,l.z))return error();
      Object.assign(self,{x:l.x,z:l.z,dir:l.dir});
     }
     delete self.altitude;
    }
    if(action==='hover'&&data.active!==undefined){
     if(typeof data.active!=='boolean')return error();
     self.hovering=data.active;return publish();
    }
    if(action==='cancel'&&self.hovering){self.hovering=false;publish()}
    if(!['wave','dance','jump','hover','cancel'].includes(action))return error();
    return emit({type:'action',id:self.id,action});
   case 'buy':{
    const item=drinks.find(d=>d[0]===drink);
    if(!item)return error();
    if(drink===personal.drink)return save();
    if(personal.xp<item[3])return error('locked');
    if(personal.coins<item[4])return error('coins');
    personal.coins-=item[4];personal.drink=drink;return save();
   }
   case 'chat':{
    if(self.mode==='focus')return error('focus');
    const text=messageText(data.text);
    if(!text||Object.keys(data).some(k=>k!=='type'&&k!=='text'))return error();
    return emit({type:'chat',id:self.id,nick:self.nick,text});
   }
   case 'direct':case 'ask':case 'answer':case 'publishAnswer':case 'removeQuestion':return conversation(data);
   case 'note':case 'moveNote':case 'remove':return board(data);
   case 'archive':{
    const result=archivePage(questions,data);
    if(!result||!Number.isSafeInteger(data.request))return error();
    return emit({type:'archive',request:data.request,...result});
   }
   case 'award':case 'setWeek':case 'fileQuestion':
   case 'present':case 'release':case 'gift':return error('forbidden');
   default:return error();
  }
 }
 function start(){
  if(disposed||online)return false;
  online=true;
  emit({type:'welcome',id:self.id,players:[self,...peers],train:train.snapshot(),private:personal,open,current,notes,questions:recent(),week,live:null,stats:{}});
  return true;
 }
 function send(data){
  if(!online||disposed)return false;
  dispatch(data??{});return true;
 }
 function dispose(){stopStudy();train.dispose();disposed=true;online=false}
 return {start,send,dispose};
}
