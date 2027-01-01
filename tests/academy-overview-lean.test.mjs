import test from 'node:test';
import assert from 'node:assert/strict';
import {leanDemo} from '../docs/academy/overview-lean.js';

function node(tag,css='',textContent='',ko){
 return {tag,css,textContent,dataset:{ko},children:[],attributes:{},
  append(...children){this.children.push(...children)},
  setAttribute(key,value){this.attributes[key]=value}
 };
}
const control=(en,ko,click,css)=>Object.assign(node('button',css,en,ko),{click});
const flatten=e=>[e,...e.children.flatMap(flatten)];
const render=options=>flatten(leanDemo({node,control,...options}));
const active=nodes=>nodes.filter(e=>e.dataset.active==='true').map(e=>e.textContent.trim());

test('Lean walkthrough keeps a complete annotated proof on screen across three stages',()=>{
 const sent=[],nodes=render({onStage:i=>sent.push(i)});
 const buttons=nodes.filter(e=>e.tag==='button');
 assert.deepEqual(buttons.map(b=>b.textContent),['Claim','Base case','Induction step']);
 const blocks=nodes.filter(e=>e.css==='lean-block');
 assert.equal(blocks.map(b=>b.textContent).join(''),
  'theorem keepRun (xs : List Nat) :\n    xs ++ [] = xs := by\n  induction xs with\n  | nil => rfl\n  | cons x tail ih =>\n    rw [List.cons_append, ih]');
 assert.deepEqual(active(nodes),[blocks[0].textContent.trim()]);
 const equation=nodes.find(e=>e.css==='lean-equation');
 const steps=new Set();
 for(const i of [1,2,0]){
  buttons[i].click();
  assert.deepEqual(active(nodes),[blocks[i].textContent.trim()]);
  assert.deepEqual(buttons.filter(b=>b.attributes['aria-pressed']==='true'),[buttons[i]]);
  assert.ok(nodes.every(e=>!e.textContent||/[가-힣]/.test(e.dataset.ko)));
  steps.add(equation.textContent);
 }
 assert.deepEqual(sent,[1,2,0]);
 assert.equal(steps.size,3);
 assert.ok(nodes.some(e=>e.textContent.includes('does not run Lean')));
});

test('classroom followers see the selected Lean step without local controls',()=>{
 for(const stage of [0,1,2,3,-1,1.5,'2']){
  const nodes=render({stage,following:true});
  assert.ok(!nodes.some(e=>e.tag==='button'));
  const i=[1,2].includes(stage)?stage:0;
  assert.deepEqual(active(nodes),active(render({stage:i})));
  assert.equal(nodes.find(e=>e.css==='lean-current').textContent,['Claim','Base case','Induction step'][i]);
 }
});
