// node --test tests/course.test.cjs — exercise the actual browser scripts, no network.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../docs',name),'utf8');
const catalog=JSON.parse(read('course.json')), noop=()=>{};
const origin='https://example.test/lantern-cafe/';
class Node {
  constructor(tag){Object.assign(this,{tag,children:[],dataset:{},style:{},value:'',textContent:''})}
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(key,value){this[key]=value}
  querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)])}
  button(label){const b=this.querySelectorAll('button').find(c=>c.textContent===label);assert.ok(b,label);return b}
  showModal(){this.open=true}
  close(){this.open=false}
  click(){return this.onclick()}
  submit(){this.onsubmit({preventDefault:noop})}
  type(text){this.value=text;this.oninput()}
  getContext(){return new Proxy({},{get:()=>noop})}
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
  setPointerCapture(id){this.pointer=id}
  hasPointerCapture(id){return this.pointer===id}
  scrollIntoView(){}
}
function client(store=new Map(),items=catalog){
  const html=read('index.html');
  const ui=Object.fromEntries([...html.matchAll(/<(\w+) [^>]*?\bid="([^"]+)"/g)].map(([,tag,id])=>[id,new Node(tag)]));
  for(const [,name,value,label] of html.matchAll(/<button data-(mode|tab)="([^"]+)">([^<]+)/g)){
    const b=new Node('button');b.dataset[name]=value;b.textContent=label;
    ui[name==='tab'?'courseNav':'modes'].append(b);
  }
  const sent=[],opened=[];
  const openStudy=(...args)=>opened.push(args);
  const window={addEventListener:(type,listener)=>window['on'+type]=listener,cafeStudy:{pause:noop,open:openStudy,canTravel:()=>true},
    cafeLessons:{close:noop,progress:()=>({routes:{done:true},dp:{done:false}})}};
  const ctx=vm.createContext({window,URL,location:new URL(origin+'#room=example'),setTimeout:noop,
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    document:{getElementById:id=>ui[id],createElement:tag=>new Node(tag)},
    fetch:async url=>{assert.equal(url,'course.json');return {json:async()=>structuredClone(items)}}});
  for(const f of ['course.js','commons.js'])vm.runInContext(read(f),ctx,{filename:f});
  const commons=window.initCommons({openStudy,send:msg=>sent.push(structuredClone(msg)),online:()=>true,
    announce:noop,pause:noop,modeNames:{focus:'방해 금지',question:'질문 모드',chat:'일상 대화'}});
  return {ui,commons,opened,sent,window,body:ui.courseBody,course:window.cafeCourse};
}
test('Ask only accepts the currently open isolated reading. No draft or profile in reading messages.',async()=>{
  const {window,course,body}=client(), seen=[];
  window.cafeAsk={open:msg=>seen.push(msg)};
  await course.open('notes','tide-01');
  const [viewer]=body.querySelectorAll('iframe'),sent=[];
  viewer.contentWindow={postMessage:m=>sent.push(Object.keys(m))};
  body.button('AI에게 물어보기').click();
  assert.deepEqual(sent,[['type']]);
  const e={origin:'null',source:viewer.contentWindow,data:{type:'cafe-ask',payload:{
    content:'누적 시간이 가장 짧은 섬',unit:'wall',kind:'과제 미션',draft:'secret',name:'private',question:'이유는?'}}};
  window.onmessage({...e,source:{}});
  window.onmessage({...e,origin:'https://example.net'});
  assert.equal(seen.length,0);
  window.onmessage(e);
  assert.equal(seen[0].unit,'routes');assert.equal(seen[0].kind,'HTML 자료');
  assert.equal(seen[0].content,e.data.payload.content);
  assert.ok(!('draft' in seen[0]||'name' in seen[0]));
  body.button('관련 과제').click();window.onmessage(e);
  assert.equal(seen.length,1);
  const [editor]=body.querySelectorAll('textarea');editor.type('세 번째 조건부터');
  body.button('AI에게 물어보기').click();
  assert.equal(seen[1].draft,editor.value);assert.equal(seen[1].kind,'과제 미션');
  assert.ok(!seen[1].context.includes(editor.value));
});
test('Catalog opens local HTML in isolated frames and rejects outside paths',async()=>{
  const {course,body}=client();
  for(const [i,item] of catalog.entries()){
    await course.open('notes');
    const tiles=body.querySelectorAll('button');
    assert.equal(tiles.length,catalog.length);tiles[i].click();
    const [frame]=body.querySelectorAll('iframe');
    assert.equal(frame.sandbox,'allow-scripts');assert.equal(frame.src,origin+item.read);
    assert.equal(frame.title,item.readingTitle);frame.onload();
    body.button('관련 과제').click();assert.equal(body.querySelectorAll('h3')[0].textContent,item.title);
  }
  for(const read of ['https://example.org/materials/x.html','materials/../index.html']){
    const c=client(new Map(),[{...catalog[0],read}]);
    await c.course.open('notes');c.body.querySelectorAll('button')[0].click();
    assert.equal(c.body.querySelectorAll('iframe').length,0);
  }
});
test('Draft and checklist survive dismissal and reload. Editing reopens a finished mission.',async()=>{
  const store=new Map(), c=client(store), item=catalog[0];
  await c.course.open('missions');c.body.querySelectorAll('button')[0].click();
  c.body.querySelectorAll('textarea')[0].type('내 풀이');
  c.body.button('완료로 표시').click();assert.ok(c.body.button('완료로 표시'));
  const checks=c.body.querySelectorAll('input');
  assert.equal(checks.length,item.checklist.length);
  checks.forEach(box=>{box.checked=true;box.onchange()});
  c.ui.closeCourse.click();assert.equal(c.ui.course.open,false);
  await c.course.open('missions',item.id);c.body.button('완료로 표시').click();
  const again=client(store);await again.course.open('missions',item.id);
  assert.ok(again.body.button('다시 작성하기'));
  const [editor]=again.body.querySelectorAll('textarea');
  assert.equal(editor.value,'내 풀이');editor.type('수정');
  assert.ok(again.body.button('완료로 표시'));assert.equal(again.sent.length,0);
});
test('Private space remembers the note, background, and avatar placement without sharing',async()=>{
  const store=new Map(), c=client(store);
  await c.course.open('room');c.body.button('별고래가 지나는 밤').click();
  c.body.querySelectorAll('textarea')[0].type('내일 할 일');
  const stage=c.body.children[0];
  stage.onpointerdown({button:0,pointerId:1,clientX:41,clientY:70});stage.onlostpointercapture();
  const again=client(store);await again.course.open('room');
  const [back,avatar]=again.body.querySelectorAll('img');
  assert.equal(back.src,'art/cafe3d.png');assert.equal(avatar.style.left,'41%');assert.equal(avatar.style.top,'70%');
  assert.equal(again.body.querySelectorAll('textarea')[0].value,'내일 할 일');
  assert.equal(c.sent.length,0);
});
test('Focus suppresses chat. Acknowledged mode enables chat and unread tracking.',()=>{
  const {ui,commons,sent}=client();commons.welcome('focus',[]);
  const msg={name:'종이',mode:'chat',text:'같이 풀까요?'};
  commons.message(msg,false);assert.ok(ui.unread.hidden);
  ui.modes.button('일상 대화').click();assert.deepEqual(sent.shift(),{type:'mode',mode:'chat'});
  assert.ok(ui.say.hidden);commons.setMode('chat');commons.message(msg,false);
  assert.equal(ui.unread.textContent,'1');ui.talk.click();assert.ok(ui.unread.hidden);
  assert.equal(ui.talkStream.querySelectorAll('p')[0].textContent,msg.text);
  ui.sayText.value=' 답장 ';ui.say.submit();assert.deepEqual(sent.shift(),{type:'chat',text:'답장'});
  commons.message({...msg,text:'답장'},true);assert.equal(ui.sayText.value,'');
  commons.setMode('focus');assert.ok(ui.say.hidden);assert.equal(ui.talkStream.children.length,0);
});
test('Paper boats require explicit publication, retain sketch and replay, and block stale revisions',()=>{
  const {ui,commons,sent,window,opened}=client();commons.welcome('question',[]);
  const draft={lesson:'routes',text:'〔지도 7-0-st-st〕 지름길이 있을까요?'};
  window.cafePostcard(draft);assert.equal(ui.noteText.value,draft.text);assert.equal(sent.length,0);
  ui.scribble.onpointerdown({button:0,pointerId:1,clientX:50,clientY:50});
  ui.scribble.onpointerup({pointerId:1});
  const first={rev:1,now:0,name:'별',text:'먼저 쓴 글'};
  commons.board([first]);ui.writeNote.submit();
  assert.equal(sent.length,0);assert.match(ui.postFeedback.textContent,/새 판/);
  ui.writeNote.submit();ui.writeNote.submit();
  assert.deepEqual(sent,[{type:'revise',base:1,sketch:[[150,80]],...draft}]);
  commons.error('conflict');assert.equal(ui.noteText.value,draft.text);
  const second={...first,...draft,rev:2};commons.board([first,second],true);
  assert.equal(ui.noteText.value,'');ui.boardList.button('종이배 열기 · 조수의 군도').click();
  assert.deepEqual(opened,[['routes',draft.text]]);assert.equal(ui.commons.open,false);
  ui.board.click();ui.boardList.button('이 판에서 복원').click();
  assert.equal(ui.noteText.value,first.text);assert.equal(sent.length,1);
  ui.writeNote.submit();assert.equal(sent[1].base,2);
});
