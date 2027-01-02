import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landingPoint,airPoint,whalePath,clearPath,heightOf} from '../docs/academy/flight-route.js';
import {threshold} from '../docs/academy/districts.js';
import {walkable,sites} from '../docs/academy/land-map.js';
import {noticeBoard,benches} from '../docs/academy/valley.js';

test('landing on roofs, water, fixtures or unreleased districts always finds a safe point',()=>{
 const targets=[...benches,noticeBoard,...sites,{x:0,z:-38},{x:38,z:-18}];
 for(let x=-55;x<=55;x+=4)for(let z=-49;z<=49;z+=5)targets.push({x,z});
 for(const p of targets)for(const unlocked of [()=>false,()=>true]){
  const {x,z}=landingPoint(p,unlocked);
  assert.ok(walkable(x,z)&&clearPath(x,z));
  assert.ok(!threshold(x,z,unlocked));
  assert.ok(Math.hypot(x-p.x,z-p.z)<18);
 }
});
test('whale course loops with a tangent heading and a parallel, bounded companion lane',()=>{
 for(let i=0;i<940;i++){
  const t=i/10,w=whalePath(t),later=whalePath(t+.01),p=w.escort;
  assert.ok(Math.abs((later.x-w.x)*w.tz-(later.z-w.z)*w.tx)<.00002);
  assert.deepEqual(airPoint(p.x,p.z),{x:p.x,z:p.z});
  assert.ok(Math.abs((p.x-w.x)*w.tz-(p.z-w.z)*w.tx-9.4)<.000001);
  assert.ok(w.y>30&&heightOf(p)===27);
  assert.ok(Math.hypot(later.x-w.x,later.z-w.z)<.025);
 }
 assert.deepEqual(whalePath(0),whalePath(94));
});
