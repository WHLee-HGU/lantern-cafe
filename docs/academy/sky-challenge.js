import {node,btn,tools,body,openPage,toast} from './ui.js';
import {ports,fuel,round,brief,evaluate,parseEntry,compare,example} from './whale-route.js';

const at=id=>[ports[id][0]*20,480-ports[id][1]*20];
const path=route=>['O',...route,'O'].map(id=>at(id).join(',')).join(' ');
const trip=s=>['O',...s,'O'].join(' → ');
const digits=n=>String(n).padStart(2,'0');

function art(){
 // Only fixed artwork and generated star coordinates are used for this SVG.
 let lights='';
 for(let i=0;i<166;i++){
  const x=(i*73+i*i*13)%647,y=(i*149+i*i*17)%477;
  lights+='<circle cx="'+x+'" cy="'+y+'" r="'+(.65+i%4*.41)+'" fill="#ffeaca" opacity="'+(.25+i%8*.088)+'"/>';
  if(i%14===1)lights+='<path transform="translate('+x+' '+y+')" d="M0-7 1-1 5 0 1 1 0 7 -1 1 -5 0 -1-1Z" fill="#fff6cd"/>';
 }
 return `<svg viewBox="0 0 640 480" aria-hidden="true" class="sr-cosmos">
  <defs>
   <linearGradient id="sr-sky" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#132342"/><stop offset=".52" stop-color="#3c497b"/><stop offset="1" stop-color="#b08baa"/></linearGradient>
   <linearGradient id="sr-gale" x1="0" x2=".1" y1=".1" y2="1"><stop stop-color="#48e9c4" stop-opacity="0"/><stop offset=".65" stop-color="#78f6d6" stop-opacity=".12"/><stop offset="1" stop-color="#8cfbdf" stop-opacity=".7"/></linearGradient>
   <linearGradient id="sr-whale" x2=".25" y2="1"><stop stop-color="#92e0de"/><stop offset=".6" stop-color="#6289c6"/><stop offset="1" stop-color="#4d5189"/></linearGradient>
  </defs>
  <rect width="640" height="480" fill="url(#sr-sky)"/>
  <path fill="url(#sr-gale)" d="M-90 332 Q145 282 240 127 T670 42 V-90 H-90Z"/>
  <path fill="url(#sr-gale)" opacity=".54" d="M-15 287 Q151 292 243 116 T732 47 V-60 H-15Z"/>
  <path fill="url(#sr-gale)" opacity=".46" d="M30 373 C266 344 251 106 480 165 Q600 194 735 100 L640 -70 H-16Z"/>
  ${lights}
  <g fill="none" stroke="#eee8fa" opacity=".19" stroke-dasharray="2 7">
   <ellipse cx="320" cy="240" rx="278" ry="167" transform="rotate(-14 320 240)"/>
   <ellipse cx="320" cy="240" rx="310" ry="112" transform="rotate(21 320 240)"/>
  </g>
  <path fill="#606292" d="M0 416 78 422 122 454 243 431 298 467 409 426 525 448 640 387V480H0Z"/>
  <path fill="#343858" d="M0 427 122 461 199 449 300 472 419 450 510 456 561 430 604 439 640 409 V480H0Z"/>
  <path fill="#242e50" d="M0 461H26V418L40 392 54 418V442H72V416L82 402 92 416V447H99V454L127 465 270 481H0M442 482 501 459H529V444H547V420L558 394 569 420V435H598V390L611 366 624 390V437H640V482Z"/>
  <path stroke="#ffd5a2" stroke-width="5" d="M39 420v7m0 9v7m42-17v7m29 25v5m445-39v7m56-35v7m0 9v7"/>
  <polyline class="sr-shadow" points=""/><polyline class="sr-line" points=""/>
  <line class="sr-home" x1="320" y1="400" x2="320" y2="400"/>
  <g class="sr-swimmer" transform="translate(168 411)">
   <g stroke-linejoin="round" stroke-linecap="round">
    <path d="M-41 8Q-26-9-11-19L-17-27Q-4-26 1-21C36-31 63-14 49 8Q32 28 0 19L-38 14-55 21-55 10Q-68 4-66-8Q-51-6-46 4Q-45-11-28-13Q-25-5-41 8Z" fill="url(#sr-whale)" stroke="#f2dec5" stroke-width="1.6"/>
    <path d="M-34 13Q-6 10 12 9T51 3Q39 25 5 19Z" fill="#fff2cd"/>
    <path d="M7 4Q8 21-12 31Q-28 29-19 13Z" fill="#6da4c8" stroke="#e6ddc9" stroke-width="1.5"/>
    <circle cx="30" cy="-3" r="3" fill="#17243a"/><circle cx="30.5" cy="-4" r="1" fill="white"/>
    <path fill="none" stroke="#ffda77" d="M-20 0 -10 -9 2 -6 13 -16"/>
    <path stroke="#fff8c6" stroke-width="4" d="M-20 0h.1M-10-9h.1M2-6h.1M13-16h.1"/>
    <path fill="#ffeaad" d="M12-39 15-31 22-28 15-26 12-17 9-26 2-28 9-31Z"/>
    <circle cx="-74" cy="8" r="3" fill="#ffdfa2"/><circle cx="-84" cy="2" r="1.8" fill="#fcf9da"/>
   </g>
  </g>
 </svg>`;
}

function routeMap(choose){
 const map=node('div','sr-chart');
 map.innerHTML=art();
 const pins=[];
 for(const [id,[x,y,n]] of Object.entries(ports)){
  const [px,py]=at(id);
  const pin=id==='O'?node('div','sr-pin sr-base'):btn('',id+' 항구 · 별 '+n+'개 · 경로에 추가하거나 제외',()=>choose(id),'sr-pin');
  pin.style.left=px/6.4+'%';pin.style.top=py/4.8+'%';
  pin.setAttribute('aria-label',id==='O'?'Home port O':id+', '+n+' stars, position '+x+', '+y);
  pin.append(node('b','',id),node('span','',id==='O'?'Home':'★'+n,id==='O'?'출발 및 도착 항구':''));
  map.append(pin);
  if(id!=='O')pins.push([id,pin]);
 }
 const line=map.querySelector('.sr-line'),shadow=map.querySelector('.sr-shadow'),returnLine=map.querySelector('.sr-home');
 const whale=map.querySelector('.sr-swimmer');
 let frame;
 function stop(){
  if(frame)cancelAnimationFrame(frame);
  whale.setAttribute('transform','translate(168 411)');
 }
 function draw(route){
  stop();
  for(const [id,pin] of pins){
   pin.setAttribute('aria-pressed',String(route.includes(id)));
   pin.classList.toggle('sr-last',route.at(-1)===id);
  }
  const points=path(route);
  shadow.setAttribute('points',points);
  line.setAttribute('points',points.slice(0,points.lastIndexOf(' ')));
  const [x,y]=at(route.at(-1)||'O');
  returnLine.setAttribute('x1',x);returnLine.setAttribute('y1',y);
 }
 function sail(){
  stop();
  const length=shadow.getTotalLength(),start=performance.now();
  if(!length)return;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function swim(now){
   if(!map.isConnected)return;
   const d=(now-start)*.27;
   if(d>=length||still){stop();return}
   const p=shadow.getPointAtLength(d),next=shadow.getPointAtLength(d+1);
   whale.setAttribute('transform','translate('+p.x+' '+(p.y-17)+') scale('+(next.x>=p.x ? .72 : -.72)+' .72)');
   frame=requestAnimationFrame(swim);
  }
  frame=requestAnimationFrame(swim);
 }
 return {map,draw,sail};
}

function panelSection(en,ko){
 const d=node('details','sr-section');
 d.append(node('summary','',en,ko));
 return d;
}
function update(el,en,ko){
 el.textContent=en;el.dataset.ko=ko;
}
function meter(en,ko){
 const group=node('div','sr-meter'),title=node('span','',en,ko),readout=node('strong');
 const track=node('div','sr-track'),fill=node('i');
 track.append(fill);group.append(title,readout,track);
 return {group,set:n=>{
  readout.textContent=n+' / '+fuel;fill.style.width=Math.min(100,n/fuel*100)+'%';
  group.classList.toggle('over',n>fuel);
 }};
}
function traceOf(result){
 return result.legs.map(l=>l.from+' → '+l.to+'   '+String(l.cost).padStart(2)+'  /  '+String(l.gust).padStart(2)).join('\n');
}

export function skyChallenge(back){
 openPage('sky-challenge','Star Run','별빛 항로');
 tools.append(btn('Back','활동 목록으로',back));
 let best=null,other=null,current;
 const checks=new Map();
 const lead=node('div','sr-intro'),mission=node('div'),flag=node('b','sr-round',round,'모두 같은 라운드로 경쟁합니다.');
 mission.append(node('strong','','Collect the most stars and make it home.','별을 최대한 많이 모으고 출발점으로 돌아오세요.'),
  node('span','','Use at most 64 fuel in both forecasts. Ties go to lower headwind fuel.','두 날씨에서 모두 연료를 64 이하로 사용하세요. 동점이면 맞바람 연료를 적게 쓴 사람이 앞섭니다.'));
 lead.append(flag,mission);
 const columns=node('div','sr-layout'),left=node('div','sr-left'),right=node('div','sr-controls');
 const chart=routeMap(id=>draw(current.route.includes(id)?current.route.replace(id,''):current.route+id));
 const hint=node('div','sr-hint');
 const play=btn('Sail','지금 경로를 따라 유영합니다.',chart.sail);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)play.hidden=true;
 hint.append(node('span','','Tap ports in order. Tap again to remove. The dotted leg returns to O.','항구를 순서대로 누르고 다시 누르면 제외해요. 점선은 자동으로 출발점에 돌아오는 길입니다.'),play);
 const ribbon=node('div','sr-ribbon'),count=node('strong'),status=node('span');
 ribbon.append(count,status);ribbon.setAttribute('role','status');
 const itinerary=node('div','sr-itinerary');
 const edits=node('div','sr-row'),undo=btn('Undo','마지막 항구 취소',()=>draw(current.route.slice(0,-1))),
  reverse=btn('Reverse','같은 항구를 역순으로 방문해 비교',()=>draw([...current.route].reverse().join(''))),
  clear=btn('Clear','경로만 지우기',()=>draw(''));
 edits.append(undo,reverse,clear);
 const calm=meter('Calm','맑은 날 연료'),wind=meter('Headwind','맞바람 연료');
 const insight=node('div','sr-foot');
 const trace=panelSection('Flight costs','구간별 연료 계산'),table=node('pre');
 trace.append(node('p','','Round each distance up. In headwinds add 2 for each leg going left, even on the way home.','각 구간의 직선거리를 올림합니다. 맞바람일 때는 복귀 구간을 포함해 왼쪽으로 갈 때마다 2를 추가합니다.'),table);
 const attempt=btn('Test a claim','예시 주장과 시험 경로를 불러옵니다.',()=>{
  draw(example);trace.open=true;
  trace.scrollIntoView({block:'nearest'});
 },'sr-test');
 const challenge=node('div','sr-claim');
 challenge.append(node('strong','','AI audit','AI 주장 검증'),
  node('span','','“Reversing a round trip always uses the same fuel.” Test D–C–B–A in both directions.','“왕복 경로를 뒤집어도 연료는 늘 같다.” D–C–B–A와 역순 주행을 비교하세요.'),attempt);
 left.append(chart.map,hint,challenge);
 const personal=node('div','sr-best'),bestLabel=node('div'),recall=btn('Load','이 화면에서 얻은 최고 기록 불러오기',()=>draw(best.route));
 const copy=btn('Copy best','내 최고 기록 코드 복사',()=>copyText(best.code,'Best route copied','최고 기록 코드를 복사했습니다.'));
 personal.append(bestLabel,recall,copy);
 right.append(ribbon,itinerary,edits,calm.group,wind.group,insight,personal,trace);
 columns.append(left,right);
 const compareBox=node('section','sr-compare');
 const pair=node('div','sr-row');
 const input=node('input');input.maxLength=40;input.placeholder='TIDE1-AB';input.setAttribute('aria-label','Rival route code');
 const review=node('div','sr-result');review.setAttribute('role','status');
 const load=btn('Try route','검증한 경로로 시작',()=>{draw(other.route);chart.map.scrollIntoView({block:'nearest'})});
 function check(){
  other=parseEntry(input.value);
  if(!other)toast('Use TIDE1- followed by unique ports A–I.','TIDE1- 다음에 서로 다른 A부터 I까지의 항구를 적어 주세요.');
  showComparison();
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();check()}};
 input.oninput=()=>{other=null;showComparison()};
 pair.append(input,btn('Verify','경로 코드를 독립적으로 채점하고 내 최고 기록과 비교',check,'solid'));
 const caption=node('div');
 caption.append(node('strong','','Compare a route','다른 경로와 비교'),node('span','','Swap codes with a classmate. Scores are recalculated here.','친구와 코드를 교환하면 이 화면에서 점수를 재계산합니다.'));
 compareBox.append(caption,pair,review);
 const lab=panelSection('AI brief & flight log','외부 AI 실험 자료와 검증 일지');
 tools.append(btn('AI brief','외부 AI로 가져갈 과제와 검증 일지',()=>{
  lab.open=true;lab.scrollIntoView({block:'start'});lab.querySelector('summary').focus({preventScroll:true});
 }));
 const note=node('textarea');note.rows=3;note.maxLength=1200;
 note.placeholder='Which leg broke the prediction? How did you revise the strategy? What evidence supports the change?';
 note.setAttribute('aria-label','Evidence and revision');
 const actions=node('div','sr-row');
 const write=btn('Copy flight log','내 최고 기록과 현재 경로, 검증 일지 복사',()=>{
  const report=['Star Run · '+round,
   ...[...checks.values()].map(t=>'Audit   '+trip(t.route)+' · calm '+t.calm+' · headwind '+t.wind),
   'Best valid route   '+(best?.code||'—'),
   best?best.stars+' stars · calm '+best.calm+' · headwind '+best.wind:'',
   'Trial   '+(current.route?trip(current.route):'—'),
   current.valid?'Valid trial':'No qualifying trial','Leg   calm / headwind',traceOf(current),
   other?'Compared   '+trip(other.route)+' · '+other.stars+' stars · calm '+other.calm+' · headwind '+other.wind:'',
   'Claim, evidence and revision',note.value.trim()];
  copyText(report.join('\n'),'Flight log copied','비행 일지를 복사했습니다.');
 });
 actions.append(btn('Copy brief','외부 AI로 가져갈 문제와 좌표 복사',()=>copyText(brief,'Brief copied','실험 자료를 복사했습니다.')),write);
 const prompt=node('p','','Test your strategy. Ask an external AI for a rival route, paste its code into Verify, then explain one change you made and the result.','직접 세운 전략과 외부 AI의 제안을 비교하세요. 어떤 구간이 예상과 달랐고, 무엇을 바꿨으며 어떤 결과가 나왔는지 기록하세요.');
 const raw=node('pre','sr-brief',brief,'항구 좌표는 x, y, 별 개수 순입니다. 출발점 O로 돌아오는 비용도 더합니다. AI에게 경로를 뒤집었을 때의 예상값과 더 좋은 후보를 받은 뒤 직접 검증하세요.');
 lab.append(prompt,raw,note,actions);
 const foot=node('p','sr-fine','Practice only · Your best route and log disappear when you leave. Copy them first.','연습용입니다. 화면을 떠나면 최고 기록과 일지가 지워지니 먼저 복사해 두세요.');
 const manual=node('textarea','sr-manual');manual.hidden=true;manual.readOnly=true;manual.setAttribute('aria-label','Text to copy manually');
 async function copyText(text,en,ko){
  manual.hidden=true;
  try{await navigator.clipboard.writeText(text);if(manual.isConnected)toast(en,ko)}
  catch{
   if(!manual.isConnected)return;
   manual.value=text;manual.hidden=false;manual.focus();manual.select();
   toast('Copy the selected text.','선택된 내용을 직접 복사하세요.');
  }
 }
 body.append(lead,columns,compareBox,lab,foot,manual);
 function showComparison(){
  review.replaceChildren();review.hidden=!other;
  if(!other)return;
  const result=best&&compare(best,other);
  const [en,ko]=!other.valid?['Over budget','연료 초과']:!best?['Valid route','유효한 경로']:result===0?['Tie','무승부']:result>0?['Your best wins','내 최고 기록이 앞섭니다.']:['Rival wins','상대 기록이 앞섭니다.'];
  review.append(node('b','',en,ko),node('span','',trip(other.route)+' · '+other.stars+' ★ · '+other.calm+' / '+other.wind,'상대 경로 · 별 · 맑은 날 연료 / 맞바람 연료'),load);
 }
 function draw(route){
  current=evaluate(route);
  if(route===example||route===[...example].reverse().join(''))checks.set(route,current);
  const {valid,stars,wind:used,legs}=current;
  chart.draw(route);
  calm.set(current.calm);wind.set(used);
  count.textContent='★ '+digits(stars);
  ribbon.classList.toggle('over',!!route&&!valid);
  const [en,ko]=!route?['Choose a port','첫 항구를 고르세요.']:valid?['Within budget','두 날씨 모두 성공']:['Over by '+(used-fuel),'맞바람 연료 '+(used-fuel)+' 초과'];
  update(status,en,ko);
  update(itinerary,route?trip(route):'O  →  …  →  O','방문 순서 · 마지막에 자동으로 귀환합니다.');
  undo.disabled=clear.disabled=play.disabled=!route;reverse.disabled=route.length<2;
  const west=legs.filter(l=>l.gust>l.cost).length;
  update(insight,west+' westbound '+(west===1?'leg':'legs')+' · +'+2*west+' fuel in headwinds','왼쪽으로 가는 구간 '+west+'개 · 맞바람 추가 연료 '+2*west);
  table.textContent=route?'Leg    Calm / Wind\n'+traceOf(current):'—';
  if(valid&&(!best||compare(current,best)>0))best=current;
  bestLabel.replaceChildren(node('small','','Your best','이 화면의 최고 기록'),node('b','',best?best.code:'—'));
  if(best)bestLabel.append(node('span','',best.stars+' ★ · '+best.wind+' fuel','별 개수와 맞바람 연료'));
  recall.disabled=!best||best.route===route;copy.disabled=!best;
  showComparison();
 }
 draw('');
}
