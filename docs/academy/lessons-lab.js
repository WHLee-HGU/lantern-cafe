import {foundations} from './lessons-foundations.js';
import {optimization} from './lessons-optimization.js?v=11';
import {graphs} from './lessons-graphs.js?v=11';
import {ordering} from './lessons-ordering.js';
import {simulate,code} from './lessons-tools.js';
import {teachingPane} from './lab-guide.js?v=13';

export const labs=[...foundations,...optimization,...graphs,...ordering];
// Keep the most recent trace only. Students following a live presentation
// receive cursor changes without rebuilding a hundred DOM-sized frames.
let cache=null;
export function buildTrace(unit,input=labs[unit]?.samples[0]){
 const definition=labs[unit];
 if(!definition)throw new RangeError('Unknown unit');
 if(cache&&cache.unit===unit&&Array.isArray(input)&&input.length===cache.trace.input.length&&input.every((v,i)=>v===cache.trace.input[i]))return cache.trace;
 const trace=simulate(definition,input);
 cache={unit,trace};
 return trace;
}
const node=(tag,css,en,ko)=>{
 const item=document.createElement(tag);
 if(css)item.className=css;
 if(en!=null)item.textContent=en;
 if(ko)item.dataset.ko=ko;
 return item;
};
function control(en,ko,fn,css=''){
 const b=node('button',css,en,ko);b.type='button';b.onclick=fn;return b;
}
const bilingual=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
const animate=area=>{
 if(!area.getBoundingClientRect||!globalThis.Element?.prototype.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return ()=>{};
 const tokens=()=>Array.from(area.querySelectorAll('[data-token]'));
 const before=new Map(tokens().map(el=>[el.dataset.token,el.getBoundingClientRect().left]));
 return ()=>{
  for(const el of tokens()){
   if(!before.has(el.dataset.token))continue;
   const shift=before.get(el.dataset.token)-el.getBoundingClientRect().left;
   if(Math.abs(shift)>3)el.animate([{transform:'translateX('+shift+'px)'},{transform:'translateX('+shift/2+'px) translateY(-10px)'},{transform:'none'}],{duration:325,easing:'ease-out'});
  }
 };
};

export function renderLab(container,{unit,lab=null,lesson=null,following=false,onLab=()=>{},onLabAction=()=>{},source,catalog,canOpen,openUnit}){
 const def=labs[unit];if(!def)throw new RangeError('Unknown lesson');
 const root=node('div','alc alc-lab'),wrap=node('div','alc-wrap');
 root.dataset.paired=[8,10,11,12,16,17].includes(unit)?'yes':'no';
 const title=node('div','alc-head'),intro=node('div','lab-headline');
 intro.append(node('span','alc-kicker',(following?'Live':'Interactive lab')+'  ·  '+def.title,(following?'교수자 시연':'실습')+' · '+def.ko),node('h2','',lesson?.title||def.title,lesson?.ko||def.ko));
 title.append(node('div','alc-stamp',String(unit).padStart(2,'0')),intro);
 const invalid=node('div','lab-error');invalid.setAttribute('role','alert');
 const inputs=node('form','lab-fields'),examples=node('div','lab-examples');
 const summary=node('div','lab-summary');
 const edit=control('','',()=>editor(inputs.dataset.open!=='yes'),'lab-edit');
 function editor(open){
  inputs.dataset.open=open?'yes':'no';
  edit.setAttribute('aria-expanded',String(open));
  bilingual(edit,open?'Hide input':'Edit input',open?'입력 접기':'입력 바꾸기');
 }
 editor(false);
 const controls=node('div','lab-controls'),panel=node('div','lab-panels'),visual=node('div','lab-diagram');
 const meters=node('div','lab-values'),art=node('div','alc-art'),caption=node('div','lab-caption');
 const details=node('section','lab-aside'),program=node('div','lab-program'),note=node('div','lab-note');
 const teaching=teachingPane({node,control,root,container,unit,lesson,def,following,catalog,canOpen,openUnit,
  jump:(sample,n)=>{editor(false);manualRun(sample,n);stage.scrollIntoView?.({block:'nearest'})},
  share:()=>{pause();sendState(snapshot())},
  source:source?()=>{pause();source(snapshot())}:null
 });
 title.append(node('p','guide-aim',...teaching.aim));
 const pauseAt=node('input');pauseAt.type='checkbox';pauseAt.checked=true;
 const pacing=node('label','guide-pace');
 pacing.append(pauseAt,node('span','','Pause at questions','각 질문에서 재생을 멈춥니다.'));
 const count=node('output','lab-count'),track=node('input','lab-track');
 const stage=node('div','lab-state');
 track.type='range';track.min='0';track.step='1';track.setAttribute('aria-label','Trace step');track.dataset.ko='실행 단계';
 if(following)track.disabled=true;
 let trace=null,step=0,playing=false,timer,delay=880,queued=null,last=-Infinity,pending;
 const inputsList=[];
 const liveTime=()=>performance.now();
 const alive=()=>root.isConnected&&(!root.closest?.('dialog')||root.closest('dialog').open);
 // Live messages carry inputs, position and teaching choices, never DOM or code.
 // Trailing delivery retains the final frame while a slider is being dragged.
 function sendState(snapshot){
  if(following)return;
  pending=snapshot;
  clearTimeout(queued);
  const deliver=()=>{
   queued=null;
   if(!alive())return;
   last=liveTime();
   onLab(pending);
  };
  const wait=340-(liveTime()-last);
  if(wait>0)queued=setTimeout(deliver,wait);else deliver();
 }
 function pause(){
  clearTimeout(timer);playing=false;
  bilingual(play,trace&&step===trace.frames.length-1?'Replay':'Play',trace&&step===trace.frames.length-1?'처음부터 재생':'재생');
  play.setAttribute('aria-pressed','false');
  caption.setAttribute('aria-live','polite');
 }
 function snapshot(){return {input:[...trace.input],step,...teaching.state()}}
 function paint(next,notify=true,saved=null){
  const end=trace.frames.length-1;
  step=Math.max(0,Math.min(end,next));
  const f=trace.frames[step];
  const after=animate(art);
  art.innerHTML=f.art;
  after();
  bilingual(caption,f.en,f.ko);
  meters.innerHTML=f.meters;
  for(const [i,row] of [...program.firstChild.children].entries()){
   row.className=i===f.line?'alc-lit':'';
   if(i===f.line)row.setAttribute('aria-current','step');
   else row.removeAttribute?.('aria-current');
  }
  count.textContent=(step+1)+' / '+(end+1);
  track.value=String(step);track.setAttribute('aria-valuetext','Step '+(step+1)+' of '+(end+1));
  prev.disabled=reset.disabled=!step;
  nextButton.disabled=finish.disabled=step===end;
  const checkpoint=teaching.update(trace,step,saved);
  if(playing&&checkpoint&&pauseAt.checked&&next>0)teaching.focusQuestion();
  else if(playing||following&&step>0&&!checkpoint)keepDiagramVisible();
  if(!playing||step===end||(checkpoint&&pauseAt.checked&&next>0))pause();
  if(notify)sendState(snapshot());
 }
 function keepDiagramVisible(){
  if(root.dataset.paired==='yes'&&root.dataset.view==='lab'&&globalThis.matchMedia?.('(max-width:720px)')?.matches)
   art.scrollIntoView?.({block:'nearest'});
 }
 // Initialization, playback and live synchronization also call paint/run.
 // Only user controls can report a change to the trace.
 function go(target){
  const before=step;
  pause();paint(target);keepDiagramVisible();
  if(!following&&step!==before&&alive())onLabAction();
 }
 function manualRun(input,n){
  const previous=trace.input,before=step;
  if(!run(input,n))return false;
  const changed=trace.input.some((v,i)=>v!==previous[i])||(n!==undefined&&step!==before);
  if(!following&&changed&&alive())onLabAction();
  return true;
 }
 function advance(){
  if(!alive()){pause();return}
  if(document.hidden){pause();return}
  paint(step+1);
  if(playing)timer=setTimeout(advance,delay);
 }
 function toggle(){
  if(playing)return pause();
  playing=true;
  caption.setAttribute('aria-live','off');
  bilingual(play,'Pause','일시 정지');play.setAttribute('aria-pressed','true');
  if(step===trace.frames.length-1)paint(0);
  timer=setTimeout(advance,delay);
 }
 function run(input,n=0,notify=true,saved=null){
  try{trace=buildTrace(unit,input)}
  catch(error){
   pause();
   bilingual(invalid,error.ko?error.message:'Check the example and try again.',error.ko||'입력을 확인하고 다시 시도하세요.');
   return false;
  }
  invalid.textContent='';
  trace.input.forEach((v,i)=>inputsList[i].value=v);
  const values=trace.input.map((v,i)=>def.fields[i].options?.find(([key])=>key===v)?.[1]||v);
  bilingual(summary,values.map((v,i)=>def.fields[i].name+' '+v).join('  ·  '),values.map((v,i)=>def.fields[i].ko+' '+v).join('  ·  '));
  [...examples.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(def.samples[i].every((v,j)=>v===trace.input[j]))));
  program.innerHTML=code(trace.program);
  note.replaceChildren(node('strong','',trace.cost,'시간과 공간 복잡도'),node('p','',trace.en,trace.ko));
  track.max=String(trace.frames.length-1);
  pause();paint(n===-1?trace.frames.length-1:n,notify,saved);return true;
 }
 const reset=control('↤','처음으로',()=>go(0)),prev=control('←','한 단계 뒤로',()=>go(step-1));
 const play=control('Play','재생',toggle,'alc-main');
 const nextButton=control('→','한 단계 앞으로',()=>go(step+1)),finish=control('↦','결과로 이동',()=>go(trace.frames.length-1));
 for(const [b,name] of [[reset,'First step'],[prev,'Previous step'],[nextButton,'Next step'],[finish,'Final step']]){
  b.title=name;b.setAttribute('aria-label',name);
 }
 const speed=node('select','lab-speed');speed.setAttribute('aria-label','Playback speed');speed.dataset.ko='재생 속도';
 for(const [value,name] of [[1760,'0.5×'],[880,'1×'],[440,'2×']]){
  const option=node('option','',name);option.value=String(value);speed.append(option);
 }
 speed.value=String(delay);speed.onchange=()=>{delay=Number(speed.value)};
 track.oninput=()=>go(Number(track.value));
 if(!following){
  def.samples.forEach((sample,i)=>examples.append(control('Case '+(i+1),'예제 '+(i+1),()=>manualRun(sample))));
 }
 inputs.append(examples);
 if(!following)inputs.append(edit);
 inputs.append(summary);
 def.fields.forEach(({name,ko,options},i)=>{
  const lab=node('label',options?'lab-select':def.samples.some(s=>s[i].length>20)?'lab-data lab-wide':'lab-data');
  const field=node(options?'select':'input');
  field.dataset.ko=ko;
  if(options)for(const [v,text] of options){const opt=node('option','',text);opt.value=v;field.append(opt)}
  if(!options){field.maxLength=96;field.autocomplete='off';field.spellcheck=false}
  field.name='value'+i;field.disabled=following;
  field.addEventListener('input',pause);
  field.addEventListener('change',()=>{if(options)manualRun(inputsList.map(el=>el.value))});
  inputsList.push(field);
  lab.append(node('span','',name,ko),field);inputs.append(lab);
 });
 if(!following){
  const apply=control('Apply','입력 적용',null,'alc-main');apply.type='submit';inputs.append(apply);
  inputs.onsubmit=e=>{e.preventDefault();if(manualRun(inputsList.map(el=>el.value)))editor(false)};
  controls.append(reset,prev,play,nextButton,finish,track,count,speed);
 }else controls.append(track,count);
 visual.append(stage,art,meters);
 stage.append(caption);
 const codeHead=node('div','guide-code');
 codeHead.append(node('div','alc-kicker','Pseudocode','의사 코드'));
 if(!following)codeHead.append(pacing);
 details.append(codeHead,program,note);
 panel.append(visual,teaching.pane,details);
 wrap.append(title,inputs,invalid,panel,controls);
 root.append(wrap);container.replaceChildren(root);container.scrollTop=0;
 if(!following){
  root.tabIndex=-1;
  root.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea'))return;
   if(root.dataset.view==='concept')return teaching.key(e);
   switch(e.key){
    case 'ArrowRight':case 'PageDown':go(step+1);break;
    case 'ArrowLeft':case 'PageUp':go(step-1);break;
    case 'Home':go(0);break;
    case 'End':go(trace.frames.length-1);break;
    case ' ':if(e.target.closest('button'))return;toggle();break;
    default:return;
   }
   e.preventDefault();e.stopPropagation();
  };
  root.focus?.({preventScroll:true});
 }
 function restore(value){
  if(Array.isArray(value?.input)&&Number.isInteger(value.step)){
   if(trace&&value.input.length===trace.input.length&&trace.input.every((v,i)=>v===value.input[i])){
    invalid.textContent='';paint(value.step,false,value);return true;
   }
   if(run(value.input,value.step,false,value))return true;
  }
  run(def.samples[0],0,false);
  bilingual(invalid,'This example is unavailable. Showing the first case.','예제를 불러올 수 없어 첫 번째 예시를 표시합니다.');
  return false;
 }
 if(lab==null)run(def.samples[0],0,true);
 else restore(lab);
 return following?{follow:restore}:{snapshot,pause};
}
