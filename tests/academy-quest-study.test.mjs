import test from 'node:test';
import assert from 'node:assert/strict';
import {trial} from '../docs/academy/trials.js';

// Match the public DOM hooks used by the quest without spinning up WebGL.
class Item {
 constructor(tag='div'){
  this.tag=tag;this.dataset={};this.style={};this.children=[];this.attrs={};this.isConnected=true;
 }
 addEventListener(){}
 append(...children){this.children.push(...children)}
 prepend(...children){this.children.unshift(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(k,v){this.attrs[k]=v}
 all(match){return this.children.flatMap(c=>[...(match(c)?[c]:[]),...c.all(match)])}
 click(){if(!this.disabled&&!this.hidden)this.onclick()}
}
test('study quests share all 23 field puzzles, preserve incomplete routes and award a single stamp',async t=>{
 const prior=globalThis.document;
 const panel=new Item();panel.open=true;panel.close=()=>assert.fail('left the learning panel');
 globalThis.document={createElement:tag=>new Item(tag),createElementNS:(_,tag)=>new Item(tag),
  getElementById:id=>id==='panel'?panel:new Item(),addEventListener(){}};
 t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
 const {fieldTrips}=await import('../docs/academy/quest.js');
 const user={id:'me',role:'student',avatar:'cat'},reader=new Item(),events=[];
 const state={personal:{journal:{}},open:Array.from({length:23},(_,i)=>i),quest:null};
 let accepting=true;
 const trips=fieldTrips({state,me:()=>user,flat:()=>true,travel:()=>assert.fail('travel handled by classroom'),
  send:event=>{events.push(event);return accepting}});
 t.after(()=>trips.clearStudy());
 const byClass=name=>reader.all(c=>c.className===name);
 const action=text=>reader.all(c=>c.tag==='button'&&c.textContent===text)[0];
 const tile=n=>byClass('study-rune')[n];
 const count=()=>reader.all(c=>c.tag==='progress')[0].value;
 const solve=i=>{
  const h=[];
  for(let board=trial(i,h);!board.done;board=trial(i,h)){
   assert.deepEqual(byClass('study-rune').map(c=>c.textContent),board.pads.map(p=>p.label));
   const id=board.valid[0];tile(id).click();h.push(id);assert.equal(count(),h.length);
  }
 };
 trips.study(reader,11);tile(0).click();
 assert.equal(count(),0);assert.equal(byClass('sq-feedback')[0].dataset.kind,'miss');
 action('Hint').click();assert.equal(tile(1).dataset.hint,'yes');
 tile(1).click();assert.equal(count(),1);assert.equal(events.length,0);
 const previous=tile(0);
 trips.study(reader,12);assert.equal(count(),0);
 previous.click();trips.study(reader,11);assert.equal(count(),1);
 action('Undo').click();assert.equal(count(),0);
 for(const i of state.open){
  trips.study(reader,i);
  assert.equal(byClass('study-quest').length,1);solve(i);
  assert.equal(state.quest,null);assert.equal(panel.open,true);
  assert.deepEqual(events.at(-1),{type:'journal',kind:'quest',unit:i,score:100});
  assert.equal(byClass('sq-feedback')[0].dataset.kind,'saving');
  state.personal.journal[i]={quest:true};trips.confirm();
  assert.equal(byClass('sq-feedback')[0].dataset.kind,'success');
  action('Reset').click();solve(i);
  assert.equal(events.length,i+1);
 }
 trips.clearStudy();trips.study(reader,11);assert.equal(count(),0);
 state.open=[];assert.equal(trips.study(reader,12),undefined);
 user.role='ta1';trips.study(reader,5);solve(5);assert.equal(events.length,23);
 user.role='student';user.id='second';state.personal.journal={};state.open=[5];
 accepting=false;trips.study(reader,5);assert.equal(count(),0);solve(5);
 assert.equal(action('Retry save').hidden,false);accepting=true;action('Retry save').click();
 assert.equal(action('Retry save').hidden,true);
 trips.study(reader,5);
 assert.equal(byClass('sq-feedback')[0].dataset.kind,'saving');
 state.personal.journal[5]={quest:true};trips.confirm();
 assert.equal(byClass('sq-feedback')[0].dataset.kind,'success');
});
