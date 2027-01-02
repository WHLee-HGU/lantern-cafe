import test from 'node:test';
import assert from 'node:assert/strict';
import {units,stepCount,renderLesson} from '../docs/academy/lessons.js';
import {outline} from '../docs/academy/overview-outline.js';
import {overviewTopic,isOverviewTopic} from '../docs/academy/course-overview.js';
import {sites} from '../docs/academy/land-map.js';
import {labs,buildTrace} from '../docs/academy/lessons-lab.js';
import {guides,pictures,locateQuestion} from '../docs/academy/lab-guide.js';

test('all 23 locations resolve and each lecture, mission and make-up has bilingual text and usable diagrams',()=>{
 assert.equal(units.length,23);
 assert.equal(new Set(units.map(u=>u.title)).size,23);
 const destinations=new Set(sites.map(s=>s.id));
 units.forEach((u,index)=>{
  assert.ok(destinations.has(u.site),u.site);
  assert.ok(u.title&&u.ko);
  assert.ok(stepCount(index)>=3);
  assert.equal(stepCount(index),u.steps.length);
  assert.notEqual(u.mission.head,u.makeup.head);
  for(const v of [...u.steps,u.mission,u.makeup]){
   assert.ok(v.head&&v.hko&&v.body&&v.bko,u.title);
   assert.match(v.art,/<(?:svg|div|span)/);
   assert.doesNotMatch(v.art,/NaN|undefined|(?:<script|javascript:)/i);
   assert.equal((v.art.match(/<svg/g)||[]).length,(v.art.match(/<\/svg>/g)||[]).length);
  }
  for(const v of [u.mission,u.makeup]){
   if(v.items){
    if(typeof v.rule!=='function')assert.deepEqual([...v.rule].sort(),v.items.map((_,i)=>i));
   }else{
    assert.ok(v.choices.length>=3);
    assert.ok(Number.isInteger(v.correct)&&v.correct>=0&&v.correct<v.choices.length);
    assert.equal(new Set(v.choices.map(c=>Array.isArray(c)?c[0]:c)).size,v.choices.length);
   }
  }
 });
});
test('the queue reaches all islands once and tie breaking keeps the distances',()=>{
 const bfs=units[11].steps;
 const scans=bfs.filter(s=>s.head.startsWith('Scan island '));
 assert.deepEqual(scans.map(s=>s.head.slice(-1)),[...'swrtxvuy']);
 const labels=s=>[...s.art.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(m=>m[1]);
 assert.deepEqual(labels(scans.at(-1)),['r','1','s','0','t','2','u','3','v','2','w','1','x','2','y','3']);
 const changed=bfs.find(s=>s.head.startsWith('Change only'));
 assert.deepEqual(labels(changed),labels(scans.at(-1)));
 assert.notEqual(changed.art,scans.at(-1).art);
 assert.equal(units[11].site,units[16].site);
});
test('insertion trace and two equally valid topological orders',()=>{
 assert.match(units[1].steps[5].art,/Δ = 3/);
 assert.deepEqual(units[1].mission.rule.map(i=>units[1].mission.items[i]),[4,12,21,27,38]);
 const valid=units[13].mission.rule;
 assert.equal(valid([2,1,3,0]),true);
 assert.equal(valid([3,2,0,1]),true);
 assert.equal(valid([3,1,0,2]),false);
 assert.equal(valid([0,3,2,1]),false);
});

// Parse only the fixed div/button contours needed to exercise navigation and
// retries in Node. Browser layout, WebGL and native dialog behavior stay out.
class Element {
 constructor(tag='div'){this.tag=tag;this.children=[];this.className='';this.dataset={}}
 get firstChild(){return this.children[0]}
 get isConnected(){return true}
 addEventListener(type,handler){this['on'+type]=handler}
 setAttribute(){}
 append(...nodes){this.children.push(...nodes.filter(n=>n instanceof Element))}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 querySelector(s){return this.querySelectorAll(s)[0]}
 querySelectorAll(s){
  const stack=this.children.slice(),found=[];
  while(stack.length){
   const node=stack.shift();
   if(node.tag===s||'.'+node.className===s)found.push(node);
   stack.unshift(...node.children);
  }
  return found;
 }
 set innerHTML(value){
  this.replaceChildren();
  const stack=[this];
  for(const [,close,tag,name] of value.matchAll(/<(\/?)(div|button)\b(?: class="([^"]*)")?[^>]*>/g)){
   if(close){stack.pop();continue}
   const child=new Element(tag);child.className=name||'';
   stack.at(-1).append(child);stack.push(child);
  }
  assert.equal(stack.length,1);
 }
 click(){if(!this.disabled)this.onclick?.()}
}
test('each concept has a matching original figure with two captions',()=>{
 assert.equal(pictures.length,guides.length);
 const arts=new Set();
 for(const [unit,g] of guides.entries()){
  assert.equal(pictures[unit].length,g.topics.length);
  for(const {art,en,ko} of pictures[unit]){
   assert.match(art,/<svg |class="alc-(?:lane|table)\b/);
   assert.doesNotMatch(art,/undefined|NaN/);
   assert.doesNotMatch(art,/<script|javascript:|onerror=/i);
   assert.match(en,/[a-z]/i);assert.match(ko,/[가-힣]/);
   assert.ok(!arts.has(art));arts.add(art);
  }
 }
 assert.equal(arts.size,78);
});

test('presenter navigation and practice feedback across every unit',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const root=new Element();
 for(const [unit,u] of units.entries()){
  const lab=renderLesson(root,{unit});
  assert.ok(root.querySelector('.study-guide'));
  assert.equal(root.querySelector('.alc-nav'),undefined);
  assert.equal(lab.snapshot().step,0);
  const button=title=>root.querySelectorAll('button').find(b=>b.textContent===title);
  button('→').click();const before=lab.snapshot();root.scrollTop=210;
  button('Concepts').click();
  const shell=root.firstChild;
  assert.equal(shell.dataset.view,'concept');
  const key=key=>shell.onkeydown({key,target:{closest:()=>false},preventDefault(){},stopPropagation(){}});
  assert.equal(root.scrollTop,0);
  key('ArrowRight');assert.equal(lab.snapshot().topic,1);
  key('PageUp');assert.equal(lab.snapshot().topic,0);
  button('Topics ▾').click();assert.equal(root.querySelector('.guide-index').hidden,false);
  key('Escape');assert.equal(root.querySelector('.guide-index').hidden,true);
  assert.equal(lab.snapshot().topic,0);
  key('Escape');assert.equal(root.scrollTop,210);
  assert.deepEqual(lab.snapshot(),before);
  button('Concepts').click();
  const links=root.querySelector('.guide-index').querySelectorAll('button');
  assert.ok(links.length>=u.steps.length+3);
  for(const [i,b] of links.entries()){
   button('Topics ▾').click();b.click();assert.equal(lab.snapshot().topic,i);
   assert.equal(root.querySelector('.guide-index').hidden,true);
   assert.ok(root.querySelector('.concept-figure').firstChild);
   assert.equal(root.querySelector('.guide-topic').firstChild.textContent,b.textContent);
  }
  button('← Back to lab').click();assert.deepEqual(lab.snapshot(),before);
  assert.equal(lab.snapshot().topic,-1);
  for(const mode of ['mission','makeup']){
   const q=u[mode],grades=[];
   renderLesson(root,{unit,mode,onResult:g=>grades.push(g)});
   const actions=root.querySelector('.alc-choices');
   if(q.items){
    const [,tiles,buttons]=actions.children;
    const [undo,check]=buttons.children;
    const good=typeof q.rule==='function'?[3,0,2,1]:q.rule;
    check.click();
    for(const i of [...good].reverse())tiles.children[i].click();
    check.click();
    for(let i=0;i<good.length;i++)undo.click();
    for(const i of good)tiles.children[i].click();
    check.click();check.click();
   }else{
    actions.children[(q.correct+1)%q.choices.length].click();
    actions.children[q.correct].click();
    actions.children[q.correct].click();
   }
   assert.deepEqual(grades,[false,true],u.title+' '+mode);
   assert.ok(actions.querySelectorAll('button').every(button=>button.disabled));
  }
 }
});

test('only a seated student actively manipulating an earlier lab sends one minimal review event per visit',async t=>{
 const previous=globalThis.document,ids={};
 globalThis.document=Object.assign(new Element(),{
  createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),
  getElementById:id=>ids[id]??=new Element()
 });
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const {classrooms}=await import('../docs/academy/classroom.js');
 const {panel,body}=ids;
 panel.showModal=()=>{panel.open=true};
 const state={open:[11,12],current:11,personal:{journal:{}},termTracking:true};
 const student={role:'student',seat:'ic0'},events=[];
 const study=classrooms({state,me:()=>student,send:message=>{events.push(message);return true}});
 const click=label=>body.querySelectorAll('button').find(b=>b.textContent===label).click();
 let advance;
 t.mock.method(globalThis,'setTimeout',(fn,ms)=>{if(ms===880)advance=fn});
 study.openLab(11);click('→');
 state.current=12;click('→'); // A newly released topic doesn't turn an open lab into a return visit.
 for(const flag of [false,undefined,'true']){
  state.termTracking=flag;study.openLab(11);click('→');
 }
 state.termTracking=true;
 for(const role of ['professor','ta1']){
  student.role=role;study.openLab(11);click('→');
 }
 student.role='student';state.preview=true;study.openLab(11);click('→');
 state.preview=false;study.openLab(11);
 student.seat=null;click('→');student.seat='il0';
 state.live={unit:11,lab:{input:labs[11].samples[0],step:1}};
 study.follow();state.live.lab.step++;study.onPresent(false);
 state.live=null;study.clearSession();
 study.openLab(11);click('Concepts');click('← Back to lab');click('Show why');
 click('Case 1');
 const form=body.querySelector('.lab-fields'),field=form.querySelector('input');
 const apply=()=>form.onsubmit({preventDefault(){}});
 apply();field.value='invalid';apply();
 click('Play');advance();click('Pause');
 assert.deepEqual(events,[]);
 click('→');click('→');click('Case 2');
 const review={type:'reviewAction',unit:11};
 assert.deepEqual(events,[review]);
 study.openLab(11);
 assert.deepEqual(events,[review],'restoring the saved case does not count');
 click('Case 1');click('→');
 assert.deepEqual(events,[review,review]);
 study.openLab(11);
 const data=body.querySelector('.lab-fields');
 data.querySelector('input').value='sr rv';data.onsubmit({preventDefault(){}});
 assert.deepEqual(events,[review,review,review]);
});

test('lecturer lab controls, whole-trace playback, scrub, editing and read-only in-place following',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const timers=new Map(),sent=[];
 let time=0,id=0;
 t.mock.method(performance,'now',()=>time);
 t.mock.method(globalThis,'setTimeout',(fn,ms)=>{timers.set(++id,{fn,at:time+ms});return id});
 t.mock.method(globalThis,'clearTimeout',id=>timers.delete(id));
 const tick=till=>{
  for(;;){
   const soonest=[...timers.entries()].filter(([,t])=>t.at<=till).sort((a,b)=>a[1].at-b[1].at)[0];
   if(!soonest)break;
   timers.delete(soonest[0]);time=soonest[1].at;soonest[1].fn();
  }
  time=till;
 };
 const root=new Element();
 const inside=(name,el=root)=>el.querySelector('.'+name);
 const useButton=(text,el=root)=>el.querySelectorAll('button').find(b=>b.textContent===text);
 renderLesson(root,{unit:11,onLab:data=>sent.push(data)});
 assert.equal(useButton('Interactive lab'),undefined);
 inside('guide-pace').firstChild.checked=false;
 assert.equal(sent.length,1);
 assert.equal(sent[0].step,0);
 const count=inside('lab-count');
 assert.match(count.textContent,/^1 \/ /);
 const follower=new Element();
 const controller=renderLesson(follower,{unit:11,lab:sent[0],following:true});
 assert.equal(follower.querySelectorAll('button').length,0);
 assert.ok(follower.querySelectorAll('input').every(i=>i.disabled));
 const outer=follower.firstChild;
 for(let i=0;i<4;i++)useButton('→').click();
 assert.equal(sent.length,1);
 tick(340);
 assert.equal(sent.at(-1).step,4);
 assert.equal(controller.follow(sent.at(-1)),true);
 assert.equal(follower.firstChild,outer);
 assert.equal(inside('lab-count',follower).textContent,count.textContent);
 useButton('↤').click();tick(700);
 useButton('Play').click();tick(1600);
 assert.equal(sent.at(-1).step,1);
 useButton('Pause').click();tick(3000);
 assert.equal(sent.at(-1).step,1);
 const slider=inside('lab-track');slider.value='9';slider.oninput();
 assert.equal(sent.at(-1).step,9);
 useButton('↦').click();tick(3500);
 assert.equal(sent.at(-1).step,Number(slider.max));
 useButton('Replay').click();tick(18000);
 assert.equal(sent.at(-1).step,Number(slider.max));
 useButton('Case 3').click();tick(18500);
 assert.equal(controller.follow(sent.at(-1)),true);
 assert.equal(follower.firstChild,outer);
 assert.equal(inside('lab-count',follower).textContent,count.textContent);
 const form=inside('lab-fields'),field=form.querySelector('input');
 useButton('Edit input').click();
 assert.equal(form.dataset.open,'yes');
 const submit=()=>form.onsubmit({preventDefault(){}});
 field.value='invalid';submit();
 assert.match(inside('lab-error').textContent,/vertices/);
 field.value='sr rv';submit();
 assert.equal(inside('lab-error').textContent,'');
 assert.equal(sent.at(-1).input[0],'sr rv');
 assert.equal(form.dataset.open,'no');
 assert.match(inside('lab-summary').textContent,/sr rv/);
 assert.equal(controller.follow({step:1,input:['<script>']}),false);
 assert.match(inside('lab-error',follower).textContent,/unavailable/);
 assert.equal(controller.follow(sent.at(-1)),true);
 assert.equal(inside('lab-error',follower).textContent,'');
 assert.equal(inside('guide-answer').hidden,true);
 assert.equal(inside('guide-mark').textContent,'Your experiment');
 useButton('Start guide →').click();tick(19500);
 assert.equal(sent.at(-1).step,0);
 useButton('Show why').click();tick(20100);
 assert.equal(sent.at(-1).reveal,true);
 controller.follow(sent.at(-1));
 assert.equal(inside('guide-answer',follower).hidden,false);
 assert.equal(inside('guide-answer',follower).textContent,inside('guide-answer').textContent);
 useButton('Concepts').click();tick(20600);
 assert.equal(sent.at(-1).topic,0);
 controller.follow(sent.at(-1));
 assert.equal(inside('guide-reading',follower).hidden,false);
 assert.equal(inside('guide-topic',follower).firstChild.textContent,guides[11].topics[0][0][0]);
 assert.equal(outer.dataset.view,'concept');
 assert.ok(inside('concept-figure',follower));
 assert.equal(follower.querySelectorAll('button').length,0);
 useButton('← Back to lab').click();tick(21100);
 controller.follow(sent.at(-1));assert.equal(outer.dataset.view,'lab');
 assert.equal(inside('guide-answer',follower).hidden,false);
 useButton('Next question →').click();tick(21600);
 assert.equal(sent.at(-1).reveal,false);
 assert.equal(sent.at(-1).topic,-1);
 inside('guide-pace').firstChild.checked=true;
 useButton('↤').click();tick(22100);
 useButton('Play').click();tick(50000);
 assert.equal(sent.at(-1).step,guides[11].stops[1][1]);
 assert.ok(useButton('Play'));
});

test('every question, explanation and worked example is bilingual and targets a real case and frame',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 t.mock.method(globalThis,'setTimeout',()=>0);
 const bilingual=pair=>{
  assert.equal(pair.length,2);
  assert.ok(pair[0].trim()&&/[가-힣]/.test(pair[1]),pair[0]);
  assert.doesNotMatch(pair[0],/undefined|NaN|<script/i);
 };
 assert.equal(guides.length,units.length);
 for(const [unit,g] of guides.entries()){
  const root=new Element(),view=renderLesson(root,{unit});
  bilingual(g.aim);
  assert.ok(g.stops.length>=4&&g.topics.length>=3);
  assert.deepEqual(g.stops[0].slice(0,2),[0,0]);
  assert.deepEqual(new Set(g.stops.map(s=>s[0])),new Set([0,1,2]));
  for(const topic of g.topics)topic.forEach(bilingual);
  const click=text=>root.querySelectorAll('button').find(b=>b.textContent===text).click();
  for(const [index,[example,n,title,ask,why]] of g.stops.entries()){
   [title,ask,why].forEach(bilingual);
   const trace=buildTrace(unit,labs[unit].samples[example]),frame=n===-1?trace.frames.length-1:n;
   assert.ok(trace.frames[frame],unit+' / '+index);
   assert.equal(locateQuestion(g,labs[unit].samples,trace,frame).current,index);
   if(index)click('Next question →');
   assert.deepEqual(view.snapshot(),{input:trace.input,step:frame,topic:-1,reveal:false});
   assert.equal(root.querySelector('.guide-prompt').textContent,ask[0]);
   assert.equal(root.querySelector('.guide-answer').hidden,true);
   click('Show why');
   assert.equal(view.snapshot().reveal,true);
   assert.equal(root.querySelector('.guide-answer').textContent,why[0]);
  }
  click('First question ↺');
  assert.equal(view.snapshot().step,0);
  assert.equal(view.snapshot().reveal,false);
 }
});

test('intro tour covers every lab, respects release status and can return to the same trace',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const root=new Element(),opened=[];
 const lab=renderLesson(root,{unit:0,catalog:units,canOpen:i=>i<=1,openUnit:i=>opened.push(i)});
 const button=(el,name)=>el.querySelectorAll('button').find(b=>b.textContent===name);
 const key=key=>root.firstChild.onkeydown({key,target:{closest:()=>false},preventDefault(){},stopPropagation(){}});
 button(root,'→').click();
 const before=lab.snapshot();
 button(root,'Overview').click();
 const tour=root.querySelector('.overview-page'),cards=()=>tour.querySelectorAll('.overview-card');
 const home=()=>key('Home');
 assert.equal(cards().length,9);
 assert.deepEqual([...new Set(outline.flatMap(o=>o.units))],units.map((u,i)=>i));
 for(const [i,p] of outline.entries()){
  assert.ok(cards()[i].dataset.ko);
  cards()[i].click();
  assert.equal(lab.snapshot().topic,overviewTopic(p.key));
  assert.equal(tour.dataset.key,p.key);
  if(p.art){
   assert.doesNotMatch(p.art,/undefined|NaN|javascript:|<script/i);
   assert.equal(p.lines.length,3);
   for(const row of p.lines)assert.ok(row.length===4&&row.every(Boolean));
   button(tour,'Show reasoning').click();
   assert.equal(lab.snapshot().topic,overviewTopic(p.key)+1);
   assert.equal(tour.querySelector('.overview-why').dataset.ko,p.why[1]);
  }
  if(i===0){
   button(tour,'01 · Insertion sort').click();
   button(tour,'02 · Growth of functions (locked)').click();
   assert.deepEqual(opened,[1]);
  }
  home();
 }
 key('ArrowRight');assert.equal(tour.dataset.key,'foundations');
 key('PageDown');assert.equal(tour.dataset.key,'design');
 key('Escape');assert.equal(tour.dataset.key,'map');
 key('Escape');assert.deepEqual(lab.snapshot(),before);
});
test('overview, proofs and simulations synchronize by topic with no follower controls',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const root=new Element(),watch=new Element();
 const lab=renderLesson(root,{unit:22});
 root.querySelector('.overview-tab').click();
 const snapshot=lab.snapshot();
 assert.equal(snapshot.topic,overviewTopic('complexity'));
 const viewer=renderLesson(watch,{unit:22,following:true,lab:snapshot});
 const tour=watch.querySelector('.overview-page');
 const ids=new Set();
 for(const key of ['map',...outline.map(o=>o.key),'lean','quantum']){
  const size=({map:1,lean:3,quantum:20,complexity:8})[key]??2;
  for(let stage=0;stage<size;stage++){
   const topic=overviewTopic(key)+stage;
   assert.ok(topic<=127&&isOverviewTopic(topic)&&!ids.has(topic));
   ids.add(topic);viewer.follow({...snapshot,topic});
   assert.equal(tour.dataset.key,key);
   assert.equal(tour.querySelectorAll('button').length,0);
  }
 }
 assert.equal(overviewTopic('deutsch'),overviewTopic('quantum')+11);
 assert.equal(overviewTopic('unknown'),undefined);
 for(const topic of [-1,0,null,'32',64.5,127])assert.equal(isOverviewTopic(topic),false);
 viewer.follow({...snapshot,topic:127});
 assert.equal(watch.firstChild.dataset.view,'lab');
});
