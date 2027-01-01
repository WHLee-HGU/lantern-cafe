import {esc,network} from './lessons-paper.js';

// Each picture uses the example in its topic, independent of the user's live input.
const pine='#286456',gold='#f6c779',rust='#a0522e',ink='#20453f',sage='#dce8db',cream='#fffdf5',muted='#61786d',rose='#f5d7ca';
const count=n=>Array.from({length:n},(_,i)=>i);
const draw=(n,fn)=>count(n).map(fn).join('');
const text=(x,y,value,size=19,fill=ink,ko='')=>
 '<text x="'+x+'" y="'+y+'" fill="'+fill+'" style="font-size:'+size+'px;text-anchor:middle;dominant-baseline:middle"'+(ko?' data-ko="'+esc(ko)+'"':'')+'>'+esc(value)+'</text>';
const link=(x,y,u,v,color=muted,width=2,dash='')=>
 '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
const rect=(x,y,w,h,fill,r=8,stroke='none')=>
 '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const badge=(x,y,w,value,fill=cream,size=19,h=38,ko='')=>
 rect(x-w/2,y-h/2,w,h,fill,8,fill===cream?'#bdc9b8':'none')+
 text(x,y+1,value,size,fill===pine?cream:fill===rose?rust:ink,ko);
const cells=(values,x,y,space,colors=[],size=20)=>
 values.map((v,i)=>badge(x+space*i,y,space-6,v,colors[i],size)).join('');
function fig(en,ko,art,height=260){
 return {en,ko,art:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 '+height+'" role="img" aria-label="'+esc(en)+'">'+art+'</svg>'};
}

// 00. A sorted prefix and the counters for the input multiset.
const contracts=[
 fig('Cross off 1 and 2. Both copies of 3 still have to appear.','1과 2를 지워 보세요. 아직 3이 두 번 나와야 합니다.',
  text(85,30,'Input',18,ink,'입력')+cells([3,1,3,2],182,30,73,[gold,sage,gold,sage])+
  text(85,80,'Output',18,ink,'출력')+cells([1,2,3,3],182,80,73,[pine,pine,gold,gold])+
  link(291,58,291,102,rust,2,'5 5')+
  text(85,133,'Key',17,muted,'Key 값')+draw(3,i=>text(202+100*i,133,i+1))+
  text(85,173,'Initial count',17,ink,'초기 개수')+cells([1,1,2],202,173,100,[sage,sage,sage])+
  text(85,224,'After k = 2',17,ink,'2개 검사 후')+cells([0,0,2],202,224,100,[pine,pine,gold])),
 fig('The last two candidates fail different checks on the same input.','같은 입력에서도 아래 두 출력은 서로 다른 검사를 통과하지 못합니다.',
  badge(240,27,212,'Input  [2, 1, 2]',sage,19,40,'입력  [2, 1, 2]')+
  draw(3,i=>text(105+142*i,76,['Candidate','Ordered?','Same keys?'][i],17,muted,['출력 후보','정렬되었나요?','Key별 개수가 같나요?'][i]))+
  [['[1, 2, 2]','Yes','Yes'],['[1, 1, 2]','Yes','No'],['[2, 1, 2]','No','Yes']].map((row,j)=>
   row.map((v,i)=>badge(105+142*i,117+j*54,132,v,!i?cream:v==='No'?rose:pine,19,40,i?(v==='No'?'아니요':'예'):'')).join('')).join('')),
 fig('Input 3, 1, 3, 2 uses three nonzero counters in a ten-slot array.','입력 3, 1, 3, 2는 10칸 배열에서 세 개의 counter만 0보다 큽니다.',
  badge(240,25,278,'3    1    3    2',sage,21)+
  draw(10,i=>text(42+44*i,75,i,17,muted))+
  cells([0,1,1,2,0,0,0,0,0,0],42,108,44,[cream,pine,pine,gold])+
  text(240,157,'Direct access',18,rust,'배열에 바로 접근')+
  badge(115,204,200,'count[3] = 2',gold)+text(238,204,'→',25)+badge(365,204,200,'count[3] = 1',sage)+
  text(240,245,'One lookup for one output key',17,ink,'출력 key 하나를 한 번 조회합니다.'))
];

// 01. Move the current key into a sorted prefix, then compare work across inputs.
const insertion=[
 fig('The sorted prefix grows from two items to three. The suffix stays untouched.','정렬된 prefix가 두 항목에서 세 항목으로 늘어납니다. 뒷부분은 그대로입니다.',
  [ [4,27,21,38,1,12],[4,'·',27,38,1,12],[4,21,27,38,1,12] ].map((row,i)=>
   text(240,18+85*i,['i = 2   ·   key = 21','Shift 27 right','i = 3   ·   sorted prefix'][i],18,ink,['i = 2, key = 21','27을 오른쪽으로 이동','i = 3, 정렬된 prefix'][i])+
   cells(row,57,54+i*85,73,[[pine,pine,gold],[pine,gold,pine],[pine,pine,pine]][i])).join('')),
 fig('Each gold dot is one inverted pair. A random permutation averages 7.5 shifts.','금색 점 하나가 inversion 한 쌍입니다. 무작위 순열에서는 평균 7.5번 이동합니다.',
  draw(6,i=>text(91+39*i,24,6-i,18,muted)+text(45,61+34*i,6-i,18,muted)+
   draw(6,j=>dot(91+j*39,61+34*i,j>i?12:5,j>i?gold:'#cbd7c7')))+
  badge(388,67,139,'6 choose 2',sage,18,38,'6개 중 2개 선택')+
  text(388,111,'15 pairs',19,ink,'15쌍')+text(388,151,'× ½',24,rust)+
  badge(388,200,120,'7.5',pine,24,46)),
 fig('The first five outputs each need a comparison. Only 38 remains to copy.','앞의 다섯 출력은 각각 한 번씩 비교합니다. 마지막 38은 그대로 복사합니다.',
  text(122,25,'Left run',18,ink,'왼쪽 부분 배열')+text(358,25,'Right run',18,ink,'오른쪽 부분 배열')+
  [1,3,4,0,2,5].map((dest,i)=>link(54+i*74,86,54+dest*74,174,i<3?pine:rust,3,i===5?'5 5':'')).join('')+
  cells([4,21,27,1,12,38],54,66,74,[pine,pine,pine,gold,gold,gold])+
  cells([1,4,12,21,27,38],54,194,74,[gold,pine,gold,pine,pine,gold])+
  draw(6,i=>text(54+i*74,237,i<5?i+1:'copy',17,muted,i===5?'남은 값 복사':'')))
];

function plot(values,scale){
 const points=values.map((v,i)=>[43+i*42,206-160*v/scale]);
 return points.map(([x,y],i)=>(i?link(...points[i-1],x,y,pine,3):'')+dot(x,y,5,pine)+text(x,230,i+1,17,muted)).join('');
}
const bounds=[
 fig('Dividing all three terms by n² turns the bounds into horizontal lines.','세 항을 n²으로 나누면 상한과 하한이 수평선이 됩니다.',
  text(196,19,'f(n) / n² = 3 + 7/n',19)+rect(43,46,294,112,'#e0e9d9',0)+
  link(43,46,337,46,rust,2,'6 4')+link(43,158,337,158,rust,2,'6 4')+
  link(43,206,337,206)+link(43,41,43,206)+plot(count(8).map(i=>3+7/(i+1)),10)+
  text(403,46,'10',21,rust)+text(403,158,'3',21,rust)+text(377,230,'n',19)),
 fig('At n = 800 the two values tie. Beyond it the quadratic wins.','n = 800에서 두 값이 같습니다. 그 뒤에는 이차식이 더 큽니다.',
  badge(129,25,186,'8n',pine)+badge(351,25,186,'0.01n²',gold)+
  [400,800,1200].map((n,i)=>{
   const a=8*n,b=.01*n*n,y=94+i*61;
   return text(56,y,'n = '+n,17)+rect(108,y-24,a/50,23,pine,5)+rect(108,y+1,b/50,23,gold,5)+
    text(108+a/50+34,y-11,a,16)+text(108+b/50+34,y+14,b,16);
  }).join('')),
 fig('Read left for yes and right for no. Three keys require six possible leaves.','참이면 왼쪽, 거짓이면 오른쪽으로 갑니다. 서로 다른 key 세 개에는 leaf 여섯 개가 필요합니다.',
  [[240,24,120,91],[240,24,360,91],[120,91,45,224],[120,91,161,158],[360,91,316,158],[360,91,434,224],[161,158,123,224],[161,158,201,224],[316,158,279,224],[316,158,357,224]].map(([x,y,u,v])=>link(x,y,u,v,x>u?pine:rust,2.5)).join('')+
  [[240,24,'a < b'],[120,91,'b < c'],[360,91,'a < c'],[161,158,'a < c'],[316,158,'b < c']].map(([x,y,q])=>badge(x,y,91,q,sage,18,34)).join('')+
  cells(['abc','acb','cab','bac','bca','cba'],45,224,78,[pine,gold,pine,gold,pine,gold],18))
];

// 03. The same amount of work can be counted by pieces, by level, or by bounds.
const recurrences=[
 fig('The two triangles fill a 5 × 6 rectangle, so each contains 15 dots.','두 삼각형이 5 × 6 직사각형을 채웁니다. 각 삼각형에는 점이 15개씩 있습니다.',
  draw(5,r=>text(25,43+r*42,5-r,19,muted)+draw(6,c=>dot(65+c*39,43+r*42,15,c<5-r?pine:gold)))+
  text(366,52,'S(5)',22)+text(366,95,'5 + 4 + 3 + 2 + 1',18)+
  text(366,139,'= 5 × 6 / 2',20)+badge(366,197,118,'15',pine,25,46)),
 fig('For n = 4 the three children cost at most 6 in total. The root adds 16.','n = 4일 때 세 자식의 비용은 합쳐서 최대 6입니다. Root 비용은 16입니다.',
  draw(3,i=>link(240,47,90+150*i,102))+
  badge(240,31,202,'T(4)   ·   4² = 16',pine,19,44)+
  draw(3,i=>badge(90+150*i,106,130,'T(1) ≤ 2',gold,18))+
  text(240,161,'T(4) ≤ 22 ≤ 2 × 4²',22)+
  rect(32,195,208,37,pine,5)+rect(240,195,78,37,gold,5)+rect(318,195,130,37,sage,5)+
  text(136,214,16,19,cream)+text(279,214,6)+text(383,214,'10 spare',17,ink,'여유 10')),
 fig('With n = 8, each new level multiplies work by 4 / 2ᵖ. Read each column downward.','n = 8에서 다음 층의 비용은 이전 층의 4 / 2ᵖ배입니다. 각 열을 아래로 읽어 보세요.',
  text(51,23,'Level',17,muted,'층')+draw(4,i=>text(51,67+44*i,i))+
  [1,2,3].map((p,c)=>{const x=149+124*c;return text(x,23,'p = '+p)+
   draw(4,i=>badge(x,67+44*i,114,4**i*(8/2**i)**p,p===2?sage:i===(p===1?3:0)?gold:cream,19,36))+
   text(x,240,['Leaves','All levels','Root'][c],17,rust,['Leaf가 지배','모든 층 동일','Root가 지배'][c]);}).join(''))
];

const fibNodes=count(7).map(i=>[39+i*67,i%2===0?66:188,'F'+(6-i),i>=5?'k':i===0?'d':'',27]);
const fibEdges=count(5).flatMap(i=>[[i,i+1,'d'],[i,i+2,'d']]);
const states=[
 {art:network(fibNodes,fibEdges,true,254),
  en:'Follow both arrows from F6. All paths reuse the same seven states.',
  ko:'F6에서 두 화살표를 따라가 보세요. 모든 경로가 같은 일곱 상태를 공유합니다.'},
 fig('Equal lengths can hide different data. Two calls to F(4) always agree.','길이가 같아도 값은 다를 수 있습니다. 반면 두 번 호출한 F(4)의 결과는 같습니다.',
  text(240,20,'Merge sort   ·   length 3',18,ink,'길이가 3인 두 부분 배열')+
  cells([27,4,21,38,1,12],55,62,74,[pine,pine,pine,gold,gold,gold])+
  badge(129,110,208,'[4, 21, 27]',sage)+badge(351,110,208,'[1, 12, 38]',sage)+
  link(32,144,448,144,'#c0cbbc')+
  link(129,183,240,225)+link(351,183,240,225)+
  badge(129,178,144,'F(4)',cream,18,34)+badge(351,178,144,'F(4)',cream,18,34)+badge(240,227,153,'F(4) = 3',pine)),
 fig('The narrow 5-column result keeps the second multiplication inexpensive.','첫 곱의 결과가 5열이므로 두 번째 행렬 곱의 비용이 작습니다.',
  text(240,20,'20 × 10    ·    10 × 50    ·    50 × 5    ·    5 × 30',18)+
  [['A₂ A₃','10 × 5','2,500'],['A₁ (A₂ A₃)','20 × 5','1,000'],['(A₁ (A₂ A₃)) A₄','20 × 30','3,000']].map(([op,size,cost],i)=>
   badge(110,69+51*i,194,op,sage,18)+badge(279,69+51*i,127,size,cream,18)+badge(409,69+51*i,116,cost,gold,18)).join('')+
  badge(240,228,253,'Total   6,500',pine,21,42,'총비용 6,500'))
];

function chainTree(){
 const items=[[240,24,'1–6'],[124,89,'1–3'],[356,89,'4–6'],[145,151,'2–3'],[335,151,'4–5'],
  ...count(6).map(i=>[45+78*i,221,'A'+(i+1)])];
 const links=[[0,1],[0,2],[1,5],[1,3],[3,6],[3,7],[2,4],[2,10],[4,8],[4,9]];
 return links.map(([a,b])=>link(items[a][0],items[a][1],items[b][0],items[b][1],muted,2.5)).join('')+
  items.map(([x,y,t],i)=>badge(x,y,i<5?87:63,t,i===0?pine:i<5?sage:gold,18,36)).join('');
}
const chains=[
 fig('Both plans produce 30 × 5. Only the number of scalar multiplications changes.','두 방법 모두 30 × 5를 만듭니다. Scalar multiplication의 횟수만 달라집니다.',
  text(240,23,'A₁  30 × 35    ·    A₂  35 × 15    ·    A₃  15 × 5',18)+
  badge(129,73,200,'(A₁ A₂) A₃',sage)+badge(351,73,200,'A₁ (A₂ A₃)',sage)+
  text(129,119,'15,750 + 2,250',18)+text(351,119,'2,625 + 5,250',18)+
  badge(129,166,178,'18,000',rose)+badge(351,166,178,'7,875',pine)+
  link(129,189,240,223)+link(351,189,240,223)+badge(240,228,142,'30 × 5',gold)),
 fig('The boundaries 1, 3 and 5 select A₂…A₅ and split after A₃.','경계 1, 3, 5를 고르면 A₂부터 A₅까지를 선택하고 A₃ 다음에 나눕니다.',
  [1,3,5].map((i,j)=>text(30+i*70,24,['i − 1','k','j'][j],19,rust)+link(30+i*70,42,30+i*70,141,rust,2.5)).join('')+
  draw(7,i=>badge(30+i*70,62,42,i,[1,3,5].includes(i)?gold:cream,18,32))+
  cells(['A₁','A₂','A₃','A₄','A₅','A₆'],65,115,70,[cream,pine,pine,gold,gold,cream],18)+
  badge(170,167,132,'[2, 3]',pine,18,32)+badge(310,167,132,'[4, 5]',gold,18,32)+
  text(240,221,'C(7, 3) = 7 × 6 × 5 / 6 = 35',21)),
 fig('Read each interval from the root down. Multiply A₂A₃ and A₄A₅ before their parents.','Root에서 아래로 각 구간을 읽어 보세요. A₂A₃와 A₄A₅는 각각의 부모보다 먼저 계산합니다.',chainTree())
];

// 06. Use the same strings and the same tie direction as the first lab case.
const X='BDCABA',Y='ABCBDAB';
function lcsTable(){
 const d=Array.from({length:X.length+1},()=>Array(Y.length+1).fill(0));
 for(let i=1;i<=X.length;i++)for(let j=1;j<=Y.length;j++){
  d[i][j]=X[i-1]===Y[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);
 }
 return [...'∅'+Y].map((c,j)=>text(76+j*51,17,c,17,muted)).join('')+
  d.map((row,i)=>text(28,49+i*32,('∅'+X)[i],18,muted)+row.map((v,j)=>
   badge(76+j*51,49+i*32,47,v,!i||!j?gold:i===6&&j===7?pine:cream,17,29)).join('')).join('');
}
function aligned(){
 const a=[0,1,3,4],b=[1,4,5,6];
 return text(31,43,'X',21)+text(31,177,'Y',21)+
  a.map((i,j)=>link(97+i*64,61,65+b[j]*64,157,pine,3)).join('')+
  cells([...X],97,43,64,[...X].map((_,i)=>a.includes(i)?pine:rose))+
  cells([...Y],65,177,64,[...Y].map((_,i)=>b.includes(i)?pine:gold))+
  text(240,235,'B D A B     ·     2 + 3 = 5',22);
}
const subsequences=[
 fig('For AB versus A, the first match gives 1. Skipping B keeps that length.','AB와 A를 비교하면 첫 일치로 1을 얻습니다. B를 건너뛰어도 길이는 1입니다.',
  text(132,21,'∅')+text(220,21,'A')+text(50,64,'∅')+text(50,133,'A')+text(50,202,'B')+
  link(132,64,220,133,pine,4)+link(220,133,220,202,rust,4)+link(132,202,220,202,rust,4)+
  draw(3,i=>badge(132,64+69*i,59,0,sage)+badge(220,64+69*i,59,i?1:0,[sage,pine,gold][i]))+
  text(367,114,'Match',18,ink,'일치')+text(367,144,'0 + 1 = 1',19)+
  text(367,187,'Mismatch',18,rust,'불일치')+text(367,217,'max(1, 0) = 1',19)),
 fig('The 14 gold boundary cells initialize the table. The other 42 cells compute LCS lengths.','금색 경계 14칸은 초기값입니다. 나머지 42칸은 LCS 길이를 계산합니다.',lcsTable()),
 fig('Follow the four green links. Delete the two pink letters and insert the three gold letters.','녹색 연결선 네 개를 따라가세요. 분홍색 두 글자를 지우고 금색 세 글자를 삽입합니다.',aligned())
];

function timeChart(end,ticks,rows){
 const x=t=>65+388*(t-1)/(end-1);
 return ticks.map(t=>text(x(t),21,t,17,muted)+link(x(t),39,x(t),236,'#c4cfbc',1.5,'4 4')).join('')+
 rows.map(([name,items],i)=>{
  const y=44+(i+.5)*191/rows.length;
  return text(31,y,name,18)+items.map(([s,f,fill,tag])=>{
   const w=x(f)-x(s);
   return rect(x(s),y-15,w,30,fill,5)+text((x(s)+x(f))/2,y+1,tag,17,fill===pine?cream:ink);
  }).join('');
 }).join('');
}
const activities=[
 fig('Choose A or B. Either one leaves room for C, D and E.','A 또는 B를 선택합니다. 어느 쪽이든 뒤에 C, D, E를 모두 넣을 수 있습니다.',
  timeChart(16,[1,3,4,5,7,8,11,12,16],[['A',[[1,4,pine,'1–4']]],['B',[[3,5,gold,'3–5']]],['C',[[5,7,pine,'5–7']]],['D',[[8,11,pine,'8–11']]],['E',[[12,16,pine,'12–16']]]])),
 fig('Exchange B for A. Every later start time stays fixed.','B를 A로 바꿉니다. 뒤에 오는 모든 공연의 시작 시각은 그대로입니다.',
  timeChart(16,[1,3,4,5,7,8,11,12,16],[['I',[[3,5,gold,'B'],[5,7,pine,'C'],[8,11,pine,'D'],[12,16,pine,'E']]],['II',[[1,4,gold,'A'],[5,7,pine,'C'],[8,11,pine,'D'],[12,16,pine,'E']]]])),
 fig('Two shows win on count. One long show wins on total duration.','개수로는 두 공연이, 총시간으로는 긴 공연 하나가 더 유리합니다.',
  timeChart(8,[1,2,3,4,5,6,7,8],[['I',[[1,3,pine,'2 h'],[3,5,sage,'2 h']]],['II',[[1,8,gold,'7 h']]]]))
];

export const introPictures=[contracts,insertion,bounds,recurrences,states,chains,subsequences,activities];
