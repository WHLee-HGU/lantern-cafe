import {body,btn,node,openPage,page,toast,close} from './ui.js';

// This lens looks straight into the same pond the player walks past.
// No food, fish coordinates or interaction events leave the browser.
export function lakeView(view){
 openPage('pond','Lantern Lake','등불 호수');
 const surface=node('div','pond-surface'),bar=node('div','pond-bar');
 const label=node('span','','Tap the water to feed the paper fish.','물 위를 누르면 종이 물고기들이 먹이를 찾아와요. 나에게만 보입니다.');
 let pending,previous;
 const scatter=btn('Scatter crumbs','물가 가운데 먹이 뿌리기',()=>pending={x:0,y:0});
 bar.append(label,scatter);surface.append(bar);body.append(surface);
 surface.onclick=e=>{
  if(e.target!==surface)return;
  pending={x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2};
 };
 function draw(now){
  if(!page('pond')||!surface.isConnected)return;
  const render=view();
  if(render===null){
   close();toast('Paper fish need WebGL.','종이 물고기 감상에는 WebGL이 필요합니다.');return;
  }
  requestAnimationFrame(draw);
  if(!render||document.hidden||previous!=null&&now-previous<20)return;
  const dt=previous==null?0:Math.min(.15,(now-previous)*.001);previous=now;
  if(!render(dt,pending)&&pending)toast('Aim for open water.','섬이나 다리를 피해 물 위를 눌러 주세요.');
  pending=null;
 }
 requestAnimationFrame(draw);
}
