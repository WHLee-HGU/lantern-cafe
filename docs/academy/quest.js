import {fieldBoard,attempt,divert,dragSteps,miss,rewind,bridgeQuest,route} from './quest-actions.js';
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
  function spawn(){
   q.hand=q.scan=null;q.route=null;
   const p=bridgeQuest(i)?fieldBoard(q).pads[q.h.at(-1)??({10:5,11:1}[i]??0)]:{x:0,z:i===3?3.2:5.5};
   q.actor.x=p.x;q.actor.z=p.z;
  }
  q.spawn=spawn;spawn();
  function choose(id){
   if(!q.board.pads[id]||state.quest!==q||q.board.done)return;
   if(flat())return commit(id);
   q.target=q.board.pads[id];
   q.route=bridgeQuest(i)?route(q.board,q.actor,q.target):null;
  }
  q.connect=(from,to)=>{
   if(state.quest!==q||q.board.done)return;
   const steps=dragSteps(q,from,to);
   if(!steps.length){
    [feedback.textContent,feedback.dataset.ko]=miss(q,to);
    q.error={at:performance.now(),id:to};return;
   }
   for(const step of steps)commit(step);
  };
  function commit(id,side){
   if(state.quest!==q||q.board.done)return;
   q.target=q.route=null;
   const ok=side==null?attempt(q,id):divert(q,side);
   if(!ok){
    [feedback.textContent,feedback.dataset.ko]=miss(q,id);
    q.error={at:performance.now(),id};return;
   }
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
  const a=q.board=fieldBoard(q);nearest=null;
  const head=node('div','questTitle'),bar=node('div','questBar');
  const resume=fn=>()=>{if(state.quest===q){leave();fn()}};
  head.append(node('strong','',a.name,a.ko),node('small','',h.length+' / '+a.total));
  if(q.lab)head.append(btn('Lab','실습으로 돌아가기',resume(q.lab)));
  head.append(btn('Exit','캠퍼스로 돌아가기',leave));
  feedback=node('small','trail',a.detail||'Tap an object or walk up and press E.',a.detail?'현재 상태 · '+a.detail:'물건을 누르거나 가까이 걸어가 E를 누르세요.');
  feedback.setAttribute('role','status');
  const progress=node('progress');progress.value=h.length;progress.max=a.total;
  box.replaceChildren(head,progress,node('div','objective',a.done?'Quest complete!  '+a.detail:a.goal,a.done?'모든 단계를 완성했습니다.':a.guide),feedback);
  const switches=node('div','fieldSwitches');
  if(!a.done&&i===3)for(const n of [0,1]){
   const id=a.heads[n],side=n?'Right':'Left',value=a.pads[id]?.label;
   const b=btn(side+' · '+(value?'Feed '+value:'Empty'),(n?'오른쪽':'왼쪽')+' 벨트에서 자루 꺼내기',()=>q.commit(id),'solid');
   b.disabled=value==null;switches.append(b);
  }
  if(!a.done&&i===19){
   if(a.scan<4)switches.append(btn('← Send left','왼쪽으로 보내기',()=>q.commit(a.scan,true),'solid'),btn('Keep right →','오른쪽에 두기',()=>q.commit(a.scan,false),'solid'));
   else switches.append(btn('Place pivot','Pivot 배치하기',()=>q.commit(4),'solid'));
  }
  if(switches.children.length)box.append(switches);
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
  const restart=btn('Reset','처음부터 다시',()=>{if(gateReset(i,false))return;h.length=0;q.spawn();build();reset()});
  if(a.done){
   if(q.report)bar.append(btn('Report','보고서 작성',resume(q.report),'solid'));
   else bar.append(btn('Return','캠퍼스로 돌아가기',leave,'solid'));
   bar.append(btn('Journal','학습 수첩 보기',()=>{leave();review()}),restart);
   confirm();
  }else{
   const undo=btn('Undo','한 단계 뒤로',()=>{rewind(q);build()});undo.disabled=!h.length&&q.hand==null&&!q.scan;
   action=btn('Move closer','가까이 이동하세요',()=>{if(nearest)q.commit(nearest.id)},'solid');action.disabled=true;
   const hint=btn('Hint','다음 수 힌트',()=>{
    if(i===19&&a.scan<4){
     const left=+a.pads[a.scan].label<5;
     feedback.textContent=left?'Smaller than 5. Send left.':'Larger than 5. Keep right.';
     feedback.dataset.ko=left?'5보다 작아 왼쪽으로 갑니다.':'5보다 커서 오른쪽에 둡니다.';return;
    }
    const next=a.pads[a.valid[0]];
    feedback.textContent=next?'Try '+next.label+' · '+(next.z<0?'back':next.z>0?'front':'middle')+' row.':'Dead end. Undo one step.';
    feedback.dataset.ko=next?'다음 표식 '+next.label:'막다른 길입니다. 한 단계 되돌리세요.';
   });
   bar.append(undo,restart,hint);if(!flat()&&![3,19].includes(i))bar.append(action);
  }
  if(q.tabletop)bar.append(btn('Tabletop','진행 상태를 유지하고 발판을 눌러 풀기',resume(q.tabletop)));
  box.append(bar);near();
 }
 function near(){
  const q=state.quest;
  if(!q||flat()||q.board.done)return;
  const d=p=>Math.hypot(p.x-q.actor.x,p.z-q.actor.z);
  const pad=q.board.pads.filter(p=>d(p)<1.32).sort((a,b)=>d(a)-d(b))[0];
  if(nearest===pad)return;
  nearest=pad;action.disabled=!pad;
  action.textContent=pad?'E · '+pad.label:'Move closer';
 }
 document.addEventListener('keydown',event=>{
  if(!state.quest||panel.open||event.repeat||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.code==='Escape')leave();
  if(event.code==='KeyE'&&nearest&&!flat())state.quest.commit(nearest.id);
 });
 return {start,leave,near,confirm,fallback:build,study:embedded.study,restart:i=>{embedded.visitFor(i).h.length=0},clearStudy:embedded.clear};
}

// The seated version keeps one demand-rendered scene and a parallel HTML
// projection. Its compact controls record the same algorithm steps directly.
const project=(p,lift=0)=>[50+100*p.x/18.75,50+100*(.8*p.z-.6*lift)/12];
async function studyGlade(){
 const [T,{buildField}]=await Promise.all([
  import('../vendor/three.module.min.js'),import('./quest-stage.js')
 ]);
 const canvas=node('canvas','study-glade');canvas.setAttribute('aria-hidden','true');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setSize(1000,640,false);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-9.375,9.375,6,-6,.1,150);
 camera.position.set(0,16,12);camera.lookAt(0,0,0);
 let art,unit;
 canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true});
 return {
  paint(i,h,board){
   if(canvas.hidden)return null;
   try{
    if(i!==unit){
     art?.dispose();unit=i;
     art=buildField(scene,{unit,site:units[i].site,mobile:true,reduced:true,screen(){},label:()=>node('span')});
    }
    art.tick(0,{i,h,board},0);
    renderer.render(scene,camera);
    return canvas;
   }catch{
    // Keep the projected controls usable after losing graphics resources.
    canvas.hidden=true;return null;
   }
  },
  dispose(){art?.dispose();renderer.dispose();renderer.forceContextLoss()}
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
   // Keep individual edge choices and the horizontal merge rows on a
   // tabletop. Other boards share the walking layout including the cart.
   const layout=i===15||i===3?board:fieldBoard({i,h});
   if(layout!==board){
    if(i===9)for(const p of layout.pads.slice(0,4))p.x*=1.19;
    board.pads=layout.pads.slice(0,board.pads.length);
    board.path=layout.path;
    if(i===4){board.name=layout.name;board.ko=layout.ko}
   }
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
     const canvas=garden.paint(i,h,layout);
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
