// Each checkpoint recomputes the state from the journey so a player can
// rewind even a merge, a heap exchange, or a choice with several legal moves.
const grid=(n,cols=3)=>Array.from({length:n},(_,i)=>[(i%cols-(cols-1)/2)*(cols===4?3.2:3.9),(Math.floor(i/cols)-(Math.ceil(n/cols)-1)/2)*3.65]);
const chain=n=>Array.from({length:n-1},(_,i)=>[i,i+1]);
const lake=[[0,1],[0,4],[1,5],[5,2],[5,6],[2,6],[2,3],[6,3],[6,7]];
function walkGraph(edges,start,stack){
 const order=[],queue=[start],discovered=new Set([start]),pending=[];
 while(queue.length){
  const x=queue.shift();if(order.includes(x))continue;
  pending.push([x,...queue]);order.push(x);
  const next=edges.filter(e=>e.includes(x)).map(([a,b])=>x===a?b:a).filter(y=>!discovered.has(y)).sort((a,b)=>a-b);
  if(stack){discovered.add(x);queue.unshift(...next)}
  else{next.forEach(y=>discovered.add(y));queue.push(...next)}
 }
 return {order,pending};
}
function linksToTrace(edges,h){
 return edges.map(([a,b])=>[a,b,h.includes(a)&&h.includes(b)]);
}
const add=(a,b)=>a+b;
export function trial(i,h=[]){
 const t=h.length;
 function stage(name,ko,goal,guide,labels,order,detail='',options={}){
  const step=order[t],valid=Array.isArray(step)?step:(step==null?[]:[step]);
  const coords=options.coords||grid(labels.length,labels.length<4?labels.length:labels.length===4?2:labels.length>6?4:3);
  const lit=options.lit||h;
  const pads=labels.map((label,id)=>({id,label:String(label),lit:lit.includes(id),x:coords[id][0],z:coords[id][1]}));
  return {name,ko,goal,guide,pads,valid,detail,total:order.length,done:t===order.length,
   links:options.links||[],path:options.path?.slice()||[]};
 }
 const remaining=a=>a.map((_,j)=>j).filter(j=>!h.includes(j));
 const history=a=>h.map(j=>a[j]).join(' → ');
 switch(i){
  case 0:{
   const a=[27,4,21,38,1,12,39];
   return stage('The missing volume','사라진 책','Reshelve 27, 4, 21, 38, 1, 12 from smallest to largest. Leave the counterfeit behind.','작은 수부터 원래 책 6권을 정리하세요. 원래 없던 책은 남겨 두세요.',a,remainingOnly(a,6),history(a),{path:h});
  }
  case 1:{
   const a=[4,21,27,38,12];
   for(let j=0;j<t;j++)[a[4-j],a[3-j]]=[a[3-j],a[4-j]];
   return stage('The shifting shelf','움직이는 책장','Insert 12. Step on the larger book immediately to its left to slide it right.','12 바로 왼쪽의 더 큰 책에 올라가서 오른쪽으로 옮기세요.',a,[3,2,1],a.join('   ·   '),{coords:a.map((_,j)=>[3*(j-2),0]),lit:a.map((_,j)=>j).filter(j=>j>4-t),links:linksToTrace(chain(5),h)});
  }
  case 2:{
   const a=['n²','1','2ⁿ','log n','n!','n log n','n'];
   return stage('Seasons of growth','성장의 사계절','Wake the blossoms in increasing asymptotic growth order. Compare for very large n.','n이 아주 클 때 천천히 증가하는 함수부터 꽃을 깨우세요.',a,[1,3,6,5,0,2,4],history(a),{path:h});
  }
  case 3:{
   const a=[2,7,14,20,1,5,15,18],left=a.slice(0,4).filter((_,j)=>!h.includes(j)),right=a.slice(4).filter((_,j)=>!h.includes(j+4));
   return stage('Two millstreams','두 물줄기','Merge the rows. Take the smaller of the two leftmost unlit sacks.','두 줄의 왼쪽 끝에 남은 값 중 작은 것을 꺼내 merge하세요.',a,remainingOnly(a),left.join(' ')+'  /  '+right.join(' ')+'  →  '+history(a),{links:linksToTrace([...chain(4),[4,5],[5,6],[6,7]],h)});
  }
  case 4:{
   const a=[8,1,13,5,2,3],f=[0,1];
   for(let j=0;j<a.length;j++)f.push(f.at(-1)+f.at(-2));
   return stage('The memory orchard','기억의 과수원','Grow F(2) through F(7) in order. Each new lantern stores the sum of the last two.','바로 전 두 값을 더해 F(2)부터 F(7)까지 차례로 밝히세요.',a,f.slice(2).map(n=>a.indexOf(n)),'F  ·  '+f.slice(0,2+t).join('   '),{path:h});
  }
  case 5:{
   const a=['BC','AB','10×60','10×5','30×60','(AB)C'];
   return stage('The telescope lenses','망원경 렌즈','A 10×30, B 30×5, C 5×60. Take the cheaper first pair, its shape, the final product, then its shape.','비용이 작은 첫 곱, 그 결과 크기, 최종 곱, 마지막 행렬 크기 순서로 렌즈를 끼우세요.',a,[1,3,5,2],history(a)+'  ·  '+(t<1?0:t<3?1500:4500)+' multiplications',{path:h});
  }
  case 6:{
   const a=['C','A','T','C','U','T'];
   return stage('Twin constellations','쌍둥이 별자리','Trace the LCS of CAT and CUT. For each matching letter visit the back row, then the front.','CAT과 CUT의 LCS를 만드세요. 같은 글자를 뒷줄, 앞줄 순서로 짝지으세요.',a,[0,3,2,5],'LCS  ·  '+h.filter((_,j)=>j%2).map(k=>a[k]).join(''),{links:linksToTrace([[0,1],[1,2],[3,4],[4,5],[0,3],[2,5]],h)});
  }
  case 7:{
   const a=['B 1–7','D 5–9','A 0–3','C 3–5','E 4–8','F 8–10'];
   return stage('Festival bells','축제의 종','Book consecutive performances. Choose the earliest finish among compatible events. Equal endpoints are allowed.','이전 공연 종료 후 시작할 수 있는 것 중 가장 일찍 끝나는 공연을 선택하세요. 끝나자마자 시작해도 됩니다.',a,[2,3,1],history(a),{path:h});
  }
  case 8:{
   const a=['A · 7','B · 3','C · 2',t>=2?'BC · 5':'◇'];
   return stage('Choir of bells','종의 합창','Merge the two lowest frequencies. Then merge their new bell with the last one. Either order within a pair works.','가장 작은 두 frequency를 합치고 새 종과 남은 종을 합치세요. 한 쌍 안에서는 순서가 자유롭습니다.',a,[[1,2],[1,2].filter(j=>!h.includes(j)),[3,0],[3,0].filter(j=>!h.includes(j))],t===4?'12 signals · 17 bits':history(a),{links:linksToTrace([[1,3],[2,3],[3,0]],h)});
  }
  case 9:{
   const a=['A 2kg ★3','B 3kg ★4','C 4kg ★5','D 5kg ★6','Prune C','Prune D'];
   return stage('The amber vault','호박석 금고','Capacity 5 kg. Pack 7 stars, then prune both other branches. Even the lightest other gem weighs 2 kg.','용량 5kg에 별 7개를 담고, 남은 두 branch를 prune하세요. 추가 보석은 최소 2kg입니다.',a,[[0,1],[0,1].filter(j=>!h.includes(j)),[4,5],[4,5].filter(j=>!h.includes(j))],h.filter(j=>j<2).map(j=>[2,3][j]).reduce(add,0)+' / 5 kg · '+history(a));
  }
  case 10:{
   const a=[...'rstuvwxy'],ids=lake.filter(e=>e.includes(5)).map(e=>e.find(j=>j!==5)),unseen=ids.filter(j=>!h.includes(j));
   return stage('Bridge survey','다리 측량','Start on w. Light every direct neighbor of w, in any order. Follow the bridge lines.','w에서 출발해 다리 하나로 연결된 모든 이웃을 순서에 상관없이 밝히세요.',a,[5,...ids.map(()=>unseen)],'Adj[w]  ·  '+h.slice(1).map(j=>a[j]).join(', '),{links:linksToTrace(lake,h)});
  }
  case 11:case 12:{
   const bfs=i===11,a=bfs?[...'rstuvwxy']:[...'ABCDEF'];
   const edges=bfs?lake:[[0,1],[0,2],[1,3],[1,4],[2,5],[4,5]];
   const {order,pending}=walkGraph(edges,bfs?1:0,!bfs);
   return stage(bfs?'Lantern Lake relay':'The tangled wood',bfs?'등불 호수 릴레이':'뒤엉킨 숲',
    bfs?'Run BFS from s. Dequeue one island at a time. Enqueue new neighbors alphabetically.':'Run DFS from A. Visit the first unlit neighbor alphabetically. Backtrack at dead ends.',
    bfs?'s에서 BFS를 시작하세요. 이웃은 알파벳순으로 enqueue하고, FIFO 순서로 섬을 방문하세요.':'A부터 알파벳순으로 DFS를 진행하세요. 더 이상 갈 곳이 없으면 되돌아옵니다.',
    a,order,bfs?'Queue  ·  '+(pending[t]||[]).map(x=>a[x]).join('  '):'Discovery  ·  '+history(a),{links:linksToTrace(edges,h)});
  }
  case 13:{
   const a=['Shirt','Socks','Tie','Shoes','Coat'],edges=[[0,2],[2,4],[1,3]];
   const free=remaining(a).filter(j=>edges.every(([p,q])=>q!==j||h.includes(p)));
   return stage('Wardrobe workshop','축제 의상실','Dress in any topological order. Shirt → Tie → Coat and Socks → Shoes.','선행 조건을 만족하는 임의의 topological order로 입으세요. 셔츠 → 넥타이 → 코트, 양말 → 신발.',a,Array(5).fill(free),history(a),{coords:[[-4,-2],[-2,2],[0,-2],[2,2],[4,-2]],links:linksToTrace(edges,h)});
  }
  case 14:{
   const a=['Start','B · 3','C · 6','D · 4','E · 2','End'],edges=[[0,1],[0,2],[1,3],[2,3],[2,4],[3,5],[4,5]];
   return stage('The longest night','가장 긴 밤','Trace the critical path from Start to End. Move from back to front and maximize total duration.','뒤에서 앞으로 이동하며 Start에서 End까지 총 시간이 가장 긴 critical path를 만드세요.',a,[0,2,3,5],h.map(j=>[0,3,6,4,2,0][j]).reduce(add,0)+' hours',{coords:[[0,-5],[-3,-1.9],[3,-1.9],[-3,1.9],[3,1.9],[0,5]],links:linksToTrace(edges,h),path:h});
  }
  case 15:{
   const rails=[['A','B',4],['A','C',1],['B','C',2],['B','D',6],['C','D',3],['A','D',8]];
   const forest={A:'A',B:'B',C:'C',D:'D'};
   for(const id of h){
    const [a,b]=rails[id],key=forest[b];
    for(const c in forest)if(forest[c]===key)forest[c]=forest[a];
   }
   const free=remaining(rails).filter(j=>forest[rails[j][0]]!==forest[rails[j][1]]).sort((a,b)=>rails[a][2]-rails[b][2]);
   return stage('The mountain railway','산악 철도','Connect A, B, C, D with Kruskal. Build the lightest remaining rail that joins two components.','Kruskal로 역을 연결하세요. 서로 다른 component를 잇는 가장 가벼운 선로를 고르세요.',rails.map(([a,b,w])=>a+'–'+b+' · '+w),Array(3).fill(free[0]),'Components '+new Set(Object.values(forest)).size+' · Cost '+h.reduce((n,k)=>n+rails[k][2],0));
  }
  case 16:{
   const a=['s','w','t','x','u'],edges=[[0,1,2],[1,2,6],[1,3,3],[3,2,1],[2,4,2],[3,4,7]],d=[0,Infinity,Infinity,Infinity,Infinity];
   for(const k of h)for(const [v,w,cost] of edges)if(v===k)d[w]=Math.min(d[w],d[k]+cost);
   const next=remaining(a).sort((a,b)=>d[a]-d[b])[0];
   return stage('Midnight post','한밤의 우편','Run Dijkstra from s. Settle the smallest unlit distance. Each visit relaxes outgoing routes.','s부터 Dijkstra를 진행하세요. 미확정 최단 거리부터 선택하면 인접 경로가 갱신됩니다.',a.map((v,j)=>v+' · '+(isFinite(d[j])?d[j]:'∞')),Array(5).fill(next),'s→w 2 · w→t 6 · w→x 3 · x→t 1 · t→u 2 · x→u 7',{coords:[[-5,0],[-2,0],[1,-2],[1,2],[5,0]],links:linksToTrace(edges,h)});
  }
  case 17:{
   const a=['A→C 9','B→C 4','A→B 2',t>=2?'A→C 6':'◇'];
   return stage('Timetable repair','시간표 복원','Improve A→C via B. Visit both legs in order, then install the shorter timetable.','B를 거쳐 A→C를 개선하세요. 두 구간을 차례로 방문하고 새로운 시간표를 설치하세요.',a,[2,1,3],t>=2?'min(9, 2 + 4) = 6':history(a),{path:h});
  }
  case 18:{
   const a=[2,14,12,9,8,6,5],edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];
   let pos=0;for(const k of h){[a[pos],a[k]]=[a[k],a[pos]];pos=k}
   const child=[2*pos+1,2*pos+2].filter(j=>a[j]>a[pos]).sort((j,k)=>a[k]-a[j])[0];
   return stage('Crystal lift','수정 승강기','Repair the max-heap. Swap 2 with its larger child until it can sink no farther.','2보다 큰 자식 중 가장 큰 자식을 골라 교환하며 max-heap을 복구하세요.',a,[child,child],a.join('  ·  '),{coords:[[0,-4],[-3,0],[3,0],[-5,4],[-1.65,4],[1.65,4],[5,4]],lit:h.map((j,n)=>n?h[n-1]:0),links:linksToTrace(edges,[0,...h])});
  }
  case 19:{
   const a=[7,2,8,3,5],moves=[];
   let j=0;for(let k=0;k<a.length-1;k++)if(a[k]<=5){
    moves.push(k);if(moves.length<=t)[a[j],a[k]]=[a[k],a[j]];j++;
   }
   moves.push(4);if(t===moves.length)[a[j],a[4]]=[a[4],a[j]];
   return stage('The pivot windmill','Pivot 풍차','Partition around 5. In scan order, visit each key below 5 to move it to the left. Last, place the pivot.','5보다 작은 값을 왼쪽부터 찾아 옮기고 마지막에 pivot 5를 제자리에 놓으세요.',a,moves,a.join('   ·   '),{coords:a.map((_,j)=>[3*(j-2),0]),lit:h.map((_,j)=>j)});
  }
  case 20:{
   const a=['2a','0a','2b','1a','0b','1b'];
   return stage('The morning rush','아침의 주문','Serve tickets by increasing number. Keep the original arrival order within ties, a before b.','번호순으로 음료를 서빙하세요. 같은 번호는 접수 순서 a, b를 유지하세요.',a,a.map((_,i)=>i).sort((j,k)=>+a[j][0]-a[k][0]),history(a),{path:h});
  }
  case 21:{
   const a=['8','4','12','2','6','10','14'],edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];
   return stage('The fifth leaf','다섯 번째 잎','Seek rank 5 in this search tree. Begin at the root, then compare with one plus the left subtree size.','root부터 시작해 left subtree 크기 + 1과 찾는 rank를 비교하세요. 다섯 번째 작은 key를 찾아갑니다.',a,[0,2,5],['Rank 5','Left size 3 · seek rank 1 on right','Left size 1 · seek rank 1 on left','Rank 5 = 10'][t],{coords:[[0,-4],[-3,0],[3,0],[-5,4],[-1.65,4],[1.65,4],[5,4]],links:linksToTrace(edges,h)});
  }
  case 22:{
   const a=[...'ABCDE'],edges=[[0,1],[1,2],[2,3],[3,4],[4,0],[1,3],[0,2]];
   const next=t===0?[0]:edges.filter(e=>e.includes(h.at(-1))).map(e=>e.find(v=>v!==h.at(-1))).filter(v=>t===5?v===0:!h.includes(v));
   return stage('The final lantern','마지막 등불','Find a Hamiltonian cycle. Start at A, use bridges, visit each other lantern once and return to A. Undo if stuck.','A에서 출발해 다리를 따라 다른 등불을 한 번씩만 거치고 A로 돌아오세요. 막히면 Undo로 되돌립니다.',a,Array(6).fill(next),history(a),{coords:[[0,4],[-4,1],[-2.6,-3.8],[2.6,-3.8],[4,1]],links:edges,path:h});
  }
  default:throw new RangeError('Unknown field quest');
 }
}
function remainingOnly(a,n=a.length){return a.slice(0,n).map((_,i)=>i).sort((i,j)=>a[i]-a[j])}
