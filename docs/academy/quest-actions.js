import {trial} from './trials.js';

// A visit records only verified algorithm steps. Picking up cargo, setting
// the first end of a rail and inspecting a key are local to this walk.
const radial=(n,x,z,phase=0)=>Array.from({length:n},(_,i)=>[x*Math.sin(i*2*Math.PI/n+phase),z*Math.cos(i*2*Math.PI/n+phase)]);
const positions={
 0:[[-5,-2],[-2,-3.6],[1,-3.6],[4.8,-2],[-4,2],[0,2.8],[4,2]],
 1:[-5,-2.5,0,2.5,5].map(x=>[x,0]),
 2:radial(7,5.2,4.2),4:radial(6,5,3.7,Math.PI/6),
 5:[[-3,-3],[3,-3],[-5,1],[-1.8,1],[1.8,1],[5,1]],
 7:[[-4,-2.7],[0,-2.7],[4,-2.7],[-4,1.7],[0,1.7],[4,1.7]],
 8:[[-4,-2],[0,-2],[4,-2],[0,2.8]],
 9:[[-4.8,.4],[-1.6,.4],[1.6,.4],[4.8,.4],[-3.9,-3.6],[3.9,-3.6]],
 12:[[0,-4],[-3,-1],[3,-1],[-5,2.6],[-1.2,2.6],[3,2.6]],
 15:[[-4,-2.8],[4,-2.8],[-4,2.8],[4,2.8]],
 17:[[0,-3.4],[4,0],[-4,0],[0,3.5]],
 19:[-5,-2.5,0,2.5,5].map(x=>[x,0]),
 20:[[-4,-3],[0,-3],[4,-3],[-4,.6],[0,.6],[4,.6]]
};
export const rails=[[0,1,4],[0,2,1],[1,2,2],[1,3,6],[2,3,3],[0,3,8]];
export const bridgeQuest=i=>[10,11,12,14,16,21,22].includes(i);
const setText=(a,goal,guide)=>Object.assign(a,{goal,guide});
export function fieldBoard(q){
 const {i,h,hand}=q,t=h.length;
 const a=trial(i,h);
 a.pads.forEach((p,id)=>{
  if(positions[i]?.[id])[p.x,p.z]=positions[i][id];
 });
 if(i===3){
  a.links=[];a.heads=[];
  for(let row=0;row<2;row++){
   let left=0;
   for(const p of a.pads.slice(row*4,row*4+4)){
    if(p.lit){p.x=(h.indexOf(p.id)-3.5)*1.23;p.z=4.55}
    else{
     if(!left){a.heads[row]=p.id;p.active=true}
     p.x=row?3.25:-3.25;p.z=2-1.9*left++;
    }
   }
  }
  setText(a,'Run the two belts. Feed the smaller front sack into the mill.','두 벨트 맨 앞의 자루 중 작은 값을 골라 풍차에 넣으세요.');
  a.detail='Output  ·  '+(h.map(j=>a.pads[j].label).join('  ›  ')||'Empty');
 }
 if(i===9||i===20){
  const mine=i===9,loading=mine?t<2:t<6;
  a.path=[];
  const label=mine?'Cart':'Counter';
  const cargo=a.pads[hand];
  const drop={id:6,x:0,z:3.75,label:cargo?(mine?'Load ':'Serve ')+cargo.label.split(' ')[0]:label,lit:!loading,active:!!cargo};
  a.pads.push(drop);
  a.cargo=loading;a.drop=drop;
  if(cargo){a.valid=[6];cargo.active=true}
  if(mine){
   const weight=h.reduce((n,k)=>n+(k<2?k+2:0),0),value=h.reduce((n,k)=>n+(k<2?k+3:0),0);
   a.detail='Cart  ·  '+weight+'/5 kg   ·   '+value+'/7 ★'+(cargo?'   ·   Carrying '+cargo.label:'');
   if(loading)setText(a,cargo?'Take the amber to the cart. Tap Load to deposit it.':'Mine 7 stars in 5 kg. Pick a crystal, then bring it to the cart.','5 kg에 별 7개를 실으세요. 보석을 고르고 아래의 광차를 눌러 실으세요.');
   else setText(a,'Seal both tunnels with the levers. Neither C nor D can beat 7 stars in 5 kg.','C, D로는 5 kg에 별 7개를 넘을 수 없습니다. 두 레버로 갱도를 닫아 prune하세요.');
  }else{
   setText(a,cargo?'Serve '+cargo.label+' at the counter.':'Deliver drinks in number order. For a tie, serve a before b.','번호 순서대로 음료를 집어 카운터에 전달하세요. 같은 번호는 a가 먼저예요.');
   a.detail='Served  ·  '+(a.detail||'None')+(cargo?'   ·   Carrying '+cargo.label:'');
  }
 }
 if(i===15){
  const [u,v]=rails[a.valid[0]]||[];
  a.pads=positions[15].map(([x,z],id)=>({id,x,z,label:'ABCD'[id],active:hand===id,lit:h.some(j=>rails[j].slice(0,2).includes(id))}));
  a.links=rails.map(([x,y],j)=>[x,y,h.includes(j)]);
  a.valid=a.done?[]:hand==null?[u,v]:[hand===u?v:u];
  setText(a,hand==null?'Build the cheapest rail joining separate lines. Drag between stations or tap both.':'Connect '+a.pads[hand].label+' to the other station.','Kruskal로 서로 다른 component를 잇는 최소 비용의 두 역을 드래그하거나 차례로 누르세요.');
  a.detail='AB 4 · AC 1 · BC 2 · BD 6 · CD 3 · AD 8  |  '+a.detail;
 }
 if(i===19&&!a.done){
  const scan=q.scan??(h.length?h.at(-1)+1:0);
  a.scan=scan;a.pads[scan].active=true;
  // The scan includes greater keys that do not produce a swap in the shared journal.
  a.valid=[scan];
  setText(a,scan<4?'Sort '+a.pads[scan].label+' against pivot 5. Send smaller keys left and keep larger keys on the right.':'Place the pivot at the boundary between the two groups.','표시된 자루를 pivot 5와 비교하세요. 작으면 왼쪽으로 보내고 크면 오른쪽에 두세요. 마지막으로 pivot을 배치하세요.');
 }
 if(i===2)setText(a,'Water the garden from slowest to fastest growth for large n.','n이 아주 클 때 증가율이 낮은 꽃부터 물을 주세요.');
 if(i===4){a.name='The memory archive';a.ko='기억의 서고';setText(a,'Restore F(2) to F(7). Open the book whose value is the sum of the last two.','직전 두 값의 합이 적힌 책을 열어 F(2)부터 F(7)까지 복원하세요.')}
 if(i===1){a.pads[4-t].active=true;setText(a,'Slide 12 into place. Drag its label to its larger left neighbor or tap that neighbor.','12를 왼쪽의 더 큰 책으로 드래그하거나 그 책을 눌러 두 책의 위치를 바꾸세요.')}
 if(i===18){
  a.pads[h.at(-1)??0].active=true;
  setText(a,'Sink 2 to restore the max-heap. Drag its label onto the larger child or tap that child.','Max-heap을 복구하세요. 2의 이름표를 큰 자식에 끌어 놓거나 그 자식을 누르세요.');
 }
 if(i===6)setText(a,'Trace the LCS of CAT and CUT. Drag between matching letters or tap back, then front.','CAT과 CUT의 LCS를 그리세요. 같은 글자끼리 드래그하거나 뒤에서 앞으로 차례로 누르세요.');
 if(i===8)setText(a,'Pair the two lowest frequencies. Drag between bells or tap both, then repeat with the new bell.','가장 작은 frequency 두 개를 드래그하거나 차례로 누르세요. 새로운 종으로 반복하세요.');
 if(i===6&&t%2)a.pads[h.at(-1)].active=true;
 return a;
}
export function attempt(q,id){
 const {i,h,board:a}=q;
 if(a.done||!a.pads[id])return false;
 if(!a.valid.includes(id))return false;
 if(i===19&&id<4&&+a.pads[id].label>5)return false;
 if(a.cargo||i===15){
  if(q.hand==null){q.hand=id;return true}
  id=i===15?rails.findIndex(([x,y])=>x===Math.min(id,q.hand)&&y===Math.max(id,q.hand)):q.hand;
  q.hand=null;
 }
 if(i===19)q.scan=id+1;
 h.push(id);return true;
}
export function divert(q,left){
 const {board:a}=q;
 if(q.i!==19||a.done||a.scan>=4||(+a.pads[a.scan].label<5)!==left)return false;
 if(left)return attempt(q,a.scan);
 q.scan=a.scan+1;return true;
}
// A drag is an alternative to two taps. Check both ends on a copy so
// missing the destination cannot partially advance a student's journal.
export function dragSteps(q,from,to){
 const {i,board:a,h}=q;
 if(a.done||from===to||!a.pads[from]||!a.pads[to])return [];
 if(i===1||i===18){
  const id=a.pads[from].active?to:a.pads[to].active?from:null;
  return a.valid.includes(id)?[id]:[];
 }
 if(![6,8,15].includes(i))return [];
 if(i===15?q.hand!=null:h.length%2){
  const first=i===15?q.hand:h.at(-1);
  return first===from&&a.valid.includes(to)?[to]:[];
 }
 const probe={...q,h:h.slice()};
 if(!attempt(probe,from))return [];
 probe.board=fieldBoard(probe);
 return attempt(probe,to)?[from,to]:[];
}
export function rewind(q){
 if(q.hand!=null)q.hand=null;
 else if(q.i===19){
  const n=(q.scan??q.board.scan)-1;
  if(n===q.h.at(-1))q.h.pop();
  q.scan=Math.max(0,n);
 }else q.h.pop();
}
export function miss(q,id){
 const {i,board:a}=q;
 if(q.hand!=null&&a.cargo)return ['Hands full. Deliver your cargo first, or use Undo.','먼저 전달하거나 Undo로 내려놓으세요.'];
 if(i===3)return a.heads.includes(id)?['The opposite belt has a smaller front sack.','반대쪽 벨트의 맨 앞 값이 더 작아요.']:['Only the front sacks can enter the mill.','맨 앞의 자루만 넣을 수 있어요.'];
 if(i===9&&a.cargo&&id<4&&id>=2)return ['The lightest other crystal is 2 kg. Can this branch reach 7 stars?','다른 보석은 최소 2 kg입니다. 이 선택으로 별 7개를 채울 수 있을까요?'];
 if(i===9)return a.cargo?['Pick an unmined crystal before sealing the tunnels.','갱도를 닫기 전 아직 채굴하지 않은 보석을 고르세요.']:['Pull the remaining tunnel lever.','아직 열려 있는 갱도의 레버를 당기세요.'];
 if(i===15)return ['Check the cheapest unused rail between different components.','서로 다른 component를 연결하는 최소 비용의 선로를 확인하세요.'];
 if(i===19)return ['Compare the highlighted sack with 5. Use the two gates in the panel.','표시한 자루를 5와 비교하고 위 두 버튼 중 하나를 누르세요.'];
 if(i===20)return ['Check the lowest ticket number, then its arrival letter.','가장 낮은 번호와 도착 순서를 확인하세요.'];
 if(i===18)return ['Compare both children before lifting the larger crystal.','두 자식의 값을 비교한 다음 더 큰 수정을 올리세요.'];
 return a.valid.length?['That move breaks the rule. Try again or use Hint.','조건이 맞지 않습니다. Hint로 다음 수를 확인하세요.']:['No route from here. Undo a step.','막다른 길입니다. 한 단계 되돌리세요.'];
}

// Stay on connected paths when automatically walking between islands or trees.
export function route(board,actor,target){
 const {pads,links}=board;
 const dist=p=>Math.hypot(actor.x-p.x,actor.z-p.z);
 const from=pads.reduce((a,b)=>dist(a)<dist(b)?a:b).id;
 const queue=[[from]],seen=new Set([from]);
 while(queue.length){
  const path=queue.shift(),id=path.at(-1);
  if(id===target.id)return path.map(j=>pads[j]);
  for(const [a,b] of links){
   const next=id===a?b:id===b?a:null;
   if(next==null||seen.has(next))continue;
   seen.add(next);queue.push([...path,next]);
  }
 }
 return [target];
}
export function onBridge(board,x,z){
 if(board.pads.some(p=>Math.hypot(x-p.x,z-p.z)<.98))return true;
 return board.links.some(([a,b])=>{
  const p=board.pads[a],r=board.pads[b],dx=r.x-p.x,dz=r.z-p.z;
  const t=Math.min(1,Math.max(0,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-p.x-t*dx,z-p.z-t*dz)<.48;
 });
}
