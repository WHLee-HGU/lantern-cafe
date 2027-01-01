// Shared between the Worker and the renderer. World positions are absolute
// metres. The architect's drawing below is local to each arrival point.
export const rooms=[
 ['cafe','Lantern Café','등불 카페',-90,27,24],
 ['stars','Starlight Café','별빛 카페',-45,27,24],
 ['library','Willow Library','버들 도서관',0,26,26],
 ['academy','Highbell Hall','종탑 강의실',45,33,30],
 ['home','My Study','나의 서재',90,15,15]
].map(([id,name,ko,x,width,depth])=>({
 id,name,ko,x,z:99,width,depth,door:{x,z:104.7},
 ...(['stars','cafe'].includes(id)?{counter:{x:x-7.7,z:86.8}}:{}),
 ...(id==='academy'?{counter:{x:x-3.45,z:81.5}}:{}),
 ...(id==='home'?{desk:{x:x-2.32,z:93.92}}:{})
}));
export function roomAt(x,z){
 return rooms.find(r=>Math.abs(x-r.x)<=r.width/2&&z<=106&&z>=106-r.depth);
}

export const indoorSeats=[];
export const furniture={};
for(const r of rooms){
 const tables=[],chairs=[],casework=[],plants=[],couches=[];
 const plan=furniture[r.id]={tables,chairs,casework,plants,couches};
 const prefix='i'+(r.id==='stars'?'s':r.id[0]);
 const chair=(x,z,angle)=>{
  const id=prefix+chairs.length;
  chairs.push({x,z,angle,id});
  indoorSeats.push({id,site:r.id,x:r.x+x,z:r.z+z});
 };
 const shelf=(x,z,width,yaw=0)=>casework.push({x,z,width,yaw});
 const plant=(x,z,s=1)=>plants.push({x,z,s});
 const sofa=(x,z,angle)=>couches.push({x,z,angle});
 if(r.id==='cafe'||r.id==='stars'){
  for(const z of [-10.12,-6,-1.88,2.65])for(const x of [-8.82,-3.53,3.53,8.82]){
   if(z>0&&x===-3.53)continue;
   tables.push({x,z,w:1.52,d:1.52});
   chair(x-1.17,z,Math.PI/2);chair(x+1.17,z,-Math.PI/2);
  }
  plan.counter={x:-7.7,z:-14.22,w:7.74,d:1.6};
  plan.hearth={x:8.64,z:-16.95};
  shelf(-12.98,-6,5.16,Math.PI/2);shelf(12.98,-10,5.36,-Math.PI/2);
  shelf(-8.61,6.48,5.54,Math.PI);shelf(8.61,6.48,5.54,Math.PI);
  sofa(12.62,.5,-Math.PI/2);sofa(-12.62,1.45,Math.PI/2);
  for(const [x,z] of [[-12.38,-11.49],[-3.01,-15.84],[4.66,-15.9],[12.33,-15.9],[12.51,-3.96],[-12.4,5.85],[12.4,5.85]])plant(x,z);
 }else if(r.id==='library'){
  for(const x of [-5,5])for(const z of [-12,-3]){
   tables.push({x,z,w:1.95,d:6.33});
   for(const s of [-1,1])for(const delta of [-2.1,0,2.1])chair(x+1.38*s,z+delta,-s*Math.PI/2);
  }
  plan.hearth={x:7.83,z:-18.94};
  shelf(-8.18,-18.47,6.88);
  for(const s of [-1,1]){
   for(const z of [-14.8,-6,2.61])shelf(s*12.44,z,6.35,-s*Math.PI/2);
   shelf(s*8.62,6.48,5.52,Math.PI);
   sofa(s*4.7,4.98,Math.PI);
   for(const z of [-10.54,-1.52])plant(s*11.7,z);
   plant(s*3.86,-17.87);
  }
 }else if(r.id==='academy'){
  for(const z of [-14.3,-10.5,-6.7,-2.9])for(const s of [-1,1]){
   for(const u of [4.34,10.75])tables.push({x:u*s,z,w:5.94,d:.91});
   for(const u of [4.34,10.75])for(let j=0;j<4;j++)chair(s*(u+(j-1.5)*1.502),z+.97,Math.PI);
  }
  plan.counter={x:-3.45,z:-19.12,w:1.82,d:1.28};
  for(const s of [-1,1]){
   shelf(s*13.23,-22.48,4.92);shelf(s*9.1,6.48,6.73,Math.PI);
   for(const z of [-18.3,-9.21,.26,5.62])plant(s*15.5,z,1.2);
   plant(s*6.73,-21.47,1.29);
  }
 }else{
  tables.push({x:-2.32,z:-6.32,w:3.26,d:1.38});
  plan.hearth={x:4.14,z:-7.96};
  sofa(6.5,-.63,-Math.PI/2);
  shelf(-6.98,-3.89,5.69,Math.PI/2);shelf(-6.98,2.41,5.18,Math.PI/2);
  shelf(4.56,6.49,4.68,Math.PI);
  plant(-4.87,-7.12);plant(6.56,-4.54);plant(6.48,4.21);
 }
}

// Low tables stop a player's feet, but don't shorten a camera boom which
// passes above them. Tall furniture blocks both camera and player.
function open(x,z,eye){
 const r=roomAt(x,z);if(!r)return false;
 x-=r.x;z-=r.z;
 const margin=eye?.19:.47;
 if(Math.abs(x)>r.width/2-margin||z>7-margin||z<7-r.depth+margin)return false;
 const f=furniture[r.id],pad=eye?.08:.21;
 const inside=(p,w,d)=>Math.abs(x-p.x)<w/2+pad&&Math.abs(z-p.z)<d/2+pad;
 const rotated=(p,w,d,a)=>Math.abs(Math.sin(a))>.5?inside(p,d,w):inside(p,w,d);
 if(f.hearth&&inside({...f.hearth,z:f.hearth.z+.65},4.25,1.42))return false;
 if(f.casework.some(p=>rotated(p,p.width,.98,p.yaw)))return false;
 if(f.plants.some(p=>(x-p.x)**2+(z-p.z)**2<(.415*p.s+pad)**2))return false;
 if(!eye){
  if(f.counter&&inside(f.counter,f.counter.w,f.counter.d))return false;
  if(f.couches.some(p=>rotated(p,3.15,1.2,p.angle)))return false;
  for(const p of f.tables)if(inside(p,p.w,p.d))return false;
 }
 return true;
}
export const indoorWalk=(x,z)=>open(x,z,false);
export const indoorCamera=(x,z)=>open(x,z,true);
