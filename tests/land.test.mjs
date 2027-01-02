import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {buildLand,sites,seats,walkable,cameraRoom} from '../docs/academy/land.js';
import {desks,islands,bridges,buildings} from '../docs/academy/land-map.js';

test('the 12 destinations, 72 chairs and eight lecture islands are reachable on foot',()=>{
 assert.equal(sites.length,12);
 assert.equal(new Set(sites.map(site=>site.id)).size,12);
 assert.equal(new Set(seats.map(s=>s.id)).size,72);
 assert.equal(new Set(seats.map(s=>s.x+','+s.z)).size,72);
 for(const [prefix,count] of [['c',30],['s',30],['l',12]]){
  assert.deepEqual(seats.filter(s=>s.id.startsWith(prefix)).map(s=>s.id),
    Array.from({length:count},(_,i)=>prefix+i));
 }
 for(const {x,z} of sites)assert.ok(cameraRoom(x,z+5.6),'camera blocked near '+x+','+z);
 for(const {x,z} of desks)assert.ok(!walkable(x,z));
 for(const [x,z] of buildings)assert.ok(!walkable(x,z));
 for(const [x,z] of [[NaN,1],[0,Infinity],[0,-59],[62,0],[39,-22]])assert.ok(!walkable(x,z));
 for(const [a,b] of bridges){
  for(let i=0;i<=40;i++){
   const t=i/40;
   assert.ok(walkable(a.x*(1-t)+b.x*t,a.z*(1-t)+b.z*t),'bridge obstructed');
  }
 }
 // Flood the playable area at half-metre resolution, without a teleport.
 const w=251,h=235,origin=125+117*w;
 const reached=new Int8Array(w*h),q=[origin];reached[origin]=1;
 for(let i=0;i<q.length;i++){
  for(const d of [1,-1,w,-w]){
   const k=q[i]+d;
   if(reached[k]!==0)continue;
   reached[k]=walkable((k%w-125)/2,(Math.floor(k/w)-117)/2)?1:-1;
   if(reached[k]===1)q.push(k);
  }
 }
 for(const p of [...sites,...seats,...islands,{id:'East rail',x:57.5,z:0},{id:'North rail',x:0,z:-53.5}]){
  assert.ok(walkable(p.x,p.z),'obstruction at '+p.id);
  const x=Math.round(p.x*2),z=Math.round(p.z*2);
  assert.ok([0,1,-1,w,-w].some(d=>reached[origin+x+w*z+d]===1),'unreachable '+p.id);
 }
});

test('both quality levels build in Three and still mode stops the sails',()=>{
 for(const mobile of [true,false]){
  const scene=new T.Scene(),world=buildLand(scene,{mobile,reduced:mobile});
  scene.updateMatrixWorld();
  let count=0;
  scene.traverse(mesh=>{
   if(!mesh.isMesh)return;
   count++;
   assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite),mesh.name);
   if(mesh.instanceMatrix)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite),mesh.name);
   if(mesh.instanceColor)assert.ok(mesh.instanceColor.array.every(Number.isFinite),mesh.name);
   assert.ok(!mesh.material.isMeshStandardMaterial&&!mesh.material.isMeshPhongMaterial);
  });
  assert.ok(count>10&&count<170);
  const rotor=scene.getObjectByName('Mirror Mill sails'),initial=rotor.rotation.z;
  const sky=scene.fog.color.getHex();
  world.sunset(true);assert.notEqual(scene.fog.color.getHex(),sky);
  world.tick(9.03);assert.equal(initial===rotor.rotation.z,mobile);
  world.sunset(false);assert.equal(scene.fog.color.getHex(),sky);
 }
});
