import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {rooms,roomAt,indoorSeats,indoorWalk,indoorCamera,furniture} from '../docs/academy/inn-map.js';
import {buildInn} from '../docs/academy/inn.js';
import {buildGlade} from '../docs/academy/glade.js';

test('interior layouts are disjoint and every seat or interaction is reachable from the door',()=>{
 assert.equal(rooms.length,5);
 assert.equal(new Set(indoorSeats.map(s=>s.id)).size,148);
 assert.equal(new Set(indoorSeats.map(s=>s.x+','+s.z)).size,148);
 assert.deepEqual(rooms.map(r=>indoorSeats.filter(s=>s.site===r.id).length),[30,30,24,64,0]);
 for(const [x,z] of [[0,0],[NaN,96],[Infinity,10],[119,-119],[0,110]]){
  assert.equal(roomAt(x,z),undefined);assert.equal(indoorWalk(x,z),false);assert.equal(indoorCamera(x,z),false);
 }
 for(const room of rooms){
  const {x,z,id}=room;
  assert.equal(roomAt(x,z),room);
  for(let k=0;k<=5.6;k+=.2)assert.ok(indoorCamera(x,z+k),id+' camera obstruction');
  assert.ok(!indoorCamera(x,z+7));
  assert.ok(!indoorWalk(x,z+7));
  for(const t of furniture[id].tables)assert.ok(!indoorWalk(t.x+x,t.z+z));
  const n=150,center=n*n/2+n/2,visited=new Int8Array(n*n);
  const queue=[center];visited[center]=1;
  for(let j=0;j<queue.length;j++){
   for(const offset of [n,-n,1,-1]){
    const k=queue[j]+offset;
    if(visited[k]!==0)continue;
    const u=x+(k%n-n/2)*.333,v=z+(Math.floor(k/n)-n/2)*.333;
    visited[k]=indoorWalk(u,v)?1:-1;
    if(visited[k]===1)queue.push(k);
   }
  }
  for(const p of [room.door,room.desk,room.counter,...indoorSeats.filter(s=>s.site===id)].filter(Boolean)){
   assert.equal(roomAt(p.x,p.z),room);
   assert.ok(indoorWalk(p.x,p.z),id+' obstruction '+p.id);
   const k=center+Math.round((p.x-x)/.333)+n*Math.round((p.z-z)/.333);
   assert.ok([0,n,-n,1,-1].some(delta=>visited[k+delta]===1),'unreachable '+p.id);
  }
 }
});

test('paper interiors, chalkboard, day and dusk, and four study themes work in Three',()=>{
 for(const room of rooms){
  const scene=new T.Scene(),world=buildInn(scene,{room,mobile:room.id==='library'});
  for(const i of [1,2,3,0])world.decorate(i);
  world.tick(5.6);world.sunset(true);world.tick(8.1);world.present('Breadth-First Search');world.sunset(false);
  scene.updateMatrixWorld();
  assert.ok(scene.getObjectByName('Inlaid floor'));
  assert.ok(scene.getObjectByName('Painted lake & hillside'));
  if(room.id!=='academy')assert.ok(scene.getObjectByName('Hearth embers'));
  if(room.id==='home'){
   const visible=['Sage','Rose','Sky','Amber'].map(n=>scene.getObjectByName(n+' study').visible);
   assert.deepEqual(visible,[true,false,false,false]);
  }
  let calls=0;
  scene.traverse(m=>{
   if(!m.geometry)return;
   calls++;assert.ok(m.matrixWorld.elements.every(Number.isFinite));
   if(m.instanceMatrix)assert.ok(m.instanceMatrix.array.every(Number.isFinite),m.name);
   if(m.instanceColor)assert.ok(m.instanceColor.array.every(Number.isFinite),m.name);
   assert.ok(!m.material.isMeshPhongMaterial&&!m.material.isMeshStandardMaterial);
  });
  assert.ok(calls<65);
 }
});

test('the trial glade keeps sightlines clear and opens its lanterns in both motion modes',()=>{
 for(const reduced of [true,false]){
  const scene=new T.Scene(),api=buildGlade(scene,{mobile:reduced,reduced});
  const lights=scene.getObjectByName('Lantern procession'),petals=scene.getObjectByName('Petals waking');
  const unlit=lights.instanceColor.array.slice();
  api.bloom(.5);api.tick(.12);api.tick(.34);api.sunset(true);
  assert.notDeepEqual(lights.instanceColor.array,unlit);
  api.bloom(1);for(let i=0;i<40;i++)api.tick(1+i*.1);
  const active=lights.instanceColor.array.slice();
  for(let i=0;i<lights.count;i++)assert.ok(active[3*i]>unlit[3*i]);
  assert.ok(petals.instanceMatrix.array.every(Number.isFinite));
  api.sunset(false);api.bloom(0);for(let i=0;i<40;i++)api.tick(6+i*.1);
  assert.deepEqual(lights.instanceColor.array,unlit);
  const m=new T.Matrix4(),c=new T.Vector3();
  scene.getObjectByName('Lantern Glade').traverse(o=>{
   if(!o.isInstancedMesh)return;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);c.setFromMatrixPosition(m);
    assert.ok(Math.hypot(c.x,c.z)>9.3,'pad obstruction '+o.name);
    if(c.z>4&&c.y>1.5)assert.ok(Math.abs(c.x)>8,'southern camera obstruction '+o.name);
   }
  });
 }
});
