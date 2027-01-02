import test from 'node:test';
import assert from 'node:assert/strict';
import {closeReports,observe,periodOK,termInfo,termReport,termWeek} from '../cloud/term.js';

function memory(){
  const kv=new Map();
  kv.put=(key,value)=>kv.set(key,value);
  kv.list=({prefix})=>new Map([...kv].filter(([key])=>key.startsWith(prefix)));
  return kv;
}
const students=(section,n=5)=>Array.from({length:n},(_,i)=>({
  id:'test-account-'+section+i,section,role:'student',nick:'Private nickname'
}));
const kst=date=>Date.parse('2027-'+date+'T00:00:00+09:00');
const start=kst('03-01'),mid=kst('04-26'),end=kst('06-21'),purge=kst('09-01');
const group=(report,section='All')=>report.groups.find(g=>g.section===section);
const unit=(g,i)=>g.units.find(u=>u.unit===i);
const pulse=(kv,p,week,now,values=[5,4,3,2,1])=>observe(kv,p,'pulse',{week,values},now);

test('KST boundaries exclude pre-class testing, staff, unknown sections and activity after week 16',()=>{
  const kv=memory(),[p]=students('A');
  assert.equal(start,Date.parse('2027-02-28T15:00:00Z'));
  for(const [now,w] of [[start-1,0],[start,1],[kst('03-08')-1,1],[kst('03-08'),2],
    [mid-1,8],[mid,9],[end-1,16],[end,0],[purge,0]])assert.equal(termWeek(now),w);
  for(const invalid of ['MID','all','constructor',null,1]){
    assert.equal(periodOK(invalid),false);
    assert.equal(termReport(kv,invalid,start),null);
  }
  assert.deepEqual(termReport(kv,'mid',start-1),{
    term:'2027-1',period:'mid',start:'2027-03-01',through:'2027-04-25',asOf:null,status:'scheduled',groups:[]
  });
  for(const now of [start-1,end,purge]){
    assert.equal(termInfo(kv,p,now).termTracking,false);
    assert.equal(observe(kv,p,'visit',{},now),false);
  }
  for(const other of [...['professor','ta1','ta2'].map(role=>({...p,role})),{...p,section:'C'}]){
    assert.equal(observe(kv,other,'visit',{},start),false);
    assert.equal(termInfo(kv,other,kst('03-08')).pulseWeek,null);
    assert.equal(termInfo(kv,other,start).termTracking,false);
  }
  for(const i of [-1,23,'2',2.5])assert.equal(observe(kv,p,'lab',{unit:i},start),false);
  assert.equal(observe(kv,p,'journal',{unit:1,kind:'unknown'},start),false);
  assert.equal(kv.size,0);
  assert.deepEqual(termInfo(kv,p,mid-1),{termTracking:true,termPeriod:'mid',pulseWeek:null});
  assert.equal(termInfo(kv,p,mid).termPeriod,'final');
  const live=termReport(kv,'mid',mid-1);
  assert.equal(live.status,'live');assert.equal(live.asOf,'2027-04-25');
  assert.equal(termReport(kv,'mid',mid).status,'closed');
  assert.equal(termReport(kv,'final',end-1).status,'live');
  assert.equal(termReport(kv,'final',end).status,'closed');
});

test('late computation excludes later arrivals from midterm, retains all 16 weeks and earliest pass outcomes',()=>{
  const kv=memory(),a=students('A'),b=students('B');
  const journal=(p,kind,now=start,i=11)=>observe(kv,p,'journal',{unit:i,kind},now);
  for(const p of a){
    assert.equal(observe(kv,p,'visit',{},start),true);
    assert.equal(observe(kv,p,'visit',{},start),false);
    const kind=p===a[0]?'attempt':'mission';
    assert.equal(journal(p,kind),true);
    assert.equal(journal(p,kind),false);
    journal(p,'mission',kst('03-08'));
    journal(p,'attempt',mid);
  }
  for(const kind of ['lab','quest','report','reflection','makeup']){
    assert.equal(journal(a[0],kind),true);
    assert.equal(journal(a[0],kind),false);
  }
  for(const event of ['ask','help']){
    assert.equal(observe(kv,a[0],event,{text:'Private question'},start),true);
    assert.equal(observe(kv,a[0],event,{},start),false);
  }
  for(const p of b)journal(p,'mission',mid);
  journal(b[0],'quest',end-1,22);
  const half=termReport(kv,'mid',end),full=termReport(kv,'final',end);
  const h=group(half),f=group(full);
  assert.equal(h.students,5);assert.equal(h.active,5);assert.equal(h.weeks.length,8);
  assert.equal(group(half,'B').suppressed,true);
  assert.deepEqual(h.weeks[0],{week:1,students:5,active:5,reviewers:0,seated:0,askers:1,helpers:1});
  assert.equal(h.weeks[2].students,0);
  assert.deepEqual(unit(h,11),{unit:11,lab:1,attempted:5,firstPass:4,mission:5,quest:1,
    report:1,reflection:1,reviewers:0,makeup:1});
  assert.equal(full.through,'2027-06-20');assert.equal(full.asOf,full.through);
  assert.equal(f.students,10);assert.equal(f.active,10);assert.equal(f.weeks.length,16);
  assert.equal(f.weeks[8].active,10);assert.equal(f.weeks[15].active,1);
  assert.equal(unit(f,11).attempted,10);assert.equal(unit(f,11).firstPass,9);
  assert.equal(unit(f,22).quest,1);assert.equal(unit(f,22).firstPass,null);
  assert.doesNotMatch(JSON.stringify([...kv.values()]),/Private nickname|Private question/);
});

test('review days use KST, deduplicate across units and count the same weekday in a different week',()=>{
  const kv=memory(),a=students('A');
  for(const p of a)observe(kv,p,'visit',{},start);
  const review=(p,unit,now,afterSeat=false)=>observe(kv,p,'lab',{unit,afterSeat},now);
  assert.equal(review(a[0],0,start),true);
  assert.equal(review(a[0],0,kst('03-02')-1,true),false,'no seat to associate');
  assert.equal(review(a[0],1,kst('03-02')-1),true); // same day, second unit
  assert.equal(review(a[1],0,kst('03-02')-1),true);
  assert.equal(review(a[1],0,kst('03-02')),true); // two KST days, same UTC date
  for(const day of ['03-01','03-08'])review(a[2],0,kst(day));
  const result=group(termReport(kv,'mid',kst('03-08')));
  assert.equal(result.active,3);assert.equal(result.reviewers,3);assert.equal(result.repeatReviewers,2);
  assert.deepEqual(result.weeks.map(w=>w.reviewers),[3,1]);
  assert.deepEqual(result.units.map(u=>[u.unit,u.reviewers]),[[0,3],[1,1]]);
});

test('both seat conditions require five distinct learners each, even when repeated weeks reach five',()=>{
  for(const near of [true,false]){
    const kv=memory(),a=students('A',10),next=kst('03-08');
    const seat=(p,side,now,review)=>{
      assert.equal(observe(kv,p,'seat',{near:side},now),true);
      assert.equal(observe(kv,p,'seat',{near:!side},now),false);
      if(review){
        const action=afterSeat=>observe(kv,p,'lab',{unit:1,afterSeat},now);
        assert.equal(action(false),true);
        assert.equal(action(true),true,'a later review can qualify after the seat');
        assert.equal(action(true),false);
      }
    };
    for(let i=0;i<9;i++)seat(a[i],i<5?near:!near,start,i<3||i===5);
    seat(a[5],!near,next,false);
    assert.equal(group(termReport(kv,'mid',next)).context,null);
    seat(a[9],!near,next,true);
    assert.deepEqual(group(termReport(kv,'mid',next)).context,near?
      {near:5,nearReview:3,solo:6,soloReview:2}:{near:6,nearReview:2,solo:5,soloReview:3});
  }
});

test('small section, first-pass and seat results cannot be recovered by subtraction from pooled results',()=>{
  const kv=memory(),a=students('A',10),b=students('B',10);
  const enroll=(p,near)=>{
    observe(kv,p,'seat',{near},start);
    observe(kv,p,'journal',{unit:2,kind:'mission'},start);
  };
  const report=()=>termReport(kv,'mid',start);
  for(const p of a.slice(0,4))observe(kv,p,'visit',{},start);
  assert.deepEqual(group(report()),{section:'All',suppressed:true});
  a.forEach((p,i)=>enroll(p,i<5));
  enroll(b[0],true);
  for(const section of ['A','B'])assert.deepEqual(group(report(),section),{section,suppressed:true});
  assert.equal(unit(group(report()),2).firstPass,null);
  assert.equal(group(report()).context,null);
  for(const p of b.slice(1))observe(kv,p,'visit',{},start);
  const partial=report();
  assert.equal(unit(group(partial,'A'),2).firstPass,10);
  assert.equal(unit(group(partial,'B'),2).firstPass,null);
  assert.equal(unit(group(partial),2).firstPass,null);
  assert.ok(group(partial,'A').context);assert.equal(group(partial,'B').context,null);
  assert.equal(group(partial).context,null);
  b.slice(1).forEach((p,i)=>enroll(p,i<4));
  const complete=group(report());
  assert.equal(unit(complete,2).firstPass,20);
  assert.deepEqual(complete.context,{near:10,nearReview:0,solo:10,soloReview:0});
});

test('a measured zero first-pass count stays numeric after all learners retry successfully',()=>{
  const kv=memory(),a=students('A');
  for(const p of a){
    const submit=kind=>observe(kv,p,'journal',{unit:3,kind},start);
    assert.equal(submit('attempt'),true);
    assert.equal(submit('mission'),true);
    assert.equal(submit('attempt'),false);
    assert.equal(submit('mission'),false);
  }
  const result=unit(group(termReport(kv,'mid',mid)),3);
  assert.equal(result.firstPass,0);assert.equal(result.mission,5);assert.equal(result.attempted,5);
});

test('pulse accepts valid answers once in weeks 2, 7 and 15, stores only counts and suppresses small cells',()=>{
  const kv=memory(),a=students('A'),b=students('B'),w2=kst('03-08'),w7=kst('04-12'),w15=kst('06-07');
  for(const p of [...a,...b])observe(kv,p,'visit',{},start);
  assert.equal(pulse(kv,a[0],1,start),false);
  assert.equal(pulse(kv,a[0],7,w2),false);
  for(const values of [null,[],[1,2,3,4,5,1],[0,1,2,3,4],[6,1,2,3,4],[1.2,1,2,3,4],['5',1,2,3,4]])
    assert.equal(pulse(kv,a[0],2,w2,values),false);
  for(const [week,now] of [[2,w2],[7,w7],[15,w15]]){
    for(const p of a){
      assert.equal(termInfo(kv,p,now).pulseWeek,week);
      assert.equal(pulse(kv,p,week,now),true);
      assert.equal(termInfo(kv,p,now).pulseWeek,null);
      assert.equal(pulse(kv,p,week,now,[1,1,1,1,1]),false);
    }
  }
  for(const p of b.slice(0,4))pulse(kv,p,2,w2,[3,3,4,4,5]);
  const partial=termReport(kv,'mid',w7);
  assert.deepEqual(group(partial,'B').pulse,[]);
  assert.deepEqual(group(partial).pulse,[]); // No live differencing of answers.
  assert.deepEqual(group(termReport(kv,'mid',w7+7*86400000)).pulse.map(s=>s.week),[7]);
  assert.deepEqual(group(partial,'A').pulse[0],
    {week:2,responses:5,presence:5,norm:5,motivation:0,pressure:0,avoidance:0});
  pulse(kv,b[4],2,w2,[3,3,4,4,5]);
  const half=group(termReport(kv,'mid',end)),full=group(termReport(kv,'final',end));
  assert.deepEqual(half.pulse.map(s=>s.week),[2,7]);
  assert.deepEqual(full.pulse.map(s=>s.week),[2,7,15]);
  assert.deepEqual(full.pulse[0],{week:2,responses:10,presence:5,norm:5,motivation:5,pressure:5,avoidance:5});
  for(const [key,raw] of kv)if(key.includes(':learner:')){
    assert.deepEqual(JSON.parse(raw).weeks[2],{units:{},pulse:true});
  }
  assert.doesNotMatch(JSON.stringify([...kv.values()]),/5,4,3,2,1|3,3,4,4,5/);
});

test('closing and September 1 cleanup are idempotent and preserve both frozen anonymous reports',()=>{
  for(const delayed of [false,true]){
    const kv=memory(),a=students('A');
    kv.put('unrelated:learner:example','keep');
    for(const p of a)pulse(kv,p,2,kst('03-08'));
    if(!delayed){
      closeReports(kv,mid);
      const frozen=termReport(kv,'mid',mid);
      assert.equal(group(frozen).active,0);
      group(frozen).active=999;
      observe(kv,a[0],'lab',{unit:1},start); // replay must not change an already frozen copy
      assert.equal(group(termReport(kv,'mid',mid)).active,0);
    }
    for(const p of a)observe(kv,p,'lab',{unit:2},end-1);
    if(!delayed)closeReports(kv,purge-1);
    assert.ok([...kv.keys()].some(k=>k.includes('test-account-')));
    assert.ok([...kv.keys()].some(k=>k.includes(':pulse:')));
    closeReports(kv,purge);
    assert.equal(kv.get('unrelated:learner:example'),'keep');
    assert.doesNotMatch(JSON.stringify([...kv]),/test-account-|:pulse:|Private nickname/);
    const after=[...kv];
    closeReports(kv,purge);closeReports(kv,purge+1);
    const h=group(termReport(kv,'mid',purge)),f=group(termReport(kv,'final',purge));
    assert.equal(h.active,0);assert.equal(h.pulse[0].responses,5);
    assert.equal(f.active,5);assert.equal(f.reviewers,5);
    assert.deepEqual([...kv],after);
  }
});
