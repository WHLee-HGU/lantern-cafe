const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// One shared set of walkable surfaces for both pointer paths and the joystick.
// Leave a margin at the sides of each bridge, with overlap at every landing.
const baseDecks=[
 [-9.61,-7.57,9.61,7.57],[-9.61,40.43,9.61,55.57],
 [-24.6,-1.47,24.6,1.47],[-1.85,7,1.85,41],
 [-10.7,14.53,10.7,17.47],[-10.7,30.53,10.7,33.47]
];
for(const x of [-20,20]){
 for(const z of [16,32])baseDecks.push([x-9.61,z-7.57,x+9.61,z+7.57]);
 baseDecks.push([x-2.14,23,x+2.14,25]);
}
// Rear plinths live at the far rim of the lesson decks. The central four
// metres remain unobstructed. The same footprints guide the orbit camera.
export function lessonProps(extraIslands){
 const props=[];
 for(const {x,z,id} of extraIslands){
  const side=Math.sign(x);
  if(id==='wall'||id==='dp'){
   for(const d of [-2.21,-1.1,0,1.1,2.21])props.push([x+side*4.96,z+d,.506]);
   if(id==='wall')for(const s of [-1,1])props.push([x+side*3.86,z+s*3.24,.75]);
  }else if(id==='routes')props.push([x+side*4.96,z,.896]);
  else if(id==='merge'){
   props.push([x+side*4.96,z,.394]);
   for(const s of [-1,1])props.push([x+side*4.41,z+s*2.48,.15]);
  }
 }
 return props;
}
export function createTrails(tables,seats,blocks,islands,extraIslands=[]){
 const decks=baseDecks.slice();
 const land=[{x:-31,z:0,r:7.08},{x:31,z:0,r:7.08}];
 for(const island of extraIslands){
  const {x,z,r}=island;
  land.push({x,z,r:r-.30});
  const edge=Math.sign(x)*29.3;
  decks.push([Math.min(edge,x),z-1.37,Math.max(edge,x),z+1.37]);
 }
 const circles=[
  ...tables.map(t=>[t.x,t.z,t.r+.27]),
  ...seats.map(s=>[s.x,s.z,.49]),
  ...[...islands,...lessonProps(extraIslands)].map(([x,z,r])=>[x,z,r+.28])
 ];
 const obstacles=blocks.map(([l,t,r,b])=>[l-.26,t-.26,r+.26,b+.26]);
 function canWalk(x,z,margin=0){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  let deck=false;
  for(const p of land)if((x-p.x)**2+(z-p.z)**2<p.r*p.r){deck=true;break}
  for(let i=0;!deck&&i<decks.length;i++){
   const q=decks[i];deck=x>q[0]&&x<q[2]&&z>q[1]&&z<q[3];
  }
  if(!deck)return false;
  for(let i=0;i<circles.length;i++){
   const c=circles[i];if((c[0]-x)**2+(c[1]-z)**2<(c[2]+margin)**2)return false;
  }
  for(let i=0;i<obstacles.length;i++){
   const q=obstacles[i];if(x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3])return false;
  }
  return true;
 }
 const pitch=.25,mid=Math.ceil(Math.max(...land.map(p=>Math.abs(p.x)+p.r+1))/pitch);
 const cols=2*mid+1,rows=265,size=cols*rows;
 const cell=(x,z)=>Math.round(x/pitch+mid)+cols*Math.round(z/pitch+32);
 const pos=i=>({x:(i%cols-mid)*pitch,z:(Math.floor(i/cols)-32)*pitch});
 const pass=new Uint8Array(size);
 for(let i=0;i<size;i++){const p=pos(i);pass[i]=+canWalk(p.x,p.z,.018)}
 function nearest(p){
  if(canWalk(p.x,p.z))return {x:p.x,z:p.z};
  let best=Infinity,q={x:0,z:2.3};
  for(let i=0;i<size;i++)if(pass[i]){
   const a=pos(i),d=(p.x-a.x)**2+(p.z-a.z)**2;
   if(d<best){best=d;q=a}
  }
  return q;
 }
 function clear(a,b){
  // Intersect the complete segment with the walkable surfaces. A sampled
  // segment can miss the very short gap at a bridge or bookcase corner.
  const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
  if(len<1e-12)return true;
  function box(l,t,r,bottom){
   let s=0,e=1;
   if(!dx){if(a.x<l||a.x>r)return null}
   else{s=Math.max(s,((dx>0?l:r)-a.x)/dx);e=Math.min(e,((dx>0?r:l)-a.x)/dx)}
   if(!dz){if(a.z<t||a.z>bottom)return null}
   else{s=Math.max(s,((dz>0?t:bottom)-a.z)/dz);e=Math.min(e,((dz>0?bottom:t)-a.z)/dz)}
   return s<=e?[s,e]:null;
  }
  for(let i=0;i<obstacles.length;i++){
   const q=obstacles[i];if(box(q[0],q[1],q[2],q[3]))return false;
  }
  for(let i=0;i<circles.length;i++){
   const cx=circles[i][0],cz=circles[i][1],r=circles[i][2];
   const k=Math.min(1,Math.max(0,((cx-a.x)*dx+(cz-a.z)*dz)/len));
   if((a.x+k*dx-cx)**2+(a.z+k*dz-cz)**2<r*r)return false;
  }
  const spans=[];
  for(const rect of decks){
   const part=box(...rect);if(part)spans.push(part);
  }
  for(const p of land){
   const t=((p.x-a.x)*dx+(p.z-a.z)*dz)/len;
   const offset=(p.r*p.r-(a.x+dx*t-p.x)**2-(a.z+dz*t-p.z)**2)/len;
   if(offset>0)spans.push([t-Math.sqrt(offset),t+Math.sqrt(offset)]);
  }
  let end=0;
  for(const [s,e] of spans.sort((i,j)=>i[0]-j[0])){
   if(s>end)break;end=Math.max(end,e);
  }
  return end>=1-1e-8;
 }
 function node(p){
  const center=cell(p.x,p.z);
  if(pass[center]&&clear(p,pos(center)))return center;
  for(let r=1;r<=4;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
   const k=center+i+j*cols;if(pass[k]&&clear(p,pos(k)))return k;
  }
  return -1;
 }
 // Reuse the search buffers across long walks. The heap only contains cells
 // discovered in this search, so selecting another chair costs no map rebuild.
 const prev=new Int32Array(size),score=new Float64Array(size),visited=new Uint32Array(size);
 const cost=new Float64Array(size),heap=new Int32Array(size),slot=new Int32Array(size);
 let generation=0,length=0;
 function queue(v,at){
  while(at>0){
   const p=(at-1)>>1;if(cost[heap[p]]<=cost[v])break;
   heap[at]=heap[p];slot[heap[at]]=at;at=p;
  }
  heap[at]=v;slot[v]=at;
 }
 function pop(){
  const u=heap[0],v=heap[--length];let i=0;
  while(2*i+1<length){
   let child=2*i+1;
   if(child+1<length&&cost[heap[child+1]]<cost[heap[child]])child++;
   if(cost[v]<=cost[heap[child]])break;
   heap[i]=heap[child];slot[heap[i]]=i;i=child;
  }
  if(length){heap[i]=v;slot[v]=i}
  slot[u]=-1;return u;
 }
 // Search a quarter-metre grid, then straighten each unobstructed segment.
 function path(from,destination){
  const target=nearest(destination);
  if(clear(from,target))return [target];
  const start=node(from),end=node(target);
  if(start<0||end<0)return [];
  generation++;length=0;
  const ex=end%cols,ez=Math.floor(end/cols);
  visited[start]=generation;score[start]=cost[start]=0;prev[start]=-1;queue(start,length++);
  while(length){
   const u=pop();
   if(u===end)break;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const v=u+i+j*cols;
    const seen=visited[v]===generation;
    if(!pass[v]||(seen&&slot[v]===-1)||(!pass[u+i]||!pass[u+j*cols]))continue;
    const g=score[u]+(i*j?Math.SQRT2:1);
    if(seen&&g>=score[v])continue;
    const dx=Math.abs(v%cols-ex),dz=Math.abs(Math.floor(v/cols)-ez);
    score[v]=g;cost[v]=g+Math.max(dx,dz)+(Math.SQRT2-1)*Math.min(dx,dz);prev[v]=u;
    visited[v]=generation;queue(v,seen?slot[v]:length++);
   }
  }
  if(visited[end]!==generation)return [];
  const reverse=[target];
  for(let v=end,last=0;v>=0;v=prev[v]){
   const dir=v-prev[v];
   if(dir!==last||v===start)reverse.push(pos(v));
   last=dir;
  }
  const route=[];let p=from;
  while(reverse.length){
   let i=0;while(i<reverse.length-1&&!clear(p,reverse[i]))i++;
   p=reverse[i];route.push(p);reverse.length=i;
  }
  return route;
 }
 function step(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
  for(let i=0;i<n;i++){
   if(canWalk(p.x+dx/n,p.z))p.x+=dx/n;
   if(canWalk(p.x,p.z+dz/n))p.z+=dz/n;
  }
 }
 return {canWalk,nearest,path,step};
}
