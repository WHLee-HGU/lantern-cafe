import {node,btn} from './ui.js';
import {floorHeight,ceilingHeight,heightOf,whaleHeight} from './flight-route.js';

export function flightDeck({state,me,refresh,setSky,world}){
 let dial,up,down;
 function sync(){
  const h=state.escort?whaleHeight:heightOf(me());
  if(!dial)return;
  dial.textContent=Math.round(h)+' m';
  up.disabled=h>=ceilingHeight;down.disabled=h<=floorHeight;
 }
 function choose(follow){
  if(follow)setSky(2);
  state.escort=follow;
  world()?.reset();
  refresh();
 }
 function change(delta){
  world()?.climb(delta);
  sync();
 }
 function draw(pin){
  const bar=node('div','flight-controls float');
  bar.setAttribute('role','group');bar.setAttribute('aria-label','Flight controls');
  dial=node('strong','altimeter','','지상에서의 높이');
  up=btn('↑','더 높이 · R',()=>change(5),'height-step');
  down=btn('↓','낮게 날기 · F',()=>change(-5),'height-step');
  up.setAttribute('aria-label','Rise');down.setAttribute('aria-label','Descend');
  const whale=btn(state.escort?'Free flight':'Sky whale',state.escort?'고래 곁에서 자유롭게 날기 · 방향키나 조이스틱으로도 전환할 수 있어요.':'밤하늘에서 하늘고래와 나란히 유영하기',()=>{
   if(state.escort){state.escort=false;refresh()}else choose(true);
  },'whale-ride');
  const view=btn('Look down','위에서 캠퍼스를 내려다보기',()=>{choose(false);world()?.lookDown()},'overlook');
  bar.append(down,dial,up,view,whale);
  pin.append(bar);sync();
 }
 return {draw,sync};
}
