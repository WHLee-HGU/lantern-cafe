import test from 'node:test';
import assert from 'node:assert/strict';
import {createStudentPreview} from '../docs/academy/student.js';
import {walkable,seats} from '../docs/academy/land-map.js';
import {roomAt,indoorSeats} from '../docs/academy/inn-map.js';
import {level} from '../docs/academy/economy.js';

async function open(){
 const messages=[],preview=createStudentPreview(m=>messages.push(m));
 assert.equal(preview.start(),true);
 assert.equal(messages.length,0,'delivery runs after the editor stores its pending draft');
 await Promise.resolve();
 const welcome=messages.shift();
 async function request(data){
  assert.equal(preview.send(data),true);
  assert.equal(messages.length,0);
  await Promise.resolve();
  return messages.splice(0);
 }
 return {welcome,preview,request};
}
const failure=reason=>[{type:'error',reason}];

test('resting settles study credit once and starts a fresh clock on the next study seat',async t=>{
 let now=10000000;
 t.mock.method(Date,'now',()=>now);
 const {request,preview}=await open();
 await request({type:'sit',seat:'c1'});now+=301000;
 const rest=await request({type:'sit',seat:'b1'});
 assert.equal(rest[0].player.seat,'b1');
 assert.equal(rest[1].private.studyMinutes,5);
 now+=900000;await request({type:'sit',seat:'b8'});now+=300000;
 assert.equal((await request({type:'stand'})).length,1);
 await request({type:'sit',seat:'b2'});now+=400000;
 await request({type:'sit',seat:'c2'});now+=300001;
 const stand=await request({type:'stand'});
 assert.equal(stand[1].private.studyMinutes,10);
 preview.dispose();
});

test('preview opens all public units with synthetic students and no credentials or visit data',async()=>{
 const {welcome:w,preview}=await open();
 assert.equal(w.type,'welcome');
 assert.equal('token' in w,false);
 assert.deepEqual(w.stats,{});
 assert.equal(w.live,null);
 assert.deepEqual(w.open,Array.from({length:23},(_,i)=>i));
 assert.equal(new Set(w.players.map(p=>p.id)).size,w.players.length);
 const self=w.players.find(p=>p.id===w.id);
 assert.equal(level(self.xp),20);
 assert.equal(self.xp,w.private.xp);
 assert.deepEqual([self.x,self.z,self.seat],[0,0,null]);
 assert.ok(w.players.every(p=>p.role==='student'&&!p.email&&!p.number));
 const nearby=w.players.filter(p=>p!==self&&!p.seat);
 assert.deepEqual(new Set(nearby.map(p=>p.mode)),new Set(['chat','question','focus']));
 assert.ok(nearby.every(p=>walkable(p.x,p.z)));
 const studying=w.players.filter(p=>p.seat);
 assert.deepEqual(new Set(studying.map(p=>roomAt(p.x,p.z).id)),new Set(['stars','cafe','library']));
 for(const p of studying)assert.ok(indoorSeats.some(s=>s.id===p.seat&&s.x===p.x&&s.z===p.z));
 assert.equal(preview.start(),false);
 preview.dispose();
});

test('classmates see completion even with old sharing disabled, never the work or ratings',async()=>{
 const {welcome:w,request}=await open();
 const item=(kind,fields={})=>request({type:'journal',unit:22,kind,...fields});
 assert.deepEqual(await item('makeup',{score:100}),failure('attempt'));
 assert.deepEqual(await item('work',{answers:['one']}),failure('invalid'));
 await item('work',{answers:['  State ','Proof','Cost']});
 await item('assess',{rating:3,note:' prefix '});
 assert.deepEqual(await item('assess',{rating:1,note:3}),failure('invalid'));
 await item('attempt',{score:0});
 await item('read');
 await item('mission',{score:100});
 await item('makeup',{score:100});
 await item('quest',{score:100});
 const [{private:personal}]=await item('quest',{score:100});
 assert.equal(personal.xp,w.private.xp+145);
 assert.equal(personal.coins,w.private.coins+50);
 assert.deepEqual(personal.journal[22],{read:true,mission:true,makeup:true,quest:true,attempts:3,rating:3,score:100,note:'prefix',answers:['State','Proof','Cost']});
 const [{player},{private:saved}]=await request({type:'profile',nick:'Camellia',share:false,avatar:'dino'});
 assert.equal('share' in saved,false);
 const [{type,members}]=await request({type:'leaderboard'});
 assert.equal(type,'leaderboard');
 assert.deepEqual(members.find(m=>m.id===w.id),{id:w.id,nick:'Camellia',section:'A',xp:personal.xp,units:[[22,63]]});
 assert.ok(members.some(m=>m.section==='B'));
 assert.ok(members.some(m=>!w.players.some(p=>m.id===p.id)));
 assert.doesNotMatch(JSON.stringify(members),/prefix|Proof|State|score|attempts|rating|answers/);
 assert.equal(player.nick,'Camellia');
 assert.equal(player.avatar,'dino');
 assert.equal(player.progress,1);assert.equal(player.quests,1);
 assert.equal('journal' in player,false);
 assert.deepEqual(await request({type:'profile',nick:'@'}),failure('profile'));
 for(const type of ['present','release','gift'])assert.deepEqual(await request({type}),failure('forbidden'));
});

test('movement, hover, cancellation, and seat changes follow the same order as the classroom client',async t=>{
 let time=1000;
 t.mock.method(Date,'now',()=>time);
 let tick,cleared=false;
 t.mock.method(globalThis,'setInterval',(fn,delay)=>{tick=fn;assert.equal(delay,300000);return 52});
 t.mock.method(globalThis,'clearInterval',id=>{assert.equal(id,52);cleared=true});
 const {welcome:w,request}=await open();
 const taken=w.players.find(p=>p.seat);
 const hover=active=>request({type:'action',action:'hover',active});
 assert.equal((await hover(true))[0].player.hovering,true);
 assert.deepEqual(await request({type:'move',x:3,z:2,dir:-1}),[]);
 const [{player:still}]=await request({type:'mode',mode:'question'});
 assert.deepEqual([still.x,still.z,still.dir,still.hovering],[3,2,-1,true]);
 const [off,cancel]=await request({type:'action',action:'cancel'});
 assert.equal(off.player.hovering,false);
 assert.deepEqual(cancel,{type:'action',action:'cancel',id:w.id});
 for(const action of ['wave','jump','dance','hover'])assert.deepEqual(await request({type:'action',action}),[{type:'action',action,id:w.id}]);
 await hover(true);assert.equal((await hover(false))[0].player.hovering,false);
 await hover(true);
 const [{player}]=await request({type:'sit',seat:seats[1].id,x:0,z:0});
 assert.deepEqual([player.x,player.z,player.dir,player.hovering],[seats[1].x,seats[1].z,-1,false]);
 assert.deepEqual(await hover(true),failure('invalid'));
 assert.deepEqual(await request({type:'sit',seat:taken.seat}),failure('taken'));
 assert.equal((await request({type:'mode',mode:'focus'}))[0].player.seat,seats[1].id);
 time+=240000;
 assert.equal((await request({type:'sit',seat:'ic0'}))[0].player.seat,'ic0');
 time+=60000;
 tick();
 const [earned]=await request({type:'ping'});
 assert.equal(earned.player.xp,w.private.xp+5);
 time+=300000;
 const [up,{private:total}]=await request({type:'stand',x:0,z:-31,dir:1});
 assert.deepEqual([up.player.seat,up.player.x,up.player.z],[null,0,-31]);
 assert.equal(total.studyMinutes,10);
 assert.equal(total.coins,w.private.coins+4);
 assert.equal(cleared,true);
});

test('chat echoes, sketches, drinks and a dated study note stay in one isolated preview',async()=>{
 const a=await open(),b=await open(),{request,welcome:w}=a;
 await request({type:'mode',mode:'focus'});
 assert.deepEqual(await request({type:'chat',text:'Hello'}),failure('focus'));
 await request({type:'mode',mode:'chat'});
 const [chat]=await request({type:'chat',text:'  a < b '});
 assert.deepEqual(chat,{type:'chat',id:w.id,nick:w.players[0].nick,text:'a ＜ b'});
 const sketch=[[0,0],[25,26],[-1,-1],[10,20]];
 const [{notes}]=await request({type:'note',text:'',sketch});
 assert.equal(w.notes.length,4);
 const mine=notes.at(-1);
 assert.deepEqual(mine.sketch,sketch);
 assert.equal(mine.slot,2);
 assert.deepEqual(await request({type:'moveNote',id:mine.id,slot:0}),failure('slotTaken'));
 assert.equal((await request({type:'moveNote',id:mine.id,slot:7}))[0].notes.at(-1).slot,7);
 assert.deepEqual(await request({type:'remove',id:mine.id}),[{type:'notes',notes:w.notes}]);
 assert.deepEqual(await request({type:'note',text:'',sketch:[[301,2]]}),failure('invalid'));
 const [cup,{private:balance}]=await request({type:'buy',drink:'milky'});
 assert.equal(cup.player.drink,'milky');
 assert.equal(balance.coins,w.private.coins-40);
 assert.equal((await request({type:'buy',drink:'milky'}))[0].private.coins,balance.coins);
 const date='2027-03-01';
 const [{private:room}]=await request({type:'home',date,text:' Try BFS ',theme:'sky'});
 assert.equal(room.notes[date],'Try BFS');
 assert.deepEqual(await request({type:'home',date:'2027-02-29',text:'bad'}),failure('invalid'));
 assert.deepEqual(await request({type:'home',theme:'amber'}),failure('locked'));
 assert.deepEqual((await request({type:'home',date,text:''}))[0].private.notes,{});
 const [{private:other}]=await b.request({type:'home',date,text:''});
 assert.deepEqual(other,b.welcome.private);
 assert.equal(other.theme,'sage');
 assert.equal(other.drink,null);
});

test('snapshots do not alias local state and disposal cancels queued events',async()=>{
 const messages=[],demo=createStudentPreview(m=>messages.push(m));
 demo.start();
 demo.send({type:'mode',mode:'focus'});
 demo.send({type:'mode',mode:'question'});
 await Promise.resolve();
 assert.deepEqual(messages.map(m=>m.player?.mode||m.players[0].mode),['chat','focus','question']);
 messages[0].private.coins=0;
 demo.send({type:'buy',drink:'tea'});
 await Promise.resolve();
 assert.ok(messages.at(-1).private.coins>0);
 const count=messages.length;
 demo.send({type:'chat',text:'bye'});
 demo.dispose();
 await Promise.resolve();
 assert.equal(messages.length,count);
 assert.equal(demo.send({type:'ping'}),false);
 assert.equal(demo.start(),false);
});

test('the isolated class preview supports private conversations, sample questions and deliberate publication',async()=>{
 const a=await open(),b=await open(),q=a.welcome.questions.at(-1);
 assert.ok(q&&q.text&&a.welcome.players.find(p=>p.id===q.author)?.mode==='question');
 assert.deepEqual(await a.request({type:'direct',to:'demo-1',text:'hello'}),failure('quiet'));
 const [dm]=await a.request({type:'direct',to:q.author,text:'hello'});
 assert.equal(dm.type,'direct');assert.equal(dm.to,q.author);assert.equal(dm.question,undefined);
 assert.deepEqual(await a.request({type:'chat',to:q.author,text:'hello'}),failure('invalid'));
 const question=q.id,text='BFS uses layers';
 const [reply]=await a.request({type:'answer',question,text});
 assert.equal(reply.type,'direct');assert.equal(reply.to,q.author);
 const packet={type:'publishAnswer',question,text,audience:'class',answer:reply.answer,receipt:reply.receipt};
 assert.deepEqual(await a.request({...packet,text:'hello'}),failure('forbidden'));
 const [shared]=await a.request(packet);
 assert.equal(shared.questions.at(-1).answers[0].text,text);
 assert.deepEqual(await b.request(packet),failure('forbidden'));
 const [mine]=await a.request({type:'ask',text:'What is a priority queue?'});
 assert.equal(mine.questions.at(-1).author,a.welcome.id);
 const [cleared]=await a.request({type:'removeQuestion',question:mine.questions.at(-1).id});
 assert.deepEqual(cleared.questions,shared.questions);
 a.preview.dispose();b.preview.dispose();
});

test('walkable clues lead to 23 distinct companions with one completion award in the isolated student preview',async()=>{
 const {habitats,canFind}=await import('../docs/academy/companion-rules.js');
 const {units}=await import('../docs/academy/lessons.js');
 const {threshold}=await import('../docs/academy/districts.js');
 const {benches,noticeBoard}=await import('../docs/academy/valley.js');
 const {request,welcome}=await open();
 assert.equal(habitats.length,units.length);
 assert.equal(habitats.length,23);
 assert.deepEqual(welcome.private.collection,[]);
 assert.deepEqual(await request({type:'companion',unit:1}),failure('locked'));
 assert.deepEqual(await request({type:'collect',unit:-1}),failure('invalid'));
 let xp=welcome.private.xp;
 for(const {x,z,unit,startX,approach} of habitats){
  const kind=['read','mission','quest'][unit%3];
  assert.equal(canFind(unit,{},welcome.open),unit===0);
  assert.ok(walkable(x,z));
  for(let step=0;step<=45;step++){
   const tz=z+approach*step/45;
   assert.ok(walkable(startX,tz),'walkable unit '+unit);
   assert.equal(threshold(startX,tz,id=>units[unit].site===id),null);
   assert.ok(![...benches,noticeBoard].some(b=>Math.abs(b.x-startX)<1.54&&Math.abs(b.z-tz)<.55));
  }
  if(unit){
   if(kind==='read')await request({type:'sit',seat:'il0'});
   const review=(await request({type:'journal',unit,kind,score:100})).at(-1).private;
   xp=review.xp;
   if(kind==='read')await request({type:'stand'});
  }
  await request({type:'move',x:startX,z:z+.7,dir:1});
  const result=(await request({type:'collect',unit})).at(-1).private;
  assert.equal(result.xp,xp+(unit===22?200:0));
  assert.equal(result.collection.length,unit+1);
  assert.equal(result.albumComplete,unit===22);
  assert.deepEqual((await request({type:'collect',unit})).at(-1).private,result);
 }
 assert.equal((await request({type:'companion',unit:0})).at(-1).private.companion,0);
 assert.equal((await request({type:'companion',unit:null})).at(-1).private.companion,null);
 assert.deepEqual((await open()).welcome.private.collection,[]);
});

test('preview requires a real review seat for earlier labs, make-up and replays',async()=>{
 const {request,welcome}=await open();
 const journal=(kind,unit=11)=>request({type:'journal',kind,unit,score:100});
 assert.equal(welcome.current,22);
 assert.ok((await journal('read',22)).at(-1).private.journal[22].read);
 for(const seat of [null,'ia0','b1']){
  if(seat)await request({type:'sit',seat});
  assert.deepEqual(await journal('read'),failure('reviewSeat'));
 }
 await request({type:'stand'});
 for(const kind of ['mission','quest']){
  assert.ok((await journal(kind)).at(-1).private.journal[11][kind]);
  assert.deepEqual(await journal(kind),failure('reviewSeat'));
 }
 assert.deepEqual(await journal('makeup'),failure('reviewSeat'));
 for(const seat of ['is0','ic0','il0','s0','c0','l0']){
  await request({type:'sit',seat});
  assert.ok((await journal('read')).at(-1).private.journal[11].read);
 }
 assert.ok((await journal('makeup')).at(-1).private.journal[11].makeup);
 await request({type:'stand'});
 assert.deepEqual(await journal('read'),failure('reviewSeat'));
});

test('the library preview searches public answers by week and keeps older questions beyond chat',async()=>{
 const {request,welcome,preview}=await open();
 const query={type:'archive',request:8,week:0,page:0,search:'',featured:false};
 assert.equal(welcome.week,8);
 const [shelf]=await request({...query,week:7,search:'COINS',featured:true});
 assert.equal(shelf.request,8);
 assert.equal(shelf.items.length,1);
 assert.equal(shelf.items[0].answers[0].award.xp,30);
 assert.ok(!shelf.items[0].text.includes('coins'));
 const [q]=await request({type:'ask',text:'A unique traversal',week:14});
 const id=q.questions.at(-1).id;
 for(let i=0;i<32;i++){
  const [r]=await request({type:'ask',text:'Sample '+i});
  assert.ok(r.questions.length<=30);
  assert.equal(r.questions.at(-1).week,8);
 }
 const [older]=await request({...query,week:14});
 assert.equal(older.total,1);assert.equal(older.items[0].id,id);
 const first=welcome.questions.at(-1);
 await request({type:'answer',question:first.id,text:'individual reply'});
 assert.equal((await request({...query,search:'individual reply'}))[0].total,0);
 for(const type of ['setWeek','fileQuestion','award']){
  assert.deepEqual(await request({type,week:3,question:id}),failure('forbidden'));
 }
 assert.deepEqual(await request({...query,week:17}),failure('invalid'));
 assert.deepEqual(await request({type:'ask',text:'Invalid',week:0}),failure('invalid'));
 preview.dispose();
});
