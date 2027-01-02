import {atReviewSeat,needsReviewSeat} from './review-rule.js';
import {units} from './lessons.js?v=13';
import {portrait} from './art.js?v=14';
import {trial} from './trials.js';
import {$,btn,node,close,toast,panel} from './ui.js';

export function fieldTrips({state,me,send,travel,here,status,reset,flat,review,reopen}){
 const hud=$('hud'),box=$('quest');
 function gateReset(i,tabletop){
  if(!reopen||!needsReviewSeat(me(),state.open,state.current,i,'quest',state.personal?.journal))return false;
  leave();reopen(i,tabletop);return true;
 }
 const embedded=studyTrips({state,me,send,flat,gateReset});
 let action,nearest,feedback;
 function leave(){
  if(!state.quest)return;
  state.quest=null;box.replaceChildren();box.hidden=true;
  hud.classList.toggle('onQuest',false);reset();status();
 }
 function start(i,{lab,tabletop,report,seatedReplay=false}={}){
  if(!me()||!units[i]||me().role==='student'&&!state.open.includes(i))return;
  if(seatedReplay){
   if(!atReviewSeat(me()))return;
  }else{
   if(me().seat||here()?.id!==units[i].site)travel(units[i].site,{keepStudy:true});
   if(me().seat||here()?.id!==units[i].site)return;
  }
  // Mount the field before dropping the study overlay. No intermediate campus frame.
  const visit=embedded.visitFor(i);
  const q=state.quest={i,seatedReplay,h:visit.h,lab,tabletop,report,visit,actor:{...me(),x:0,z:6.1,seat:null},target:null,choose,commit};
  $('pin').replaceChildren();hud.classList.toggle('onQuest',true);box.hidden=false;
  function choose(id){
   if(!q.board.pads[id]||state.quest!==q||q.board.done)return;
   if(flat())return commit(id);
   q.target=q.board.pads[id];
  }
  function commit(id){
   if(state.quest!==q||q.board.done)return;
   q.target=null;
   if(!q.board.valid.includes(id)){
    feedback.textContent=q.board.valid.length?'That move breaks the rule. Try again or use Hint.':'No route from here. Undo a step.';
    feedback.dataset.ko='조건이 맞지 않습니다. Hint로 다음 수를 확인하거나 Undo로 되돌리세요.';
    q.error={at:performance.now(),id};return;
   }
   q.h.push(id);
   build();
   if(q.board.done&&me().role==='student'&&!state.personal.journal[i]?.quest){
    save(q);
   }
  }
  build();reset();close();status();
 }
 function save(q){
  if(q.visit.pending)return;
  q.visit.pending=send({type:'journal',kind:'quest',unit:q.i,score:100});
  confirm();
  if(q.visit.pending)q.visit.timer=setTimeout(()=>{
   q.visit.pending=false;
   if(state.quest?.visit===q.visit)confirm();else embedded.confirm();
  },6000);
 }
 function confirm(){
  embedded.confirm();
  const q=state.quest;
  if(!q?.board.done||!feedback)return;
  if(state.personal.journal[q.i]?.quest){q.visit.pending=false;clearTimeout(q.visit.timer)}
  feedback.textContent=me().role!=='student'?'Preview complete':state.personal.journal[q.i]?.quest?'Field stamp saved ✓':q.visit.pending?'Saving stamp…':'Stamp not saved yet.';
  feedback.dataset.ko=me().role!=='student'?'시연 완료':state.personal.journal[q.i]?.quest?'학습 기록에 저장됨':q.visit.pending?'기록 저장 중':'학습 기록을 다시 저장해 주세요.';
  if(me().role==='student'&&!state.personal.journal[q.i]?.quest&&!q.visit.pending)feedback.append(btn('Retry save','다시 저장',()=>save(q)));
 }
 function build(){
  const q=state.quest;if(!q)return;
  const {i,h}=q;
  q.target=null;q.error=null;
  const a=q.board=trial(i,h);nearest=null;
  const head=node('div','questTitle'),bar=node('div','questBar');
  const resume=fn=>()=>{if(state.quest===q){leave();fn()}};
  head.append(node('strong','',a.name,a.ko),node('small','',h.length+' / '+a.total));
  if(q.lab)head.append(btn('Lab','실습으로 돌아가기',resume(q.lab)));
  head.append(btn('Exit','캠퍼스로 돌아가기',leave));
  feedback=node('small','trail',a.detail||'Tap a rune or walk up and press E.','표식을 누르거나 가까이 걸어가 E를 누르세요.');
  feedback.setAttribute('role','status');
  const progress=node('progress');progress.value=h.length;progress.max=a.total;
  box.replaceChildren(head,progress,node('div','objective',a.done?'The path is lit!  '+a.detail:a.goal,a.done?'모든 단계를 완성했습니다.':a.guide),feedback);
  if(flat()){
   const mini=node('div','miniMap');
   for(const p of a.pads){
    const b=btn(p.label,'선택',()=>q.choose(p.id),p.lit?'solid':'');
    b.style.left=50+p.x*6+'%';b.style.top=50+p.z*7+'%';mini.append(b);
   }
   for(const [i,j,lit] of [...a.links,...a.path.slice(1).map((id,k)=>[a.path[k],id,true])]){
    const p=a.pads[i],r=a.pads[j],line=node('i',lit?'lit':'');
    const x=(r.x-p.x)*6,y=(r.z-p.z)*3.5;
    line.style.cssText='left:'+(50+p.x*6)+'%;top:'+(50+p.z*7)+'%;width:'+Math.hypot(x,y)+'%;transform:rotate('+Math.atan2(y,x)+'rad)';
    mini.prepend(line);
   }
   box.append(mini);
  }
  const restart=btn('Reset','처음부터 다시',()=>{if(gateReset(i,false))return;h.length=0;q.actor.x=0;q.actor.z=6.1;build();reset()});
  if(a.done){
   if(q.report)bar.append(btn('Report','보고서 작성',resume(q.report),'solid'));
   else bar.append(btn('Return','캠퍼스로 돌아가기',leave,'solid'));
   bar.append(btn('Journal','학습 수첩 보기',()=>{leave();review()}),restart);
   confirm();
  }else{
   const undo=btn('Undo','한 단계 뒤로',()=>{h.pop();build()});undo.disabled=!h.length;
   action=btn('Walk to a rune','표식 근처로 이동',()=>{if(nearest)q.commit(nearest.id)},'solid');action.disabled=true;
   const hint=btn('Hint','다음 수 힌트',()=>{
    const next=a.pads[a.valid[0]];
    feedback.textContent=next?'Try '+next.label+' · '+(next.z<0?'back':next.z>0?'front':'middle')+' row.':'Dead end. Undo one step.';
    feedback.dataset.ko=next?'다음 표식 '+next.label:'막다른 길입니다. 한 단계 되돌리세요.';
   });
   bar.append(undo,restart,hint);if(!flat())bar.append(action);
  }
  if(q.tabletop)bar.append(btn('Tabletop','진행 상태를 유지하고 발판을 눌러 풀기',resume(q.tabletop)));
  box.append(bar);near();
 }
 function near(){
  const q=state.quest;
  if(!q||flat()||q.board.done)return;
  const pad=q.board.pads.find(p=>Math.hypot(p.x-q.actor.x,p.z-q.actor.z)<1.32);
  if(nearest===pad)return;
  nearest=pad;action.disabled=!pad;
  action.textContent=pad?'E · '+pad.label:'Walk to a rune';
 }
 document.addEventListener('keydown',event=>{
  if(!state.quest||panel.open||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.code==='Escape')leave();
  if(event.code==='KeyE'&&nearest&&!flat())state.quest.commit(nearest.id);
 });
 return {start,leave,near,confirm,fallback:build,study:embedded.study,restart:i=>{embedded.visitFor(i).h.length=0},clearStudy:embedded.clear};
}

// The study view and the field use the same runes, rules and journal stamp.
// Keep a single demand-rendered glade for all topics. A parallel projection
// puts the buttons in the same place on the fallback board and the 3D one.
const project=(p,lift=0)=>[50+100*p.x/18.75,50+100*(.8*p.z-.6*lift)/12];
async function studyGlade(){
 const [T,{buildGlade},{lanterns}]=await Promise.all([
  import('../vendor/three.module.min.js'),import('./glade.js?v=15'),import('./lanterns.js')
 ]);
 const canvas=node('canvas','study-glade');canvas.setAttribute('aria-hidden','true');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setSize(1000,640,false);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-9.375,9.375,6,-6,.1,150);
 camera.position.set(0,16,12);camera.lookAt(0,0,0);
 const garden=buildGlade(scene,{mobile:true,reduced:true});
 // Labels are always native controls outside the canvas, including on keyboard.
 const stones=lanterns(scene,{screen(){},label:()=>node('span'),reduced:true});
 canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true});
 return {
  paint(board,steps){
   if(canvas.hidden)return null;
   try{
    garden.bloom(steps/board.total);
    stones.tick({board},0);
    renderer.render(scene,camera);
    return canvas;
   }catch{
    // Keep the projected controls usable after losing graphics resources.
    canvas.hidden=true;return null;
   }
  },
  dispose(){renderer.dispose();renderer.forceContextLoss()}
 };
}
function connections(svg,board){
 svg.replaceChildren();
 const edges=[...board.links,...board.path.slice(1).map((id,j)=>[board.path[j],id,true])];
 for(const [a,b,lit] of edges){
  const [x1,y1]=project(board.pads[a]),[x2,y2]=project(board.pads[b]);
  const line=document.createElementNS('http://www.w3.org/2000/svg','line');
  for(const [key,value] of Object.entries({x1,y1,x2,y2}))line.setAttribute(key,value+'%');
  if(lit)line.setAttribute('class','lit');
  svg.append(line);
 }
}
function studyTrips({state,me,send,flat,gateReset}){
 const visits=new Map();
 let owner,current,glade;
 function clear(){
  for(const v of visits.values())clearTimeout(v.timer);
  visits.clear();owner=current=null;
  glade?.then(scene=>scene?.dispose());glade=null;
 }
 function visitFor(i){
  const id=me().id;
  if(owner!==id){clear();owner=id}
  if(!visits.has(i))visits.set(i,{h:[],pending:false});
  return visits.get(i);
 }
 function study(reader,i){
  const user=me();
  if(!user||!units[i]||user.role==='student'&&!state.open.includes(i))return;
  const visit=visitFor(i),h=visit.h;
  const root=node('section','study-quest'),head=node('div','sq-head');
  const title=node('h2'),goal=node('p','sq-goal'),wrap=node('div','sq-layout');
  const terrain=node('div','sq-terrain'),aside=node('div','sq-aside');
  const links=document.createElementNS('http://www.w3.org/2000/svg','svg');
  links.setAttribute('aria-hidden','true');terrain.append(links);
  const face=node('img');face.alt='';face.src=portrait(user);
  const meter=node('progress'),progress=node('strong','sq-count'),detail=node('p','sq-detail');
  const feedback=node('div','sq-feedback'),controls=node('div','sq-controls');
  meter.setAttribute('aria-label','Quest steps');feedback.setAttribute('role','status');
  const undone=btn('Undo','한 단계 뒤로',()=>{h.pop();draw()});
  const reset=btn('Reset','이 퀘스트를 처음부터 다시 풀기',()=>{if(gateReset(i,true))return;h.length=0;draw()});
  const hint=btn('Hint','다음 선택 힌트',()=>{
   const next=board.pads[board.valid[0]];
   if(!next)return message('Dead end. Undo a step.','막다른 길입니다. 한 단계 되돌리세요.','miss');
   buttons[next.id].dataset.hint='yes';
   const row=next.z<0?['back','뒤']:next.z>0?['front','앞']:['middle','가운데'];
   message('Try '+next.label+' in the '+row[0]+' row.',row[1]+'줄의 '+next.label+'을(를) 선택해 보세요.','hint');
  });
  const retry=btn('Retry save','다시 저장',save,'solid');
  controls.append(undone,reset,hint,retry);
  const heading=node('div');
  heading.append(node('span','caps','3D QUEST  ·  '+units[i].title,'3D 퀘스트 · '+units[i].ko),title);
  head.append(face,heading);
  const status=node('div','sq-status');status.append(progress,meter);
  aside.append(status,detail,feedback,controls);wrap.append(terrain,aside);
  root.append(head,goal,wrap);reader.replaceChildren(root);reader.scrollTop=0;
  let board;
  const buttons=[];
  const active=()=>current?.root===root&&root.isConnected&&me()?.id===owner;
  const saved=()=>state.personal?.journal?.[i]?.quest;
  current={root,refresh};
  function message(en,ko,kind){
   feedback.textContent=en;feedback.dataset.ko=ko;feedback.dataset.kind=kind;
  }
  function refresh(){
   if(!active()||!board?.done)return;
   const staff=user.role!=='student';
   if(saved()){visit.pending=false;clearTimeout(visit.timer)}
   retry.hidden=staff||!!saved()||visit.pending;
   if(staff)message('Preview complete.','시연 완료','success');
   else if(saved())message('Quest complete · Stamp saved ✓','퀘스트를 완료하고 학습 수첩에 기록했습니다.','success');
   else if(visit.pending)message('Quest complete · Saving stamp…','퀘스트를 완료했습니다. 기록 저장 중입니다.','saving');
   else message('Quest complete. Retry to save your stamp.','퀘스트를 완료했습니다. 기록을 다시 저장해 주세요.','miss');
  }
  function save(){
   if(!active()||!board.done||user.role!=='student'||saved()||visit.pending)return;
   visit.pending=true;
   if(!send({type:'journal',kind:'quest',unit:i,score:100}))visit.pending=false;
   if(visit.pending)visit.timer=setTimeout(()=>{
    visit.pending=false;
    if(visits.get(i)===visit)current?.refresh();
   },6000);
   refresh();
  }
  function choose(id){
   if(!active()||board.done)return;
   if(!board.valid.includes(id)){
    message(board.valid.length?'That tile breaks the rule. Try again or use Hint.':'Dead end. Undo a step.',
     board.valid.length?'조건에 맞지 않는 발판입니다. 다시 선택하거나 Hint를 확인하세요.':'막다른 길입니다. 한 단계 되돌리세요.','miss');
    return;
   }
   h.push(id);draw();if(board.done)save();
  }
  function draw(){
   board=trial(i,h);
   title.textContent=board.name;title.dataset.ko=board.ko;
   goal.textContent=board.goal;goal.dataset.ko=board.guide;
   progress.textContent=h.length+' / '+board.total;
   meter.max=board.total;meter.value=h.length;
   detail.textContent=board.detail||'No moves yet';
   detail.dataset.ko=board.detail?'현재 진행 상태 · '+board.detail:'아직 선택한 발판이 없습니다.';
   connections(links,board);
   for(const p of board.pads){
    if(!buttons[p.id]){
     const key=btn('','',()=>choose(p.id),'study-rune');
     const [x,y]=project(p,1.1);
     key.style.left=x+'%';key.style.top=y+'%';
     buttons.push(key);terrain.append(key);
    }
    const b=buttons[p.id],same=board.pads.some(r=>r.id!==p.id&&r.label===p.label);
    b.textContent=p.label;b.disabled=board.done;
    b.dataset.ko=(same?(p.z<0?'뒷줄 ':'앞줄 '):'')+p.label+(p.lit?' · 밝힌 발판':' · 선택하기');
    b.setAttribute('aria-label',p.label+(same?(p.z<0?' · back row':' · front row'):'')+(p.lit?' · lit':''));
    b.dataset.lit=p.lit?'yes':'no';b.dataset.hint='no';
    b.dataset.long=p.label.length>5?'yes':'no';
    b.dataset.last=p.id===h.at(-1)?'yes':'no';
   }
   if(!flat?.()&&globalThis.WebGL2RenderingContext){
    glade??=studyGlade().catch(()=>null);
    glade.then(garden=>{
     if(!garden||!active())return;
     const canvas=garden.paint(board,h.length);
     if(canvas&&canvas.parentNode!==terrain)terrain.prepend(canvas);
    });
   }
   retry.hidden=true;hint.hidden=undone.hidden=board.done;
   undone.disabled=reset.disabled=!h.length;
   if(board.done)refresh();
   else message('Select a tile to move. Each correct step lights the route.','발판을 선택하세요. 조건에 맞는 발판에 올라갈 때마다 경로에 불이 켜집니다.','guide');
  }
  draw();return {refresh};
 }
 return {study,visitFor,clear,confirm:()=>current?.refresh()};
}
