import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {trainPose,trainSeat,coachCount,carSpacing,lapLength,nearTrain,railOffset,railExit} from '../docs/academy/train-route.js';
import {walkable,cameraRoom} from '../docs/academy/land-map.js';
import {threshold} from '../docs/academy/districts.js';
import {railway} from '../docs/academy/train-art.js';

test('the perimeter circuit closes at Meadow Station, including trailing wagons and the safe verge',()=>{
 const station={x:0,z:36};
 assert.ok(nearTrain(station,0));
 assert.ok(!nearTrain({x:0,z:0},0));
 assert.equal(trainPose(-carSpacing).x,station.x);
 assert.equal(trainPose(0).z,40.5);
 for(let s=-110;s<lapLength;s+=.25){
  const p=trainPose(s),q=trainPose(s+.001),next=trainPose(s+lapLength);
  assert.ok(Math.hypot(p.x-next.x,p.z-next.z)<1e-9);
  assert.ok(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-9);
  assert.ok(Math.hypot(q.x-p.x-p.tx*.001,q.z-p.z-p.tz*.001)<1e-6);
  assert.ok(Math.abs(railOffset(p.x,p.z))<1e-9);
  for(const side of [-1.75,0,1.75]){
   const x=p.x-side*p.tz,z=p.z+side*p.tx;
   assert.ok(walkable(x,z)&&cameraRoom(x,z));
   const exit=railExit({x,z},s);
   assert.ok(walkable(exit.x,exit.z));
   assert.ok(railOffset(exit.x,exit.z)>2.5);
   assert.equal(threshold(exit.x,exit.z,()=>false),null);
   assert.ok(nearTrain(exit,s));
  }
 }
});

test('when the conductor changes, a full classroom still has independent seats in the visible cars',()=>{
 const riders=Array.from({length:100},(_,i)=>'student-'+i);
 assert.equal(coachCount(0),2);assert.equal(coachCount(12),2);
 assert.equal(coachCount(13),3);assert.equal(coachCount(99),17);
 assert.equal(trainSeat(0,riders,null,'not-riding'),null);
 for(const driver of [null,riders[0],riders[53],riders.at(-1)]){
  const cars=coachCount(riders.length-Number(!!driver));
  for(const distance of [0,65,160,lapLength-.01]){
   const positions=new Set();
   for(const id of riders){
    const p=trainSeat(distance,riders,driver,id);
    assert.ok(nearTrain(p,distance,cars));
    assert.ok(p.y>1&&Math.abs(railOffset(p.x,p.z))<1);
    const {x,z}=railExit(p,distance);
    assert.ok(walkable(x,z)&&Math.hypot(p.x-x,p.z-z)<4);
    positions.add(p.x+','+p.z);
   }
   assert.equal(positions.size,riders.length);
  }
 }
});

test('the engine follows the route while wheel and coach instances scale to the full class',()=>{
 for(const reduced of [false,true]){
  const scene=new T.Scene(),rail=railway(scene,{mobile:reduced,reduced});
  const loco=scene.getObjectByName('Meadow locomotive'),coaches=scene.getObjectByName('Open coaches');
  const steam=scene.getObjectByName('Whistle steam'),wheels=scene.getObjectByName('Meadow wheels');
  const visible=coaches.count,axles=wheels.count;
  assert.equal(steam.visible,false);
  for(const [d,n] of [[47,3],[117,17],[0,2]]){
   rail.tick(d,true,4.2,2,n);
   const p=trainPose(d);
   assert.equal(loco.position.x,p.x);assert.equal(loco.position.z,p.z);
   assert.equal(steam.visible,!reduced);
   assert.equal(coaches.count,n*visible/2);
   assert.equal(wheels.count,(n+1)*axles/3);
   assert.ok(wheels.instanceMatrix.array.every(Number.isFinite));
  }
  rail.tick(0,false,5,0,2);
  assert.equal(steam.visible,false);
 }
});
