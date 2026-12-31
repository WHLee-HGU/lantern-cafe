// node --test tests/rewards.test.cjs
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const read=require('node:fs').readFileSync;
const vm=require('node:vm');
const src=read(require('node:path').join(__dirname,'../docs/rewards.js'),'utf8');

class Element {
  constructor(){
    this.dataset={};this.classList=new Set();this.classList.remove=this.classList.delete;
    this.elements=new Map();this.children=[];this.scrollTop=0;this.textContent='';
  }
  set innerHTML(html){this.markup=html;this.children=[]}
  get innerHTML(){return this.markup}
  setAttribute(key,value){this[key]=value}
  addEventListener(key,fn){this[key]=fn}
  querySelector(q){
    if(!this.elements.has(q))this.elements.set(q,new Element());
    return this.elements.get(q);
  }
  querySelectorAll(){return []}
  showModal(){this.open=true}
  close(){this.open=false}
  append(child){
    if(child.parentNode)child.parentNode.children=child.parentNode.children.filter(el=>el!==child);
    child.parentNode=this;this.children.push(child);
  }
}
function app(){
  const root=new Element(),window={},sent=[],notices=[],people=new Map();
  const byId=id=>root.querySelector('#'+id);
  const document={createElement:()=>new Element(),body:root,getElementById:byId,
    querySelector:q=>q==='dialog[open]'?root.children.find(el=>el.open):null};
  let timer=null,online=true;
  vm.runInNewContext(src,{window,document,setTimeout:fn=>(timer=fn),clearTimeout:id=>{if(id===timer)timer=null}});
  const api=window.initRewards({people,getMe:()=>people.get('me'),pause(){},
    send:req=>online&&sent.push(structuredClone(req)),announce:s=>notices.push(s)});
  const dlg=root.children[0];
  const press=dataset=>dlg.click({target:{closest:()=>({dataset})}});
  const wallet=(xp,coins,drink='',earned=[])=>api.wallet({xp,coins,drink,earned});
  return {api,people,sent,notices,byId,window,document,wallet,dlg,press,getTimer:()=>timer,offline:()=>{online=false},
    panel:dlg.querySelector('.rw-content'),msg:dlg.querySelector('.rw-notice'),open:()=>byId('rewards').onclick()};
}
test('Five level thresholds, icons, rewards, and the max-level meter',()=>{
  const a=app();a.open();
  for(const [xp,lv] of [[0,1],[59,1],[60,2],[149,2],[150,3],[299,3],[300,4],[449,4],[450,5],[910,5]]){
    a.wallet(xp,42);assert.equal(a.byId('rankLevel').textContent,'Lv.'+lv);
    assert.equal(a.byId('balance').textContent,'42');
    assert.equal((a.panel.innerHTML.match(/class="rw-cup"/g)||[]).length,5);
  }
  assert.match(a.dlg.querySelector('.rw-meter').innerHTML,/aria-valuenow="100"/);
  assert.ok(a.dlg.querySelector('.rw-glitter').classList.has('celebrate'));
  a.wallet(910,42,'',['solve:routes','read:merge','mission:dp']);a.press({tab:'awards'});
  assert.equal((a.panel.innerHTML.match(/class="rw-earned"/g)||[]).length,3);
  assert.match(a.panel.innerHTML,/5분마다 5 XP와 2코인/);
});
test('Every drink checks XP and balance, submits once, and waits for confirmation',()=>{
  const a=app();a.open();
  for(const [buy,xp,cost] of [['tea',0,5],['latte',60,10],['soda',150,15],['cocoa',300,25],['milky',450,40]]){
    if(xp){a.wallet(xp-1,cost);a.press({buy});assert.equal(a.sent.length,0)}
    a.wallet(xp,cost-1);a.press({buy});assert.equal(a.sent.length,0);
    a.wallet(xp,cost);a.press({buy});a.press({buy});
    assert.deepEqual(a.sent.splice(0),[{type:'buy',drink:buy}]);
    assert.equal(a.byId('balance').textContent,String(cost));
    a.wallet(xp,0,buy);assert.equal(a.byId('balance').textContent,'0');
    assert.match(a.msg.textContent,/주문 완료/);
    assert.ok(a.msg.textContent.includes(a.window.cafeDrinkLabel(buy)));
    a.press({buy});assert.equal(a.sent.length,0);
  }
  assert.equal(a.window.cafeDrinkLabel('invalid'),'');
});
test('Rejected orders and interrupted requests leave the confirmed wallet intact',()=>{
  const a=app();a.wallet(100,18);a.open();
  assert.equal(a.api.error('slow'),false);
  for(const reason of ['locked','coins','reward','slow']){
    a.press({buy:'tea'});assert.equal(a.api.error(reason),true);
    assert.equal(a.getTimer(),null);assert.equal(a.byId('balance').textContent,'18');
  }
  a.press({buy:'tea'});a.getTimer()();assert.match(a.msg.textContent,/늦어/);
  a.offline();a.press({buy:'tea'});assert.match(a.msg.textContent,/연결/);
});
test('Live standings use the current roster only, share ties, and render nicknames as text',()=>{
  const a=app();a.wallet(60,20);
  for(const [id,xp] of [['me',60],['<friend>',150],['another',150]])a.people.set(id,{id,name:id,xp});
  a.open();a.press({tab:'rank'});
  assert.match(a.panel.innerHTML,/XP와 코인은 수업 방마다/);
  const rows=()=>a.panel.children[0].children;
  assert.deepEqual(rows().map(r=>r.innerHTML.match(/(\d+)위/)[1]),['1','1','3']);
  assert.equal(rows()[2].className,'rw-self');
  assert.ok(rows().some(r=>r.querySelector('b').textContent==='<friend>'));
  assert.ok(rows().every(r=>!r.innerHTML.includes('<friend>')));
  a.people.delete('another');a.people.get('me').xp=250;a.api.rank();
  assert.equal(rows().length,2);assert.equal(rows()[0].className,'rw-self');
  a.press({action:'close'});assert.equal(a.dlg.open,false);
});
test('XP feedback stays within the active modal without opening the shop or moving focus',()=>{
  const a=app(), lesson=new Element(), course=new Element();
  a.document.body.append(lesson);a.document.body.append(course);
  a.wallet(0,0);lesson.showModal();a.wallet(60,20);
  const banner=lesson.children[0];
  assert.equal(banner.role,'status');assert.equal(banner['aria-live'],'polite');
  assert.equal(banner.textContent,'');a.getTimer()();
  assert.match(banner.textContent,/레벨 업!.*등불지기.*\+60 XP.*\+20코인/);
  assert.equal(a.notices.length,0);assert.ok(!a.dlg.open);
  a.getTimer()();assert.equal(banner.textContent,'');
  course.showModal();
  const input={closest:()=>course};a.document.activeElement=input;
  a.wallet(75,25);a.getTimer()();
  assert.equal(a.document.activeElement,input);
  assert.equal(lesson.children.length,0);assert.equal(course.children[0],banner);
  assert.match(banner.textContent,/\+15 XP.*\+5코인/);
  a.wallet(115,40);course.close();lesson.close();a.document.activeElement=null;
  a.getTimer()();assert.match(a.notices[0],/\+40 XP/);
  a.wallet(120,42);assert.match(a.notices[1],/\+5 XP/);
});
