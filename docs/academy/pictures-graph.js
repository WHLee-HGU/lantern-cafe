import {esc} from './lessons-paper.js';

// Concept diagrams for units 08–15. The coordinates share a 480-unit canvas.
// Every drawing has a readable caption even when the SVG itself is unavailable.
const ink='#193f39',pine='#28665b',leaf='#dce9d9',honey='#f4c578',rust='#a65332',peach='#f5dfce',paper='#fffdf5',pencil='#86a398';
const styles={
 plain:[paper,pencil,ink],green:[pine,ink,paper],pale:[leaf,pencil,ink],
 gold:[honey,'#ba7834','#553008'],red:[peach,rust,'#823e26']
};
const seq=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
function fig(art,en,ko,height=264){
 return {art:'<svg viewBox="0 0 480 '+height+'" role="img" aria-label="'+esc(en)+'">'+art+'</svg>',en,ko};
}
function text(x,y,s,size=18,color=ink,ko=''){
 return '<text x="'+x+'" y="'+y+'" fill="'+color+'" style="font-size:'+size+'px"'+
  (ko?' data-ko="'+esc(ko)+'"':'')+'>'+esc(s)+'</text>';
}
function rect(x,y,w,h,fill,stroke='none',r=9){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>';
}
function pill(x,y,w,h,s,tone='plain',size=18,ko=''){
 const [fill,stroke,color]=styles[tone];
 return rect(x-w/2,y-h/2,w,h,fill,stroke,Math.min(11,h/2))+text(x,y+1,s,size,color,ko);
}
function dot(x,y,s,tone='plain',rad=19,size=19){
 const [fill,stroke,color]=styles[tone];
 return '<circle cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>'+text(x,y+1,s,size,color);
}
function line(x1,y1,x2,y2,color=pine,width=2.5,dash=false){
 return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"'+(dash?' stroke-dasharray="5 6"':'')+'/>';
}
function arrow(x,y,a,b,color=pine,end=0){
 const angle=Math.atan2(b-y,a-x),ex=a-end*Math.cos(angle),ey=b-end*Math.sin(angle);
 return line(x,y,ex,ey,color,2.8)+'<path d="M0 0L-11 -5L-11 5Z" fill="'+color+'" transform="translate('+ex+' '+ey+') rotate('+angle*180/Math.PI+')"/>';
}
function edge(a,b,color=pine,r=22){return arrow(a[0],a[1],b[0],b[1],color,r)}
const split=()=>line(240,10,240,250,pencil,1.5,true);
const bit=(x,y,s)=>text(x,y,s,17,rust);
const caption=(x,y,en,ko)=>text(x,y,en,18,pine,ko);

// 08 · Huffman coding
function prefix(){
 const root=(x,leaf)=>line(x,60,x-60,124)+line(x,60,x+60,124)+
  dot(x,60,'·','pale',15)+dot(x-60,124,'A',leaf?'green':'red')+
  bit(x-46,80,0)+bit(x+46,80,1);
 return fig(split()+caption(117,20,'Two readings','두 가지 해석')+
  line(57,124,117,185,rust)+root(117,false)+dot(177,124,'C')+
  dot(117,185,'B','gold')+bit(73,169,1)+pill(117,237,196,36,'01   →   B  or  AC','red')+
  caption(361,20,'Leaves only','leaf에만 기호 배치')+
  line(421,124,361,185)+line(421,124,452,185)+root(361,true)+dot(421,124,'·','pale',15)+
  bit(377,142,0)+bit(454,146,1)+dot(361,185,'B','green')+dot(452,185,'C','green')+
  pill(361,237,200,36,'0 | 10   →   A B','pale'),
  'On the left, A is also a prefix of B. Move every symbol to a leaf and decoding has just one stopping rule.',
  '왼쪽에서 A의 코드는 B의 prefix이기도 합니다. 모든 기호를 leaf에만 두면 어디서 코드를 끊을지 분명해집니다.');
}
function exchange(){
 function tree(x,swap){
  return caption(x,19,swap?'After the swap':'Before the swap',swap?'교환 후':'교환 전')+
   line(x,57,x-60,118)+line(x,57,x+40,118)+line(x+40,118,x,183)+line(x+40,118,x+78,183)+
   dot(x,57,30,'pale',18)+dot(x-60,118,swap?16:9,swap?'green':'gold',22)+
   dot(x+40,118,swap?14:21,'pale',19)+dot(x,183,swap?9:16,swap?'gold':'green',22)+dot(x+78,183,5,'gold',22)+
   pill(x,237,208,36,swap?'16 + 2 × 14 = 44':'9 + 2 × 21 = 51',swap?'pale':'plain');
 }
 return fig(split()+tree(116,false)+tree(361,true),
  'Swap frequencies 16 and 9. The two lightest leaves now share a parent, and the cost drops by 7 bits.',
  '빈도 16과 9를 바꾸면 가장 가벼운 두 leaf가 형제가 되고 총비용이 7비트 줄어듭니다.');
}
function codec(){
 const rows=[[135,25,'100'],[55,87,'A'],[234,87,'55'],[154,148,'25'],[336,148,'30'],
  [95,207,'C'],[213,207,'B'],[307,207,'14'],[418,207,'D'],[256,263,'F'],[358,263,'E']];
 const children=[[0,1,2],[2,3,4],[3,5,6],[4,7,8],[7,9,10]];
 let lines='',bits='';
 for(const [p,a,b] of children){
  for(const [j,k] of [a,b].entries()){
   const [x,y]=rows[p],[u,v]=rows[k];
   lines+=line(x,y,u,v,[1,2,3,4,6,7,9].includes(k)?pine:pencil,3);
   bits+=bit((x+u)/2+(u>x?12:-12),(y+v)/2-6,j);
  }
 }
 return fig(lines+bits+rows.map(([x,y,s])=>dot(x,y,s,'ABF'.includes(s)?'gold':isNaN(+s)?'plain':'pale',19,17)).join('')+
  pill(351,34,232,40,'0 | 101 | 1100   →   ABF','green',17),
  'Case 1 uses six leaves and five merges. Follow 0 left or 1 right, then restart at the root after each gold leaf.',
  'Case 1은 leaf 6개를 5번 병합합니다. 0은 왼쪽, 1은 오른쪽으로 가고 금색 leaf에 도달할 때마다 root로 돌아오세요.',290);
}

// 09 · Branch and bound
function bound(){
 function row(y,swap){
  return seq(16,i=>{
   const id=i<2?0:i<7?1:i<15||swap?2:3;
   return pill(30+28*i,y,25,44,'ABCD'[id],['green','pale','gold','red'][id],17);
  });
 }
 return fig(caption(240,20,'16 kg capacity    ·    1 kg per cell','용량 16kg · 한 칸은 1kg')+
  row(64,false)+text(212,108,'40 + 30 + 40 + 2 = 112')+arrow(450,94,450,155,rust)+
  text(216,143,'D → C      +3',19,rust)+row(183,true)+text(240,235,'40 + 30 + 9 × 5 = 115',23),
  'The last kilogram earns 5 with C and 2 with D. Taking 9 of C’s 10 kg gives an upper bound of 115.',
  '마지막 1kg을 D 대신 C로 채우면 가치가 2에서 5가 됩니다. C 10kg 중 9kg을 쓸 수 있다고 가정한 upper bound가 115입니다.');
}
function capacity(){
 const costs=[[0,0,0,0,0,0],[0,0,3,3,3,3],[0,0,3,4,4,7]];
 const cx=i=>117+62*i;
 return fig(text(49,24,'kg')+seq(6,i=>text(cx(i),24,i))+
  costs.map((values,r)=>{
   const y=63+44*r;
   return text(49,y,['∅','A','A, B'][r],17)+values.map((v,i)=>
    pill(cx(i),y,57,39,v,r===2&&i===5?'gold':r===1&&i===2?'green':r===1&&i===5?'pale':'plain')).join('');
  }).join('')+arrow(cx(5),187,cx(2),187,rust)+text(333,205,'−3 kg',16,rust)+
  text(240,238,'K[2, 5] = max(3, 4 + 3) = 7',21),
  'Find the gold cell by checking the previous row at 5 kg to skip B or at 2 kg to include B.',
  'B를 빼면 이전 행의 5kg, B를 담으면 2kg을 확인합니다. 두 선택 중 큰 값을 금색 칸에 적습니다.');
}
function pruning(){
 const px=(d,i)=>16+(i+.5)*448/2**d;
 const py=d=>24+d*45;
 let branches='',nodes='';
 for(let d=0;d<=4;d++)for(let i=0;i<2**d;i++){
  const x=px(d,i),y=py(d),cut=d>0&&i>=2**(d-1);
  if(cut&&d>1)continue;
  if(d)branches+=line(px(d-1,i>>1),py(d-1),x,y,cut?pencil:pine,2.3,cut);
  nodes+=dot(x,y,'',cut?'plain':'green',d===4?7:9);
 }
 return fig(branches+nodes+rect(246,97,223,123,peach,rust,16)+
  text(356,126,'82 ≤ 90',21,rust)+text(356,159,'8 leaves pruned',18,ink,'leaf 8개를 가지치기')+
  text(356,190,'2³ = 8',18,rust)+text(119,27,'+ A',18,pine)+text(360,27,'− A',18,rust)+
  text(240,244,'4 items    ·    2⁴ = 16 subsets',19,ink,'물건 4개 · 부분집합 16개'),
  'Once a feasible bag earns 90, every subset without A can be skipped because its best possible bound is 82.',
  '실제로 가치 90인 가방을 만들면 A를 뺀 경우의 upper bound는 82이므로 그 아래 모든 부분집합을 건너뜁니다.');
}

// 10 · Graph representations
function fares(){
 const A=[31,152], B=[113,50], C=[195,152];
 return fig(edge(A,B)+edge(B,C)+edge(A,C,rust)+bit(61,89,2)+bit(166,89,3)+bit(113,136,9)+
  dot(...A,'A','pale')+dot(...B,'B','gold')+dot(...C,'C','pale')+
  text(112,208,'1 hop    ·    9',18,rust,'1번 이동 · 비용 9')+text(112,237,'2 hops    ·    5',18,pine,'2번 이동 · 비용 5')+
  line(230,19,230,247,pencil,1.5,true)+caption(353,27,'Direct fares','직행 요금')+
  seq(3,i=>text(304+59*i,64,'ABC'[i])+text(262,102+44*i,'ABC'[i]))+
  [[0,2,9],['∞',0,3],['∞','∞',0]].map((row,i)=>row.map((v,j)=>
   pill(304+59*j,102+44*i,54,39,v,v===9?'red':v===2||v===3?'green':'plain')).join('')).join('')+
  text(353,237,'A → B → C',18,pine),
  'Read row A for direct fares. To travel through B, add the two green cells and compare the result with 9.',
  'A행의 직행 요금을 확인하세요. B를 경유한다면 초록색 두 칸을 더해서 9와 비교합니다.');
}
function sparse(){
 const entries=['AB','AF','CF','CG','CH','EG','EJ'];
 const grid=seq(10,i=>seq(10,j=>rect(36+i*16,47+j*15,13,12,entries.includes(String.fromCharCode(65+Math.min(i,j),65+Math.max(i,j)))?pine:paper,pencil,2)));
 const list=[['B','F'],['A'],['F','G','H'],[],['G','J']];
 return fig(split()+caption(115,20,'Matrix · 1,000²','행렬 · 1,000²')+grid+
  caption(359,20,'Adjacency lists','Adjacency list')+
  list.map((row,i)=>{
   const y=57+i*32;
   return pill(276,y,35,27,'ABCDE'[i],'green',16)+arrow(300,y,324,y,pencil)+
    (row.length?row.map((v,j)=>pill(347+40*j,y,34,27,v,'pale',16)).join(''):text(347,y,'∅'));
  }).join('')+text(115,229,'1,000,000 cells',17,ink,'1,000,000칸')+
  text(357,229,'1,000 + 2,400 entries',17,ink,'1,000개 헤더와 2,400개 항목'),
  'The sketches show part of each layout. A list stores two neighbor entries per undirected edge, even in a very sparse graph.',
  '각 저장 방식을 일부만 그렸습니다. Sparse graph에서도 무방향 edge 하나에 list 항목 두 개가 필요합니다.');
}
function forest(){
 const group=(x,keep)=>line(x-67,123,x,64)+line(x,64,x+67,123)+line(x-67,123,x+67,123,keep?pine:rust,2.5,!keep)+
  line(x-67,198,x+67,198)+dot(x-67,123,'A','pale')+dot(x,64,'B','pale')+dot(x+67,123,'C','pale')+
  dot(x-67,198,'D','gold')+dot(x+67,198,'E','gold');
 return fig(split()+caption(116,20,'4 edges','edge 4개')+caption(362,20,'3 edges','edge 3개')+
  group(116,true)+group(362,false)+dot(362,123,'×','red',15,22)+text(116,243,'A → B → C → A')+text(362,243,'A → B → C'),
  'Cut AC while keeping DE. A and C still have a two-edge path, and both original components remain intact.',
  'DE는 두고 AC를 끊습니다. A에서 C로 가는 두 edge짜리 경로가 남아 원래 두 component가 유지됩니다.');
}

// 11 · Breadth-first search
function colors(){
 const stages=[['Unseen','미발견','White','plain','∞'],['Queued','Queue에 대기','Gray','pale','1'],['Scanning','탐색 중','Gray','green','1'],['Finished','탐색 완료','Black','green','1']];
 return fig(caption(240,21,'One vertex through time','하나의 vertex가 거치는 과정')+
  seq(3,i=>arrow(96+117*i,101,147+117*i,101,ink))+
  stages.map(([title,ko,color,tone,d],i)=>{
   const x=64+117*i;
   return text(x,57,color,17)+dot(x,101,'r',tone,25)+text(x,152,title,17,pine,ko)+text(x,179,'d = '+d,18);
  }).join('')+pill(182,229,148,36,'Enqueue','gold',17,'queue에 넣기')+
  pill(367,229,184,36,'Last neighbor ✓','pale',17,'마지막 이웃까지 확인'),
  'Starting at s, the first visit fixes d[r] at 1. The textbook color changes once more after the scan, while the distance stays fixed.',
  's에서 출발하면 첫 발견 때 d[r]은 1로 정해집니다. 탐색을 마칠 때 교재의 색은 다시 바뀌지만 거리는 그대로입니다.');
}
function work(){
 const degree=[2,2,3,2,1,3,4,1];
 return fig(caption(240,18,'Entries scanned per vertex','vertex마다 검사한 이웃 수')+
  degree.map((d,i)=>{
   const x=45+i*55;
   return text(x,181,'rstuvwxy'[i],20)+text(x,142-d*26,d,17,pine)+
    seq(d,j=>rect(x-18,134-j*26,36,22,i===6?honey:pine,'none',4));
  }).join('')+line(17,161,456,161,pencil,2)+
  pill(240,228,431,42,'8 dequeues   +   18 neighbor checks','pale',18,'8번 dequeue하고 이웃 18개를 검사합니다.'),
  'Count a bridge once from each endpoint. The nine bridges therefore contribute 18 adjacency entries.',
  '한 다리를 양쪽 끝에서 한 번씩 셉니다. 다리 9개는 adjacency 항목 18개가 됩니다.');
}
function maze(){
 const grid=seq(3,i=>seq(5,j=>rect(16+52*j,44+i*53,49,50,i===2?pencil:i===1&&j===2?honey:paper,pencil,7)));
 return fig(grid+line(40,122,248,122,rust,5)+line(40,122,40,69,pine,4)+line(40,69,248,69,pine,4)+line(248,69,248,122,pine,4)+
  dot(40,122,'S','green',17)+dot(248,122,'T','green',17)+dot(144,122,'5','gold',16)+
  seq(5,j=>dot(40+52*j,69,'1','pale',14,15))+caption(145,23,'1 s per dry step','마른 칸은 1초')+
  pill(380,45,152,34,'Via mud','red',17,'진흙을 건너기')+text(380,85,'4 moves',18,rust,'4번 이동')+text(380,112,'3 + 5 = 8 s')+
  pill(380,157,152,34,'Dry path','pale',17,'마른 길')+text(380,197,'6 moves',18,pine,'6번 이동')+text(380,224,'6 × 1 = 6 s')+
  text(145,229,'S → T',20),
  'The four-move path crosses a muddy square. Two extra moves along the upper row save two seconds.',
  '네 번 이동하는 길은 진흙을 지납니다. 윗줄로 두 칸 더 돌아가면 오히려 2초가 줄어듭니다.');
}

// 12 · Depth-first search
function intervals(){
 const clock=i=>38+(i-1)*36.5;
 const spans=[['A',1,8,0],['B',2,5,1],['D',3,4,2],['C',6,7,1],['E',9,12,0],['F',10,11,1]];
 return fig(caption(240,19,'Discovery and finish times','발견과 종료 시각')+
  seq(12,i=>line(clock(i+1),60,clock(i+1),211,pencil,1,true)+text(clock(i+1),45,i+1,16))+
  spans.map(([s,l,r,k])=>pill((clock(l)+clock(r))/2,84+k*48,clock(r)-clock(l)+16,36,s,['green','pale','gold'][k])).join('')+
  text(240,237,'A ( B ( D )   C )        E ( F )',21),
  'B encloses D because 2 < 3 < 4 < 5. C opens at 6 after B has returned. E starts a new DFS tree.',
  '2 < 3 < 4 < 5이므로 B가 D를 포함합니다. B가 끝나고 6에 C가 열립니다. E는 새 DFS tree의 시작입니다.');
}
function parentEdge(){
 const A=[63,84],B=[63,187],D=[214,187];
 return fig(caption(142,22,'Undirected DFS','무방향 DFS')+edge(A,B)+edge(B,D)+edge(D,A,rust)+
  dot(...A,'A','green')+dot(...B,'B','green')+dot(...D,'D','gold')+
  text(161,105,'Back',17,rust,'Back edge')+text(139,219,'A → B → D')+
  line(254,24,254,239,pencil,1.6,true)+caption(364,47,'Neighbors of D','D의 이웃')+
  pill(365,102,185,45,'B   ·   parent','pale',18,'B는 parent입니다.')+
  pill(365,168,185,45,'A   ·   ancestor','red',18,'A는 조상입니다.')+
  text(365,220,'D → A → B → D',17),
  'The reverse entry D → B belongs to the tree edge BD. The different edge DA closes a cycle.',
  'D → B는 tree edge BD의 반대편 기록입니다. 별개의 edge DA가 cycle을 만듭니다.');
}
function stack(){
 const A=[120,54],B=[60,134],C=[192,134],D=[60,216];
 return fig(edge(A,B)+edge(A,C,pencil)+edge(B,D)+dot(...A,'A','pale')+dot(...B,'B','pale')+
  dot(...C,'C')+dot(...D,'D','gold')+text(164,188,'C waits',17,pine,'C는 대기 중')+
  caption(348,27,'Call stack','호출 stack')+line(242,62,242,222)+line(242,222,457,222)+line(457,222,457,62)+
  pill(350,85,188,42,'D   ·   inspect A','gold',17,'D에서 A를 확인')+
  pill(350,135,188,42,'B   ·   return','pale',17,'B로 돌아오면 종료')+
  pill(350,185,188,42,'A   ·   next C','pale',17,'A의 다음 이웃은 C'),
  'At discovery time 3, D is active. When D and B return, resume A at the edge to C.',
  '발견 시각 3에는 D가 실행 중입니다. D와 B에서 돌아오면 A에서 C로 가는 edge부터 이어 갑니다.');
}

// 13 · Topological order
function sources(){
 const A=[61,66],B=[191,66],C=[61,156],D=[191,156],E=[319,111],F=[423,66];
 return fig(edge(A,B)+edge(B,E)+edge(C,D)+edge(D,E)+
  [A,B,C,D,E,F].map(([x,y],i)=>{
   const d=[0,1,0,1,2,0][i];
   return dot(x,y,'ABCDEF'[i],d?'plain':'gold')+text(x,y-35,d,17,d?pine:rust);
  }).join('')+pill(240,226,394,40,'Indegree 0    →    A, C, F','pale',19,'Indegree가 0인 vertex는 A, C, F입니다.'),
  'Follow incoming arrows from E via B to A. The chain must stop. Isolated F also qualifies as a source.',
  'E에서 화살표를 거슬러 B, A로 가면 더 이상 올라갈 곳이 없습니다. 고립된 F도 source입니다.');
}
function order(){
 const row=(y,labels,times)=>seq(6,i=>{
  const x=55+74*i;
  return dot(x,y,labels[i],labels[i]==='F'?'gold':labels[i]==='E'?'green':'plain')+
   text(x,y+39,times[i],17);
 });
 return fig(caption(240,22,'DFS returns    ·    finish time','DFS에서 반환되는 순서와 종료 시각')+
  row(65,'EBADCF',[4,5,6,9,10,12])+arrow(60,129,421,129,pencil)+
  caption(240,155,'Descending finish time','종료 시각의 내림차순')+row(198,'FCDABE',[12,10,9,6,5,4]),
  'Read the top row backward. D and B both precede E, just as the two incoming arrows require.',
  '윗줄을 거꾸로 읽으세요. E로 들어오는 두 화살표에 따라 D와 B가 모두 E보다 앞에 옵니다.');
}
function stalled(){
 const A=[72,172],B=[153,54],E=[235,172],F=[395,172];
 return fig(edge(A,B,rust)+edge(B,E,rust)+edge(E,A,rust)+edge(E,F)+
  dot(...A,'A','red')+dot(...B,'B','red')+dot(...E,'E','red')+dot(...F,'F','gold')+
  caption(366,44,'Ready queue','Ready queue')+pill(366,87,148,38,'∅','plain',21)+
  text(154,133,'Cycle',18,rust,'Cycle')+text(154,226,'A → B → E → A')+
  text(374,225,'F waits for E',18,pine,'F는 E를 기다림'),
  'After C and D leave the queue, F is still blocked. No path leads from F back into the cycle.',
  'C와 D를 처리하고도 F는 대기 중입니다. F에서 cycle로 돌아가는 경로는 없습니다.');
}

// 14 · Components, critical paths and cut vertices
function components(y,transpose=false){
 const v=[[50,y],[125,y-58],[199,y],[281,y],[356,y-58],[430,y]];
 const arcs=[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[2,3]];
 return arcs.map(([u,w],i)=>edge(v[transpose?w:u],v[transpose?u:w],i===6?rust:pine)).join('')+
  v.map(([x,h],i)=>dot(x,h,'ABCDEF'[i],i<3?'pale':'gold',17,17)).join('');
}
function lastFinish(){
 return fig(caption(125,22,'Component X','Component X')+caption(356,22,'Component Y','Component Y')+
  components(116)+text(240,95,'X → Y',17,rust)+
  seq(6,i=>pill(60+i*72,177,62,35,'ABCDEF'[i]+' '+(12-i),i<3?'pale':'gold',17))+
  text(240,234,'F(X) = 12   >   F(Y) = 9',22),
  'DFS enters A first and crosses from C to D. D finishes at 9 before the search returns to A at 12.',
  'DFS는 A에서 출발해 C에서 D로 건너갑니다. D는 9에 종료되고 A는 12에 종료됩니다.');
}
function transpose(){
 return fig(components(91)+components(222,true)+
  text(240,39,'G',20)+text(240,169,'Gᵀ',20)+line(24,128,456,128,pencil,1.5,true),
  'Visit A first in the transpose. The bridge now points from D to C, so this search stops at {A, B, C}.',
  'Transpose에서 A를 먼저 방문하세요. 이제 연결 화살표가 D에서 C로 향하므로 첫 탐색은 {A, B, C}까지만 진행됩니다.');
}
function project(){
 const x=t=>125+t*20;
 const tasks=[['Clothes','옷 고르기',0,3],['Shower','샤워',0,8.5],['Dress','옷 입기',8.5,15],['Breakfast','아침 식사',0,10.5],['Leave','출발',15,16]];
 return fig([0,3,8.5,10.5,15].map(t=>line(x(t),39,x(t),220,pencil,1.2,true)+text(x(t),21,t,16)).join('')+
  tasks.map(([s,ko,l,r],i)=>{
   const y=56+37*i,critical=[1,2,4].includes(i);
   return text(63,y,s,17,ink,ko)+rect(x(l),y-14,x(r)-x(l),28,critical?pine:leaf,critical?ink:pencil,5)+
    (i===4?text(404,y,'+1',16,rust):text((x(l)+x(r))/2,y+1,r-l,17,critical?paper:ink));
  }).join('')+pill(240,242,342,33,'8.5 + 6.5 + 1 = 16 min','gold',18),
  'Dark bars form the critical path. Dressing waits for the shower, and leaving waits for dressing.',
  '진한 막대가 critical path입니다. 샤워를 마쳐야 옷을 입을 수 있고 옷을 다 입어야 출발할 수 있습니다.');
}
function cut(){
 const u=[49,133],a=[122,52],v=[198,133],w=[276,52],b=[351,133],t=[441,133];
 return fig(line(...u,...a)+line(...a,...v)+line(...u,...v,pencil,2.5,true)+line(...v,...w)+
  line(...w,...b)+line(...b,...v,pine,3,true)+line(...b,...t,rust,4)+
  [u,a,v,w,b,t].map(([x,y],i)=>dot(x,y,'uavwbt'[i],i===2?'gold':i>3?'red':'pale')).join('')+
  text(204,22,'d[v] = 3',17)+text(378,53,'d[b] = 5',17)+text(396,108,'Bridge',16,rust,'Bridge')+
  pill(131,205,214,40,'low[w] = d[v] = 3','pale',17)+pill(358,205,208,40,'low[t] = 6 > d[b]','red',17),
  'Visit u, a, v, w, b, t in order. Removing v splits the two cycles, yet vw has a detour through b. Edge bt has none.',
  'u, a, v, w, b, t 순서로 방문합니다. v를 지우면 두 cycle이 갈라집니다. vw는 b를 경유할 수 있지만 bt에는 우회로가 없습니다.');
}

// 15 · Minimum spanning trees
function invariant(){
 function triangle(x,bad){
  const A=[x-76,172],B=[x,67],C=[x+76,172];
  return line(...A,...B,pine,4)+line(...B,...C,bad?pencil:pine,bad?2:4,bad)+
   line(...A,...C,bad?rust:pencil,bad?4:2,!bad)+text(x-53,108,1)+text(x+53,108,2)+text(x,154,8,19,rust)+
   dot(...A,'A','pale')+dot(...B,'B','pale')+dot(...C,'C',bad?'red':'pale');
 }
 return fig(split()+caption(115,21,'Light edges first','가벼운 edge부터')+caption(365,21,'Keep the 8','가중치 8을 유지')+
  triangle(115,false)+triangle(365,true)+pill(115,232,196,39,'1 + 2 = 3','pale')+pill(365,232,196,39,'8 + 1 = 9','red'),
  'Both solid trees are acyclic. Once AC is fixed, even the cheapest completion costs 9.',
  '실선으로 그린 두 tree 모두 cycle이 없습니다. AC를 고르면 가장 저렴하게 완성해도 비용이 9입니다.');
}
function union(){
 const vertices=[[50,88],[116,88],[182,88],[248,88],[314,88],[380,88],[446,88],[110,166]];
 return fig(caption(240,19,'Kruskal   ·   after five unions','Kruskal · 다섯 번의 union 직후')+
  rect(22,53,123,71,leaf,pencil,20)+rect(156,53,315,71,'#faedd1','#be8b4d',20)+
  [1,0,2,3,1,2].map((w,i)=>w?line(...vertices[i],...vertices[i+1])+text(83+i*66,70,w,16):'').join('')+
  line(314,88,314,163,rust,2.5,true)+line(314,163,446,163,rust,2.5,true)+line(446,163,446,88,rust,2.5,true)+
  text(380,145,4,17,rust)+vertices.map(([x,y],i)=>dot(x,y,'vrswxtuy'[i],i<2?'pale':i<7?'gold':'plain',17)).join('')+
  pill(240,224,390,40,'find(x) = find(u)    →    skip xu','red',18,'두 endpoint가 같은 집합이므로 xu를 건너뜁니다.'),
  'After wx joins two sets, x and u already connect through t. The next edge xu would close a cycle.',
  'wx로 두 집합을 합치면 x와 u는 이미 t를 통해 연결됩니다. 다음 edge xu는 cycle을 만들게 됩니다.');
}
function prim(){
 const s=[60,101],w=[174,101],x=[298,101],t=[421,101];
 return fig(rect(17,41,326,119,leaf,pencil,24)+
  line(...s,...w,pine,4)+line(...w,...x,pine,4)+line(...x,...t,rust,4)+
  line(174,101,174,186,pencil,2.5,true)+line(174,186,421,186,pencil,2.5,true)+line(421,186,421,101,pencil,2.5,true)+
  text(117,82,2)+text(236,82,3)+text(360,82,1,18,rust)+text(296,170,7,17)+
  [s,w,x,t].map(([a,b],i)=>dot(a,b,'swxt'[i],i===3?'gold':'green')).join('')+
  caption(180,22,'Current tree','현재 tree')+pill(241,230,402,40,'key[t] = min(7, 1) = 1    ·    parent[t] = x','pale',17),
  'Adding x lowers the key of t from 7 to 1. Only the crossing edge xt counts, even though the route from s costs 6.',
  'x를 추가하면 t의 key가 7에서 1로 낮아집니다. s에서 오는 경로의 비용은 6이지만 경계를 넘는 xt만 셉니다.');
}

export const graphPictures = [
 [prefix(),exchange(),codec()],
 [bound(),capacity(),pruning()],
 [fares(),sparse(),forest()],
 [colors(),work(),maze()],
 [intervals(),parentEdge(),stack()],
 [sources(),order(),stalled()],
 [lastFinish(),transpose(),project(),cut()],
 [invariant(),union(),prim()]
];
