import test from 'node:test';
import assert from 'node:assert/strict';
import {ports,round,example,evaluate,parseEntry,compare,fuel,brief} from '../docs/academy/whale-route.js';

test('the sample AI claim is refuted by direction, including the flight home',()=>{
 const draft=evaluate(example),back=evaluate([...example].reverse().join(''));
 assert.deepEqual([draft.calm,draft.wind,draft.valid,draft.code],[60,66,false,'']);
 assert.deepEqual([back.calm,back.wind,back.valid],[60,64,true]);
 assert.equal(draft.stars,back.stars);
 assert.ok(compare(back,draft)>0);
 const east=evaluate('H');
 assert.deepEqual(east.legs,[{from:'O',to:'H',cost:9,gust:9},{from:'H',to:'O',cost:9,gust:11}]);
 assert.equal(east.stars,ports.H[2]);
 assert.equal(east.code,round+'-H');
 assert.deepEqual(parseEntry(east.code),east);
 assert.deepEqual(parseEntry(' tide1-h '),east);
 assert.deepEqual(parseEntry(round+'-'+example),draft);
});

test('route codes never supply points, repeat ports, skip home, or count an empty trip',()=>{
 for(const input of [null,[],{},0,round,round+'-',round+'-OO',round+'-ABA',round+'-J',round+'-AB=99','TIDE2-AB','TIDE1-A\nB','A'.repeat(100)])assert.equal(parseEntry(input),null);
 for(const k of ['ADAD','AO','GHCFF',null,9,'A!'])assert.equal(evaluate(k),null);
 assert.equal(evaluate('').valid,false);
 assert.equal(evaluate('').code,'');
 assert.equal(evaluate('ABCDEFGHI').valid,false);
 assert.equal(compare(evaluate('AC'),evaluate('CA')),0);
 assert.equal(compare(evaluate('A'),evaluate('H'))>0,true);
 assert.match(brief,/64/);
 for(const [name,p] of Object.entries(ports))assert.ok(brief.includes(name+' ('+p.join(', ')+')'));
});

test('all short feasible orders match independent integer geometry and tie-break by fuel',()=>{
 let ties=0,eligible=0;
 const scores=new Map();
 function enumerate(route){
  if(route.length>4)return;
  const result=evaluate(route),order='O'+route+'O';
  let fuelUsed=0,surcharge=0,stars=0;
  for(let i=1;i<order.length;i++){
   const [x,y]=ports[order[i-1]],[u,v,reward]=ports[order[i]];
   let cost=0;
   while(cost*cost<(x-u)**2+(y-v)**2)cost++;
   fuelUsed+=cost;surcharge+=2*Number(u<x);stars+=reward;
  }
  assert.equal(result.calm,fuelUsed);
  assert.equal(result.wind,fuelUsed+surcharge);
  assert.equal(result.stars,stars);
  assert.equal(result.valid,route.length>0&&fuelUsed+surcharge<=fuel);
  if(result.valid){
   eligible++;
   const same=scores.get(stars);
   if(same){
    assert.equal(compare(result,same),same.wind-result.wind);
    if(same.wind!==result.wind)ties++;
   }
   scores.set(stars,result);
   assert.deepEqual(parseEntry(result.code),result);
  }
  if(route.length<4)for(const id of Object.keys(ports).slice(1))if(!route.includes(id))enumerate(route+id);
 }
 enumerate('');
 assert.ok(eligible>150&&ties>30);
});
