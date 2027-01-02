import {node,btn,body,tools,openPage} from './ui.js';
import {ports,costs,links,suggested,damaged,testLink,inspect,cut,checkTree,checkCut,evidence} from './mail-network.js';

const positions={A:[50,244],B:[210,136],C:[430,136],D:[210,352],E:[430,352],F:[590,244]};
const roles=[['Skeptic','검토자'],['Builder','설계자'],['Verifier','검증자']];

// All SVG markup is local artwork and fixed graph data.
function night(){
 let stars='';
 for(let i=1;i<=129;i++){
  const x=i*449%641,y=i*i*137%416;
  stars+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%6===1?1.55:.8)+'" fill="#f6ebc8" opacity="'+(.2+.09*(i%8))+'"/>';
 }
 return `<defs>
 <linearGradient id="wm-dark" x2="0" y2="1"><stop stop-color="#202649"/><stop offset=".6" stop-color="#34537a"/><stop offset="1" stop-color="#9c85a1"/></linearGradient>
 <linearGradient id="wm-shine" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#66ede8" stop-opacity="0"/><stop offset=".48" stop-color="#8af8e4" stop-opacity=".34"/><stop offset=".7" stop-color="#b9a7ff" stop-opacity=".22"/><stop offset="1" stop-color="#dd9acf" stop-opacity="0"/></linearGradient>
 <g id="wm-tower"><path d="M-10 0v-26h20V0Z" fill="#22324d"/><path d="M-13-26 0-46 13-26Z" fill="#273955"/><path d="M-3-23H3V-14H-3Z" fill="#fdd99b"/></g>
 <g id="wm-glint" fill="#ffedbc"><path d="M0-8 1.8-2 7 0 1.8 2 0 8 -1.8 2 -7 0 -1.8-2Z"/></g>
 </defs>
 <path fill="url(#wm-dark)" d="M0 0H640V443H0Z"/>
 <path fill="url(#wm-shine)" d="M0 179Q46 32 171 33T479 0H640V84Q571 37 469 46T199 80 0 245Z"/>
 ${stars}
 <g fill="#fff0c2"><path d="M84 28a26 26 0 1 0 24 38 26 26 0 0 1-24-38"/><use href="#wm-glint" x="103" y="37"/><use href="#wm-glint" x="475" y="47"/><use href="#wm-glint" x="398" y="94"/></g>
 <g transform="translate(320 55)">
  <path fill="#a8c7ef" stroke="#d4e6ff" stroke-width="2" d="M-60-2Q-70-23-90-24Q-90-10-70 1Q-85 1-87 18Q-64 14-60 6Q-11 41 43 25Q86 18 82-2Q72-33 19-24Q-6-19-20-9L-39-16L-33-6Q-47 0-60-2Z"/>
  <path fill="#415f98" d="M-60-2Q-70-23-90-24Q-86-9-70 1Q-85 1-87 18Q-64 14-60 6Q-8 35 82 0Q72-33 19-24Q-6-19-20-9L-39-16L-33-6Q-47 0-60-2Z"/>
  <path fill="#cad8f4" d="M24 8Q10 35-18 32L6 11Z"/>
  <path fill="none" stroke="#ffe0a4" stroke-width="1" d="M-42 2-18 7-3-4 12 1 26-12 35-7" stroke-dasharray="2 2"/>
  <g fill="#ffe2a9"><circle cx="-42" cy="2" r="2"/><circle cx="-18" cy="7" r="2"/><circle cx="-3" cy="-4" r="2.5"/><circle cx="12" cy="1" r="2"/><circle cx="26" cy="-12" r="2.5"/><circle cx="35" cy="-7" r="2"/><circle cx="50" cy="1" r="3.5"/></g><circle cx="50" cy="1" r="2.6" fill="#172344"/>
 </g>
 <g transform="translate(517 77) rotate(-11)" stroke="#efbd81" stroke-width="2" fill="#ffefc3"><rect x="-17" y="-10" width="34" height="22" rx="3"/><path fill="none" d="M-17-9 0 2 17-9"/></g>
 <path fill="none" stroke="#efe2c7" stroke-linecap="round" d="M541 60Q570 46 584 30M548 70Q576 57 602 30" opacity=".45"/>
 <path d="M0 345Q68 358 137 405L317 375 423 400 516 378 622 315 640 347V443H0Z" fill="#485783"/>
 <path d="M0 390Q70 354 175 402T385 402 520 390 640 361V443H0Z" fill="#33446a"/>
 <g transform="translate(60 395)"><use href="#wm-tower" x="-22"/><use href="#wm-tower" transform="scale(1.25)"/><use href="#wm-tower" x="24" y="9"/></g>
 <g transform="translate(543 409)"><use href="#wm-tower" x="-22"/><use href="#wm-tower" transform="scale(1.36)"/><use href="#wm-tower" x="24" y="9"/></g>
 <path d="M0 381Q79 380 166 410T350 424 496 399 640 384V443H0Z" fill="#22324d"/>
 <g fill="#efc67d">${Array.from({length:62},(_,i)=>'<circle cx="'+(i*151%640)+'" cy="'+(431+i*i%11-40*Math.pow(Math.abs(i*151%640-320)/320,2))+'" r="1.45"/>').join('')}</g>`;
}

function chart(toggle){
 const map=node('div','wm-map'),buttons={};
 const routes=links.map(id=>{
  const [x,y]=positions[id[0]],[a,b]=positions[id[1]];
  return '<g class="wm-link" data-link="'+id+'"><path d="M'+x+' '+y+'L'+a+' '+b+'"/><path class="wm-hit" d="M'+x+' '+y+'L'+a+' '+b+'"/></g>';
 }).join('');
 const beacons=[...ports].map(id=>'<g class="wm-beacon" data-port="'+id+'" transform="translate('+positions[id]+')"><circle r="37" opacity=".15"/><circle r="28"/><text y="11">'+id+'</text></g>').join('');
 map.innerHTML='<svg viewBox="0 0 640 443" aria-hidden="true">'+night()+routes+beacons+'</svg>';
 const lines={},towers={};
 for(const id of ports)towers[id]=map.querySelector('[data-port="'+id+'"]');
 for(const id of links){
  const [x,y]=positions[id[0]],[a,b]=positions[id[1]];
  const button=btn(String(costs[id]),id+' 연결 비용 '+costs[id]+' · 눌러서 선택 또는 해제',()=>toggle(id),'wm-cost');
  button.style.left=(x+a)*50/640+'%';button.style.top=(y+b)*50/443+'%';
  button.setAttribute('aria-label',id+' · cost '+costs[id]);
  buttons[id]=button;map.append(button);
  lines[id]=map.querySelector('[data-link="'+id+'"]');
  lines[id].onclick=()=>button.click();
 }
 function paint(selected,lit,off,split,readOnly){
  for(const id of links){
   const button=buttons[id],broken=off===id,picked=selected.has(id);
   lines[id].classList.toggle('wm-lit',picked);lines[id].classList.toggle('wm-storm',broken);
   button.disabled=broken||readOnly;
   button.classList.toggle('wm-failed',broken);
   button.textContent=broken?'×':costs[id];
   button.setAttribute('aria-pressed',String(picked));
   if(broken){
    button.dataset.ko='폭풍으로 D–E 연결이 끊겼습니다.';
    button.setAttribute('aria-label','DE closed by storm');
   }
  }
  for(const id of ports)towers[id].dataset.side=lit.includes(id)?'a':split?'b':'dark';
 }
 return {map,paint};
}

export function teamMission(back){
 openPage('team-mission','Whale mail','하늘고래 우편');
 tools.append(btn('Back','활동 목록으로 · 이번 풀이가 초기화됩니다.',back));
 const shell=node('div','wm-shell'),stage=node('section','wm-stage'),desk=node('section','wm-desk');
 const intro=node('div','wm-intro');
 intro.append(node('span','caps','Shared screen  ·  3 roles  ·  Ungraded','한 화면에서 역할을 바꿔 가며 협력하는 연습 활동입니다. 성적에 반영되지 않습니다.'),
  node('h3','','Guide the sky whale home','하늘고래의 귀갓길을 밝혀 주세요.'),
  node('p','','Connect six beacons for the night mail run. Pay each two-way link once. Spend as little light as possible.','밤 우편을 위해 여섯 봉화를 모두 연결해 보세요. 양방향 연결마다 한 번씩만 비용을 냅니다. 전체 비용이 가장 작아야 해요.'));
 const graph=chart(toggle),stats=node('div','wm-stats'),legend=node('div','wm-key');
 const steps=node('div','wm-steps'),work=node('div','wm-work'),feedback=node('p','wm-feedback');
 feedback.setAttribute('role','status');stats.setAttribute('aria-live','polite');
 stage.append(graph.map,stats,legend);
 desk.append(steps,work);shell.append(intro,stage,desk);body.append(shell);
 let turn=0,picks=new Set(suggested),original,repair,passed=false;
 function toggle(id){
  if(passed||turn>=3||(turn>0&&id===damaged))return;
  if(picks.has(id))picks.delete(id);else picks.add(id);
  feedback.textContent='';paint();
 }
 function paint(){
  const current=turn===3?repair:picks,split=turn===2;
  const {lit,count,cost}=inspect(current);
  const groups=split?cut(repair,testLink,damaged):null;
  graph.paint(current,split?groups.side:lit,turn>0?damaged:null,split,passed||turn===3);
  stats.replaceChildren();
  const values=split?[[groups.side,'Gold','금색'],[groups.other,'Mint','민트색'],[count,'Marked','표시한 연결']]:
   [[lit.length+' / 6','Lit from A','A에서 연결된 봉화'],[count,'Links','연결 수'],[cost,'Light spent','총비용']];
  for(const [n,label,ko] of values){
   const bit=node('span','',label,ko);bit.prepend(node('b','',n));stats.append(bit);
  }
 }
 function reset(){
  picks=new Set(turn===0?suggested:turn===1?original:[]);
  if(turn===1)picks.delete(damaged);
  feedback.textContent='';paint();
 }
 function message(en,ko){
  feedback.textContent=en;feedback.dataset.ko=ko;
  feedback.classList.toggle('wm-yes',passed);
  feedback.scrollIntoView({block:'nearest'});
 }
 function brief(title,ko,en,kr){
  work.append(node('h3','',title,ko),node('p','',en,kr));
 }
 function render(){
  work.replaceChildren();steps.replaceChildren();feedback.textContent='';
  roles.forEach(([role,ko],i)=>{
   const step=node('span','',role,ko);
   step.prepend(node('b','',turn>i?'✓':i+1));steps.append(step);
   if(turn===i)step.setAttribute('aria-current','step');
  });
  legend.replaceChildren(node('span','',turn===2?'Marked':turn===3?'Repaired':'Selected',turn===2?'표시함':turn===3?'복구한 경로':'선택됨'),
   node('span','',turn===2?'Unmarked':'Available',turn===2?'표시하지 않음':'선택 가능'));
  if(turn>0)legend.append(node('span','','Storm','폭풍으로 끊김'));
  paint();
  if(turn===0){
   brief('Challenge the claim','주장의 반례 찾기','Share one device. Start with the skeptic, then pass it to the builder and verifier.','세 명이 기기 한 대로 진행합니다. 검토자가 먼저 맡아 주세요.');
   const quote=node('div','wm-quote');
   quote.append(node('strong','','Sample AI answer','검토용 AI 답변 예시'),
    node('p','','“These are shortest paths from A, so this tree must use the least light.”','“A로부터 shortest path를 이은 트리이므로 전체 비용도 최소입니다.”'));
   work.append(quote,node('p','','Tap costs to switch links. Disprove the claim with a cheaper spanning tree.','지도에서 숫자를 눌러 연결을 바꾸고 더 저렴한 spanning tree를 찾아 반례를 만드세요.'));
  }else if(turn===1){
   brief('Repair the storm damage','폭풍 피해 복구','The builder takes over. A storm has cut D–E. Restore all six beacons at minimum cost.','설계자의 차례입니다. 폭풍이 D–E를 끊었어요. 전체 비용을 최소화하며 여섯 봉화를 다시 연결하세요.');
   work.append(node('p','wm-quote','Which remaining links cross the gap? Compare their costs before tapping.','나뉜 두 그룹을 잇는 연결은 무엇일까요? 선택하기 전에 비용을 비교하세요.'));
  }else if(turn===2){
   brief('Check the cut','Cut으로 검증하기','Verifier, imagine removing B–C from the repaired tree. Gold and mint show the two sides.','검증자가 복구한 트리에서 B–C를 잠시 빼면 금색과 민트색 두 그룹이 됩니다.');
   work.append(node('p','wm-quote','Mark every working link between the two sides, including B–C. Skip the storm damage.','B–C를 포함해 양쪽 그룹을 잇는 모든 연결을 표시하세요. 폭풍으로 끊긴 연결은 제외하세요.'),
    node('p','','The map starts unmarked. Can anything replace B–C for less?','표시를 모두 비웠습니다. B–C보다 더 싼 대안이 있을까요?'));
  }else{finish();return}
  const controls=node('div','wm-actions');
  const check=btn(turn===2?'Verify cut':'Check tree',turn===2?'Cut 검증':'트리 확인',judge,'solid');
  const undo=btn('Reset turn','이번 차례의 선택 초기화',reset);
  controls.append(check,undo);
  work.append(controls,feedback);
  function judge(){
   if(passed){
    turn++;passed=false;reset();render();body.scrollTop=0;
    return;
   }
   if(turn<2){
    const result=checkTree(picks,turn===1?damaged:null);
    if(result.reason==='dark')return message('Only '+result.lit.split('').join(', ')+' can receive mail from A. Reconnect the rest.','A에서 '+result.lit+'에만 도착할 수 있어요. 나머지도 이어 보세요.');
    if(result.reason==='cycle')return message('All lit, but there is a cycle. Six beacons need just five links.','모두 켜졌지만 cycle이 있습니다. 봉화 여섯 곳은 연결 다섯 개면 충분해요.');
    if(!result.ok)return message('A cheaper tree exists. Remove '+result.over.id+' and compare the links that reconnect the two sides.',result.over.id+'를 빼고 양쪽을 다시 잇는 연결들의 비용을 비교해 보세요.');
    passed=true;
    if(turn===0){
     original=new Set(picks);
     message('16 → 14 light. You cut total cost, even though the trip from A to B got longer.','총비용은 16에서 14로 줄었지만 A에서 B까지는 더 멀어졌어요. 두 최적화 목표가 달라요.');
    }else{
     repair=new Set(picks);
     message('All six beacons shine again for 15 light. Now prove that the repair is optimal.','총비용 15로 봉화를 복구했습니다. 이제 최적임을 검증하세요.');
    }
   }else{
    const result=checkCut(repair,picks);
    if(result==='within')return message('One mark stays on the same side. Keep only gold-to-mint links.','같은 색을 잇는 표시가 있어요. 두 색을 잇는 연결만 고르세요.');
    if(result==='missing')return message('Check both ends of every live link. At least one crossing is missing.','양쪽 그룹을 잇는 연결을 더 찾아보세요.');
    passed=true;
    message('B–C costs 5. The only other crossing, B–E, costs 6. B–C is the cheapest on this cut.','B–C는 5, 유일한 대안 B–E는 6이므로 이 cut에서는 B–C가 최저입니다.');
   }
   paint();undo.hidden=true;
   check.textContent=['Pass to builder →','Pass to verifier →','See proof →'][turn];
   check.dataset.ko=['설계자에게 넘기기','검증자에게 넘기기','전체 증명 보기'][turn];
  }
 }
 function finish(){
  brief('Mail delivered','우편 배달 완료','Remove each link in turn. It is the cheapest across its cut. That proves the tree has minimum total cost.','각 행에서 선택된 연결을 하나씩 빼 보세요. 모든 연결이 자기 cut 위에서 최저 비용이므로 트리 전체가 최소입니다.');
  const table=node('table','wm-proof'),head=table.createTHead().insertRow();
  for(const [en,ko] of [['Link','제거한 연결'],['Sides','두 그룹'],['Crossings by cost','비용순 연결']])head.append(node('th','',en,ko));
  const rows=table.createTBody();
  for(const row of checkTree(repair,damaged).proof){
   const tr=rows.insertRow();
   tr.append(node('th','',row.id),node('td','',row.side+' / '+row.other),node('td','',row.crossing.map(id=>id+' '+costs[id]).join(' · ')));
  }
  const label=node('label','','How would you revise the AI claim? Which test should it run first?','AI의 주장을 어떻게 수정하겠어요? 어떤 검증부터 시킬까요?');
  const answer=node('textarea');answer.rows=2;answer.maxLength=1500;answer.placeholder='Our team would…';label.append(answer);
  const save=btn('Save evidence','그래프, 반례, 복구 비용, 증명과 회고를 Markdown 파일로 저장합니다.',()=>{
   const url=URL.createObjectURL(new Blob([evidence(original,repair,answer.value)],{type:'text/markdown;charset=utf-8'}));
   const a=node('a');a.href=url;a.download='whale-mail.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  },'solid');
  const actions=node('div','wm-actions');
  actions.append(save,btn('Replay','처음부터 다시 하기',()=>teamMission(back)));
  work.append(table,label,actions,node('small','','Save before leaving. No answers are sent or stored here.','나가기 전 기기에 저장하세요. 여기에 답이 저장되거나 전송되지 않습니다.'));
 }
 render();
}
