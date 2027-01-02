import {$,btn,node,toast} from './ui.js';
import {level} from './economy.js';

export const statuses={
 focus:['Focus','방해 금지','Mute incoming and outgoing chat','채팅 송수신을 멈추고 헤드셋을 착용합니다.'],
 question:['Question','질문 있어요','Post your question in Chat → Questions','질문이 있음을 표시하고 Chat → Questions에서 질문을 올리세요.'],
 chat:['Open to chat','일상 대화 가능','Welcome class and direct messages','공개 대화와 1:1 메시지를 환영합니다.']
};
const paths={
 focus:'M3 14v-2a9 9 0 0 1 18 0v2 M3 14q0-2 2-2h2v8H5q-2 0-2-2zm18 0q0-2-2-2h-2v8h2q2 0 2-2z',
 chat:'M11 18H9l-5 3 1-5a7 7 0 0 1-2-5c0-4.4 4-8 9-8s9 3.6 9 8-4 7-9 7Z M8 10.6v.5m4-.5v.5m4-.5v.5',
 question:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.7 2.5Q12 12.6 12 14m0 3v.25',
 wave:'M6 13 3.8 9q-1-2.4 1.1-2.4L8.7 11 5.9 5.2Q5.5 3.4 7.5 4l4 5.5L9.3 3.7Q9 2.2 10.8 2.6l4.4 6.9L14 5.8q.4-2 1.9-.8l3.5 7q2 6-3.6 9t-10-2L2 14q-.4-2 1.6-1.4L8 16 M20 3l2 3 M2 20l2 2',
 jump:'M3 21h6m6 0h6M4 12l8-9 8 9M12 4v14M5 16l7-8 7 8',
 dance:'M10 16V5l11-2v12M10 8l11-2M10 16a3.6 2.8-12 1 1-7 2 3.6 2.8-12 1 1 7-2Zm11-2a3.6 2.8-12 1 1-7 2 3.6 2.8-12 1 1 7-2ZM3 4v4m-2-2h4',
 hover:'M12 17C11 9 6 9 2 5c0 5 2 7 5 8l-3-.3q2 5 8 5.3 6-.3 8-5.3l-3 .3c3-1 5-3 5-8-4 4-9 4-10 12ZM12 2v5m-2.5-2.5h5',
 land:'M12 3v13m-6-6 6 6 6-6M3 18v3h18v-3',
 cancel:'M4 11a8 8 0 1 1 2 7M4 4v7h7'
};
export const gestures=[['wave','Wave','손 흔들기',1,1750],['jump','Jump','점프',3,720],['dance','Dance','춤추기',6,2900],['hover','Fly','캠퍼스 위로 날아오르기',20,5000]];
function glyph(key){
 const svg=node('i','symbol');
 // Only constant paths from the table above are used as markup.
 svg.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>';
 return svg;
}
export function statusBadge(mode,compact=false){
 const badge=node('b','badge');badge.dataset.mode=mode;
 badge.append(glyph(mode),node('em','',compact&&mode==='chat'?'Chat':statuses[mode][0]));
 return badge;
}

export function controls({me,send}){
 const toggle=$('statusToggle'),menu=$('statusOptions');
 const actionBar=$('actions'),choices=new Map(),buttons=new Map();
 let current,landing=false,wake;
 function open(v){
  menu.hidden=!v;toggle.setAttribute('aria-expanded',String(v));
 }
 open(false);
 toggle.onclick=()=>open(menu.hidden);
 for(const [mode,[en,ko,detail,explain]] of Object.entries(statuses)){
  const b=btn('',ko+' · '+explain,()=>{
   if(me()?.mode!==mode)send({type:'mode',mode});
   open(false);toggle.focus?.({preventScroll:true});
  });
  b.setAttribute('aria-label',en);
  b.append(statusBadge(mode),node('small','',detail));
  choices.set(mode,b);menu.append(b);
 }
 document.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!$('presence').contains(e.target))open(false);
 },true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){open(false);toggle.focus?.()}
 });
 document.addEventListener('focusin',e=>{
  if(!menu.hidden&&!$('presence').contains(e.target))open(false);
 });
 function trigger(id){
  const p=me();if(!p)return;
  if(id==='cancel')return send({type:'action',action:'cancel'});
  if(id==='hover'){
   if(p.seat)return toast('Stand up to fly.','일어난 뒤 날아오를 수 있어요.');
   return send({type:'action',action:'hover',active:!p.hovering});
  }
  return send({type:'action',action:id});
 }
 for(const [id,en,ko] of [...gestures,['cancel','Undo','모든 동작을 멈추고 내려오기']]){
  const b=btn('',ko,()=>trigger(id),'act');
  b.dataset.action=id;b.setAttribute('aria-label',en);
  const name=node('b','',en),hint=node('small');
  b.append(glyph(id),name,hint);
  buttons.set(id,{b,name,hint});actionBar.append(b);
 }
 function update(){
  const p=me();
  if(!p){open(false);clearTimeout(wake);current=null;return}
  if(p.mode!==current){
   current=p.mode;
   toggle.replaceChildren(node('small','','Status','상태 변경'),statusBadge(p.mode));
   toggle.dataset.ko='상태 변경 · '+statuses[p.mode][1];
   for(const [id,b] of choices)b.setAttribute('aria-pressed',String(id===current));
  }
  let stopAt=0;
  const now=performance.now();
  for(const [id,en,ko,tier,duration] of gestures){
   const {b,name,hint}=buttons.get(id);
   const up=id==='hover'&&p.hovering;
   const locked=level(p.xp)<tier&&!up;
   const ends=(p[id]??-Infinity)+duration;
   const active=!!up||ends>now;
   if(ends>now)stopAt=stopAt?Math.min(stopAt,ends):ends;
   if(id==='hover'&&landing!==!!up){
    landing=!!up;
    name.textContent=up?'Land':'Fly';
    b.setAttribute('aria-label',name.textContent);
    b.replaceChildren(glyph(up?'land':id),name,hint);
   }
   hint.hidden=!locked;
   if(locked)hint.textContent='Lv.'+tier;
   b.disabled=locked;
   b.title=locked?en+' · Level '+tier:up?'Land':en;
   b.dataset.ko=locked?ko+' · '+tier+'레벨부터':up?'지상으로 내려오기':ko;
   b.setAttribute('aria-pressed',String(active));
  }
  buttons.get('cancel').b.disabled=!stopAt&&!p.hovering;
  clearTimeout(wake);
  if(stopAt)wake=setTimeout(update,Math.max(16,stopAt-now+12));
 }
 function animate(p,id){
  if(!p)return;
  if(id==='cancel'){
   for(const [key] of gestures)delete p[key];
   p.hovering=false;
  }else if(gestures.some(([key])=>key===id))p[id]=performance.now();
  if(me()===p)update();
 }
 return {update,animate,trigger};
}
