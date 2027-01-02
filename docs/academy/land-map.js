import {railOffset,verge} from './train-route.js';

// All positions are metres in the x-z ground plane. The server only needs
// seats & site IDs; navigation and drawing use the very same layout.
export const sites = [
 ['academy','Highbell Academy','종탑 아카데미',0,-31],
 ['cafe','Lantern Café','등불 카페',-16,-5],
 ['stars','Starlight Café','별빛 카페',19,20],
 ['library','Willow Library','버들 도서관',-19,19],
 ['market','Festival Market','축제 시장',-41,-15],
 ['garden','Time Garden','시간의 정원',15,-14],
 ['mill','Mirror Mill','거울 풍차',-42,16],
 ['lake','Lantern Lake','등불 호수',38,-10],
 ['woods','Whispering Woods','속삭이는 숲',23,-39],
 ['rail','Meadow Station','들꽃 역',0,36],
 ['tower','Star Observatory','별 관측소',-25,-40],
 ['mine','Amber Mine','호박석 광산',45,21]
].map(([id,name,ko,x,z])=>({id,name,ko,x,z}));

export const seats=[], courtyards=[], desks=[];
for(const [id,prefix,rows] of [['cafe','c',3],['stars','s',3],['library','l',2]]){
 const {x,z}=sites.find(p=>p.id===id);
 const count=rows===3?5:3;
 courtyards.push({id,x,z,w:rows===3?19:13,d:rows*3.2+1});
 for(let i=0;i<rows;i++)for(let j=0;j<count;j++){
  const dx=x+3.55*(j-(count-1)/2), dz=z-2.35-3.2*i;
  desks.push({site:id,x:dx,z:dz});
  for(const side of [-1,1]) seats.push({
   id:prefix+((i*count+j)*2+(side>0?1:0)),site:id,x:dx+side*1.02,z:dz
  });
 }
}

// The shore, islands, and bridges follow the eight vertices and nine
// undirected edges in the BFS lecture. The final plank joins the mainland.
export const islands=[29,36,43,50,29,36,43,50].map((x,i)=>({x,z:i<4?-25:-17,r:2.12,id:'rstuvwxy'[i]}));
export const bridges=[[0,1],[0,4],[1,5],[2,3],[2,5],[2,6],[3,6],[5,6],[6,7]]
 .map(([a,b])=>[islands[a],islands[b]]).concat([[islands[5],{x:38,z:-9.5}]]);
export function water(x,z){return ((x-39)/15.4)**2+((z+21)/11.2)**2<1}
export function segment2(x,z,a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
 return (x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
}
export const paths=[
 [2.05, [0,6],[0,0],[-.45,-3],[0,-7],[1,-10],[1.45,-14],[1.25,-18],[0,-23],[-.65,-27],[0,-31],[0,-35]],
 [1.65, [-.45,-3],[-5.6,-4.45],[-11,-4.6],[-16,-5],[-25,-4],[-31,-5],[-37,-9],[-41,-15],[-41,-18]],
 [1.45, [0,-7],[6,-8],[10,-10],[15,-14],[22,-13],[28,-10],[34,-9],[38,-10]],
 [1.32, [15,-14],[17,-21],[15,-27],[18,-34],[23,-39],[23,-43]],
 [1.6, [0,-31],[-10,-30],[-18,-34],[-25,-40],[-25,-43]],
 [1.4, [-25,-40],[-33,-37],[-36,-30],[-35,-23],[-32,-14],[-31,-5]],
 [1.45,[0,-31],[9,-30],[15,-27]],
 [1.4, [0,6],[-1,11],[.5,16],[1,20],[-2,24],[-7.6,27],[-9,31],[-7.2,35],[0,36],[0,40]],
 [1.5, [-41,-15],[-45,-8],[-47,3],[-42,16],[-35,19],[-26,20],[-19,19],[-11,21],[-6,20],[1,20],[9,19],[19,20],[29,21],[38,22],[45,21],[45,17]],
 [1.5, [38,-10],[39,-3],[38,5],[38,13],[45,21]],
 [1.3, [-16,-5],[-19,-1],[-23,2],[-28,7],[-28,14],[-26,20]],
 [1.4, [15,-14],[12,-7],[10,0],[8,6],[7,12],[9,19]]
].map(([width,...p])=>({width,points:p.map(([x,z])=>({x,z}))}));

// Deterministic map for walking, camera obstruction and placing detail.
// [x centre, z centre, width, depth] including the stone edging.
export const buildings=[
 [0,-39.8,23.1,8.25],[-16,-18.3,14,6.25],[19,6.7,14,6.25],[-19,8.8,12,5.7],
 [-41,-20.5,10.8,5.7],[-42,10.8,5.6,5.6],[0,31,12,4.5],[-25,-46,5.8,5.8],
 [45,11,13.5,10],[-11.6,-36.6,4.9,4.9],[11.6,-36.6,4.9,4.9]
];
export const poles=[
 [-3,-5.8],[3.7,-11.2],[-4,-.2],[-3.6,-15.2],[-3,-24],[3,-24],
 [-7.8,-2.2],[-24,-2.7],[-11,23],[-27,22],[11,22.8],[27,23],
 [35,-7.6],[41,-8.2],[11.7,-15],[18.3,-15],[20.4,-41],[25.6,-41],
 [-5,36],[5,36],[-28,-39],[-22,-39],[-44.2,16.9],[-38,-14.4]
];
export function seed(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
export function nearRoad(x,z,margin=0){
 for(const {width,points} of paths)for(let i=1;i<points.length;i++)
  if(segment2(x,z,points[i-1],points[i])<(width+margin)**2)return true;
 return false;
}
export function inPatio(x,z){
 return courtyards.some(p=>Math.abs(x-p.x)<p.w*.5+.45&&z>p.z-p.d-.6&&z<p.z+1);
}
export function facade(x,z,pad=.35){
 return buildings.some(([a,b,w,d])=>Math.abs(x-a)<w*.5+pad&&Math.abs(z-b)<d*.5+pad)
   || Math.abs(x+41)<5.1+pad&&Math.abs(z+17.04)<.61+pad;
}
export const trees=[
 [-5.5,-2.2,1.15],[6.2,-3.4,1.2],[-7.6,-11.8,.84],[4.8,-18.6,.86],[-5.75,-22.6,1.11],
 [-8.8,-27.3,.9],[7.8,-26,1.07],[6.3,3.4,.8],[-8,4,1.1],[-29,-12,1.02],
 [23,-18,1.14],[41,-5,.78],[30.7,-5,.72],[10.7,-21.3,.85],[18.5,-21.2,.87],
 [12.4,-17.3,.72],[17.4,-17.3,.6],[-12.4,5.4,.78],[-26.5,6.5,1.14],
 [-29.5,12,.88],[30,13,1.1],[29,6,.93],[6,25,.92],[-5.8,26,1.1]
];
// A visible clearing down the centre and a thickening fringe near the hills.
const rnd=seed(31298);
for(let i=0;i<980&&trees.length<195;i++){
 const x=rnd()*110-55,z=rnd()*98-49,r=.68+rnd()*.68;
 if(Math.abs(x)<9&&z>-32&&z<7 || Math.abs(x)<24&&z<-24&&z>-44 ||
    x>8&&x<22&&z<-10&&z>-25 || x>-32&&x<10&&z>33&&z<41 || Math.abs(x+14.5)<11.55&&Math.abs(z-40.5)<3.59||
    x>20&&z<-36&&x<26 || water(x,z)||nearRoad(x,z,1.5)||inPatio(x,z)||facade(x,z,2.25))continue;
 if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<17.6)||poles.some(([a,b])=>(x-a)**2+(z-b)**2<4))continue;
 if(sites.some(site=>Math.abs(site.x-x)<2.5&&z>site.z+1&&z<site.z+7.2))continue;
 trees.push([x,z,r]);
}
// Move trees beside the line out past the carriage camera. Keep the seeded
// order so trees elsewhere retain the same branches and colours.
for(const tree of trees){
 const [x,z,r]=tree;
 if(railOffset(x,z)>-2.2-3.6*r){
  const p=verge(x,z,6.6+3.65*r+2*Math.sin(x+z)**2);
  tree[0]=p.x;tree[1]=p.z;
 }
}
const fenceEnds=[-1,1].map(s=>[{x:s*3.4,z:-9.24},{x:s*4.225,z:-18.69}]);
const posts=[...poles,[36,-10.54],[40,-10.54],...islands.map(({x,z},i)=>[x-1.07,z+(i<4?-1.03:1.03)])];
export function cameraRoom(x,z){
 if(facade(x,z,.17))return false;
 for(const [a,b,size] of trees)if((x-a)**2+(z-b)**2<((a>16&&b<-31?1.48:.38)*size)**2)return false;
 for(const [a,b] of posts)if((x-a)**2+(z-b)**2<.19**2)return false;
 return true;
}
export function worldBound(x,z){
 return (Math.abs(x)<=55.25&&Math.abs(z)<=49.5)||railOffset(x,z)<=3.75;
}
export function walkable(x,z){
 if(!worldBound(x,z)||facade(x,z))return false;
 if(water(x,z)&&!islands.some(p=>(x-p.x)**2+(z-p.z)**2<(p.r-.11)**2)&&
     !bridges.some(([a,b])=>segment2(x,z,a,b)<.84**2))return false;
 for(const [a,b,s] of trees)if((x-a)**2+(z-b)**2<(.32*s+.3)**2)return false;
 for(const [a,b] of posts)if((x-a)**2+(z-b)**2<.44**2)return false;
 for(const [a,b] of fenceEnds)if(segment2(x,z,a,b)<.34**2)return false;
 for(let i=0;i<5;i++)if((x-9.35-i*.064)**2+(z+12+i*2.2)**2<.91**2)return false;
 for(const p of desks)if(Math.abs(x-p.x)<.92&&Math.abs(z-p.z)<.75)return false;
 return true;
}
