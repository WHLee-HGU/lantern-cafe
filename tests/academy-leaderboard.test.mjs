import test from 'node:test';
import assert from 'node:assert/strict';

class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attrs={}}
 addEventListener(){}
 setAttribute(k,v){this.attrs[k]=String(v)}
 append(...children){for(const c of children){c.parent=this;this.children.push(c)}}
 replaceChildren(...children){this.children=[];this.append(...children)}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this)}
 focus(){this.focused=true}
 all(name){return this.children.flatMap(n=>[...([n.className,n.tag].includes(name)?[n]:[]),...n.all(name)])}
 get text(){return [this.textContent,...this.children.map(n=>n.text)].filter(Boolean).join(' ')}
}

test('XP ties, sections and offline students share a completion-only unit matrix',async t=>{
 const previous=globalThis.document;
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 globalThis.document={createElement:name=>new Element(name),getElementById:()=>new Element(),addEventListener(){}};
 const {renderLeaderboard}=await import('../docs/academy/leaderboard.js');
 const {units}=await import('../docs/academy/lessons.js');
 const body=new Element(),people=new Map([['a',{}]]);
 const me={id:'b',nick:'Basil',section:'B',xp:100,units:[[0,63],[1,10]],note:'PRIVATE',answers:['PRIVATE']};
 const roster=[me,{id:'a',nick:'Aster',section:'A',xp:100,units:[]},
  {id:'c',nick:'Clove',section:'B',xp:90,units:[[0,21]]},
  {id:'p',role:'professor',nick:'Staff',xp:9999,units:[]}];
 const board=renderLeaderboard({body,people,members:roster,me});
 const values=cls=>body.all(cls).map(n=>n.text);
 assert.deepEqual(values('lb-rank'),['1','1','3']);
 assert.deepEqual(values('lb-presence'),['Online · A','Offline · B','Offline · B']);
 assert.deepEqual(body.all('progress').map(m=>m.value),[0,6,3]);
 assert.equal(body.all('progress')[0].max,5*units.length);
 assert.equal(body.all('lb-detail').length,0);
 assert.equal(body.all('lb-entry')[1].dataset.self,'yes');
 body.all('lb-jump')[0].onclick();
 assert.ok(body.all('lb-line')[1].focused);
 body.all('lb-line')[1].onclick();
 const details=body.all('lb-matrix')[0];
 assert.deepEqual(details.all('thead')[0].all('strong').map(n=>n.text),['1','2','1','1','1','2']);
 assert.equal(details.all('tbody')[0].children.length,units.length);
 assert.equal(details.all('lb-done').length,8);
 assert.doesNotMatch(body.text,/PRIVATE|Staff/);
 body.all('lb-line')[0].onclick();
 assert.equal(body.all('lb-matrix').length,1);
 assert.equal(body.all('lb-done').length,0);
 body.all('lb-line')[0].onclick();
 assert.equal(body.all('lb-matrix').length,0);
 body.all('button').find(b=>b.text==='Section B').onclick();
 assert.deepEqual(values('lb-rank'),['1','2']);
 body.all('lb-line')[0].onclick();
 body.scrollTop=235;
 board.update([...roster,{id:'d',nick:'Dahlia',section:'B',xp:125,units:[[3,3]]}]);
 assert.deepEqual(values('lb-xp'),['125 XP','100 XP','90 XP']);
 assert.equal(body.scrollTop,235);
 assert.equal(body.all('lb-line')[1].attrs['aria-expanded'],'true');
 assert.equal(body.all('lb-done').length,8);
 board.update([]);
 assert.equal(body.all('lb-empty').length,1);
 assert.ok(body.all('lb-jump')[0].hidden);
});
