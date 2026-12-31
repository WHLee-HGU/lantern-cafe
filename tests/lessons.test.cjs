// node --test tests/lessons.test.cjs
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const engine=require('../docs/lessons.js');
const src=readFileSync(join(__dirname,'../docs/lessons.js'),'utf8');

test('All bridge settings, including the crossing and the four-minute tie',()=>{
  for(const rope of [false,true]) for(let d=1;d<=9;d++){
    const all=engine.routes(d,rope);
    assert.deepEqual(all.map(r=>r.total),rope?[d,10,5,4,13]:[d,10,5]);
    assert.equal(Math.min(...all.map(r=>r.total)),Math.min(d,rope?4:5));
  }
  assert.deepEqual(engine.routes(4,true).filter(r=>r.total===4).map(r=>r.id),['st','sbpt']);
});
test('Stable merge takes the left tie first and drains without more comparisons',()=>{
  for(const variant of [0,1,2]){
    const last=engine.merge(variant,10);
    assert.equal(last.count,[5,3,5][variant]);
    const numbers=last.output.map(o=>o.value);
    assert.deepEqual(numbers,numbers.slice().sort((x,y)=>x-y));
    assert.equal(numbers.length,6);
    assert.ok(last.done);
    for(let n=0;n<last.count;n++){
      const s=engine.merge(variant,n);
      assert.equal(s.output.length,n);
      assert.equal(s.next,last.output[n].side);
      assert.equal(s.done,false);
    }
  }
  assert.deepEqual(engine.merge(0,5).output.filter(o=>o.value===4).map(o=>o.side),[0,1]);
});
test('Every DP choice is unique. The blocked grid excludes every path through its cloud.',()=>{
  for(const variant of [0,1,2]){
    const {values,width,targets,block}=engine.grid(variant);
    assert.equal(values.at(-1),[6,4,20][variant]);
    if(block!==-1)assert.equal(values[block],0);
    targets.forEach((t,n)=>{
      const result=values[t-1]+values[t-width];
      const options=engine.choices(values[t],n);
      assert.equal(new Set(options).size,4);
      assert.ok(options.includes(result));
    });
  }
});
test('Only valid snapshots are replayed and a friend still needs to make the last decision',()=>{
  const runs={
    routes:{direct:7,rope:true,first:'st',choice:'sbpt'},
    wall:{variant:0,minutes:4,phase:2},merge:{variant:1,step:3},dp:{variant:0,step:4}
  };
  for(const [id,run] of Object.entries(runs)){
    assert.deepEqual(engine.decode(id,engine.encode(id,run)),run);
    const {text,lesson}=engine.postcard(id,run);
    assert.equal(lesson,id);
    assert.ok(text.length<=150);
    const received=engine.receive(id,'질문! '+text);
    assert.ok(received);
    assert.notDeepEqual(received,run);
  }
  for(const [id,token] of [['routes','7-0-st-sbpt'],['dp','0-9'],['merge','0-7'],['wall','0-7-2'],['wall','7-4-1'],['bogus','0-0']])
    assert.equal(engine.decode(id,token),null);
  assert.equal(engine.receive('routes','〔지도 7-0-st-st〕').first,'st');
  assert.equal(engine.receive('merge','〔지도 7-0-st-st〕'),null);
  assert.deepEqual(engine.cleanDrawing([[0,0,960,540],['<svg>',1,5,5],[1,2,3,999],[-3,4,0,0],[1,1]]),[[0,0,960,540]]);
});

// Exercise the real modal actions with only the browser focus and layout APIs stubbed.
function book(store=new Map()) {
  let modal,stand=0,sent,course,asked;
  const pane={scrollTop:0,focus(){},querySelector(){return {focus(){},scrollIntoView(){}}}};
  const dialog={
    listeners:{},open:false,setAttribute(){},
    addEventListener(type,fn){this.listeners[type]=fn},
    querySelector(q){if(q==='.aw-body')return pane; return {scrollIntoView(){}}},
    querySelectorAll(){return []},
    showModal(){this.open=true},close(){this.open=false}
  };
  const window={
    cafePostcard(msg){sent=msg},cafeCourse:{open(key){course=key}},cafeAsk:{open(data){asked=structuredClone(data)}}
  };
  const document={createElement(){return dialog},body:{append(el){modal=el}}};
  const localStorage={getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v)};
  vm.runInNewContext(src,{window,document,localStorage});
  const api=window.cafeLessons;
  function open(lesson,text){api.open({lesson,text,seatName:'창가 1',onStand(){stand++}})}
  function click(act){
    assert.ok(pane.innerHTML.includes('data-act="'+act+'"')||modal.innerHTML.includes('data-act="'+act+'"'),'missing '+act);
    modal.listeners.click({target:{dataset:{act},closest(){return this}}});
  }
  function change(select,value){modal.listeners.change({target:{dataset:{select},value}})}
  return {api,open,click,change,pane,stand:()=>stand,sent:()=>sent,course:()=>course,asked:()=>asked};
}
test('Only exercises offer AI hints. The prompt contains the current puzzle, never a path, guess, post or drawing.',()=>{
  const store=new Map([['lantern-cafe:atlas-v1',JSON.stringify({drawing:[[938,466,904,512]]})]]);
  const {api,open,click,change,pane,asked,sent}=book(store);
  const ask=unit=>{
    assert.match(pane.innerHTML,/aria-haspopup="dialog">AI에게 물어보기/);
    const before=pane.innerHTML;
    click('ask');
    assert.ok(api.isOpen());assert.equal(before,pane.innerHTML);assert.equal(sent(),undefined);
    const data=asked();
    assert.deepEqual(Object.keys(data).sort(),['content','context','kind','question','title','unit']);
    assert.equal(data.unit,unit);assert.equal(data.kind,'실습');
    for(const key of ['content','context','title','question'])assert.match(data[key],/[가-힣]/);
    assert.doesNotMatch(JSON.stringify(data),/창가|비밀|https?:|〔|938|→|<|>/);
    return data;
  };
  open();assert.doesNotMatch(pane.innerHTML,/AI에게 물어보기/);
  click('desk');assert.doesNotMatch(pane.innerHTML,/AI에게 물어보기/);
  open('routes','〔지도 8-1-st-sbt〕 비밀 https://example.org');
  assert.equal(asked(),undefined);
  const path=ask('routes');
  assert.match(path.context,/직통 다리는 8분.*줄다리는 열려/);
  click('path-spbt');click('paper');assert.deepEqual(ask('routes'),path);
  click('rope');change('direct',3);assert.match(ask('routes').context,/직통 다리는 3분.*닫혀/);
  open('wall');change('variant',1);
  const wall=ask('wall');
  assert.match(wall.context,/각각 2분, 4분/);
  change('minutes',8);click('prove');assert.deepEqual(ask('wall'),wall);
  change('minutes',7);click('prove');
  const condition=ask('wall');
  assert.match(condition.content,/어떤 조건/);
  assert.doesNotMatch(JSON.stringify(condition),/7분|같은 양수/);
  click('claim-1');assert.deepEqual(ask('wall'),condition);
});
test('AI hints follow the current merge fronts and grid target, including ties, clouds and finished states',()=>{
  const {open,click,change,asked}=book();
  const ask=()=>{click('ask');return asked()};
  open('merge');const first=ask();
  assert.match(first.context,/\[1, 4, 7\].*\[2, 4, 9\]/);
  click('take-1');assert.deepEqual(ask(),first);
  click('take-0');click('take-1');
  const tie=ask();
  assert.match(tie.context,/\[4, 7\].*\[4, 9\]/);
  assert.match(tie.question,/안정성/);assert.doesNotMatch(tie.question,/왼쪽/);
  for(const s of [0,1,0])click('take-'+s);
  assert.match(ask().question,/비교 횟수/);
  change('variant',2);assert.match(ask().context,/\[2, 5, 8\]/);
  open('dp');const start=ask();
  assert.match(start.content,/2열 2행/);
  click('sum-3');assert.deepEqual(ask(),start);
  click('sum-2');assert.match(ask().content,/3열 2행/);
  change('variant',1);const cloud=ask();
  assert.match(cloud.context,/가로 4칸, 세로 3칸.*2열 2행은 먹구름/);
  assert.match(cloud.content,/3열 2행/);assert.match(cloud.question,/막힌 방향/);
  change('variant',0);for(const n of [2,3,3,6])click('sum-'+n);
  const end=ask();assert.match(end.question,/중복 계산/);assert.doesNotMatch(JSON.stringify(end),/6가지|undefined/);
});
test('All four studies playable end to end, with saved desk, replay and seated callback',()=>{
  const store=new Map();
  const {api,open,pane,click,change,stand,sent,course}=book(store);
  open();
  assert.match(pane.innerHTML,/학습 목록/);
  click('course-missions');assert.equal(course(),'missions');assert.ok(!api.isOpen());
  open();click('course-room');assert.equal(course(),'room');
  open('routes','〔지도 7-0-st-st〕');
  assert.match(pane.innerHTML,/종이배에 그린 길/);
  click('path-st');assert.equal(api.progress().routes.done,false);
  click('paper');click('post');assert.equal(sent().lesson,'routes');
  click('path-spt');assert.equal(api.progress().routes.done,true);
  click('rope');click('path-sbpt');
  change('direct',4);click('path-st');assert.match(pane.innerHTML,/같은 시간에 닿는 길/);
  click('go-wall');change('minutes',3);click('prove');
  assert.equal(api.progress().wall.done,false);
  change('minutes',4);click('prove');click('claim-0');assert.equal(api.progress().wall.done,false);
  click('claim-1');assert.equal(api.progress().wall.done,true);
  click('go-merge');click('take-1');
  assert.match(api.postcard().text,/수문 0-0/);
  for(const side of [0,1,0,1,0])click('take-'+side);
  assert.equal(api.progress().merge.done,true);
  click('go-dp');click('hint');
  for(const n of [2,3,3,6])click('sum-'+n);
  assert.equal(api.progress().dp.done,true);
  click('desk');click('mark-routes');click('explain-dp');
  assert.match(pane.innerHTML,/아기 고래가 돌아왔어요/);
  click('stand');assert.equal(stand(),1);assert.equal(api.isOpen(),false);
  const reloaded=book(store);
  reloaded.open('desk');
  assert.ok(Object.values(reloaded.api.progress()).every(r=>r.done && r.read));
  assert.ok(reloaded.api.progress().routes.mark);
  assert.ok(reloaded.api.progress().dp.explain);
});
