import test from 'node:test';
import assert from 'node:assert/strict';
import {levels} from '../docs/academy/economy.js';
import {walkable} from '../docs/academy/land-map.js';
import {trainPose,trainSeat,trainSpeed,lapLength,railOffset} from '../docs/academy/train-route.js';
import {railway} from '../docs/academy/train-service.js';
import {createStudentPreview} from '../docs/academy/student.js';

function clock(t){
 t.mock.timers.enable({apis:['Date','setTimeout'],now:1800000000000});
 return n=>{for(let i=0;i<n;i++)t.mock.timers.tick(200)};
}
function trainWith(t,n){
 const advance=clock(t);
 const roster=Array.from({length:n},(_,i)=>({id:'r'+i,x:0,z:36,dir:1,xp:levels[9]}));
 const events=[],saved=[];
 const service=railway({players:()=>roster,emit:e=>events.push(e),save:s=>saved.push(s)});
 t.after(service.dispose);
 return {advance,roster,events,saved,snap:service.snapshot,do:(i,action)=>service.command(roster[i],action)};
}

test('first qualified driver wins, a stopped lease expires, and the loaded train completes one circuit',t=>{
 const r=trainWith(t,70);
 assert.equal(r.do(0,'drive'),undefined);
 assert.equal(r.do(1,'drive'),'trainBusy');
 assert.equal(r.do(1,'start'),'forbidden');
 assert.equal(r.do(0,'release'),undefined);
 assert.equal(r.do(1,'drive'),undefined);
 r.advance(225);
 assert.equal(r.snap().driver,null);
 assert.equal(r.do(0,'drive'),undefined);
 for(let i=2;i<70;i++)assert.equal(r.do(i,'board'),undefined);
 assert.equal(r.snap().riders.length,70);
 assert.equal(r.do(0,'start'),undefined);
 const writes=r.saved.length;
 const ticks=Math.ceil(5*lapLength/trainSpeed);
 r.advance(ticks-1);
 assert.deepEqual(r.snap().blocked,[]);
 assert.ok(r.snap().running&&r.snap().distance>lapLength-2);
 assert.equal(r.saved.length,writes,'no per-frame storage writes');
 r.advance(1);
 assert.deepEqual([r.snap().distance,r.snap().driver,r.snap().running],[0,null,false]);
 assert.equal(r.snap().riders.length,70);
 assert.equal(r.do(69,'drive'),undefined);
 assert.equal(r.do(69,'start'),undefined);
 r.advance(40);
 assert.equal(r.do(69,'leave'),undefined);
 assert.equal(r.snap().running,false);
 assert.equal(r.snap().driver,null);
 assert.equal(r.snap().riders.length,69);
});

test('moving riders need Jump, disembark from the correct carriage and do not stop another driver',t=>{
 const r=trainWith(t,16);
 r.roster[1].xp=0;
 r.roster[2].xp=levels[2];
 assert.equal(r.do(0,'drive'),undefined);
 assert.equal(r.do(1,'drive'),'trainDriver');
 assert.equal(r.do(1,'board'),undefined);
 assert.equal(r.do(0,'start'),undefined);
 assert.equal(r.do(1,'leave'),'trainJump');
 assert.equal(r.do(2,'board'),undefined);
 assert.deepEqual(r.events.at(-1),{type:'action',id:'r2',action:'jump'});
 for(let i=3;i<16;i++)assert.equal(r.do(i,'board'),undefined);
 r.advance(90);
 const {distance,riders,driver}=r.snap();
 const seat=trainSeat(distance,riders,driver,'r15');
 assert.equal(r.do(15,'leave'),undefined);
 const {x,z}=r.roster[15];
 assert.ok(walkable(x,z)&&railOffset(x,z)>2.5);
 assert.ok(Math.hypot(seat.x-x,seat.z-z)<4);
 assert.equal(r.events.at(-1).action,'jump');
 assert.equal(r.snap().running,true);
 assert.equal(r.do(0,'stop'),undefined);
 assert.equal(r.do(1,'leave'),undefined);
 assert.equal(r.events.at(-1).type,'train');
 assert.equal(r.do(0,'release'),undefined);
 assert.equal(r.do(15,'drive'),undefined,'a new qualified driver can board the rear of a stopped train');
});

test('independent obstruction clocks on a bend, automatic clearance and resumption',t=>{
 const r=trainWith(t,5);
 const [,a,b,flying,bystander]=r.roster;
 const point=trainPose(48);
 Object.assign(a,point);
 Object.assign(flying,trainPose(32),{hovering:true});
 Object.assign(bystander,{x:point.x-3*point.tz,z:point.z+3*point.tx});
 r.do(0,'drive');r.do(0,'start');
 for(let i=0;i<50&&!r.snap().blocked.length;i++)r.advance(1);
 const at=r.snap().distance;
 assert.deepEqual(r.snap().blocked,[a.id]);
 assert.ok(at>42&&at<46);
 r.advance(9);Object.assign(b,point);
 r.advance(1);assert.deepEqual(r.snap().blocked,[a.id,b.id]);
 r.advance(14);
 assert.equal(r.snap().distance,at);
 assert.equal(r.events.filter(e=>e.rail).length,0);
 r.advance(1);
 assert.deepEqual(r.snap().blocked,[b.id]);
 assert.ok(walkable(a.x,a.z)&&railOffset(a.x,a.z)>2.5);
 assert.ok(r.events.some(e=>e.rail&&e.id===a.id));
 assert.equal(r.snap().distance,at);
 r.advance(10);assert.deepEqual(r.snap().blocked,[]);
 assert.ok(walkable(b.x,b.z)&&railOffset(b.x,b.z)>2.5);
 r.advance(2);assert.ok(r.snap().distance>at);
 assert.equal(r.events.filter(e=>e.rail).length,2);
});

test('the local student can board from the station, run the train, jump off and dispose timers',async t=>{
 const advance=clock(t),events=[],preview=createStudentPreview(e=>events.push(e));
 preview.start();await Promise.resolve();
 assert.deepEqual(events[0].train,{distance:0,running:false,driver:null,riders:[],blocked:[]});
 const id=events[0].id;
 const send=async action=>{preview.send({type:'train',action});await Promise.resolve();return events.at(-1)};
 assert.equal((await send('drive')).reason,'trainNear');
 preview.send({type:'move',x:0,z:36,dir:1});
 assert.deepEqual((await send('board')).train.riders,[id]);
 assert.equal((await send('drive')).train.driver,id);
 assert.equal((await send('start')).train.running,true);
 advance(16);await Promise.resolve();
 assert.ok(events.at(-1).train.distance>0);
 assert.equal((await send('leave')).action,'jump');
 assert.equal(events.at(-2).train.driver,null);
 assert.equal(events.at(-3).rail,true);
 assert.equal((await send('drive')).train.driver,id);
 assert.equal((await send('start')).train.running,true);
 const before=events.length;
 preview.dispose();advance(40);await Promise.resolve();
 assert.equal(events.length,before);
});
