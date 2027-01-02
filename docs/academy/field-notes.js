import {keepsakes,distance} from './valley.js';
import {node,btn,tools,body,openPage,close,desc} from './ui.js';

// A personal scavenger hunt. Never write to the class journal or leaderboard.
export function fieldNotes({state,me,sky}){
 const found=new Set();
 let key;
 function load(){
  found.clear();
  key=state.preview?null:'highbell:keepsakes:'+me().id;
  if(!key)return;
  try{
   const items=JSON.parse(localStorage.getItem(key));
   for(const k of keepsakes)if(Array.isArray(items)&&items.includes(k.id))found.add(k.id);
  }catch{}
 }
 const has=k=>found.has(k.id);
 function inspect(k){
  if(!me()||distance(me(),k)>2.35||state.quest)return;
  const first=!has(k);
  found.add(k.id);
  if(key)try{localStorage.setItem(key,JSON.stringify([...found]))}catch{}
  show(k,first);
 }
 function show(k,first=false){
  openPage('secrets',k.name,k.ko);
  tools.append(btn('Field notes','발견 수첩',list));
  const note=node('div','field-story');
  note.append(node('strong','',first?'New discovery':'Found in Highbell',first?'새로운 발견':'종탑 초원의 기록'),
   node('span','',symbol(k),'숨은 이야기'),node('h3','',k.name,k.ko),node('p','',k.story,k.storyKo),
   node('small','',found.size+' / '+keepsakes.length+' keepsakes','찾아낸 물건 '+found.size+'개'));
  body.append(note);
  if(found.size===keepsakes.length)body.append(btn('See the secret constellation','완성된 비밀 별자리',list,'solid line'));
  body.append(btn('Keep exploring','탐험 계속하기',close,'line'));
 }
 const symbol=k=>['🍄','🦊','💌','🔔','🕰','🎁','🌼'][keepsakes.indexOf(k)];
 function list(){
  openPage('secrets','Field notes  ·  '+found.size+' / '+keepsakes.length,'발견 수첩');
  tools.append(btn('Explore','캠퍼스로',close,'solid'));
  const all=found.size===keepsakes.length;
  const skyCard=node('div','valley-stars');
  skyCard.append(node('strong','',all?'The Lost Kite':'A constellation in pieces',all?'길 잃은 연':'별자리 조각 모으기'));
  const ns='http://www.w3.org/2000/svg';
  function shape(tag,attrs,parent){
   const child=document.createElementNS(ns,tag);
   for(const [a,v] of Object.entries(attrs))child.setAttribute(a,v);
   parent.append(child);return child;
  }
  const svg=shape('svg',{viewBox:'0 0 430 119','aria-hidden':true},skyCard);
  const points=[[127,62],[170,12],[237,33],[207,91],[252,105],[278,90],[313,112]];
  for(let i=0;i<37;i++)shape('circle',{cx:(i*67)%419+4,cy:(i*97)%105+6,r:i%3===0?1.3:.7,fill:'#cfe4db',opacity:.55},svg);
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]){
   if(has(keepsakes[i])&&has(keepsakes[j]))shape('line',{x1:points[i][0],y1:points[i][1],x2:points[j][0],y2:points[j][1],stroke:'#ebc885','stroke-width':1.3},svg);
  }
  points.forEach(([cx,cy],i)=>{
   const known=has(keepsakes[i]);
   shape('circle',{cx,cy,r:known?10:4,fill:known?'#ffe5ab41':'none',stroke:known?'none':'#c6d6da'},svg);
   if(known)shape('path',{transform:'translate('+cx+' '+cy+')',d:'M0 -9 2 -2 8 0 2 2 0 9 -2 2 -8 0 -2 -2Z',fill:'#fff1b2'},svg);
  });
  skyCard.append(node('span','',all?'Seven stories make the Lost Kite. The same kite is floating in the night sky.':'Follow the clues. When a tiny diamond glows, walk close and select Inspect or press E.',
   all?'일곱 이야기가 길 잃은 연이 되었어요. 같은 연이 밤하늘에 떠 있어요.':'단서를 따라 작은 마름모 불빛에 다가가 Inspect 또는 E 키를 누르세요.'));
  body.append(skyCard);
  if(all)body.append(btn('View the Lost Kite at night','밤으로 전환해 길 잃은 연 감상하기',()=>sky(true,'kite'),'solid line'));
  const list=node('div','field-grid');
  keepsakes.forEach((k,i)=>{
   const known=has(k),card=known?btn('',k.ko,()=>show(k)):node('details');
   if(known)card.append(node('strong','',symbol(k)+'  '+k.name,k.ko),node('small','','Read again →','다시 읽기'));
   else card.append(node('summary','','Clue 0'+(i+1)+'  ·  Reveal','단서 보기'),node('p','',k.clue,k.clueKo));
   list.append(card);
  });
  body.append(list,desc(state.preview?'Preview discoveries reset on reload.':'Discoveries are saved on this browser. Take your time. No points or deadlines.',
   state.preview?'학생 체험은 새로고침하면 초기화됩니다.':'발견 기록은 이 브라우저에만 저장됩니다. 점수와 기한이 없는 탐험입니다.'));
 }
 return {inspect,has,list,load};
}
