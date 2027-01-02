import test from 'node:test';
import assert from 'node:assert/strict';
import {ports,links,costs,suggested,damaged,testLink,inspect,cut,checkTree,checkCut,evidence} from '../docs/academy/mail-network.js';

const original=new Set(['AD','BD','DE','CE','CF']);
const repair=new Set(['AD','BD','BC','CE','CF']);
function distances(ids){
 const d=Object.fromEntries([...ports].map(v=>[v,v==='A'?0:Infinity]));
 for(let i=1;i<ports.length;i++)for(const id of ids){
  const [a,b]=id;
  d[a]=Math.min(d[a],d[b]+costs[id]);d[b]=Math.min(d[b],d[a]+costs[id]);
 }
 return d;
}
test('the sample really is a shortest-path tree from A yet costs more than another tree',()=>{
 assert.deepEqual(distances(suggested),distances(links));
 assert.ok(distances(original).B>distances(suggested).B);
 assert.equal(inspect(new Set(suggested)).cost,16);
 assert.equal(checkTree(new Set(suggested)).reason,'expensive');
 assert.equal(checkTree(original).cost,14);
});
test('enumerating every subset independently verifies the cut certificate and unique solutions',()=>{
 for(const failed of [null,damaged]){
  const pool=links.filter(id=>id!==failed),accepted=[];
  let minimum=Infinity,count=0;
  for(let mask=0;mask<2**pool.length;mask++){
   const chosen=pool.filter((id,i)=>mask&(1<<i));
   const result=checkTree(new Set(chosen),failed);
   if(result.ok)accepted.push(chosen);
   if(chosen.length!==ports.length-1||Object.values(distances(chosen)).includes(Infinity))continue;
   const cost=chosen.reduce((sum,k)=>sum+costs[k],0);
   if(cost<minimum){minimum=cost;count=0}
   if(cost===minimum)count++;
  }
  assert.equal(count,1);assert.equal(accepted.length,1);
  assert.deepEqual(new Set(accepted[0]),failed?repair:original);
  assert.equal(checkTree(new Set(accepted[0]),failed).cost,minimum);
 }
 assert.equal(checkTree(original,damaged).reason,'invalid');
 assert.equal(checkTree(new Set(links)).reason,'cycle');
 assert.equal(checkTree(new Set(['AD','CF'])).reason,'dark');
});
test('corrected network, live cut and evidence describe the exact same graph',()=>{
 const {side,other,crossing}=cut(repair,testLink,damaged);
 assert.equal(side,'ABD');assert.equal(other,'CEF');
 assert.deepEqual(crossing,['BC','BE']);
 assert.equal(checkCut(repair,new Set(['BC'])),'missing');
 assert.equal(checkCut(repair,new Set(['BC','BE','DE'])),'within');
 assert.equal(checkCut(repair,new Set(['BC','BE'])),'ok');
 assert.equal(checkTree(repair,damaged).cost,15);
 const note=evidence(original,repair,'Price the edges once.');
 assert.match(note,/BC \| ABD \/ CEF \| BC \(5\), BE \(6\)/);
 assert.ok(note.includes('Price the edges once.'));
 assert.throws(()=>evidence(original,original,''),/Complete/);
});
