import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../docs/vendor/three.module.min.js';
import {shots,shotAt,shotLength} from '../docs/academy/cinema-route.js';
import {nightPassage} from '../docs/academy/night-passage.js';

const aspects=[390/844,1,16/9,844/390];
test('bilingual campus shots move continuously, even across the whale orbit seam',()=>{
 assert.ok(shots.length>=7);
 assert.equal(new Set(shots.map(s=>s.title)).size,shots.length);
 for(const [index,{title,ko}] of shots.entries()){
  assert.match(title,/[a-z]/i);assert.match(ko,/[가-힣]/);
  for(const aspect of aspects){
   let last,travel=0;
   for(let i=0;i<=240;i++){
    const p=i/240,{eye,aim,fov}=shotAt(index,p,aspect,93+p*shotLength);
    assert.ok([...eye,...aim].every(Number.isFinite)&&fov>0&&fov<150,title);
    const pos=new T.Vector3(...eye),dir=new T.Vector3(...aim).sub(pos).normalize();
    assert.ok(pos.y>0&&dir.length()>.99,title);
    if(last){
     const step=pos.distanceTo(last.pos);
     assert.ok(step<1&&dir.dot(last.dir)>.995&&Math.abs(fov-last.fov)<2,title+' jump at '+p);
     travel+=step;
    }
    last={pos,dir,fov};
   }
   assert.ok(travel>1,title+' should move through the scene');
  }
 }
});

test('the tracking shot frames the moving nose and both flukes on phones and desktops',()=>{
 const scene=new T.Scene(),passage=nightPassage(scene,false);
 const skin=scene.getObjectByName('Indigo mantle and pleated throat');
 // Select extremities in the rest pose, then project their animated positions.
 const v=skin.geometry.attributes.position;
 let nose=0,left=0,right=0;
 for(let i=1;i<v.count;i++){
  if(v.getX(i)>v.getX(nose))nose=i;
  if(v.getZ(i)>v.getZ(left))left=i;
  if(v.getZ(i)<v.getZ(right))right=i;
 }
 for(let seconds=0;seconds<=94;seconds+=2){
  passage.tick(seconds);scene.updateMatrixWorld();
  const tips=[nose,left,right].map(i=>skin.localToWorld(skin.getVertexPosition(i,new T.Vector3())));
  for(const aspect of aspects)for(const p of [0,.5,1]){
   const {eye,aim,fov}=shotAt(shots.length-1,p,aspect,seconds);
   const camera=new T.PerspectiveCamera(fov,aspect,.08,360);
   camera.position.set(...eye);camera.lookAt(...aim);camera.updateMatrixWorld();
   for(const tip of tips){
    const {x,y,z}=tip.clone().project(camera);
    assert.ok(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<1,'clipping at '+[aspect,p,seconds,x,y,z]);
   }
  }
 }
});
