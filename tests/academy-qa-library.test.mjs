import test from 'node:test';
import assert from 'node:assert/strict';
import {archivePage,postAnswer,postQuestion} from '../docs/academy/question-board.js';

class Element{
 constructor(tag){Object.assign(this,{tag,children:[],dataset:{},textContent:'',value:''})}
 get isConnected(){return this.root||!!this.parentElement?.isConnected}
 setAttribute(name,value){this[name]=value}
 addEventListener(){}
 focus(){}
 scrollIntoView(){}
 showModal(){this.open=true}
 append(...items){for(const n of items){this.children.push(n);n.parentElement=this}}
 replaceChildren(...items){for(const n of this.children)n.parentElement=null;this.children=[];this.append(...items)}
 remove(){this.parentElement?.children.splice(this.parentElement.children.indexOf(this),1);this.parentElement=null}
 after(el){
  const parent=this.parentElement;el.parentElement=parent;
  parent.children.splice(parent.children.indexOf(this)+1,0,el);
 }
 click(){if(!this.disabled)this.onclick()}
 all(cls){return [...(this.className===cls?[this]:[]),...this.children.flatMap(n=>n.all(cls))]}
 find(cls){return this.all(cls)[0]}
 button(name){return this.children.find(n=>n.textContent===name)}
}
test('Library Q&A keeps private replies out, ignores old pages and confirms staff actions on the exact post',async t=>{
 const old=globalThis.document;
 const ids=Object.fromEntries('panel body tools close alert gloss panelTitle'.split(' ').map(k=>[k,new Element(k)]));
 const {body}=ids;body.root=true;
 globalThis.document={createElement:tag=>new Element(tag),getElementById:k=>ids[k],addEventListener(){}};
 t.after(()=>{globalThis.document=old});
 const {qaLibrary}=await import('../docs/academy/qa-library.js');
 const student={role:'student',id:'student',nick:'Sage'},peer={...student,id:'peer',nick:'Pip'};
 let viewer=student;
 const state={week:7,chat:[{type:'direct',text:'secret'}]},items=[],events=[];
 const q=postQuestion(items,'q',peer,'When is BFS optimal?',7);
 postAnswer(q,'a',student,'Use BFS for unit costs.');
 const shelf=qaLibrary({state,me:()=>viewer,send:data=>{events.push(data);return true},ask(){}});
 t.after(shelf.reset);
 const show=packet=>shelf.receive({...archivePage(items,packet),request:packet.request});
 shelf.open();
 const first=events.at(-1);
 const week=body.find('qa-select');week.value='7';week.onchange();
 assert.equal(events.at(-1).week,7);
 show(first);
 assert.equal(body.find('qa-thread'),undefined);
 show(events.at(-1));body.find('qa-toggle').click();
 assert.equal(body.find('qa-answer').children[1].textContent,'Use BFS for unit costs.');
 assert.equal(body.find('qa-feature'),undefined);
 assert.equal(body.find('qa-refile'),undefined);
 assert.equal(body.all('qa-remove').length,1);
 assert.equal(body.find('qa-now').children.length,1);
 body.find('qa-pick').click();assert.equal(events.at(-1).featured,true);
 show(events.at(-1));assert.ok(body.find('qa-empty'));
 for(const role of ['professor','ta1','ta2']){
  viewer={id:'staff',role,nick:'Teaching team'};
  shelf.open();
  const request=events.at(-1);assert.equal(request.week,0);assert.equal(request.featured,false);
  show(request);
  const confirm=()=>body.find('qa-confirm').find('qa-actions').button('Confirm');
  body.find('qa-now').button('Change').click();
  assert.equal(confirm().disabled,true);
  body.find('qa-confirm').find('qa-actions').button('Cancel').click();
  body.find('qa-toggle').click();
  assert.ok(body.find('qa-refile'));
  const [question,answer]=body.all('qa-feature');assert.ok(question&&answer);
  answer.click();assert.equal(events.at(-1).type,'archive');
  const yes=confirm();yes.click();yes.click();
  assert.deepEqual(events.at(-1),{type:'award',question:'q',answer:'a'});
  assert.equal(events.at(-2).type,'archive');
 }
 shelf.open();show(events.at(-1));
 body.find('qa-toggle').click();body.find('qa-feature').click();
 body.find('qa-confirm').find('qa-actions').button('Confirm').click();
 assert.deepEqual(events.at(-1),{type:'award',question:'q'});
 q.award={xp:20,by:'TA',at:Date.now()};
 shelf.refresh('questions');
 await new Promise(resolve=>setTimeout(resolve,240));
 show(events.at(-1));
 assert.match(body.find('qa-award').textContent,/20 XP/);
 assert.equal(body.find('qa-toggle')['aria-expanded'],'true');
 assert.equal(body.all('qa-feature').length,1);
});
