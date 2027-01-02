import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldBoard,attempt,divert,rewind,dragSteps,route,onBridge} from '../docs/academy/quest-actions.js';
import {trial} from '../docs/academy/trials.js';

function start(i,h=[]){
 const q={i,h};
 const refresh=()=>{q.board=fieldBoard(q)};
 refresh();
 return Object.assign(q,{
  take(id,ok=true){assert.equal(attempt(q,id),ok);refresh()},
  send(left,ok=true){assert.equal(divert(q,left),ok);refresh()},
  back(){rewind(q);refresh()}
 });
}
test('ore must reach the cart, and each closed tunnel contributes only once',()=>{
 const q=start(9);
 q.take(6,false);q.take(4,false);q.take(2,false);
 q.take(0);assert.equal(q.hand,0);assert.deepEqual(q.h,[]);
 q.take(1,false);q.back();assert.equal(q.hand,null);
 q.take(1);q.take(6);assert.match(q.board.detail,/3\/5 kg/);
 q.take(0);q.take(6);assert.match(q.board.detail,/7\/7/);
 q.take(6,false);q.take(5);q.take(5,false);q.take(4);
 assert.deepEqual(q.h,[1,0,5,4]);assert.ok(trial(9,q.h).done);
});
test('a stable order at the café advances only on service',()=>{
 const q=start(20);
 q.take(4,false);q.take(1);q.take(4,false);q.take(6);
 assert.deepEqual(q.h,[1]);
 for(const id of [4,3,5,0,2]){q.take(id);q.take(6)}
 assert.ok(q.board.done);
});
test('sacks move down each belt independently and exit in merge order',()=>{
 const q=start(3);
 assert.deepEqual(q.board.heads,[0,4]);
 q.take(0,false);q.take(5,false);q.take(4);
 assert.equal(q.board.pads[5].z,2);assert.equal(q.board.pads[4].z,4.55);
 q.back();assert.equal(q.board.pads[4].z,2);
 for(const id of [4,0,5,1,2,6,7,3])q.take(id);
 assert.deepEqual(q.board.pads.slice().sort((a,b)=>a.x-b.x).map(p=>+p.label),[1,2,5,7,14,15,18,20]);
});
test('quicksort inspects both sides of the pivot, including keys that stay put',()=>{
 const q=start(19);
 q.take(1,false);q.send(true,false);q.send(false);q.back();assert.equal(q.board.scan,0);
 q.send(false);q.send(true);q.back();assert.equal(q.board.scan,1);assert.deepEqual(q.h,[]);
 q.send(true);q.send(false);q.send(true);
 assert.equal(q.board.scan,4);q.take(4);
 assert.deepEqual(q.h,[1,3,4]);assert.ok(q.board.done);
 assert.deepEqual(q.board.pads.map(p=>p.label),['2','3','5','7','8']);
});
test('a station pair installs a single rail, with no partial credit for a bad drag',()=>{
 const q=start(15);
 assert.deepEqual(dragSteps(q,0,1),[]);assert.deepEqual(q.h,[]);
 for(const [a,b] of [[2,0],[1,2],[3,2]]){
  const pair=dragSteps(q,a,b);assert.deepEqual(pair,[a,b]);
  pair.forEach(id=>q.take(id));
 }
 assert.deepEqual(q.h,[1,2,4]);assert.ok(q.board.done);assert.match(q.board.detail,/Cost 6/);
});
test('dragging books, constellations, bells and heap nodes matches the original actions',()=>{
 for(const [i,from,to,steps] of [[1,4,3,[3]],[6,0,3,[0,3]],[8,2,1,[2,1]],[18,0,1,[1]]]){
  const q=start(i);assert.deepEqual(dragSteps(q,from,to),steps);
  assert.deepEqual(dragSteps(q,from,from),[]);assert.deepEqual(q.h,[]);
 }
});
test('the lake routes stay on bridges even between nonadjacent islands',()=>{
 for(const i of [10,11,16]){
  const {board:b}=start(i);
  assert.ok(!onBridge(b,0,7));
  for(const p of b.pads)for(const end of b.pads){
   const path=route(b,p,end);
   assert.equal(path.at(-1),end);
   for(let k=1;k<path.length;k++){
    const a=path[k-1],c=path[k];
    assert.ok(b.links.some(([u,v])=>u===a.id&&v===c.id||u===c.id&&v===a.id));
    for(let f=0;f<=1;f+=.05)assert.ok(onBridge(b,a.x+f*(c.x-a.x),a.z+f*(c.z-a.z)));
   }
  }
 }
});
