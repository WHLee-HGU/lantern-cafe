const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function createTrails(tables,seats,blocks,islands){
 const circles=[
  ...tables.map(t=>[t.x,t.z,t.r+.27]),
  ...seats.map(s=>[s.x,s.z,.49]),
  ...islands.map(([x,z,r])=>[x,z,r+.28])
 ];
 function canWalk(x,z){
  const u=Math.abs(x),v=Math.abs(z);
  if(!((u<9.61&&v<7.57)||(u<24.6&&v<1.47)||((u-31)**2+z*z<7.08**2)))return false;
  for(const [cx,cz,r] of circles)if((cx-x)**2+(cz-z)**2<r*r)return false;
  for(const [l,t,r,b] of blocks)if(x>l-.26&&x<r+.26&&z>t-.26&&z<b+.26)return false;
  return true;
 }
 const pitch=.25,cols=313,rows=65,size=cols*rows;
 const cell=(x,z)=>Math.round(x/pitch+156)+cols*Math.round(z/pitch+32);
 const pos=i=>({x:(i%cols-156)*pitch,z:(Math.floor(i/cols)-32)*pitch});
 const pass=new Uint8Array(size);
 for(let i=0;i<size;i++){const p=pos(i);pass[i]=+canWalk(p.x,p.z)}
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
  for(const [l,t,r,h] of blocks)if(box(l-.26,t-.26,r+.26,h+.26))return false;
  for(const [cx,cz,r] of circles){
   const k=Math.min(1,Math.max(0,((cx-a.x)*dx+(cz-a.z)*dz)/len));
   if((a.x+k*dx-cx)**2+(a.z+k*dz-cz)**2<r*r)return false;
  }
  const spans=[box(-9.61,-7.57,9.61,7.57),box(-24.6,-1.47,24.6,1.47)].filter(Boolean);
  for(const cx of [-31,31]){
   const t=((cx-a.x)*dx-a.z*dz)/len;
   const offset=(7.08**2-(a.x+dx*t-cx)**2-(a.z+dz*t)**2)/len;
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
 // Search a quarter-metre grid, then straighten each unobstructed segment.
 function path(from,destination){
  const target=nearest(destination);
  if(clear(from,target))return [target];
  const start=node(from),end=node(target);
  if(start<0||end<0)return [];
  const prev=new Int32Array(size).fill(-1),score=new Float32Array(size).fill(Infinity);
  const cost=new Float32Array(size),open=[start],state=new Uint8Array(size);
  state[start]=1;score[start]=0;
  while(open.length){
   let at=0;
   for(let i=1;i<open.length;i++)if(cost[open[i]]<cost[open[at]])at=i;
   const u=open[at];open[at]=open.at(-1);open.pop();
   if(u===end)break;
   state[u]=2;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const v=u+i+j*cols;
    if(!pass[v]||state[v]===2||(!pass[u+i]||!pass[u+j*cols]))continue;
    const g=score[u]+(i*j?Math.SQRT2:1);
    if(g>=score[v])continue;
    score[v]=g;cost[v]=g+dist(pos(v),target)/pitch;prev[v]=u;
    if(!state[v]){state[v]=1;open.push(v)}
   }
  }
  if(prev[end]===-1&&start!==end)return [];
  const reverse=[target];
  for(let v=end;v>=0;v=prev[v])reverse.push(pos(v));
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
