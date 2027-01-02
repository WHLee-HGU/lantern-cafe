import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {paperShoal,openWater,cove} from '../docs/academy/paper-fish.js';
import {islands,bridges} from '../docs/academy/land-map.js';

test('a snack goes in the lake, never on a bridge, an island, or the grass',()=>{
 assert.ok(openWater(cove.x,cove.z));
 for(const p of [...islands,{x:0,z:0}])assert.equal(openWater(p.x,p.z),false);
 for(const [a,b] of bridges)assert.equal(openWater((a.x+b.x)/2,(a.z+b.z)/2),false);
});

test('paper fish gather, turn, eat and disperse in one local scene only',()=>{
 const pool=new T.Scene(),other=new T.Scene();
 const a=paperShoal(pool),b=paperShoal(other);
 const bodies=pool.getObjectByName('Folded koi'),crumbs=pool.getObjectByName('Floating crumbs');
 const count=()=>{
  const m=new T.Matrix4(),p=new T.Vector3();
  let n=0;
  for(let i=0;i<bodies.count;i++){
   bodies.getMatrixAt(i,m);p.setFromMatrixPosition(m);
   assert.ok(p.toArray().every(Number.isFinite));
   if(Math.hypot(p.x-cove.x,p.z-cove.z)<1.4&&p.y>0)n++;
  }
  return n;
 };
 const run=n=>{for(let i=0;i<n;i++){a.tick(1/30);b.tick(1/30)}};
 const start=count();
 assert.ok(!a.feed(0,0));assert.ok(!crumbs.visible);
 assert.ok(a.feed(cove.x,cove.z));run(108);
 assert.ok(crumbs.visible);assert.ok(pool.getObjectByName('Feeding ripples').visible);
 assert.ok(count()>start&&count()>=5);
 assert.ok(!other.getObjectByName('Floating crumbs').visible);
 assert.notDeepEqual(bodies.instanceMatrix.array,other.getObjectByName('Folded koi').instanceMatrix.array);
 run(420);
 assert.ok(!crumbs.visible);assert.ok(!pool.getObjectByName('Feeding ripples').visible);
 assert.ok(count()<5);
});
