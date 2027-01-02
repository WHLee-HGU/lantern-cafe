import * as T from '../vendor/three.module.min.js';
import {noticeBoard} from './valley.js';
import {arrangeNotes,validColor,pageSize,pageOf} from './note-slots.js?v=20';

// The plaza miniature shows real occupancy and paper colours. Open it for the writing.
const shades=['#fff09e','#ffc5c2','#c4ebcd','#c5e8f9','#e3d4f7','#ffd4a4'];
export function campusBoard(scene){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=768;canvas.height=460;
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(1.91,1.14),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 face.position.set(noticeBoard.x,1.36,noticeBoard.z+.112);
 face.name='Post-its';scene.add(face);
 let last;
 return {
  hit:ray=>ray.intersectObject(face,false).length>0,
  update(notes){
   if(!notes||notes===last)return;
   last=notes;ctx.clearRect(0,0,768,460);
   // Four miniature cork panels, each mirroring a page of thirty notes.
   ctx.fillStyle='#593a2540';ctx.fillRect(382,8,4,444);ctx.fillRect(12,228,744,4);
   arrangeNotes(notes).forEach((item,n)=>{
    const page=pageOf(n),local=n%pageSize;
    ctx.save();ctx.translate(42+page%2*384+local%6*60,30+Math.floor(page/2)*230+Math.floor(local/6)*42);
    ctx.scale(.46,.46);
    ctx.rotate(Math.sin(9*n+.8)*.072);
    if(item){
     ctx.fillStyle='#4d291d65';ctx.fillRect(-38,-33,79,79);
     ctx.fillStyle=shades[validColor(item.color)?item.color:n%6];ctx.fillRect(-39,-39,78,78);
     ctx.fillStyle='#fff8dbcd';ctx.fillRect(-15,-44,30,13);
     ctx.fillStyle='#685045ad';
     for(let j=0;j<3;j++)ctx.fillRect(-28,j*15-18,j===2?33:53,5);
    }else{
     ctx.fillStyle='#ffdda455';ctx.fillRect(-3,-9,6,18);ctx.fillRect(-9,-3,18,6);
    }
    ctx.restore();
   });
   map.needsUpdate=true;
  }
 };
}
