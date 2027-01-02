import {keepsakes,distance} from './valley.js';
import {sites,paths} from './land-map.js';
import {node,btn,tools,body,openPage,close,pic,desc} from './ui.js';

// Each photo was rendered in the campus scene. Stand off-centre so the
// character and their companion leave the object in view. The mushroom
// faces west on approach to avoid the tree and bench to its south.
const views={
 mushroom:['cafe',1.76,Math.PI/2],fox:['library',1.45],bottle:['lake',-1.81],
 bell:['academy',1.45],clock:['garden',-1.81],parcel:['rail',1.18],moon:['mill',1.18]
};
const place=k=>sites.find(s=>s.id===views[k.id][0]);
const number=k=>keepsakes.indexOf(k)+1;
const svgNS='http://www.w3.org/2000/svg';
function shape(tag,attrs,parent){
 const child=document.createElementNS(svgNS,tag);
 for(const [a,v] of Object.entries(attrs))child.setAttribute(a,v);
 parent.append(child);return child;
}
function photo(k){
 const box=node('span','field-photo');
 const image=pic(new URL('./field-guide/'+k.id+'.webp',import.meta.url).href,k.name+' at '+place(k).name);
 image.width=800;image.height=500;
 box.append(image,node('span','field-number',String(number(k))));
 return box;
}
function drawGuide({current,select}={}){
 const map=node('div','field-map');
 const svg=shape('svg',{viewBox:'-60 -50 120 100','aria-hidden':true},map);
 shape('ellipse',{cx:39,cy:-21,rx:15.4,ry:11.2,fill:'#84bdc5'},svg);
 for(const path of paths)shape('polyline',{points:path.points.map(p=>p.x+','+p.z).join(' '),fill:'none',stroke:'#fff5d7','stroke-width':2.6,'stroke-linecap':'round','stroke-linejoin':'round'},svg);
 for(const s of sites){
  const g=shape('g',{transform:'translate('+s.x+' '+(s.z-2.9)+')'},svg);
  shape('path',{d:'M-3 0 L-3 -3 L0 -5.5 L3 -3 L3 0 Z',fill:'#e3a878',stroke:'#73564a','stroke-width':.46},g);
  shape('path',{d:'M-3.7 -2.7 L0 -5.7 L3.7 -2.7 M0 0 V-2',fill:'none',stroke:'#73564a','stroke-width':1},g);
 }
 for(const k of keepsakes){
  const n=number(k);
  if(select){
   const pin=btn(String(n),k.ko+' · '+place(k).ko,()=>{select(k);tools.querySelector?.('button')?.focus()},'field-pin');
   pin.style.left=(k.x+60)/120*100+'%';pin.style.top=k.z+50+'%';
   pin.setAttribute('aria-label',n+' · '+k.name);
   pin.setAttribute('aria-pressed',String(k===current));
   map.append(pin);
  }else{
   shape('circle',{cx:k.x,cy:k.z,r:5.4,fill:'#225a50',stroke:'#fff8df','stroke-width':.8},svg);
   shape('text',{x:k.x,y:k.z+2.5,fill:'#fff8df','text-anchor':'middle','font-size':7,'font-weight':700},svg).textContent=n;
  }
 }
 return map;
}

// A personal scavenger hunt. Never write to the class journal or leaderboard.
export function fieldNotes({state,me,sky,approach,flat=()=>false}){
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
   photo(k),node('h3','',k.name,k.ko),node('p','',k.story,k.storyKo),
   node('small','',found.size+' / '+keepsakes.length+' keepsakes','찾아낸 물건 '+found.size+'개'));
  body.append(note);
  if(found.size===keepsakes.length)body.append(btn('See the secret constellation','완성된 비밀 별자리',list,'solid line'));
  body.append(btn('Keep exploring','탐험 계속하기',close,'line'));
 }
 function takeMe(k){
  const [,side,yaw=0]=views[k.id],d=flat() ? .6 : 3.3;
  const s=Math.sin(yaw),c=Math.cos(yaw);
  approach({x:k.x+d*s+side*c,z:k.z+d*c-side*s,dir:1,yaw});
 }
 function action(k){
  const b=btn(me()?.seat?'Stand & go':'Go nearby',k.ko+' 근처로 이동하기',()=>takeMe(k),'solid field-go');
  b.setAttribute('aria-label',b.textContent+' · '+k.name);
  return b;
 }
 function detail(k){
  openPage('secrets',k.name,k.ko);
  tools.append(btn('Field notes','발견 수첩',list));
  const view=node('div','field-detail'),entry=node('div','field-entry'),map=node('div','field-key');
  const actions=node('div','field-actions');
  if(approach)actions.append(action(k));
  if(has(k))actions.append(btn('Read again','다시 읽기',()=>show(k)));
  entry.append(photo(k),node('h3','',place(k).name,place(k).ko),node('p','',k.clue,k.clueKo),actions);
  if(approach)entry.append(node('small','',flat()?'Select Inspect when you arrive.':'Walk straight ahead until Inspect appears. Tap it or press E.',
   flat()?'도착하면 Inspect를 눌러요.':'도착 후 앞으로 걸어가세요. Inspect가 나타나면 누르거나 E 키를 눌러요.'));
  map.append(drawGuide({current:k,select:detail}),node('small','','North is up. Pick another number to see its photo.','위쪽이 북쪽입니다. 다른 번호를 누르면 그 장소의 사진이 보여요.'));
  view.append(entry,map);body.append(view);
 }
 function guide(){
  const grid=node('div','field-grid');
  for(const k of keepsakes){
   const known=has(k),card=node('article','field-card');
   const open=btn('',k.ko+' 사진과 위치 확대',()=>detail(k),'field-view');
   open.setAttribute('aria-label','Photo and map · '+k.name);
   open.append(photo(k),node('strong','',k.name,k.ko),node('small','',place(k).name,place(k).ko));
   card.append(open);
   if(known){
    card.append(btn('✓ Read again',k.ko+' 다시 읽기',()=>show(k),'field-read'));
   }else if(approach)card.append(action(k));
   grid.append(card);
  }
  const map=btn('','번호별 위치와 사진 보기',()=>detail(keepsakes.find(k=>!has(k))||keepsakes[0]),'field-index');
  map.append(drawGuide(),node('strong','','All locations','전체 위치 보기'));
  grid.append(map);
  return grid;
 }
 function list(){
  openPage('secrets','Field notes  ·  '+found.size+' / '+keepsakes.length,'발견 수첩');
  tools.append(btn('Locations','전체 위치와 사진 보기',()=>detail(keepsakes.find(k=>!has(k))||keepsakes[0])));
  const all=found.size===keepsakes.length;
  const skyCard=node('div','valley-stars');
  skyCard.append(node('strong','',all?'The Lost Kite':'Seven hidden stories',all?'길 잃은 연':'숨겨진 이야기 일곱 편'));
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
  skyCard.append(node('span','',all?'Seven stories make the Lost Kite. The same kite is floating in the night sky.':'Tap a photo for the map. Go nearby, approach the diamond and tap Inspect or press E.',
   all?'일곱 이야기가 길 잃은 연이 되었어요. 같은 연이 밤하늘에 떠 있어요.':'사진을 누르면 큰 사진과 지도가 열려요. Go nearby로 이동한 뒤 빛나는 마름모에 다가가 Inspect 또는 E 키를 눌러요.'));
  body.append(skyCard);
  if(all)body.append(btn('View the Lost Kite','길 잃은 연 감상하기',()=>sky(true,'kite'),'solid line'));
  body.append(guide(),desc(state.preview?'Preview discoveries reset on reload.':'Discoveries are saved on this browser. Take your time. No points or deadlines.',
   state.preview?'학생 체험은 새로고침하면 초기화됩니다.':'발견 기록은 이 브라우저에만 저장됩니다. 점수와 기한이 없는 탐험입니다.'));
 }
 return {inspect,has,list,load};
}
