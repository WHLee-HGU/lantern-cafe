import {units} from './lessons.js?v=11';
import {trial} from './trials.js';
import {$,btn,node,close,toast,panel} from './ui.js';

export function fieldTrips({state,me,send,travel,here,status,reset,flat,review}){
 const hud=$('hud'),box=$('quest');
 let action,nearest,feedback;
 function leave(){
  if(!state.quest)return;
  state.quest=null;box.replaceChildren();box.hidden=true;
  hud.classList.toggle('onQuest',false);reset();status();
 }
 function start(i){
  if(!me()||!units[i]||me().role==='student'&&!state.open.includes(i))return;
  if(me().seat||here()?.id!==units[i].site)travel(units[i].site);
  if(me().seat||here()?.id!==units[i].site)return;
  close();
  const q=state.quest={i,h:[],actor:{...me(),x:0,z:6.1,seat:null},target:null,choose,commit};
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
  build();reset();status();
 }
 function save(q){
  q.pending=send({type:'journal',kind:'quest',unit:q.i,score:100});
  confirm();
  if(q.pending)setTimeout(()=>{
   if(q===state.quest&&q.board.done&&!state.personal?.journal[q.i]?.quest){q.pending=false;confirm()}
  },6000);
 }
 function confirm(){
  const q=state.quest;
  if(!q?.board.done||!feedback)return;
  feedback.textContent=me().role!=='student'?'Preview complete':state.personal.journal[q.i]?.quest?'Field stamp saved ✓':q.pending?'Saving stamp…':'Stamp not saved yet.';
  feedback.dataset.ko=me().role!=='student'?'시연 완료':state.personal.journal[q.i]?.quest?'학습 기록에 저장됨':q.pending?'기록 저장 중':'학습 기록을 다시 저장해 주세요.';
  if(me().role==='student'&&!state.personal.journal[q.i]?.quest&&!q.pending)feedback.append(btn('Retry save','다시 저장',()=>save(q)));
 }
 function build(){
  const q=state.quest;if(!q)return;
  const {i,h}=q;
  q.target=null;q.error=null;
  const a=q.board=trial(i,h);nearest=null;
  const head=node('div','questTitle'),bar=node('div','questBar');
  head.append(node('strong','',a.name,a.ko),node('small','',h.length+' / '+a.total),
   btn('Exit','캠퍼스로 돌아가기',leave));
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
  const restart=btn('Reset','처음부터 다시',()=>{h.length=0;q.actor.x=0;q.actor.z=6.1;build();reset()});
  if(a.done){
   bar.append(btn('Return','캠퍼스로 돌아가기',leave,'solid'),btn('Journal','학습 수첩 보기',()=>{leave();review()}),restart);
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
 return {start,leave,near,confirm,fallback:build};
}
