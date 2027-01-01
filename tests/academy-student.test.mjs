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

test('lesson work, reflection, retry, field mission, and one-time awards remain private until shared',async()=>{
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
 const [{player},{private:saved}]=await request({type:'profile',nick:'Camellia',share:true,avatar:'dino'});
 assert.equal(saved.share,true);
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
 assert.deepEqual(notes[0].sketch,sketch);
 assert.deepEqual(await request({type:'remove',id:notes[0].id}),[{type:'notes',notes:[]}]);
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
