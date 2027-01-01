import {esc, network, formula, lane} from './lessons-paper.js';

// These are fixed examples for the lecture text, independent of editable inputs.
const colors={
 cream:['#fffdf6','#acb8a7','#1c4540'],sage:['#dce8da','#8ba594','#244b42'],
 pine:['#285f55','#224f44','#fffdf3'],gold:['#f5ca85','#c17c3f','#603714'],
 clay:['#a3493f','#84382f','#fffaf0'],black:['#233b39','#142d2c','#fffdf3']
};
const ink='#254b43',pine='#28665a',clay='#9d5032',muted='#607567';
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const tip=ko=>ko?' data-ko="'+esc(ko)+'"':'';
const svg=(title,h,body)=>'<svg viewBox="0 0 480 '+h+'" role="img" aria-label="'+esc(title)+'">'+body+'</svg>';
const text=(x,y,t,size=19,c=ink,ko)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" style="font-size:'+size+'px"'+tip(ko)+'>'+esc(t)+'</text>';
function card(x,y,w,h,t='',tone='cream',size=18,ko){
 const [fill,edge,fg]=colors[tone];
 return '<g'+tip(ko)+'><rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="'+Math.min(10,h/4)+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.3"/>'+
  (t===''?'':text(x,y+1,t,size,fg))+'</g>';
}
function dot(x,y,r,t,tone='cream',size=19){
 const [fill,edge,fg]=colors[tone];
 return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="2"/>'+text(x,y+1,t,size,fg);
}
const stroke=(path,color=muted,width=2.5,dashed=false)=>'<path d="'+path+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" stroke-linejoin="round"'+(dashed?' stroke-dasharray="6 6"':'')+'/>';
const line=(x,y,a,b,c,w,d)=>stroke('M'+x+' '+y+' L'+a+' '+b,c,w,d);
const picture=(art,en,ko)=>({art,en,ko});
const route=(items,edges,dir=true,h=200)=>network(items,edges,dir,h);

// 16 · One source
const shortest=[
 picture(svg('Two fares between w and t',215,
  stroke('M137 145 Q275 -56 416 145',muted,3)+
  line(44,145,137,145,pine,4)+line(137,145,416,145,clay,4)+
  dot(44,145,23,'s','pine')+dot(137,145,23,'w','gold')+dot(277,145,23,'x','gold')+dot(416,145,23,'t','gold')+
  card(276,45,44,32,7)+card(91,145,32,32,2)+card(207,145,38,32,3,'gold')+card(346,145,38,32,1,'gold')+
  text(274,199,'w → x → t       3 + 1 < 7',21,clay))+
  formula('δ(s,t) = 2 + 3 + 1 = 6'),
  'Keep the first edge s–w. Replacing the direct fare of 7 with a fare of 4 saves 3 on the whole route.',
  '첫 edge s–w는 유지합니다. w–t의 비용 7을 4로 낮추면 전체 경로의 비용도 3만큼 줄어듭니다.'),
 picture(svg('Dijkstra cut with a zero-cost final edge',226,
  card(120,100,198,174,'','sage')+card(360,100,198,174,'','cream')+
  text(120,37,'Settled',19,ink,'최단 거리 확정')+text(360,37,'Unsettled',19,ink,'아직 미확정')+
  line(240,17,240,185,clay,2,true)+line(60,115,418,115,pine,3)+
  stroke('M175 115 Q290 10 418 115',muted,2.5)+
  dot(60,115,22,'s','pine')+dot(175,115,22,'a','pine')+dot(304,115,22,'p','gold')+dot(418,115,22,'u','cream')+
  card(117,115,32,29,2)+card(240,115,32,29,3)+card(360,115,32,29,0)+card(295,63,32,29,3)+
  text(60,161,'0')+text(175,161,'2')+text(304,161,'5',19,clay)+text(418,161,'5')+
  text(240,211,'d[p] = d[u] = 5',21)),
  'Even if the tie favors u, waiting for p cannot reduce its cost. The last edge from p costs zero.',
  '동점에서 u를 먼저 확정해도 됩니다. p에서 u로 가는 마지막 edge의 비용이 0이므로 p를 기다려도 더 저렴해지지 않습니다.'),
 picture(svg('A chain of eight vertices with unit edge costs',248,
  text(240,17,'Scan edges from right to left',18,muted,'오른쪽 edge부터 왼쪽으로 검사합니다')+
  each(7,j=>stroke('M'+(122+j*48)+' 58h16m-8 -5l8 5-8 5',pine,2))+
  each(8,j=>dot(106+j*48,58,15,'ABCDEFGH'[j],j?'cream':'gold',17))+
  [0,1,3,7].map((r,i)=>text(49,105+38*i,'Pass '+r,17,ink,r+'번째 회차')+
   each(8,j=>card(106+j*48,105+38*i,42,31,j<=r?j:'∞',j===r?'gold':j<r?'pine':'cream'))).join('')),
  'Every arrow costs 1. Checking G→H first and A→B last advances the frontier by just one edge per pass.',
  '모든 edge 비용은 1입니다. G→H부터 A→B까지 역순으로 검사하면 한 회차에 한 edge씩만 전진합니다.'),
 picture(svg('Choosing a shortest-path algorithm',270,
  [
   ['DAG','Topological order','Θ(V + E)','위상 순서'],
   ['w ≥ 0','Binary heap','O((V + E) log V)','Dijkstra와 binary heap'],
   ['w ≥ 0','Fibonacci heap','O(E + V log V)','Dijkstra와 Fibonacci heap'],
   ['Any w','Bellman–Ford','O(VE)','음수 edge도 허용하는 Bellman–Ford']
  ].map(([kind,name,work,ko],i)=>{
   const y=36+i*65;
   return card(240,y,464,55,'',i===0?'sage':'cream')+card(67,y,88,35,kind,i===3?'gold':'pine',16,i===3?'가중치 제한 없음':undefined)+
    text(194,y+1,name,17,ink,ko)+text(380,y+1,work,17,clay);
  }).join('')),
  'Check for a DAG first. The middle two rows compare the priority queues for Dijkstra.',
  '먼저 DAG인지 확인하세요. 가운데 두 행은 Dijkstra에 사용하는 priority queue 구현을 비교합니다.')
];

// 17 · All pairs
function phaseTable(){
 const first=[[0,3,8,'∞','−4'],['∞',0,'∞',1,7],['∞',4,0,'∞','∞'],[2,'∞','−5',0,'∞'],['∞','∞','∞',6,0]];
 const after=first.map(r=>r.slice());
 after[3][1]=5;after[3][4]='−2';
 return svg('Only two costs decrease when A becomes available',264,
  [first,after].map((matrix,p)=>{
   const x=56+p*244;
   return text(x+72,21,p?'D₁':'D₀',23,p?clay:pine)+
    each(5,i=>text(x+36*i,52,'ABCDE'[i],16)+text(x-32,82+36*i,'ABCDE'[i],16)+
     each(5,j=>card(x+36*j,82+36*i,33,33,matrix[i][j],p&&first[i][j]!==matrix[i][j]?'gold':!i||!j?'sage':'cream',16)));
  }).join('')+text(240,154,'→',23,clay));
}
const allPairs=[
 picture(route([[49,138,'D','d'],[240,44,'A','k'],[431,138,'B','d']],[[0,1,'k',2],[1,2,'k',3]],true,183)+
  formula('D₁[D,B] = min(∞, 2 + 3) = 5'),
  'At phase 1 the only permitted transfer is A. This new route already uses two edges.',
  '1단계에서 허용된 중간 정점은 A뿐입니다. 새로 찾은 경로는 이미 두 edge를 사용합니다.'),
 picture(svg('Reconstruct a path using stored splits',265,
  stroke('M240 26L92 103 M240 26L337 103 M337 103L240 180 M337 103L410 180',muted,2.5)+
  card(240,26,160,42,'A → C   via E','pine',18)+card(92,103,132,42,'A → E    −4','gold')+
  card(337,103,166,42,'E → C   via D','pine',18)+card(240,180,122,42,'E → D    6','gold')+card(410,180,122,42,'D → C   −5','gold')+
  text(240,239,'A → E → D → C      ·      −4 + 6 − 5 = −3',21)),
  'Read the gold leaves from left to right. Each leaf represents one original directed edge.',
  '금색 leaf를 왼쪽부터 읽어 보세요. 각 leaf는 원래 그래프의 방향 edge 하나입니다.'),
 picture(phaseTable()+formula('5 × 25 = 125'),
  'The first phase tests 25 pairs. Only D→B and D→E improve. The shaded row and column stay fixed.',
  '첫 단계에서는 25쌍을 검사하지만 D→B와 D→E만 개선됩니다. 색칠된 행과 열은 그대로입니다.'),
 picture(route([[60,154,'A','k'],[180,39,'B','k'],[301,154,'C','k'],[420,98,'D']],[[0,1,'k',3],[1,2,'k',2],[2,0,'r','−6']],true,196)+
  formula('3 + 2 − 6 = −1'),
  'Each extra lap lowers the cost from A to C by 1. No number of laps makes D reachable from A.',
  '한 바퀴 더 돌 때마다 A에서 C까지의 비용은 1씩 줄어듭니다. 아무리 돌아도 A에서 D까지 갈 수는 없습니다.')
];


// 18 · Heaps
const heapKeys=[77,61,59,48,19,11,26];
const levels=[[240,30],[130,100],[350,100],[75,170],[185,170],[295,170],[405,170]];
function tree(values,tones,highlight=[]){
 const edges=each(6,j=>line(...levels[(j>>1)],...levels[j+1],highlight.includes(j+1)?clay:muted,highlight.includes(j+1)?5:2.5));
 return edges+levels.map(([x,y],i)=>dot(x,y,24,values[i],tones[i])).join('');
}
const heap=[
 picture(svg('Heap keys with their zero-based indices',205,
  tree(heapKeys,['sage','pine','sage','gold','gold','sage','sage'],[3,4])+
  levels.map(([x,y],i)=>text(x+41,y,'['+i+']',16,muted)).join(''))+
  lane('Zero-based array','0부터 시작하는 배열',heapKeys,' d kk  '),
  'Find 61 at index 1. Its children sit at indices 3 and 4. Counting from 1 instead gives positions 2, 4 and 5.',
  'index 1의 값 61을 찾아보세요. 자식의 index는 3과 4입니다. 1부터 세면 각각 2, 4, 5번째 자리입니다.'),
 picture(svg('Upper bounds on how many nodes can descend each level',251,
  text(240,23,'Build a heap of 15 keys',22,ink,'키가 15개인 heap 만들기')+
  [7,3,1].map((n,i)=>text(67,74+i*52,'≥ '+(i+1)+' '+(i?'levels':'level'),18,muted,(i+1)+'단계 이상')+
   each(n,j=>card(144+40*j,74+i*52,34,34,'↓',i===0?'sage':i===1?'gold':'pine',22))+
   text(442,74+i*52,n,23,ink)).join('')+
  text(240,231,'7 + 3 + 1 = 11 < 15',24,clay)),
  'One square pays for one possible downward swap. Only the root has room for a third swap.',
  '네모 하나는 아래쪽으로 가능한 swap 한 번입니다. 세 번째 swap까지 가능한 노드는 root 하나입니다.'),
 picture(svg('Increase 19 to 80 and sift up',234,
  tree([77,61,59,48,80,11,26],['gold','gold','sage','sage','pine','sage','sage'],[1,4])+
  text(326,33,'19 → 80',21,clay)+text(240,219,'80 > 61     →     80 > 77',21,ink))+
  lane('After two swaps','두 번 swap한 뒤',[80,77,59,48,61,11,26],'dk  k  '),
  'Raise 19 to 80. Only two parent links need checking before the new maximum reaches the root.',
  '19를 80으로 올립니다. 부모와의 관계 두 개만 확인하면 새 최댓값이 root에 도달합니다.'),
 picture(lane('Max-heap','처음 max-heap',[7,5,6,4,2,1,3],'k')+
  lane('Extract 7 and repair','7을 꺼내고 heap 복구',[6,5,3,4,2,1,7],'k     d')+
  lane('Extract 6 and repair','6을 꺼내고 heap 복구',[5,4,3,1,2,6,7],'k    dd'),
  'Read the green suffix from left to right. Its smallest key is 6, already larger than the active maximum of 5.',
  '초록색 suffix를 왼쪽부터 읽어 보세요. suffix의 최솟값 6은 남은 heap의 최댓값 5보다 큽니다.')
];

// 19 · Quicksort
function partitionRow(a,i,j,y){
 const x=k=>51+54*k;
 return each(a.length,k=>card(x(k),y,49,42,a[k],k===7?'gold':k<i?'pine':k<j?'sage':'cream',21))+
  text(x(i),y-39,'i',22,clay)+text(x(j),y-39,'j',22,clay);
}
const quick=[
 picture(svg('A small key extends the left partition',256,
  partitionRow([2,8,7,1,3,5,6,4],1,3,60)+text(429,21,'Pivot',17,clay,'기준값')+
  stroke('M105 88 Q159 153 213 88 m-14 4 l14 -4 0 14',clay,3)+
  text(335,119,'1 ≤ 4',22,ink)+partitionRow([2,1,7,8,3,5,6,4],2,4,190)+
  text(78,237,'≤ 4',18,pine)+text(186,237,'> 4',18,muted)+text(321,237,'Unchecked',17,muted,'미확인 구간')),
  'Swap 1 at j with 8 at i, then advance both indices. The large keys 7 and 8 still occupy [i, j).',
  'j의 1과 i의 8을 교환한 뒤 두 index를 한 칸씩 옮깁니다. 큰 값 7과 8은 여전히 [i, j)에 있습니다.'),
 picture(svg('Upper bounds on the size of the larger subproblem',268,
  [0,1].map(t=>text(118+244*t,22,t?'n − 1':'0.9 × n',21,t?clay:pine)+
   each(4,i=>{
    const n=t?1000-i:Math.round(1000*.9**i);
    return card(118+244*t,68+53*i,210*n/1000,38,n,t?'gold':'sage',19);
   })).join('')+line(240,8,240,258,muted,1.8,true)),
  'Follow the larger subproblem for three levels. The 1-to-9 bound falls to 729 while losing one key at a time leaves 997.',
  '더 큰 하위 문제를 세 단계 따라가 보세요. 1대 9 분할의 상한은 729까지 줄지만 한 번에 하나씩만 줄면 997개가 남습니다.'),
 picture(svg('Four equally likely pivot ranks for four distinct keys',266,
  text(61,19,'k',20)+text(220,19,'Pivot rank',18,ink,'Pivot 순위')+text(403,19,'Chance',18,ink,'확률')+
  each(4,i=>text(61,61+i*47,i)+each(4,j=>card(136+j*56,61+i*47,51,38,j+1,j<i?'pine':j===i?'gold':'sage',20))+
   text(403,61+i*47,'1/4',20))+
  text(240,245,'C(4) = 3 + (2/4)(0 + 0 + 1 + 8/3) = 29/6',20,clay)),
  'Count the dark keys to the left of each pivot. Reversing the four rows gives the same list of right-side sizes.',
  '각 pivot 왼쪽의 진한 칸 수를 세어 보세요. 오른쪽 크기를 아래 행부터 읽어도 같은 목록이 됩니다.'),
 picture(svg('A two-way partition sends every equal key left',270,
  text(155,21,'Active keys',18,muted,'처리 중인 키')+text(384,21,'Comparisons',18,muted,'비교 횟수')+
  each(3,i=>each(4,j=>card(56+66*j,64+49*i,60,41,5,j===3-i?'gold':j>3-i?'pine':'cream',22))+
   text(384,64+49*i,3-i,23,clay))+
  line(23,197,456,197,muted,1.5)+card(155,230,258,42,'5      5      5      5','sage',20)+text(384,230,'3 + 2 + 1 = 6',19,clay)),
  'The gold pivot retires just one copy each time. A three-way partition skips the whole equal block shown at the bottom.',
  '금색 pivot은 한 번에 한 개씩만 확정합니다. Three-way partition은 맨 아래처럼 같은 값 전체를 묶어 재귀에서 제외합니다.')
];

// 20 · Beyond comparison sorting
const linear=[
 picture(svg('Binary decision tree capacity compared with eight factorial',247,
  text(240,23,'Orders distinguishable at height h',19,ink,'높이 h에서 구별할 수 있는 순서 수')+
  [32768,40320,65536].map((count,i)=>{
   const width=300*count/65536;
   return text(57,75+55*i,['h = 15','8!','h = 16'][i],20,ink)+
    card(111+width/2,75+55*i,width,39,count.toLocaleString('en-US'),['sage','gold','pine'][i],19);
  }).join('')+
  line(111+300*40320/65536,43,111+300*40320/65536,213,clay,2,true)+
  text(240,233,'2¹⁵ < 8! ≤ 2¹⁶',22,clay)),
  'The dashed line marks the required 40,320 leaves. A height of 15 cannot distinguish every order of eight keys.',
  '점선은 필요한 leaf 40,320개의 기준입니다. 높이 15로는 키 8개의 모든 순서를 구별할 수 없습니다.'),
 picture(lane('Eight records','입력 레코드 8개',[2,5,3,0,2,3,0,3],'  k  k k')+
  svg('One counter per key from zero through five',203,
   [2,0,2,3,0,1].map((n,i)=>text(90+66*i,24,n,21,i===3?clay:ink)+
    each(n,j=>card(90+66*i,138-j*34,44,30,'',i===3?'gold':'sage'))+
    text(90+66*i,184,i,20)).join('')+
   line(60,160,453,160,muted,2)+text(31,24,'Count',16,muted,'빈도')+text(31,184,'Key',16,muted,'키')),
  'The three gold records share counter 3. Keys 1 and 4 need counters too, even though neither occurs.',
  '금색 레코드 세 개가 counter 3에 모입니다. 등장하지 않는 키 1과 4의 counter도 필요합니다.'),
 picture(lane('Input order','입력 순서',[51,'31a',50,30,'31b'],' k  d')+
  lane('Stable pass on ones','일의 자리를 기준으로 안정 정렬',[50,30,51,'31a','31b'],'   kd')+
  lane('Stable pass on tens','십의 자리를 기준으로 안정 정렬',[30,'31a','31b',50,51],' kd  '),
  'Track the two records with key 31. The letters identify records, so a stays ahead of b on both passes.',
  '키가 31인 두 레코드를 따라가 보세요. 글자는 레코드 식별자이며 두 단계 모두 a가 b보다 앞섭니다.'),
 picture(svg('Four values in four equal-width buckets',260,
  [0.46,0.33,0.8,0.05].map((v,i)=>card(66+i*116,29,96,37,v,Math.floor(4*v)===1?'gold':'cream',19)).join('')+
  text(240,80,'bucket(x) = ⌊4x⌋',21)+
  [['0.05'],['0.46','0.33'],[],['0.8']].map((a,i)=>{
   const x=66+i*116;
   return stroke('M'+(x-51)+' 115v96h102v-96',i===1?clay:muted,3)+
    a.map((v,j)=>card(x,185-j*41,84,35,v,i===1?'gold':'sage',19)).join('')+text(x,236,i,21);
  }).join('')),
  'Here one pair shares bucket 1. For four independent uniform draws, the expected number of pairs sharing a bucket is 6 × ¼ = 1.5.',
  '이 예에서는 한 쌍이 bucket 1을 공유합니다. 독립적인 균등 분포에서 4개를 뽑으면 여섯 쌍 중 평균 6 × ¼ = 1.5쌍이 같은 bucket에 들어갑니다.')
];

// 21 · Balanced search
const searchKeys=[8,4,12,2,6,10,14];
const balanced=['black','black','black','clay','clay','clay','clay'];
function smallTree(points,tones,edges){
 return edges.map(([a,b])=>line(points[a][0],points[a][1],points[b][0],points[b][1])).join('')+
  points.map(([x,y,k],i)=>dot(x,y,21,k,tones[i],18)).join('');
}
const trees=[
 picture(svg('Every path below 8 meets one black child and a black NIL',269,
  each(8,i=>{
   const [x,y]=levels[3+(i>>1)],end=x+(i%2?26:-26);
   return line(x,y,end,241,i===0?clay:muted,i===0?5:2)+card(end,241,46,29,'NIL','black',14);
  })+tree(searchKeys,balanced,[1,3])+text(95,28,'b = 2',21,ink)+text(387,28,'h = 3 ≤ 2b',20,clay)),
  'Trace 8 → 4 → 2 → NIL. Count the three edges for height, but only 4 and NIL for black-height below 8.',
  '8 → 4 → 2 → NIL을 따라가세요. 높이는 edge 3개를 세고 8 아래의 black-height는 4와 NIL만 셉니다.'),
 picture(svg('A left rotation moves the middle subtree from 12 to 4',256,
  smallTree([[56,37,4],[178,112,12],[105,187,8]],['pine','sage','gold'],[[0,1],[1,2]])+
  smallTree([[422,37,12],[300,112,4],[373,187,8]],['sage','pine','gold'],[[0,1],[1,2]])+
  text(240,112,'→',32,clay)+text(240,235,'4 < 8 < 12',23,clay)),
  'Here x = 4 and y = 12. The gold key 8 moves from the left of 12 to the right of 4. In-order traversal is unchanged.',
  'x = 4, y = 12입니다. 금색 키 8이 12의 왼쪽에서 4의 오른쪽으로 이동해도 in-order 순서는 같습니다.'),
 picture(svg('Insertion fix with a black NIL uncle',254,
  smallTree([[104,38,31],[33,108,12],[104,178,19]],['black','clay','clay'],[[0,1],[1,2]])+
  smallTree([[271,38,31],[226,108,19],[181,178,12]],['black','clay','clay'],[[0,1],[1,2]])+
  smallTree([[397,38,19],[343,108,12],[451,108,31]],['black','clay','clay'],[[0,1],[0,2]])+
  text(141,108,'→',28,clay)+text(289,108,'→',28,clay)+
  text(70,230,'Insert 19',17,ink,'19 삽입')+text(224,230,'Left at 12',17,ink,'12에서 좌회전')+
  text(397,230,'Right at 31',17,ink,'31에서 우회전')),
  'Rotate at 12 to straighten the red pair. Recolor 19 and 31 and rotate at 31 to finish the repair.',
  '12에서 회전해 두 빨간 노드를 일렬로 놓습니다. 19와 31의 색을 바꾸고 31에서 회전하면 복구가 끝납니다.'),
 picture(svg('Use the left subtree size to answer a rank query',258,
  card(130,135,208,142,'','sage')+
  tree(searchKeys,balanced)+text(100,28,'size = 3',20,ink,'왼쪽 subtree의 크기 3')+
  text(373,28,'k = 4',21,clay)+text(240,235,'rank(8) = 3 + 1 = 4',22,clay)),
  'Find the fourth smallest key. Three keys lie in the shaded subtree, so the root itself answers this query.',
  '네 번째로 작은 키를 찾습니다. 색칠한 subtree 안에 키가 세 개 있으므로 root가 바로 정답입니다.')
];

// 22 · Certificates and reductions
function tour(costs,diagonal){
 const nodes=[[90,36],[390,36],[390,169],[90,169]];
 return svg('A four-city tour with two unused diagonals',207,
  line(...nodes[0],...nodes[2],muted,2,true)+line(...nodes[1],...nodes[3],muted,2,true)+
  card(172,72,34,30,diagonal,'sage')+card(308,72,34,30,diagonal,'sage')+
  each(4,i=>{
   const [x,y]=nodes[i],[a,b]=nodes[(i+1)%4];
   return line(x,y,a,b,pine,4)+card((x+a)/2,(y+b)/2,38,31,costs[i],'gold',19);
  })+nodes.map(([x,y],i)=>dot(x,y,23,'ABCD'[i],'pine')).join(''));
}
const certificates=[
 picture(route([[154,34,'A','k'],[326,34,'B','d'],[421,114,'C','d'],[326,194,'D','d'],[154,194,'E','d'],[59,114,'F','d']],
  [[0,2],[2,4],[0,1,'d'],[1,2,'d'],[2,3,'d'],[3,4,'d'],[4,5,'d'],[5,0,'k']],false,230)+
  lane('Candidate cycle','검증할 cycle',[...'ABCDEFA'],'kdddddk'),
  'Check the six edges, including F–A. Fixing A first still leaves 5! = 120 orderings if we try them all.',
  '마지막 F–A를 포함해 여섯 edge를 확인합니다. A를 고정하더라도 전부 시도하려면 5! = 120가지 순열을 고려해야 합니다.'),
 picture(tour([4,3,6,4],'?')+formula('4 + 3 + 6 + 4 = 17 ≤ 20'),
  'This tour certifies a yes for budget 20. Without checking alternatives, can you rule out a tour costing 16?',
  '이 tour는 예산 20에서 답이 yes임을 증명합니다. 다른 경로를 검사하지 않고도 비용 16인 tour가 없다고 확신할 수 있을까요?'),
 picture(tour([1,1,1,1],2)+formula('B = 4       ·       1 + 1 + 1 + 1 = 4'),
  'The original four edges each cost 1. Replacing any one of the four unit costs with a 2 would already exceed the budget.',
  '원래 네 edge의 비용은 각각 1입니다. 네 비용 중 하나만 2로 바뀌어도 이미 예산을 넘습니다.'),
 picture(svg('Membership in NP and NP-hardness together give NP-completeness',265,
  card(240,37,448,56,'Certificate + polynomial verifier','sage',19,'다항 크기의 certificate와 다항 시간 verifier')+
  card(240,113,448,56,'Hamiltonian cycle   →   TSP decision','gold',19,'Hamiltonian cycle에서 TSP 결정 문제로 다항 시간 환원')+

  card(123,178,200,39,'TSP decision ∈ NP','sage',17,'TSP 결정 문제는 NP에 속함')+
  card(357,178,200,39,'NP-hard','gold',17,'NP-hard임을 증명')+
  stroke('M123 199v15h234v-15M240 214v10',pine,2.5)+
  card(240,242,218,39,'NP-complete','pine',19,'NP-complete')),
  'Green checks membership. Gold shows the direction of the reduction from a known NP-complete problem.',
  '초록색은 NP에 속함을 확인합니다. 금색은 알려진 NP-complete 문제에서 출발하는 환원의 방향입니다.'),
 picture(svg('Clique edges and satisfying literals',262,
  line(224,10,224,251,muted,1.8,true)+text(109,24,'Clique · k = 3',19,ink)+
  stroke('M108 78L47 164H169Z',pine,4)+dot(108,78,25,'A','gold')+dot(47,164,25,'B','gold')+dot(169,164,25,'C','gold')+
  text(109,229,'3 × 2 / 2 = 3',20)+text(352,24,'CNF',19,ink)+
  card(352,77,201,42,'x = T,   y = T','sage',19,'x와 y가 모두 참')+
  [0,1].map(i=>text(302,128+i*54,i?'(¬x ∨ y)':'(x ∨ y)',20)+text(373,128+i*54,'→')+
   card(417,128+i*54,42,36,'T','pine',19,'참')).join('')+
  text(352,229,'T ∧ T = T',20)),
  'Check the three pairs in {A, B, C}. For the formula, a true y satisfies both clauses even when ¬x is false.',
  '{A, B, C}의 세 쌍을 확인하세요. 오른쪽 식에서는 ¬x가 거짓이어도 y가 참이므로 두 clause가 모두 참입니다.')
];

export const advancedPictures = [shortest,allPairs,heap,quick,linear,trees,certificates];
