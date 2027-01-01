import assert from 'node:assert/strict';
import test from 'node:test';
import {complexityDemo} from '../docs/academy/overview-complexity.js';

function node(tag,className='',textContent='',ko){
 return {tag,className,textContent,dataset:{ko},attrs:{},children:[],
  append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=items},
  setAttribute(key,value){this.attrs[key]=value}
 };
}
function control(en,ko,onclick,css){
 return {...node('button',css,en,ko),onclick};
}
const screen=(stage,options)=>complexityDemo({node,control,stage,...options});
const all=root=>[root,...root.children.flatMap(all)];
const byClass=(root,cls)=>all(root).find(n=>n.className.split(' ').includes(cls));
const button=(root,label)=>all(root).find(n=>n.tag==='button'&&n.textContent===label);

test('BFS expands two layers and restarts without a presentation controller',()=>{
 const root=screen();
 for(const [i,expected] of ['A','B · C','E · D'].entries()){
  assert.equal(byClass(root,'cp-trail').textContent,expected);
  assert.equal(byClass(root,'cp-ok').textContent,'BFS layer '+i);
  if(i<2)button(root,'Expand one layer →').onclick();
 }
 assert.match(byClass(root,'cp-feedback').textContent,/A → B → E/);
 button(root,'Restart').onclick();
 assert.equal(byClass(root,'cp-trail').textContent,'A');
});

test('the same graph accepts exactly the complete, edge-consistent candidate',()=>{
 const root=screen(2);
 button(root,'Check a path →').onclick();
 const answers=[['ABE',/misses C and D/],['ABCBE',/B is repeated/],
  ['ACDBE',/D and B have no connecting edge/],['ABCDE',/proves a yes answer/]];
 for(const [path,re] of answers){
  button(root,path).onclick();
  assert.match(byClass(root,'cp-feedback').textContent,re);
  assert.equal(byClass(root,'cp-trail').textContent,[...path].join(' → '));
  assert.equal(button(root,path).attrs['aria-pressed'],'true');
  assert.equal(Boolean(byClass(root,'cp-ok')),path==='ABCDE');
 }
 button(root,'P vs NP').onclick();
 assert.match(byClass(root,'demo-copy').textContent,/P ⊆ NP/);
 assert.ok(all(root).some(n=>n.textContent.includes('reverse inclusion is open')));
});

test('each instructor action emits an allowed stage and followers see the same bilingual example without controls',()=>{
 const stages=new Set();
 for(let i=0;i<8;i++){
  const teacher=screen(i,{onStage:s=>stages.add(s)});
  const follower=screen(i,{following:true});
  assert.ok(all(follower).every(n=>n.tag!=='button'));
  for(const item of all(teacher)){
   if(item.textContent)assert.match(item.dataset.ko,/[가-힣]/);
   if(item.tag==='button')item.onclick();
  }
  for(const name of ['cp-feedback','cp-trail','demo-heading']){
   assert.equal(byClass(follower,name).textContent,byClass(teacher,name).textContent);
  }
  const svg=byClass(follower,'cp-map').innerHTML;
  assert.equal(svg,byClass(teacher,'cp-map').innerHTML);
  assert.match(svg,/A – B, A – C, B – C, B – E, C – D, D – E/);
  assert.doesNotMatch(svg,/NaN|undefined/);
 }
 assert.deepEqual([...stages].sort(),[0,1,2,3,4,5,6,7]);
});
