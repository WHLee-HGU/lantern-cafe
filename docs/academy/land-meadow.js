import * as T from '../vendor/three.module.min.js';
import {benches,keepsakes,noticeBoard} from './valley.js';
import {railOffset,trainPose,lapLength} from './train-route.js';
import {paper} from '../paper.js';
import {seed,paths,water,inPatio,facade,buildings,courtyards,desks,seats,trees,poles} from './land-map.js?v=21';

const {PI,sin,cos}=Math, tau=2*PI;
// Paint the ground once at load. A shared colour map costs a single lookup at
// runtime, even under the eaves, tree shadows and hundreds of little stones.
export function lawn(root,mobile){
 const rng=seed(16447);
 const width=132,pixels=mobile?1536:2048;
 const canvas=globalThis.document?.createElement('canvas');
 const g=canvas?.getContext('2d');
 if(!g){
  const floor=new T.Mesh(new T.PlaneGeometry(width,width),paper({color:0x93b779}));
  floor.rotation.x=-PI/2;root.add(floor);return;
 }
 canvas.width=canvas.height=pixels;
 g.scale(pixels/width,pixels/width);g.translate(width/2,width/2);
 function oval(x,z,w,d,c,spin=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,z,w,d,spin,0,tau);g.fill();
 }
 function wash(x,z,w,d,c){
  g.save();g.translate(x,z);g.scale(w,d);
  const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,'transparent');
  g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
 }
 g.fillStyle='#82ad73';g.fillRect(-66,-66,132,132);
 for(let i=0;i<460;i++)wash(rng()*132-66,rng()*132-66,3+rng()*7,2+rng()*7,
  ['#407e62ba','#d0d173a6','#c7d47891','#69a472d8','#207c777b'][i%5]);
 for(let i=0;i<14500;i++){
  const x=rng()*132-66,z=rng()*132-66;
  oval(x,z,.08+rng()*.46,.025+rng()*.18,i%3?'#e7e48c26':'#27674d25',rng()-.5);
 }
 g.lineCap=g.lineJoin='round';
 for(const [off,c] of [[.43,'#61835f61'],[.24,'#bdb56c'],[.06,'#d9ba7c'],[-.12,'#eecb92'],[-.4,'#f1d19c']]){
  for(const {width,points} of paths){
   g.lineWidth=(width+off)*2;g.strokeStyle=c;g.beginPath();
   points.forEach(({x,z})=>g.lineTo(x,z));g.stroke();
  }
 }
 for(const {width,points} of paths)for(let i=1;i<points.length;i++){
  const a=points[i-1],dx=points[i].x-a.x,dz=points[i].z-a.z,n=Math.hypot(dx,dz);
  for(let j=0;j<35*n;j++){
   const t=rng(),k=(rng()-.5)*2.4*width/n;
   oval(a.x+dx*t+dz*k,a.z+dz*t-dx*k,.02+rng()*.19,.02+rng()*.08,j%3?'#ffefc449':'#a56b5038',rng()-.5);
  }
  for(let j=0;j<n*1.3;j++){
   const t=rng(),k=(rng()-.5)*width/n;
   oval(a.x+dx*t+dz*k,a.z+dz*t-dx*k,.19+rng()*.34,.12+rng()*.19,'#fff1c43a');
  }
 }
 // Eight islands and connecting planks are real geometry above this water.
 oval(39,-21,15.9,11.7,'#cbc17e');oval(39,-21,15.4,11.2,'#99d5ba');
 oval(39,-21,14.9,10.75,'#73bfb0');oval(39,-21,14.4,10.25,'#5cb5b1');
 wash(39,-21,13.4,10.25,'#467facca');
 for(let i=0;i<1100;i++){
  const x=24+rng()*30,z=-32+rng()*22;
  if(water(x,z))oval(x,z,.1+rng()*.78,.015+rng()*.055,i%3?'#fffce237':'#40858864');
 }
 // Path at the entrance is edged by worn paving stones and a compass mosaic.
 for(const [x,z,r] of [[0,-31,4.2],[0,-7,2.4],[15,-14,3.2],[-41,-15,2.9],[0,36,3.25]]){
  oval(x,z,r+.1,r+.1,'#c49872');oval(x,z,r,r,'#ffdeab');oval(x,z,r*.89,r*.89,'#ce9a79');
  oval(x,z,r*.856,r*.856,'#ecd2ac');oval(x,z,r*.67,r*.67,'#b7a583');oval(x,z,r*.644,r*.644,'#e8c59c');
  g.save();g.translate(x,z);
  for(let j=0;j<24;j++){
   g.rotate(tau/24);
   oval(0,r*.945,.065,.07,j%3?'#d49057':'#8a805b');
  }
  for(let i=0;i<8;i++){
   const y=r*(i%2?.37:.59);
   g.rotate(PI/4);
   for(const s of [-1,1]){
    g.beginPath();g.moveTo(0,0);g.lineTo(s*r*.092,-r*.11);g.lineTo(0,-y);g.closePath();
    g.fillStyle=s>0?'#768e7c':'#faecc9';g.fill();
   }
  }
  g.restore();oval(x,z,.23,.23,'#ad714e');oval(x,z,.16,.16,'#ffcd79');
 }
 for(const {id,x,z,w,d} of courtyards){
  const left=x-w/2,top=z-d;
  const planks=id==='stars'?['#b9948c','#b59a99','#b3a0a1','#c4adaa']:['#d39a70','#d7a179','#e5ad7c','#dcad89'];
  g.fillStyle='#805c50';g.fillRect(left-.12,top-.12,w+.24,d+.48);
  for(let j=0;j<Math.ceil((d+.25)/.54);j++){
   for(let a=0;a<w;){
    const len=Math.min(w-a,1.7+rng()*2.3),b=top+j*.54;
    g.fillStyle=planks[Math.floor(rng()*4)];g.fillRect(left+a,b,len-.046,.5);
    g.fillStyle='#fbd9b37e';g.fillRect(left+a,b,len-.046,.05);
    a+=len;
   }
  }
 }
 for(const {x,z,site} of desks){
  const c=site==='library'?'#476460':site==='cafe'?'#9d5845':'#665376';
  oval(x,z,1.59,1.2,c);oval(x,z,1.52,1.13,'#dcbb83');oval(x,z,1.47,1.08,c);
  for(let i=0;i<20;i++)oval(x+1.36*cos(i*PI/10),z+.99*sin(i*PI/10),.032,.03,'#fff1ba');
  wash(x+.4,z-.23,1.62,1.25,'#372a33c3');
 }
 for(const {x,z} of benches)wash(x+.12,z,2.5,1.06,'#342b38d9');
 for(const {x,z} of [...keepsakes,noticeBoard])wash(x,z,.87,.75,'#253b36d0');
 for(const p of seats)wash(p.x+.13,p.z-.04,.78,.66,'#332332c2');
 for(const [x,z,w,d] of buildings){
  wash(x,z,w*.92,d*1.06,'#4c3239d6');wash(x+w*.3,z-d*.33,w*.87,d*1.15,'#25254b7b');
  for(let j=0;j<12;j++){
   g.fillStyle='#462c3511';g.fillRect(x-w/2-j*.06,z-d/2-j*.08,w+j*.12,d+j*.16);
  }
 }
 for(const [x,z] of poles)wash(x+.3,z-.21,.94,.73,'#382e3fac');
 for(const [x,z,s] of trees){
  wash(x,z,2.2*s,1.74*s,'#234040ad');
  wash(x+2.25*s,z-1.42*s,3.9*s,3.3*s,'#23444f94');
  for(let j=0;j<19;j++){
   const a=rng()*tau,r=rng()*2.8*s;
   oval(x+2.2*s+r*sin(a),z-1.3*s+r*cos(a),(.38+rng()*.76)*s,(.38+rng()*.58)*s,'#2138421e');
  }
 }
 // A strip of painted ballast under the sleepers. Keep flowers off the rails.
 g.beginPath();
 for(let i=0;i<360;i++){
  const {x,z}=trainPose(i*lapLength/360);
  g.lineTo(x,z);
 }
 g.closePath();
 for(const [w,tone] of [[3.33,'#4e574b80'],[3.06,'#ba9974'],[2.65,'#917867']]){
  g.strokeStyle=tone;g.lineWidth=w;g.stroke();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width),paper({map:tex,depth:.75,scale:.21,lift:.046}));
 mesh.rotation.x=-PI/2;mesh.name='Lantern paths & watercolour meadow';root.add(mesh);
}

// Only the tips of the leaves and little flowers bend. Vary the amplitude by
// world position to form gusts that ripple along the road in one direction.
function stalkGeo(flower){
 const points=[],colors=[],c=new T.Color();
 const vertex=(x,y,z,tint)=>{points.push(x,y,z);colors.push(...c.setHex(tint).toArray())};
 if(!flower){
  for(let i=0;i<4;i++){
   const a=i*2.39996,b=i*.94,h=i===0?.93:.49+(3-i)*.13;
   const x=.23*cos(a),z=.23*sin(a);
   vertex(x-.125*cos(b),0,z-.125*sin(b),0x839ea1);
   vertex(x+.125*cos(b),0,z+.125*sin(b),0xb7d299);
   vertex(x*2.55,h,z*2.55,0xfffbdc);
  }
 }else{
  vertex(-.046,0,0,0x596739);vertex(.05,0,.05,0x709352);vertex(0,.94,0,0x7f8a53);
  for(let j=0;j<10;j++){
   const a=tau*j/10,b=tau*(j+1)/10;
   vertex(0,.94,0,0xffdd79);
   for(const k of [a,b]){
    const d=(k===a?j:j+1)%2?.41:.196;
    vertex(d*cos(k),.86+.49*d-.36*d*sin(k),d*sin(k),0xffffff);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return geo;
}
export function windflowers(root,clock,mobile){
 const rnd=seed(9318);
 const instant=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 instant.onBeforeCompile=shader=>{
  shader.uniforms.breeze=clock;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 base=instanceMatrix[3].xyz;
    float phase=base.x*1.4+base.z*.67+breeze*1.75;
    float gust=sin(base.x*.29+base.z*.45+breeze*1.37);
    transformed.x += position.y*(.16+.18*gust+.09*sin(phase));
    transformed.z += position.y*.073*cos(phase);
    float distanceToEye = length(cameraPosition.xz-base.xz);
    transformed.y *= 1.-smoothstep(16.,34.,distanceToEye);
   `);
 };
 instant.customProgramCacheKey=()=> 'windflower-1';
 const axes=new T.Object3D(),color=new T.Color();
 const grids=new Map(),cell=20;
 const leaf=stalkGeo(false),bloom=stalkGeo(true);
 const grass=[0x86ad71,0x8fb56e,0x9abb70,0x719d68,0x7aa86c,0xacc874,0xb7cc81];
 const swatches=[0xffe5ae,0xfffbd9,0xf6a88e,0xf7c167,0xb7bafa,0xd5aecf,0xfffcea];
 const bands=[];
 for(const {width,points} of paths)for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
  bands.push([a.x,a.z,dx,dz,1/(dx*dx+dz*dz),(width+.09)**2]);
 }
 function clear(x,z){
  if(benches.some(b=>Math.abs(b.x-x)<1.55&&Math.abs(b.z-z)<.65))return false;
  if(Math.abs(railOffset(x,z))<1.58||water(x,z)||facade(x,z,-.15)||inPatio(x,z))return false;
  for(let j=0;j<bands.length;j++){
   const a=bands[j],u=x-a[0],v=z-a[1];
   if(Math.abs(u)>15||Math.abs(v)>15)continue;
   const f=Math.min(1,Math.max(0,(u*a[2]+v*a[3])*a[4]));
   if((u-f*a[2])**2+(v-f*a[3])**2<a[5])return false;
  }
  return true;
 }
 function tuft(x,z,h,c,flower){
  const key=Math.floor(x/cell)+'/'+Math.floor(z/cell);
  if(!grids.has(key))grids.set(key,[[],[]]);
  grids.get(key)[flower?1:0].push(x,z,h,c);
 }
 // High density beside the first footpath. Distant flower beds are clustered
 // around landmarks, so even a slower device keeps the paths legible.
 for(let i=0;i<(mobile?12400:23600);i++){
  const near=i%5===0;
  const x=(rnd()-.5)*(near?26:113),z=(rnd()-.5)*(near?36:104)-(near?9:0);
  if(!clear(x,z))continue;
  tuft(x,z,.15+rnd()*.34,grass[Math.floor(rnd()*grass.length)],0);
 }
 for(let i=0;i<490;i++){
  const x=i<4?[-3.45,3.63,4.3,-3.9][i]:(rnd()-.5)*(i<70?19:102);
  const z=i<4?[-1.63,-2,-.2,-3.1][i]:(rnd()-.5)*(i<70?22:95)-(i<70?7:0);
  const c=swatches[Math.floor(rnd()*swatches.length)];
  for(let j=0;j<(mobile?8:15);j++){
   const u=x+(rnd()-.5)*3.8,v=z+(rnd()-.5)*2.9;
   if(!clear(u,v))continue;
   tuft(u,v,.22+rnd()*.23,j%5?c:0xfff1cd,1);
  }
 }
 for(const [key,lists] of grids){
  for(let j=0;j<2;j++){
   const list=lists[j];if(!list.length)continue;
   const mesh=new T.InstancedMesh(j?bloom:leaf,instant,list.length/4);
   mesh.name=(j?'Star anemones ':'Meadow grasses ')+key;
   for(let k=0;k<list.length;k+=4){
    const h=list[k+2];axes.scale.set(h,h*(j?1.18:1),h);axes.position.set(list[k],.008,list[k+1]);
    axes.rotation.y=(rnd()-.5)*(j?.86:tau);axes.updateMatrix();
    mesh.setMatrixAt(k/4,axes.matrix);mesh.setColorAt(k/4,color.setHex(list[k+3]));
   }
   mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.4;
   root.add(mesh);
  }
 }
 return phase=>instant.color.setHex(phase===2?0x7484b4:phase?0xc89495:0xffffff);
}
