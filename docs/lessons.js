(() => {
'use strict';
const atlas = {
  routes: {name:'조수의 군도', field:'그래프 · 최단 경로', prize:'금실 한 타래',
    question:'다리를 더 건너고도 먼저 도착할 수 있을까?',
    story:'아기 고래에게 금실을 건넸어요. 이제 지느러미에 잃어버린 별을 수놓을 수 있어요.'},
  wall: {name:'살아 있는 여백', field:'반례 · 조건과 증명', prize:'종이제비',
    question:'틀린 주장에 조건 하나를 덧붙인다면?',
    story:'두 길을 잇던 선이 날개가 됐어요. 제비가 고래의 다음 길을 찾아 나섭니다.'},
  merge: {name:'두 물길의 축제', field:'병합 정렬 · 안정성', prize:'연꽃 등불',
    question:'같은 크기의 등불은 어느 쪽부터 보낼까?',
    story:'등불이 한 줄로 모여 은하수가 됐어요. 고래가 천문대를 향해 헤엄칩니다.'},
  dp: {name:'기억의 천문대', field:'동적 계획법 · 격자 경로', prize:'기억의 별',
    question:'한 번 밝힌 별을 다시 계산할 필요가 있을까?',
    story:'마지막 유리판에 별이 켜졌어요. 빛이 고래의 지느러미에 가만히 내려앉습니다.'}
};
const ids = Object.keys(atlas);
const names = {s:'선착장', b:'종탑섬', p:'솔섬', t:'등대섬'};
const routeName = id => [...id].map(c=>names[c]).join(' → ');
const routes = (direct,rope) => {
  const costs = {st:direct, sb:1, bt:9, sp:3, pt:2, bp:1, pb:1};
  // Repeating any vertex only adds time on this positive-weight map.
  return (rope ? ['st','sbt','spt','sbpt','spbt'] : ['st','sbt','spt']).map(id => {
    const edges = [...id.slice(1)].map((n,i)=>id[i]+n);
    const parts = edges.map(edge=>costs[edge]);
    return {id, edges, parts, total:parts.reduce((a,b)=>a+b)};
  });
};
const crossings = [[1,2],[2,4],[2,2]];
const claims = [
  ['한 다리라도 1분이면', '모든 다리의 시간이 같은 양수라면', '다리를 양방향으로 건널 수 있다면'],
  ['모든 다리의 시간이 같은 양수라면','모든 다리의 시간이 양수라면','섬이 세 개라면'],
  ['직통 다리가 있다면','모든 다리의 시간이 정수라면','모든 다리의 시간이 같은 양수라면']
];
const festivals = [
  [[1,4,7],[2,4,9]], [[1,2,3],[4,5,6]], [[2,5,8],[1,4,7]]
];
// At most one comparison per choice, with an automatic drain of the last lane.
function merge(variant,steps=0) {
  const lanes = festivals[variant].map(a=>a.slice()), output=[];
  const take = side => output.push({side,value:lanes[side].shift()});
  let count=0;
  while (lanes.every(a=>a.length)) {
    const next = lanes[0][0] <= lanes[1][0] ? 0 : 1;
    if (count===steps) return {lanes,output,count,next,done:false};
    take(next); count++;
  }
  for (const side of [0,1]) while (lanes[side].length) take(side);
  return {lanes,output,count,done:true};
}
const skies = [[3,3,-1],[4,3,5],[4,4,-1]];
function grid(variant) {
  const [width,height,block] = skies[variant], values=[], targets=[], calls=[];
  // Row zero is the southern edge. Calls count an unmemoized recurrence
  // stopping on that edge, the western edge or a cloud.
  for(let i=0;i<width*height;i++){
    const base=i<width || i%width===0 || i===block;
    values.push(base ? Number(i!==block) : values[i-1]+values[i-width]);
    calls.push(base ? 1 : 1+calls[i-1]+calls[i-width]);
    if (!base) targets.push(i);
  }
  return {width,height,block,values,targets,calls:calls.at(-1)};
}
function choices(answer,index) {
  const a=[answer,answer+1,answer>0?answer-1:answer+3,answer+2];
  const shift=(index*3+answer+1)%a.length;
  return a.slice(shift).concat(a.slice(0,shift));
}
function fresh(id,variant=0) {
  if (id==='routes') return {direct:7,rope:false,first:'',choice:''};
  if (id==='wall') return {variant,minutes:1,phase:0};
  return {variant,step:0};
}
const codes={routes:'지도',wall:'반례',merge:'수문',dp:'별빛'};
function encode(id,s) {
  if(id==='routes') return [s.direct,+s.rope,s.first||'x',s.choice||'x'].join('-');
  if(id==='wall') return [s.variant,s.minutes,s.phase].join('-');
  return [s.variant,s.step].join('-');
}
// A question can contain arbitrary chat text. Only accept tiny, bounded
// replay tokens and rebuild game state from the original puzzles.
function decode(id,code,peer=false) {
  if(typeof code!=='string'||code.length>20) return null;
  const a=code.split('-');
  if(id==='routes'){
    if(!/^[1-9]-[01]-[sbptx]{1,4}-[sbptx]{1,4}$/.test(code)) return null;
    const valid=routes(+a[0],+a[1]).map(r=>r.id);
    if(!a.slice(2).every(p=>p==='x'||valid.includes(p))) return null;
    const choice = a[3]==='x'?'':a[3];
    return {direct:+a[0],rope:a[1]==='1',first:peer && choice?choice:a[2]==='x'?'':a[2],choice:peer?'':choice};
  }
  if(id==='wall'){
    if(!/^[0-2]-[1-9]-[0-2]$/.test(code)) return null;
    const min=crossings[+a[0]].reduce((x,y)=>x+y)+1;
    if(+a[2]>0 && +a[1]!==min) return null;
    return {variant:+a[0],minutes:+a[1],phase:peer?Math.min(+a[2],1):+a[2]};
  }
  if(!['merge','dp'].includes(id)||!/^[0-2]-[0-9]$/.test(code)) return null;
  const last=id==='merge'?merge(+a[0],9).count:grid(+a[0]).targets.length;
  if(+a[1]>last) return null;
  return {variant:+a[0],step:peer?Math.min(+a[1],last-1):+a[1]};
}
function postcard(id,s) {
  let prompt;
  if(id==='routes') prompt='직통 '+s.direct+'분, 줄다리 '+(s.rope?'열림':'닫힘')+'. '+(s.choice?'내 경로는 '+routeName(s.choice)+'. ':'')+'가장 빠른 길을 같이 찾아볼래요?';
  if(id==='wall') prompt='직통 '+s.minutes+'분과 우회 '+crossings[s.variant].join(' + ')+'분을 비교하면 어떤 반례를 만들 수 있을까요?';
  if(id==='merge') prompt='등불 두 줄을 '+s.step+'번 비교했어요. 같은 크기라면 어디부터 보내야 할까요?';
  if(id==='dp') prompt='별 '+s.step+'칸을 채웠어요. 다음 별까지 가는 길은 어떻게 셀까요?';
  return {lesson:id,text:'〔'+codes[id]+' '+encode(id,s)+'〕 '+prompt};
}
function receive(id,text) {
  const match=String(text||'').match(/〔(지도|반례|수문|별빛) ([0-9sbptx-]{3,20})〕/);
  return match && match[1]===codes[id] ? decode(id,match[2],true) : null;
}
function cleanDrawing(lines) {
  if(!Array.isArray(lines)) return [];
  return lines.slice(0,40).filter(line=>Array.isArray(line) && line.length>=4 && line.length<=400 &&
    line.length%2===0 && line.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(i%2?540:960)));
}
if(typeof module==='object' && module.exports) {
  module.exports={routes,merge,grid,choices,fresh,encode,decode,postcard,receive,cleanDrawing};
  return;
}
const storage='lantern-cafe:atlas-v1';
let available=true, history={}, drawing=[], versions=[];
function restore() {
  let data;
  try {data=JSON.parse(localStorage.getItem(storage)||'{}')} catch {available=false}
  for(const id of ids){
    const item=data?.[id];
    history[id]={done:item?.done===true,read:item?.read===true,mark:item?.mark===true,
      explain:item?.explain===true,run:decode(id,item?.run)||fresh(id)};
  }
  versions=Array.isArray(data?.pages)?data.pages.slice(0,3).map(p=>({
    lines:cleanDrawing(p?.lines),run:encode('wall',decode('wall',p?.run)||fresh('wall'))
  })).filter(p=>p.lines.length):[];
  drawing=cleanDrawing(data?.drawing);
}
function save() {
  const snapshot={pages:versions,drawing};
  for(const id of ids) snapshot[id]={...history[id],run:encode(id,history[id].run)};
  try {localStorage.setItem(storage,JSON.stringify(snapshot));available=true}
  catch {available=false}
}
restore();
let dialog, page, options, current, message, hint, borrowed, drawingMode, showPaper;
const doneCount=()=>ids.filter(id=>history[id].done).length;
const attr=(flag,name='pressed')=>' aria-'+name+'="'+Boolean(flag)+'"';
const button=(action,text,cls='',extra='')=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+extra+'>'+text+'</button>';
const art=(id,alt='')=>'<img src="art/'+id+'.png" alt="'+alt+'" draggable="false">';
const icon=(n)=>'<span class="aw-num" aria-hidden="true">0'+n+'</span>';
const markButton=id=>button('mark-'+id,history[id].mark?'★ 책갈피':'☆ 책갈피','aw-light',attr(history[id].mark));
const theme=id=>'<span class="aw-eyebrow">'+atlas[id].field+'</span>';
function status(id) {
  const info=history[id];
  return info.explain?'설명 가능':info.done?'해결':info.read?'이어 하기':'시작';
}
function home() {
  const n=doneCount();
  const points=[[17,68],[34,33],[59,54],[81,23]];
  const plot=points.map(([x,y],i)=>button('go-'+ids[i],String(i+1),'aw-pin'+(history[ids[i]].done?' lit':''),
    'style="left:'+x+'%;top:'+y+'%" title="'+atlas[ids[i]].name+'" aria-label="'+atlas[ids[i]].name+' 열기"')).join('');
  return `<div class="aw-home">
    <section class="aw-cover">${art('flight','펼친 스케치북 위로 날아가는 별고래')}
      <div class="aw-atlas"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${points.map(p=>p.join(',')).join(' ')}" vector-effect="non-scaling-stroke"/>
      </svg>${plot}</div>
      <div class="aw-story"><span>알고리즘 월드　/　첫 번째 항해</span><h2>고래가 길을 잃은 밤</h2>
      <p>고래의 지느러미에서 별자리 한 올이 풀렸어요. 네 섬을 탐험하며 밤하늘에 돌아갈 길을 수놓아 주세요.</p></div>
    </section>
    <section class="aw-list"><div class="aw-line"><h2>학습 목록</h2><span class="aw-total">${n} / 4 해결</span></div>
    <div class="aw-progress" aria-hidden="true">${ids.map(id=>'<i class="'+(history[id].done?'lit':'')+'"></i>').join('')}</div>
    ${ids.map((id,i)=>button('go-'+id,art(id)+'<span>'+theme(id)+'<b>'+atlas[id].name+(history[id].mark?' ★':'')+'</b></span><small>'+status(id)+'　›</small>','aw-item')).join('')}
    <div class="aw-extras">${button('course-missions','과제 미션','aw-dark')}${button('course-notes','HTML 자료','aw-dark')}${button('course-room','내 공간　→','aw-gold')}</div>
    ${button('desk','<span>✧　내 책상</span><small>수집품과 복습 기록　→</small>','aw-desk-link')}</section>
  </div>`;
}
function desk() {
  const n=doneCount();
  return `<div class="aw-home"><section class="aw-cover">${art('desk','작은 고래가 떠 있는 책상과 잠든 종이 고양이')}
    <div class="aw-story"><span>내 자리의 작은 우주　/　수집품 ${n}개</span>
    <h2>${n===4?'아기 고래가 돌아왔어요':'고래를 기다리는 책상'}</h2>
    <p>${n===4?'네 개의 빛을 따라온 고래가 공책 위에서 잠들었어요. 가장 어려웠던 길을 친구에게 설명해 보세요.':'문제를 해결하면 섬마다 작은 선물이 도착해요. 친구에게 설명할 수 있게 된 주제에 표시를 남겨 보세요.'}</p></div>
    </section>
    <section class="aw-list"><h2>내 책상</h2><p class="aw-note">${available?'이 브라우저에만 저장돼요. 같은 브라우저를 쓰는 사람도 기록을 볼 수 있어요.':'저장을 사용할 수 없어 이번 화면에서만 기록돼요.'}</p>
    ${ids.map(id=>`<div class="aw-shelf"><div class="aw-line">
      ${button('go-'+id,atlas[id].name+'　›','aw-text')}<small>${history[id].done?'✦ '+atlas[id].prize:status(id)}</small></div>
      <div class="aw-tools">${markButton(id)}${button('explain-'+id,(history[id].explain?'✓ ':'')+'설명할 수 있어요','aw-light',attr(history[id].explain))}</div>
    </div>`).join('')}
    </section></div>`;
}
const lines={
  st:'M336 470 L418 451 Q807 510 1226 440 L1405 474',
  sb:'M329 446 L340 367 C436 303 493 323 600 250 L684 211 Q768 190 850 170',
  bt:'L975 205 Q1068 265 1153 306 Q1235 338 1273 373 L1405 466',
  sp:'M333 492 L396 521 C500 565 480 622 715 703 L832 706',
  pt:'L973 703 Q1068 673 1153 613 L1303 520 L1405 491',
  bp:'L874 249 C934 254 934 344 913 485 Q910 560 832 706',
  pb:'Q910 560 913 485 C934 344 934 254 874 249 L850 170'
};
function pathView(s) {
  const all=routes(s.direct,s.rope), best=Math.min(...all.map(r=>r.total));
  const find=id=>all.find(r=>r.id===id), first=find(s.first), selected=find(s.choice);
  const win=selected?.total===best, joint=all.filter(r=>r.total===best).length>1;
  const d=r=>r.edges.map(e=>lines[e]).join(' ');
  const label=(txt,x,y,cls='')=>'<span style="left:'+x+'%;top:'+y+'%" class="aw-map-label '+cls+'">'+txt+'</span>';
  const cost=(edge,t,x,y)=>label(t?t+'분':'닫힘',x,y,'aw-weight'+(selected?.edges.includes(edge)||edge==='bp'&&selected?.edges.includes('pb')?' lit':''));
  const picture=`<div class="aw-art">${art('routes','왼쪽 선착장에서 오른쪽 등대섬으로 이어지는 네 섬 지도')}
    <svg viewBox="0 0 1672 941" aria-hidden="true" class="aw-paths">
    ${first&&first!==selected?'<path class="pencil" d="'+d(first)+'"/>':''}
    ${selected?'<path class="shadow" d="'+d(selected)+'"/><path class="stitch" pathLength="1" d="'+d(selected)+'"/>':''}
    </svg>
    ${label('선착장',12,64)}${label('종탑섬',45,11)}${label('솔섬',50,86)}${label('등대섬',88,62)}
    ${cost('sb',1,29,31)}${cost('bt',9,68,32)}${cost('sp',3,32,67)}${cost('pt',2,68,66)}
    ${cost('st',s.direct,41,50)}${cost('bp',s.rope?1:0,56,38)}
    </div>`;
  const controls=`<div class="aw-tools">
    <label>직통 다리 ${select('direct',s.direct,[1,2,3,4,5,6,7,8,9].map(n=>n+'분'),1)}</label>
    ${button('rope','종탑섬 ↔ 솔섬　'+(s.rope?'1분 열림':'줄다리 닫힘'),'aw-light',attr(s.rope))}
    </div><p class="aw-note">모든 다리는 양방향이에요. 두 다리가 공중에서 겹쳐도 갈아탈 수 없어요.</p>
    ${first?'<p class="aw-pencil">'+(borrowed?'종이배에 그린 길':'처음 그은 길')+'　'+routeName(first.id)+' · '+first.total+'분</p>':''}`;
  const actions=all.map((r,i)=>button('path-'+r.id,icon(i+1)+routeName(r.id),'aw-choice',attr(s.choice===r.id))).join('');
  const feedback=selected ? '선택한 길은 '+(selected.parts.length>1?selected.parts.join(' + ')+' = ':'')+selected.total+'분. '+
    (win?(joint?'같은 시간에 닿는 길이 하나 더 있어요.':'가장 빠른 길이에요!'):
    (selected.total>5?'안개가 '+(selected.total-5)+'분 먼저 도착했어요. ':'제시간에 도착했어요. ')+(selected.total-best)+'분 더 빠른 길을 찾아보세요.'):'';
  return {picture, controls, actions, win, feedback,
    prompt:'안개까지 5분. 등대섬의 아기 고래에게 금실을 전할 가장 빠른 길을 골라 보세요. 5분에 도착해도 돼요.',
    clue:s.rope?'다리를 건너는 횟수와 총 시간은 달라요. 솔섬에 도착하는 두 방법의 시간부터 비교해 보세요.':'솔섬을 거치는 두 다리의 시간을 합해 직통 다리와 비교해 보세요.',
    theory:'모든 다리의 시간이 같은 양수라면 너비 우선 탐색으로 다리 수를 최소화하면 돼요. 시간이 달라도 모두 0 이상이면 누적 시간이 가장 작은 곳부터 확정하는 다익스트라 알고리즘을 쓸 수 있어요.',
    experiment:s.rope?'직통을 4분으로 바꾸면 가장 빠른 길은 몇 개일까요?':'줄다리를 열면 다리를 한 번 더 건너고도 빨리 도착할 수 있을까요?'};
}
function select(key,value,labels,start=0) {
  return '<select data-select="'+key+'">'+labels.map((label,i)=>'<option value="'+(i+start)+'"'+(value===i+start?' selected':'')+'>'+label+'</option>').join('')+'</select>';
}
const presets=['첫 물때','두 번째 물때','세 번째 물때'];
const variantControl=(s,labels)=>'<label>실험 조건　'+select('variant',s.variant,labels)+'</label>';
function penPaths(lines) {
  return lines.map(line=>'<polyline points="'+line.join(' ')+'"/>').join('');
}
function wallView(s) {
  const [a,b]=crossings[s.variant], sum=a+b;
  const picture=`<div class="aw-art aw-wall">${art('wall','종이제비가 날아오르는 벽화')}
    <svg class="aw-triangle" viewBox="0 0 960 540" role="img" aria-label="직통 ${s.minutes}분, 우회 ${a}분 더하기 ${b}분">
      <path d="M167 365 L480 109 L793 365" class="${s.minutes>sum?'best':''}"/>
      <path d="M167 365 H793" class="${s.minutes<=sum?'best':''}"/>
      <circle cx="167" cy="365" r="19"/><circle cx="480" cy="109" r="19"/><circle cx="793" cy="365" r="19"/>
      <text x="167" y="434">출발</text><text x="793" y="434">도착</text>
      <text x="260" y="208">${a}분</text><text x="704" y="208">${b}분</text><text x="480" y="424">${s.minutes}분</text>
    </svg>
    <svg id="aw-ink" class="${drawingMode?'drawing':''}" viewBox="0 0 960 540" aria-label="나의 반례 그림">${penPaths(drawing)}</svg>
    </div>`;
  const controls=`<div class="aw-tools">${button('draw',drawingMode?'펜 놓기':'반례 그리기','aw-light',attr(drawingMode))}
    ${button('undo','한 획 취소','aw-light',drawing.length?'':'disabled')}
    ${button('save-page','그림 저장','aw-dark',drawing.length?'':'disabled')}</div>
    <p class="aw-note">${drawingMode?'그림 위에서 손가락이나 마우스로 선을 그으세요. 최대 40획까지 그릴 수 있어요.':'내 그림은 이 브라우저에만 남아요. 질문에는 숫자와 풀이 단계만 담겨요.'}</p>
    ${versions.length?'<div class="aw-tools"><small>그림 불러오기</small>'+versions.map((_,i)=>button('load-'+i,['최근 그림','한 장 전','두 장 전'][i],'aw-light')).join('')+'</div>':''}`;
  let actions=variantControl(s,presets)+'<p class="aw-claim">“다리를 적게 건너면 언제나 더 빠르다.”</p>';
  if(!s.phase) actions+=`<p>우회로는 ${a} + ${b} = ${sum}분. 직통이 더 느려지는 가장 작은 정수 시간을 찾으세요.</p>
    <div class="aw-tools"><label>직통　${select('minutes',s.minutes,[1,2,3,4,5,6,7,8,9].map(n=>n+'분'),1)}</label>
    ${button('prove','반례 확인','aw-dark')}</div>`;
  else actions+=`<p>직통 ${s.minutes}분 &gt; 우회 ${sum}분. 한 번 더 건너는 길이 더 빠르네요.</p>
    <p><b>어떤 조건을 붙이면 어느 지도에서나 성립할까요?</b></p>`+
    claims[s.variant].map((label,i)=>button('claim-'+i,label,'aw-choice',s.phase===2?'disabled '+attr(i===[1,0,2][s.variant]):'')).join('');
  return {picture,controls,actions,win:s.phase===2,
    prompt:'벽에 남은 문장을 반례로 검증하고 탐험 노트에 정확한 조건을 덧붙여 보세요.',
    clue:s.phase?'모든 길에서 다리 수에 같은 수를 곱해 시간을 구할 수 있는 조건을 찾아보세요.':'우회로와 시간이 같으면 더 느린 길이 아니에요. 1분만 더하면 어떨까요?',
    theory:'일반적인 주장은 반례 하나로도 깨져요. 모든 다리에 같은 양의 시간 c가 걸리면 k개를 건너는 시간은 k × c예요. k가 작을수록 총 시간이 짧다는 증명이 됩니다.',
    experiment:'직통과 우회 시간이 정확히 같아도 처음 문장이 성립할까요?'};
}
function boat(value,side,lead=false) {
  return '<span class="aw-boat lane-'+side+(lead?' lead':'')+'"><b>'+value+'</b><i>'+(side?'오른쪽':'왼쪽')+'</i></span>';
}
function mergeView(s) {
  const {lanes,output,count,done}=merge(s.variant,s.step);
  const picture=`<div class="aw-art aw-regatta">${art('merge','두 수로의 등불이 만나는 수문')}
    <div class="aw-channel">${lanes.map((lane,side)=>'<div><strong>'+(side?'오른쪽':'왼쪽')+'</strong>'+lane.map((v,j)=>boat(v,side,j===0)).join('')+(lane.length?'':'<small>모두 통과</small>')+'</div>').join('')}</div>
    <div class="aw-dock"><span>통과 순서　${output.length} / 6</span><div>${output.map(o=>boat(o.value,o.side)).join('')||'<small>첫 번째 등불을 기다려요</small>'}</div></div>
    </div>`;
  const controls=variantControl(s,['같은 크기','한쪽이 먼저','번갈아 도착'])+
    '<p class="aw-note">처음 왼쪽　'+festivals[s.variant][0].join(' · ')+'　　 오른쪽　'+festivals[s.variant][1].join(' · ')+'</p>';
  const equal=!done&&lanes[0][0]===lanes[1][0];
  const actions='<div class="aw-readout"><b>비교 '+count+'번</b><span>'+(done?'수문 통과 완료':equal?'크기가 같아요':lanes[0][0]+' ↔ '+lanes[1][0])+'</span></div>'+
    (done?'<p>남은 등불은 한꺼번에 통과했어요. 최종 순서는 '+output.map(o=>o.value).join(' → ')+'입니다.</p>':
      lanes.map((lane,side)=>button('take-'+side,(side?'오른쪽':'왼쪽')+'　'+lane[0]+' 보내기','aw-choice')).join(''));
  return {picture,controls,actions,win:done,
    prompt:'두 줄은 이미 크기순이에요. 맨 앞 두 등불 중 작은 것부터 보내세요. 크기가 같으면 원래 앞에 있던 왼쪽 줄이 먼저예요.',
    clue:equal?'왼쪽 등불이 정렬 전에도 앞에 있었어요. 그 순서를 지키는 정렬을 안정 정렬이라고 해요.':'두 줄 모두 앞쪽이 가장 작아요. 한 줄이 비면 더 비교할 필요가 없어요.',
    theory:'두 줄의 길이가 각각 3이면 비교는 최소 3번, 최대 5번이에요. 한 줄이 비면 나머지는 순서대로 옮겨요. 전체 길이 n인 두 줄의 병합에는 O(n) 시간이 걸려요.',
    experiment:'실험 조건을 바꿔 비교를 세 번 만에 끝내 보세요. 다섯 번이 필요한 배치도 찾아볼까요?'};
}
function dpView(s) {
  const {width:w,height:h,values,targets,block,calls}=grid(s.variant);
  const t=targets[s.step], win=t===undefined;
  const cells=values.map((v,i)=>{
    const k=targets.indexOf(i), source=!win&&(i===t-1||i===t-w), active=i===t;
    const text=i===block?'×':active?'?':k<s.step?v:'·';
    const style='grid-row:'+(h-Math.floor(i/w))+';grid-column:'+(1+i%w);
    return '<span class="'+(active?'active':source?'source':k<s.step?'known':'')+'" style="'+style+'">'+text+'</span>';
  }).join('');
  const picture=`<div class="aw-art aw-sky">${art('dp','별빛이 차오르는 유리 천문대')}
    <div class="aw-grid" style="--w:${w};--h:${h}">${cells}</div><span class="aw-count">${s.step} / ${targets.length}칸</span>
    </div>`;
  const controls=variantControl(s,['3 × 3 별밭','4 × 3 먹구름','4 × 4 은하수'])+
    '<p class="aw-note">왼쪽 아래가 출발점이에요. 가장 왼쪽과 맨 아래 칸은 가는 방법이 하나라서 1로 채웠어요.'+(block>=0?' × 표시는 지나갈 수 없는 먹구름이라 0으로 세요.':'')+'</p>';
  const actions=win?'<div class="aw-readout"><b>도착한 빛</b><span>'+values.at(-1)+'가지 길</span></div>':
    '<div class="aw-readout"><b>왼쪽 '+values[t-1]+'</b><span>＋</span><b>아래 '+values[t-w]+'</b><span>＝ ?</span></div>'+
    '<div class="aw-numbers">'+choices(values[t],s.step).map(n=>button('sum-'+n,n+'','aw-choice')).join('')+'</div>';
  return {picture,controls,actions,win,prompt:'별빛은 오른쪽과 위로만 가요. 두 개의 빛나는 칸에서 물음표까지 오는 길을 모두 세어 보세요.',
    clue:'마지막 걸음은 왼쪽에서 오거나 아래에서 와요. 두 경우에 동시에 속하는 길은 없으니 더해도 돼요.',
    theory:'격자 밖과 먹구름을 0으로 두면 각 칸의 값은 왼쪽과 아래의 합이에요. 이 판에서 맨 아래와 왼쪽 가장자리, 먹구름을 만날 때 멈추는 단순 재귀는 '+calls+'번 호출돼요. 표에는 '+values.length+'칸만 한 번씩 채우면 돼요.',
    experiment:'먹구름이 있는 칸의 값이 0이 되면 그 위쪽과 오른쪽의 별은 어떻게 바뀔까요?'};
}
const views={routes:pathView,wall:wallView,merge:mergeView,dp:dpView};
// Rebuild only the puzzle inputs and current task. Never use the rendered page,
// guesses (including the wall's time selector), drawing or paper boat text.
function askPrompt(unit,s) {
  const title=atlas[unit].name;
  let content,context,question;
  if(unit==='routes'){
    content='선착장에서 등대섬까지 5분 안에 도착하는 가장 빠른 길을 찾아요. 5분에 도착해도 돼요.';
    context='모든 다리는 양방향이고 섬에서만 갈아탈 수 있어요. 직통 다리는 '+s.direct+'분이에요. '+
      '선착장과 종탑섬은 1분, 종탑섬과 등대섬은 9분, 선착장과 솔섬은 3분, 솔섬과 등대섬은 2분 걸려요. '+
      '종탑섬과 솔섬 사이 줄다리는 '+(s.rope?'열려 있고 1분 걸려요.':'닫혀 있어요.');
    question=s.rope?'줄다리 때문에 한 섬에 여러 길로 갈 수 있어요. 어느 길을 계속 살펴볼지 판단하는 힌트를 줄래요?':
      '다리마다 걸리는 시간이 달라요. 어떤 기준으로 길을 비교하면 될지 첫 단계만 힌트로 줄래요?';
  }else if(unit==='wall'){
    const [a,b]=crossings[s.variant];
    content='“다리를 적게 건너면 언제나 더 빠르다”라는 주장을 검토해요. '+
      (s.phase?'어떤 조건을 붙이면 모든 지도에서 참이 될까요?':'직통이 우회보다 더 느려지는 가장 작은 정수 시간을 찾아요.');
    context='삼각형 지도에서 우회로의 두 다리는 각각 '+a+'분, '+b+'분 걸려요. 직통 다리의 시간은 1분부터 9분까지 정수로 정할 수 있어요.';
    question=s.phase?'어떤 조건이 모든 지도에서 충분한지 확인하고 싶어요. 증명을 시작할 비교 기준 하나만 알려 줄래요?':
      '두 길의 시간이 같은 경우도 살펴봐야 할까요? 반례의 경계값을 찾는 힌트를 줄래요?';
  }else if(unit==='merge'){
    const {lanes,done}=merge(s.variant,s.step);
    const [left,right]=done?festivals[s.variant]:lanes;
    content='크기순인 두 줄의 등불을 한 줄로 합쳐요. 크기가 같은 등불은 원래 순서를 지켜야 해요.';
    context=(done?'병합 전':'현재 남은')+' 등불의 크기를 앞에서부터 적으면 왼쪽 줄은 ['+left.join(', ')+'], 오른쪽 줄은 ['+right.join(', ')+
      ']이에요. 원래 배열에서 왼쪽 줄이 오른쪽 줄보다 앞에 있었어요.';
    question=done?'한 줄이 먼저 비면 남은 등불을 어떻게 처리할까요? 비교 횟수를 스스로 셀 수 있게 힌트를 줄래요?':
      left[0]===right[0]?'맨 앞 두 등불의 크기가 같아요. 정렬의 안정성을 지키려면 무엇을 확인해야 하는지 힌트를 줄래요?':
      '다음 등불을 보낼 때 두 줄 전체를 다시 살펴봐야 할까요? 비교 대상을 좁히는 힌트를 줄래요?';
  }else if(unit==='dp'){
    const {width,height,block,targets}=grid(s.variant), t=targets[s.step];
    const cell=i=>(i%width+1)+'열 '+(Math.floor(i/width)+1)+'행';
    content='왼쪽 아래에서 출발해 오른쪽이나 위로 한 칸씩 움직여 '+(t===undefined?'오른쪽 위':cell(t))+'까지 가는 경로 수를 세어요.';
    context='가로 '+width+'칸, 세로 '+height+'칸이에요. 왼쪽 아래가 1열 1행이고 위로 갈수록 행 번호가 커져요. '+
      '맨 아래 행과 맨 왼쪽 열의 값은 모두 1이에요. '+(block<0?'막힌 칸은 없어요.':cell(block)+'은 먹구름으로 막혀 있어요.');
    question=t===undefined?'모든 칸의 값을 한 번씩만 계산해도 되는 이유를 설명하려면 어떤 중복 계산을 찾아보면 될까요?':
      block>=0&&(t-1===block||t-width===block)?'물음표 바로 옆에 먹구름이 있어요. 이 칸의 경로를 셀 때 막힌 방향을 어떻게 다룰지 힌트를 줄래요?':
      '물음표에 도착하는 경로를 빠뜨리거나 두 번 세지 않으려면 마지막 한 걸음을 기준으로 어떻게 분류하면 될까요?';
  }
  return {title,unit,kind:'실습',content,context,question};
}
function exercise() {
  const meta=atlas[page], view=views[page](current), i=ids.indexOf(page);
  const next=ids.slice(i+1).concat(ids.slice(0,i)).find(id=>!history[id].done);
  const result=message||view.feedback;
  return `<div class="aw-practice">
    <section class="aw-stage"><div class="aw-line"><div>${theme(page)}<h2>${meta.name}</h2></div>${markButton(page)}</div>
    ${view.picture}<div class="aw-adjust">${view.controls}</div>
    ${window.cafeStudy?.canTravel?.()&&!options.seatName?button('travel','이 섬까지 걸어가기　↗','aw-visit'):''}</section>
    <section class="aw-panel">
      <div class="aw-line aw-ask-row"><span class="aw-eyebrow">${borrowed?'종이배에서 펼친 문제':'탐험 0'+(i+1)}</span>
        ${window.cafeAsk?button('ask','AI에게 물어보기','aw-ask','aria-haspopup="dialog"'):''}</div>
      <h3>${meta.question}</h3><p>${view.prompt}</p>
      <div class="aw-actions">${view.actions}</div>
      ${result?'<p class="aw-feedback '+(view.win?'win':'')+'">'+result+'</p>':''}
      ${view.win?`<div class="aw-win">
        <strong>✦　${meta.prize} 획득</strong><p>${meta.story}</p><p>${view.theory}</p>
        ${button(next?'go-'+next:'desk',next?atlas[next].name+' 탐험하기　→':'내 책상으로　→','aw-gold')}</div>`:''}
      ${hint?'<p class="aw-tip">'+(view.win?view.experiment:view.clue)+'</p>':''}
      <div class="aw-tools">
        ${button('hint',hint?'접기':view.win?'더 생각해 보기':'힌트 보기','aw-light',attr(hint,'expanded'))}
        ${button('again','↻ 다시 풀기','aw-light')}
        ${button('paper','질문 띄우기','aw-dark')}
      </div>
      ${showPaper?`<div class="aw-letter"><p>현재 풀이를 담았어요. 친구가 같은 조건에서 이어 풀 수 있어요. 앞의 〔 〕 표시를 그대로 두세요.</p>
        <textarea aria-label="종이배 내용" readonly rows="3">${postcard(page,current).text}</textarea>
        <div class="aw-tools">${button('copy','내용 복사','aw-light')}
        ${typeof window.cafePostcard==='function'?button('post','카페에 질문 쓰기','aw-dark'):''}</div></div>`:''}
    </section></div>`;
}
function announce(txt) {
  const node=dialog.querySelector('.aw-announce');
  node.textContent=txt;
}
function display(focus='',top=false) {
  const pane=dialog.querySelector('.aw-body');
  const offset=top?0:pane.scrollTop;
  const content=page==='desk'?desk():page==='home'?home():exercise();
  pane.innerHTML=content;
  pane.scrollTop=offset;
  for(const tab of dialog.querySelectorAll('[data-tab]')) {
    if(tab.dataset.tab===page)tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  if(drawingMode && page==='wall') bindDrawing();
  if(!dialog.open)return;
  const target=focus && pane.querySelector('[data-act="'+focus+'"],[data-select="'+focus+'"]');
  (target && !target.disabled ? target : pane).focus({preventScroll:true});
  if(showPaper)pane.querySelector('.aw-letter').scrollIntoView({block:'nearest'});
  const feedback=pane.querySelector('.aw-feedback')?.textContent;
  announce(feedback || (top?pane.querySelector('h2').textContent:''));
}
function navigate(id,text) {
  page=ids.includes(id)||id==='desk'?id:'home';
  message=''; hint=drawingMode=showPaper=borrowed=false;
  if(ids.includes(page)){
    const peer=receive(page,text);
    borrowed=!!peer;
    history[page].read=true;
    current=peer || history[page].run;
    save();
  }
  display('',true);
}
function commit(action) {
  const win=views[page](current).win;
  if(win){history[page].done=true;window.cafeEarn?.('solve',page)}
  history[page].run=current;
  showPaper=false;
  save();
  display(action);
  if(win)dialog.querySelector('.aw-win').scrollIntoView({block:'nearest'});
}
function change(e) {
  const field=e.target.dataset.select;
  if(!field) return;
  const value=Number(e.target.value);
  if(field==='variant') current=fresh(page,value);
  if(field==='minutes') current.minutes=value;
  if(field==='direct') current={...fresh(page),direct:value,rope:current.rope};
  message='';hint=borrowed=false;
  commit(field);
}
function pick(action) {
  const [op,arg]=action.split('-'), n=Number(arg), s=current;
  if(op==='close')return dialog.close();
  if(op==='stand'){dialog.close(); options.onStand?.();return}
  if(op==='go')return navigate(arg);
  if(op==='course'){dialog.close();return window.cafeCourse?.open(arg)}
  if(op==='travel'){dialog.close();return window.cafeStudy?.travel(page)}
  if(op==='desk'||op==='home')return navigate(op);
  if(op==='mark'||op==='explain'){
    history[arg][op]=!history[arg][op];
    save();return display(action);
  }
  if(op==='hint'){hint=!hint;return display(action)}
  if(op==='ask')return window.cafeAsk?.open(askPrompt(page,s));
  if(op==='paper'){showPaper=!showPaper;return display(action)}
  if(op==='copy')return copyNote();
  if(op==='post')return window.cafePostcard?.(postcard(page,s));
  message='';
  if(op==='again'){
    current=fresh(page,s.variant);
    if(page==='routes'){current.rope=s.rope;current.direct=s.direct}
    borrowed=hint=false;
  }
  if(op==='rope'){
    current={...fresh(page),direct:s.direct,rope:!s.rope};borrowed=false;
  }
  if(op==='path'){s.choice=arg;s.first ||= arg}
  if(op==='prove'){
    const [a,b]=crossings[s.variant], gap=s.minutes-a-b;
    if(gap===1){s.phase=1;hint=false}
    else message=gap>1?'직통이 더 느려요. 여기서 시간을 더 줄일 수 있을까요?':
      gap===0?'같은 시간이에요. 직통이 더 느려야 해요.':'직통이 아직 '+(-gap)+'분 빨라요. 시간을 늘려 보세요.';
  }
  if(op==='claim'){
    if(n===[1,0,2][s.variant])s.phase=2;
    else message='이 조건만으로는 다리마다 시간이 달라질 수 있어요. 다리 수만으로 총 시간을 알 수 있을까요?';
  }
  if(op==='draw')drawingMode=!drawingMode;
  if(op==='undo')drawing.pop();
  if(op==='save'){
    versions=[{lines:drawing.slice(),run:encode('wall',s)},...versions].slice(0,3);
    drawingMode=false;
    message=available?'그림을 내 브라우저에 보관했어요. 최근 세 장을 다시 볼 수 있어요.':'저장 공간을 사용할 수 없어 이번 접속에서만 보관해요.';
  }
  if(op==='load'){
    drawing=versions[n].lines.slice();
    current=decode('wall',versions[n].run);
    borrowed=drawingMode=hint=false;
  }
  if(op==='take'){
    const m=merge(s.variant,s.step);
    if(m.done)return;
    if(n===m.next){
      message=m.lanes[n][0]+' 통과. '+(m.lanes[0][0]===m.lanes[1][0]?'왼쪽이 먼저 나가서 같은 크기의 순서를 지켰어요.':'작은 등불이 먼저 나왔어요.');
      s.step++;hint=false;
    }else message=m.lanes[0][0]===m.lanes[1][0]?'크기가 같은 두 등불이에요. 왼쪽이 먼저 나와야 원래 순서가 유지돼요.':
      '더 작은 등불은 '+m.lanes[m.next][0]+'입니다. 앞쪽 두 개를 다시 비교해 보세요.';
  }
  if(op==='sum'){
    const {width,values,targets}=grid(s.variant), t=targets[s.step];
    if(t===undefined)return;
    if(n===values[t]){
      message='✦　'+values[t-1]+' + '+values[t-width]+' = '+n+'가지. 이 값을 다음 칸에서 다시 쓸 수 있어요.';
      s.step++;hint=false;
    } else message='선택한 값은 '+n+'이에요. 왼쪽에서 오는 '+values[t-1]+'가지와 아래에서 오는 '+values[t-width]+'가지를 더해 보세요.';
  }
  commit(action);
}
async function copyNote() {
  const note=dialog.querySelector('textarea');
  try {await navigator.clipboard.writeText(note.value);announce('복사했어요.')}
  catch {note.focus();note.select();announce('선택한 내용을 직접 복사해 주세요.')}
  const b=dialog.querySelector('[data-act="copy"]');
  if(b)b.textContent=dialog.querySelector('.aw-announce').textContent;
}
function bindDrawing() {
  const ink=dialog.querySelector('#aw-ink');
  let line,pen;
  function add(e){
    if(!line || e.pointerId!==pen || line.length>=400)return;
    const r=ink.getBoundingClientRect();
    const x=Math.round(960*(e.clientX-r.left)/r.width),y=Math.round(540*(e.clientY-r.top)/r.height);
    if(x<0||x>960||y<0||y>540)return;
    if(line.length && Math.hypot(x-line.at(-2),y-line.at(-1))<3)return;
    line.push(x,y);
    ink.lastChild.setAttribute('points',line.join(' '));
  }
  ink.onpointerdown=e=>{
    if(line||e.button!==0)return;
    if(drawing.length>=40){message='한 장에 40획까지 그릴 수 있어요. 한 획을 취소하고 다시 그려 보세요.';return display('draw')}
    ink.setPointerCapture(e.pointerId);
    line=[];pen=e.pointerId;
    ink.append(document.createElementNS('http://www.w3.org/2000/svg','polyline'));
    add(e);
  };
  ink.onpointermove=add;
  ink.onpointerup=ink.onpointercancel=ink.onlostpointercapture=e=>{
    if(!line||pen!==e.pointerId)return;
    if(line.length>=4){
      drawing.push(line);save();
      dialog.querySelector('[data-act="undo"]').disabled=false;
      dialog.querySelector('[data-act="save-page"]').disabled=false;
    }else ink.lastChild.remove();
    line=null;
  };
}
function mount() {
  dialog=document.createElement('dialog');
  dialog.id='lessonBook';
  dialog.setAttribute('aria-label','알고리즘 월드 학습 지도');
  dialog.innerHTML=`<div class="aw-nav"><button type="button" data-act="home" data-tab="home">학습 지도</button>
    <button type="button" data-act="desk" data-tab="desk">내 책상</button><span class="aw-seat"></span>
    <button type="button" data-act="stand">일어나기</button><button type="button" data-act="close" aria-label="학습 지도 닫기">×</button>
    </div><div class="aw-body" tabindex="-1"></div><span class="aw-announce" role="status"></span>`;
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');
    if(b && !b.disabled)pick(b.dataset.act);
    else if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    }
  });
  dialog.addEventListener('change',change);
  document.body.append(dialog);
}
window.cafeLessons={
  open(args={}){
    if(!dialog)mount();
    options=args;
    dialog.querySelector('.aw-seat').textContent=args.seatName||'';
    dialog.querySelector('[data-act="stand"]').hidden=!args.onStand;
    navigate(args.lesson,args.text);
    if(!dialog.open)dialog.showModal();
  },
  close(){if(dialog?.open)dialog.close()},
  isOpen(){return !!dialog?.open},
  progress(){return Object.fromEntries(ids.map(id=>{
    const {read,done,mark,explain}=history[id];
    return [id,{read,done,mark,explain}];
  }))},
  postcard(){return ids.includes(page)?postcard(page,current):null}
};
})();
