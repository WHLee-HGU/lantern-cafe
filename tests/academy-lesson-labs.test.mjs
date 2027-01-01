import test from 'node:test';
import assert from 'node:assert/strict';
import {labs,buildTrace} from '../docs/academy/lessons-lab.js';
import {units} from '../docs/academy/lessons.js';
import {simulate} from '../docs/academy/lessons-tools.js';

const run=(n,...input)=>buildTrace(n,input.length?input:undefined).result;
const example=(n,k)=>buildTrace(n,labs[n].samples[k]);
const sorted=a=>[...a].sort((x,y)=>x-y);
test('a table never replaces its source graph or prefix tree',()=>{
 for(const unit of [10,11,12,16,17])for(const sample of labs[unit].samples){
  for(const {art} of buildTrace(unit,sample).frames){
   assert.match(art,/<svg /);assert.match(art,/class="alc-table"/);
   if(unit===10||unit===17)assert.match(art,/class="lab-pair"/);
  }
 }
 for(const input of labs[8].samples){
  for(const {art} of buildTrace(8,input).frames.filter(f=>f.line>=4)){
   assert.match(art,/<svg /);assert.match(art,/class="alc-table"/);
  }
 }
 const edited=buildTrace(10,['ED DE EC','directed','E']);
 for(const {art} of edited.frames){
  assert.match(art,/E → D, D → E, E → C/);assert.doesNotMatch(art,/data-edge="AB"/);
 }
 const chain=buildTrace(17,['AB:2 BC:3 CD:4 DA:1','cost']);
 const update=chain.frames.find(f=>f.en.includes('A → D via C'));
 assert.match(update.art,/min\(∞, 5 \+ 4\) = 9/);
 const hot=[...update.art.matchAll(/data-edge="(\w+)"[^>]*><path[^>]+stroke="#ae5e2a"/g)];
 assert.deepEqual(hot.map(m=>m[1]),['AB','BC','CD']);
 assert.doesNotMatch(update.art,/data-edge="AD"/);
 assert.match(buildTrace(13).frames.at(-1).art,/stroke-dasharray/);
});

test('23 independent experiments, 69 reproducible examples with bilingual, bounded traces',()=>{
 assert.equal(labs.length,units.length);
 assert.equal(labs.length,23);
 for(const [unit,def] of labs.entries()){
  assert.ok(def.title&&def.ko&&def.question&&def.qko);
  assert.equal(def.samples.length,3);
  assert.equal(def.samples.length,new Set(def.samples.map(s=>JSON.stringify(s))).size);
  const variants=new Set();
  for(const input of def.samples){
   const trace=buildTrace(unit,input);
   assert.equal(trace.frames.length>=2,true);
   assert.ok(trace.frames.length<=600);
   assert.ok(trace.en&&trace.ko&&trace.cost);
   assert.deepEqual(simulate(def,input),trace);
   assert.equal(buildTrace(unit,input),trace);
   variants.add(JSON.stringify(trace.frames));
   for(const f of trace.frames){
    assert.ok(f.en&&f.ko&&f.art);
    assert.ok(Number.isInteger(f.line)&&trace.program[f.line],unit+' · '+f.line);
    assert.doesNotMatch(f.art+f.meters,/NaN|undefined|Infinity|(?:<script|javascript:)/i);
    assert.equal((f.art.match(/<svg/g)||[]).length,(f.art.match(/<\/svg>/g)||[]).length);
   }
  }
  assert.equal(variants.size,3,'all inputs have different traces at '+unit);
 }
});
test('invalid or oversized presenter payload cannot inject markup or run unbounded examples',()=>{
 for(const [unit,def] of labs.entries()){
  for(const invalid of [null,[],{},[null],['A'.repeat(201)],[1,2,3]])assert.throws(()=>buildTrace(unit,invalid),RangeError);
  for(let j=0;j<def.fields.length;j++){
   const input=def.samples[0].slice();
   input[j]='<script>boom</script>';
   assert.throws(()=>buildTrace(unit,input),RangeError);
  }
 }
 assert.throws(()=>run(11,'sr sr','s','given'),RangeError);
 assert.throws(()=>run(16,'sw:-1','s','d'),RangeError);
 assert.throws(()=>run(21,'7 7 1','rb','3'),RangeError);
});
test('course examples retain numeric results, tie rules and counterexamples',()=>{
 assert.equal(run(0),true);
 assert.equal(example(0,1).result,false);
 assert.equal(run(1).shifts,9);
 assert.equal(example(1,1).result.stable,false);
 assert.equal(run(2).find(r=>r[1]===r[2])[0],8);
 assert.equal(run(3),80);
 for(let n=2;n<=8;n++){
  const memo=run(4,String(n),'memo'),plain=run(4,String(n),'plain'),table=run(4,String(n),'table');
  assert.equal(memo.result,plain.result);assert.equal(memo.result,table.result);
  assert.equal(table.calls,n+1);assert.ok(plain.calls>=memo.calls);
 }
 assert.deepEqual(run(5),{cost:15125,expr:'((A1 (A2 A3)) ((A4 A5) A6))',checks:35});
 assert.equal(run(6).length,4);
 assert.equal(run(6,'AB','BA','↑'),'A');
 assert.equal(run(6,'AB','BA','←'),'B');
 assert.equal(run(6,'AB','CC','←'),'');
 assert.deepEqual(run(7),{count:7,best:7});
 assert.deepEqual(example(7,1).result,{count:3,best:2});
 assert.deepEqual(example(7,2).result,{count:Infinity,best:2});
 assert.equal(run(8).total,224);
 for(const input of labs[8].samples){
  const {codes,total}=run(8,...input);
  assert.ok(codes.every((s,i)=>!codes.some((v,j)=>i!==j&&v.startsWith(s))));
  assert.equal(codes.reduce((s,v,i)=>s+v.length*Number(input[0].split(' ')[i]),0),total);
 }
 assert.equal(run(9).value,90);
 assert.equal(run(22),true);
 assert.equal(example(22,1).result,false);
 assert.equal(example(22,2).result,false);
});
test('directed representation, queue order, cycle detection, components and weighted routes',()=>{
 assert.deepEqual(run(10).adj[1],['C']);
 assert.deepEqual(example(10,1).result.adj[1],['A','C']);
 const first=run(11),other=example(11,1).result;
 assert.equal(first.order,'swrtxvuy');
 assert.deepEqual(first.dist,other.dist);
 assert.equal(first.prev[3],'t');assert.equal(other.prev[3],'x');
 assert.equal(example(11,2).result.dist.at(-1),Infinity);
 const dfs=run(12);
 assert.equal(new Set([...dfs.d,...dfs.f]).size,12);
 assert.ok(dfs.tags.includes('Back')&&dfs.tags.includes('Cross'));
 assert.equal(example(13,2).result,null);
 assert.equal(run(14).length,2);
 assert.equal(example(14,1).result.length,1);
 assert.equal(run(15).cost,20);
 assert.equal(example(15,1).result.cost,20);
 assert.equal(example(15,2).result.ok,false);
 assert.deepEqual(run(16).d,[5,0,6,8,6,2,5,11]);
 assert.equal(example(16,2).result.negative,true);
 assert.deepEqual(run(17).d[0],[0,1,-3,2,-4]);
 assert.equal(example(17,1).result.d[0][2],1);
 assert.equal(example(17,2).result.bad,true);
});

let seed=91703;
const next=n=>((seed=Math.imul(1664525,seed)+1013904223>>>0)%n);
test('sorting, selection and best-first knapsack agree with independent reference results',()=>{
 for(let iter=0;iter<35;iter++){
  const nums=Array.from({length:2+next(7)},()=>next(10)),xs=nums.join(' '),target=sorted(nums);
  assert.deepEqual(run(1,xs,'>').a,target);
  assert.deepEqual(run(18,xs,'max'),target);
  assert.deepEqual(run(18,xs,'min'),target.slice().reverse());
  for(const type of ['first','middle','last'])assert.deepEqual(run(19,xs,type).a,target);
  const result=run(20,xs,'count');
  assert.deepEqual(result.map(o=>o.key),target);
  assert.ok(result.every((o,i)=>!i||result[i-1].key!==o.key||result[i-1].i<o.i));
  const k=next(nums.length);
  assert.equal(run(21,xs,'select',String(k+1)),target[k]);
  const w=nums.slice(0,6).map(v=>v+1),v=w.map(()=>1+next(40)),cap=1+next(18);
  let best=0;
  for(let mask=0;mask<1<<w.length;mask++){
   let cost=0,val=0;
   for(let i=0;i<w.length;i++)if(mask&(1<<i)){cost+=w[i];val+=v[i]}
   if(cost<=cap)best=Math.max(best,val);
  }
  assert.equal(run(9,w.join(' '),v.join(' '),String(cap)).value,best);
 }
 assert.deepEqual(example(20,1).result.map(o=>o.key),[329,355,436,457,657,720,839]);
});
test('insertion repair maintains BST order, black root, no adjacent reds and equal black heights',()=>{
 function check(t,low,high){
  if(!t)return 1;
  assert.ok(t.v>low&&t.v<high);
  if(t.red)assert.ok(!t.left?.red&&!t.right?.red);
  const left=check(t.left,low,t.v);
  assert.equal(left,check(t.right,t.v,high));
  return left+Number(!t.red);
 }
 for(let iter=0;iter<75;iter++){
  const seq=[1,2,3,4,5,6,7,8];
  for(let i=seq.length-1;i>0;i--){
   const j=next(i+1);[seq[i],seq[j]]=[seq[j],seq[i]];
  }
  const root=run(21,seq.join(' '),'rb','3');
  assert.equal(root.red,false);
  check(root,0,9);
 }
});
