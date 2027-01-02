import {node,btn,body,panel,tools,openPage,page,toast} from './ui.js';
import {sites,seats} from './land-map.js';
import {indoorSeats} from './inn-map.js';
import {reviewSites,atReviewSeat,currentUnit} from './review-rule.js';
import {units} from './lessons.js?v=13';

// Preserve the requested topic and activity. Only the seat acknowledgement opens the material.
export function reviewDesk({state,me,send,lessons}){
 let ticket,timer,waiting;
 const active=()=>page('review-desk')&&ticket;
 function clear(){
  clearTimeout(timer);waiting=null;ticket=null;
 }
 panel.addEventListener('close',()=>{if(!page('review-desk'))clear()});
 function choose(unit,resume){
  clear();
  const topic=units[unit];
  openPage('review-desk','Take a review seat','복습할 자리 선택');
  const back=btn('Lessons','강의 목록으로',()=>{clear();lessons()});
  tools.append(back);
  const caption=node('section','review-caption');
  caption.append(node('small','','EARLIER UNIT  ·  '+String(unit).padStart(2,'0'),'이전 단원'),
   node('h3','',topic.title,topic.ko),
   node('p','','Choose an open seat at a café or the library. Your material will open as soon as you sit down.',
    '카페나 도서관의 빈자리를 선택하세요. 착석이 확인되면 요청한 자료가 바로 열립니다.'));
  const places=node('div','review-places');
  const options=[],status=node('p','review-hint');
  status.setAttribute('role','status');
  ticket={unit,resume,options,status,back};
  for(const id of reviewSites){
   const site=sites.find(s=>s.id===id),card=node('section','review-place');
   card.dataset.place=id;
   const heading=node('h4','',site.name,site.ko);
   card.append(heading);
   for(const inside of [true,false]){
    const group=(inside?indoorSeats:seats).filter(s=>s.site===id);
    const area=inside?'Indoors':'Terrace',ko=inside?'실내':'테라스';
    const option={group,area,ko,site};
    option.button=btn('',ko+' 좌석에 앉기',()=>book(option));
    card.append(option.button);options.push(option);
   }
   places.append(card);
  }
  body.append(caption,places,status);
  refresh();
 }
 function refresh(){
  if(!active())return;
  const {unit,resume,options,status,back}=ticket;
  if(!state.open.includes(unit)){clear();lessons();return}
  if(atReviewSeat(me())||currentUnit(state.open,state.current)===unit){
   clear();resume();return;
  }
  const occupied=new Set([...state.people.values()].map(p=>p.seat));
  let free=0;
  for(const op of options){
   op.free=op.group.filter(s=>!occupied.has(s.id));
   const n=op.free.length;
   free+=n;
   const title=op.area+' · '+(n?n+' free':'Full');
   op.button.textContent=title;
   op.button.dataset.ko=op.site.ko+' '+op.ko+' · '+(n?'빈자리 '+n+'개 중 하나에 앉기':'만석');
   op.button.setAttribute('aria-label',op.site.name+' · '+title);
   op.button.disabled=!!waiting||!n;
  }
  back.disabled=!!waiting;
  status.textContent=waiting?'Taking your seat…':free?'The latest unit and live class are available anywhere.':'All review seats are full. This list updates when a seat opens.';
  status.dataset.ko=waiting?'착석을 확인하고 있습니다.':free?'최신 공개 단원과 실시간 강의는 어디서든 열 수 있습니다.':'모든 복습 좌석이 사용 중입니다. 빈자리가 생기면 자동으로 표시됩니다.';
 }
 function book(op){
  if(!active()||waiting||!op.free?.length)return;
  // Distribute a whole class across free seats instead of sending everyone to seat 01.
  waiting=op.free[Math.floor(Math.random()*op.free.length)].id;
  refresh();
  timer=setTimeout(()=>{
   if(!active())return;
   retry();toast('Please choose a seat again.','좌석을 다시 선택해 주세요.');
  },7000);
  if(!send({type:'sit',seat:waiting}))retry();
 }
 function retry(){
  if(!waiting)return;
  clearTimeout(timer);waiting=null;refresh();
 }
 return {choose,refresh,retry,clear,active};
}
