import {node,btn,panel,body,tools,openPage,close,page,toast} from './ui.js';
import {fullscreenButton} from './display.js';
import {shotLength,shots} from './cinema-route.js';

const pad=n=>String(n).padStart(2,'0');
export function cinema({mode,view}){
 openPage('cinema','Cinematic view','시네마틱 감상');
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
 const screen=node('div','film-screen'),fade=node('div','film-fade'),info=node('div','film-info');
 const title=node('h3'),count=node('small'),controls=node('div','film-controls'),timeline=node('div','film-timeline');
 const loading=node('p','film-loading','Preparing the valley…','골짜기를 불러오는 중입니다.');
 screen.tabIndex=0;
 screen.setAttribute('aria-label','Campus tour. Space plays or pauses. Left and right arrows change scenes. H hides controls. Escape exits.');
 title.setAttribute('aria-live','polite');
 const clock=node('div','film-sky');
 const phases=[['Day','낮'],['Evening','저녁'],['Night','밤']].map(([en,ko],i)=>btn(en,'감상하는 동안만 '+ko+'으로 변경',()=>{
  mode=i;refresh=true;light();show();
 }));
 clock.append(...phases);tools.append(clock,fullscreenButton());
 function light(){phases.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))}
 light();
 let index=0,time=0,seconds=Date.now()/1000,previous,refresh=true,paused=!!reduced;
 let quiet=false,awokeAt=-Infinity,until=0,frameWidth,frameHeight;
 const play=btn('','',toggle,'film-play');
 function button(label,ko,path,run){
  const b=btn('',ko,run);
  b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
  return b;
 }
 controls.append(button('Previous scene','이전 장면 · ←','M6 5v14M18 5 8 12l10 7z',()=>choose(index-1)),
  play,button('Next scene','다음 장면 · →','M18 5v14M6 5l10 7-10 7z',()=>choose(index+1)),
  button('Hide controls','조작부 숨기기 · 화면을 누르면 다시 표시됩니다.','M3 3l18 18M10 5a12 12 0 0 1 12 7l-3 4M6 6l-4 6a12 12 0 0 0 14 6M9 9a4 4 0 0 0 6 6',()=>hide()));
 const markers=shots.map(({title,ko},i)=>{
  const b=btn('',ko+' 장면으로 이동',()=>choose(i));
  b.title=title;b.setAttribute('aria-label',title);b.append(node('i'));return b;
 });
 timeline.append(...markers);
 info.append(count,title,controls,timeline);screen.append(fade,loading,info);body.append(screen);
 function show(){
  quiet=false;until=performance.now()+3800;screen.classList.remove('quiet');
 }
 function hide(){
  quiet=true;screen.classList.add('quiet');screen.focus({preventScroll:true});
 }
 function playLabel(){
  play.textContent=paused?'▶  Play':'Ⅱ  Pause';
  play.dataset.ko=paused?'재생 · Space':'일시 정지 · Space';
  play.setAttribute('aria-label',paused?'Play':'Pause');
 }
 function toggle(){paused=!paused;previous=undefined;refresh=true;playLabel();show()}
 function caption(){
  count.textContent='HIGHBELL   /   '+pad(index+1)+'   —   '+pad(shots.length);
  title.textContent=shots[index].title;title.dataset.ko=shots[index].ko;
  markers.forEach((m,i)=>m.setAttribute('aria-current',String(i===index)));
 }
 function choose(i){
  index=(i+shots.length)%shots.length;time=0;refresh=true;previous=undefined;caption();show();
 }
 screen.onclick=e=>{
  if(e.target.closest('button'))return;
  if(quiet||performance.now()-awokeAt<400)show();else hide();
 };
 screen.onpointermove=e=>{
  if(e.pointerType!=='mouse')return;
  if(quiet)awokeAt=performance.now();
  show();
 };
 const events=new AbortController(),options={signal:events.signal};
 panel.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key.toLowerCase()==='h'){quiet?show():hide();e.preventDefault();return}
  show();
  if(e.key==='ArrowLeft')choose(index-1);
  else if(e.key==='ArrowRight')choose(index+1);
  else if(e.key===' '&&!e.target.closest('[data-fullscreen]')){if(!e.repeat)toggle()}
  else return;
  e.preventDefault();
 },options);
 panel.addEventListener('focusin',e=>{if(e.target!==screen)show()},options);
 document.addEventListener('visibilitychange',()=>{previous=undefined;refresh=true},options);
 let cut=false;
 function frame(now){
  if(!page('cinema')||!screen.isConnected){events.abort();return}
  const render=view();
  if(render===null){
   events.abort();close();toast('Cinematic view needs WebGL.','시네마틱 감상에는 WebGL이 필요합니다.');return;
  }
  requestAnimationFrame(frame);
  if(!render||document.hidden){previous=undefined;return}
  if(!loading.hidden){loading.hidden=true;seconds=Date.now()/1000;show()}
  if(!paused&&!quiet&&now>until&&!panel.querySelector('button:focus-visible'))hide();
  if(paused&&!refresh&&frameWidth===innerWidth&&frameHeight===innerHeight)return;
  if(!refresh&&previous!=null&&now-previous<16)return;
  const dt=paused||previous==null?0:Math.min(.25,(now-previous)/1000);
  previous=now;time+=dt;seconds+=dt;
  if(time>=shotLength){time-=shotLength;index=(index+1)%shots.length;cut=true;caption()}
  if(time>1||refresh)cut=false;
  frameWidth=innerWidth;frameHeight=innerHeight;refresh=false;
  render({index,progress:time/shotLength,seconds,dt,phase:mode});
  const edge=Math.min(shotLength-time,cut?time:1);
  fade.style.opacity=paused||reduced?0:Math.max(0,1-edge/.75);
  markers[index].firstElementChild.style.transform='scaleX('+time/shotLength+')';
 }
 screen.focus({preventScroll:true});playLabel();caption();show();requestAnimationFrame(frame);
}
