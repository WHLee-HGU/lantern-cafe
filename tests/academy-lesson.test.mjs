import test from 'node:test';
import assert from 'node:assert/strict';
import {units,stepCount,renderLesson} from '../docs/academy/lessons.js';
import {sites} from '../docs/academy/land-map.js';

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
test('presenter navigation and practice feedback across every unit',t=>{
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag)};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const root=new Element();
 for(const [unit,u] of units.entries()){
  for(let step=0;step<stepCount(unit);step++){
   const steps=[];
   renderLesson(root,{unit,step,onStep:index=>steps.push(index)});
   const [back,track,next]=root.querySelector('.alc-nav').children;
   assert.equal(track.children.length,stepCount(unit));
   assert.equal(back.disabled,step===0);assert.equal(next.disabled,step===stepCount(unit)-1);
   back.click();next.click();
   assert.deepEqual(steps,[step-1,step+1].filter(i=>i>=0&&i<stepCount(unit)));
  }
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
 useButton('Interactive lab').click();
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
 const submit=()=>form.onsubmit({preventDefault(){}});
 field.value='invalid';submit();
 assert.match(inside('lab-error').textContent,/vertices/);
 field.value='sr rv';submit();
 assert.equal(inside('lab-error').textContent,'');
 assert.equal(sent.at(-1).input[0],'sr rv');
 assert.equal(controller.follow({step:1,input:['<script>']}),false);
 assert.match(inside('lab-error',follower).textContent,/unavailable/);
 assert.equal(controller.follow(sent.at(-1)),true);
 assert.equal(inside('lab-error',follower).textContent,'');
 useButton('← Notes').click();tick(19500);
 assert.equal(sent.at(-1),null);
 assert.ok(inside('alc-nav'));
});
