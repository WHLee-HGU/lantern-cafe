import test from 'node:test';
import assert from 'node:assert/strict';
import {quantumDemo} from '../docs/academy/overview-quantum.js';

function node(tag,css='',text='',ko=''){
 return {
  tag,css,text,dataset:{ko},children:[],
  append(...children){this.children.push(...children);},
  replaceChildren(...children){this.children=children;},
  setAttribute(name,value){this[name]=value;}
 };
}
function demo(stage,options={}){
 const control=(text,ko,click,css)=>Object.assign(node('button',css,text,ko),{click});
 const view=quantumDemo({node,control,stage,...options});
 const flatten=el=>[el,...el.children.flatMap(flatten)];
 const buttons=()=>flatten(view).filter(el=>el.tag==='button');
 const byClass=name=>flatten(view).filter(el=>el.css.split(' ').includes(name));
 const values=name=>byClass(name).map(el=>el.text);
 const click=text=>{
  const button=buttons().find(el=>el.text===text);
  assert.ok(button,'Expected control '+text);
  assert.ok(button.dataset.ko);
  button.click();
 };
 return {values,click,byClass,buttons};
}
function next(stage,button,sample){
 let result;
 demo(stage,{onStage:n=>{result=n;},random:()=>sample}).click(button);
 return result;
}

test('The eight signed real states stay normalized and H, X, Z are involutions',()=>{
 for(let i=0;i<8;i++){
  for(const gate of ['H','X','Z']){
   const after=next(i,gate);
   assert.ok(after>=0&&after<8);
   assert.equal(next(after,gate),i);
  }
  const {values}=demo(i);
  const p=values('q-prob').map(s=>parseInt(s));
  assert.equal(p[0]+p[1],100);
  const expected=values('q-value').map(s=>s==='0'?0:s.endsWith('√2')?50:100);
  assert.deepEqual(p,expected);
  for(const sample of [.1,.9])assert.equal(next(i,'Measure',sample),sample<p[0]/100?0:2);
  assert.equal(next(i,'Reset'),0);
 }
 assert.equal(next(0,'X'),2);
 assert.equal(next(0,'H'),1);
 assert.equal(next(1,'Z'),3);
 assert.equal(next(3,'H'),2);
});

test('Measuring between two H gates prevents cancellation on either branch',()=>{
 for(const sample of [.2,.8]){
  const {values,click}=demo(0,{random:()=>sample});
  click('H');click('H');
  assert.deepEqual(values('q-prob'),['100%','0%']);
  click('H');click('Measure');
  assert.deepEqual(values('q-prob'),sample<.5?['100%','0%']:['0%','100%']);
  click('H');
  assert.deepEqual(values('q-prob'),['50%','50%']);
 }
});

test('One Deutsch query changes the signs and final H distinguishes all four functions',()=>{
 assert.equal(next(0,'Deutsch’s algorithm'),11);
 for(const [i,bits] of ['00','01','10','11'].entries()){
  const start=8+3*i;
  assert.equal(next(11,bits),start);
  assert.deepEqual(demo(start).values('q-value'),['+1/√2','+1/√2']);
  const query=next(start,'Query once');
  assert.equal(query,start+1);
  assert.deepEqual(demo(query).values('q-value'),[...bits].map(bit=>bit==='0'?'+1/√2':'−1/√2'));
  const done=next(query,'Apply H'),constant=bits[0]===bits[1];
  assert.equal(done,start+2);
  assert.deepEqual(demo(done).values('q-prob'),constant?['100%','0%']:['0%','100%']);
  assert.match(demo(done).values('q-note')[0],constant?/constant/:/balanced/);
  assert.equal(next(done,'Back one step'),query);
  assert.equal(next(done,'Run again'),start);
  assert.equal(next(done,'One qubit'),0);
 }
});

test('All 20 projector stages have a matching read-only bilingual student view',()=>{
 for(let i=0;i<20;i++){
  const teacher=demo(i),follower=demo(i,{following:true});
  assert.equal(follower.buttons().length,0);
  for(const name of ['q-prob','q-value','q-note','q-function','demo-heading']){
   assert.deepEqual(follower.values(name),teacher.values(name));
  }
  for(const name of ['demo-heading','demo-copy','q-note']){
   assert.match(follower.byClass(name)[0].dataset.ko,/[가-힣]/);
  }
 }
 assert.deepEqual(demo(20).values('q-prob'),demo(0).values('q-prob'));
});
