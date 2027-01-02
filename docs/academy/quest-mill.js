import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {brush} from './land-brush.js';
import {seed} from './land-map.js';

const {PI,sin,cos}=Math,TAU=2*PI;
const timber=0x733f32,oak=0xad5d34,brass=0xe9a653,gold=0xffd383,
      dark=0x422d32,iron=0x29535a,jade=0x338482,coral=0xc75442,linen=0xffe6a7;
const sacks=[[7.54,-5.7],[8.22,2.73],[9.04,3.12],[8.26,3.78],[7.62,5.4],[6.99,5.97]];

// Bake staggered floorboards, their grain, brass marquetry and contact
// shadows into one sheet. The cutaway edge is deliberately outside play.
function loftFloor(root,mobile,merge){
 const sheet=globalThis.document?.createElement('canvas'),g=sheet?.getContext('2d');
 const r=11.25,n=mobile?1024:1536,rnd=seed(1337);
 let map=null;
 if(g){
  sheet.width=sheet.height=n;
  g.translate(n/2,n/2);g.scale(n/(2*r),n/(2*r));
  g.fillStyle='#643431';g.fillRect(-r,-r,2*r,2*r);
  const woods=['#c58a58','#ce935e','#d59864','#cb8553','#d99d69','#c78253'];
  for(let y=-r;y<r;y+=.48)for(let x=-r-rnd()*4;x<r;x+=4){
   g.fillStyle=woods[Math.floor(rnd()*woods.length)];g.fillRect(x+.008,y+.01,3.98,.46);
   g.fillStyle='#ffe5a781';g.fillRect(x+.01,y+.014,3.97,.022);
   for(let j=0;j<13;j++){
    const v=y+.06+rnd()*.34,u=x+.07+rnd()*2.7;
    g.fillStyle=j%2?'#83382541':'#fff5b338';g.fillRect(u,v,.1+rnd()*.96,.007+rnd()*.018);
   }
   g.fillStyle='#6e382e99';
   for(const v of [.125,.36])g.fillRect(x+.085,y+v,.045,.045);
  }
  const shade=g.createRadialGradient(0,0,3.3,0,0,10.7);
  shade.addColorStop(0,'#ffc36e10');shade.addColorStop(.62,'#6a2b2429');shade.addColorStop(1,'#321321af');
  g.fillStyle=shade;g.fillRect(-r,-r,2*r,2*r);
  function ring(rad,width,color){
   g.beginPath();g.arc(0,0,rad,0,TAU);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  ring(10.92,.58,'#613531');ring(10.66,.09,'#efad57');
  ring(8.6,.51,'#754431');ring(8.6,.32,'#346463');
  for(const rad of [8.16,8.42,8.78])ring(rad,.044,'#f6bc6b');
  for(let i=0;i<72;i++){
   g.rotate(TAU/72);
   g.fillStyle='#ffd681';g.fillRect(-.022,8.5,.044,.19);
   if(i%3===0){
    g.save();g.translate(0,8.6);g.rotate(PI/4);
    g.fillStyle='#85432f';g.fillRect(-.22,-.22,.44,.44);
    g.fillStyle='#fbd17b';g.fillRect(-.145,-.145,.29,.29);g.restore();
   }
  }
  // Late sun slants through the east windows onto the floorboards.
  g.save();g.translate(6,-7.6);g.rotate(.57);
  const sun=g.createLinearGradient(0,0,0,13);
  sun.addColorStop(0,'#ffe8af06');sun.addColorStop(.35,'#ffe8af52');sun.addColorStop(1,'#ffe8af00');
  g.fillStyle=sun;
  for(let i=-4;i<=4;i++)for(let j=0;j<3;j++)g.fillRect(i*1.28,4*j,.96,3.71);
  g.restore();
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   // Two intake channels converge at the receiving bench.
   if(merge){
    g.fillStyle='#58221d65';g.fillRect(2,-4.65,2.54,7.6);
    for(const [width,colour] of [[.43,'#683b31'],[.34,'#ffc473'],[.23,side===1?'#a44238':'#256160']]){
     g.beginPath();g.moveTo(3.25,2.55);g.bezierCurveTo(3.25,3.9,.68,2.88,.16,4.2);
     g.strokeStyle=colour;g.lineWidth=width;g.stroke();
    }
   }else{
    for(const z of [-1.12,1.12]){
     g.fillStyle='#814333';g.fillRect(0,z-.09,6,.18);
     g.fillStyle='#ffd687';g.fillRect(0,z-.025,6,.05);
    }
    for(let j=0;j<3;j++){
     g.beginPath();g.moveTo(6.5+j*.35,-.36);g.lineTo(6.2+j*.35,0);g.lineTo(6.5+j*.35,.36);
     g.lineWidth=.13;g.strokeStyle='#7c422e';g.stroke();
    }
   }
   g.restore();
  }
  // Feathered shadows under the millstones and rear machinery.
  function shadow(x,z,w,d){
   g.save();g.translate(x,z);g.scale(w,d);
   const pool=g.createRadialGradient(0,0,0,0,0,1);
   pool.addColorStop(0,'#341421ad');pool.addColorStop(1,'#34142100');
   g.fillStyle=pool;g.fillRect(-1,-1,2,2);g.restore();
  }
  shadow(0,-7,7.8,2.3);
  for(const s of [-1,1]){
   for(const [x,z] of sacks)shadow(x*s,z,.87,.79);
   for(const [x,z,w,d] of [[8.9,-3,3.6,5],[9,3,2.5,3],[7.76,-2.62,2.7,2.7],
      [8.75,-.4,1.76,1.64],[8.8,2,.95,.95],[3.26,-5.4,2.15,1.7]])shadow(s*x,z,w,d);
  }
  map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 }
 const deck=new T.Mesh(new T.CircleGeometry(r,64),paper({map,color:map?0xffffff:0xc58a58,lift:.04}));
 deck.rotation.x=-PI/2;deck.name='Inlaid honey oak';root.add(deck);
}

// A flywheel sits above the two feed hoppers. Each sail has a timber
// leading edge, a striped canvas tip and a frame following its taper.
function windshaft(root,mobile,evening){
 const rotor=new T.Group();root.add(rotor);rotor.position.set(0,3.1,-6.62);
 const b=brush(rotor,mobile);
 for(let i=0;i<4;i++){
  const a=PI/2*i;
  const box=(c,x,y,z,w,h,d,roll=0)=>b.tile(c,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z,w,h,d,0,0,a+roll);
  box(timber,0,1.33,0,.17,2.78,.18);
  box(brass,0,1.33,.105,.045,2.75,.026);
  for(let k=0;k<8;k++){
   const w=.53+k*.067;
   box(k===6||k===4?(i%2?jade:coral):linen,w/2,.84+.245*k,-.01,w,.254,.08);
   box(oak,w/2,.718+.245*k,.035,w+.11,.035,.055);
  }
  box(oak,.777,1.697,.05,.065,2.07,.11,-.265);
  box(timber,.52,2.69,.045,1.24,.095,.13);
  box(gold,.08,2.69,.132,.19,.19,.056,PI/4);
 }
 for(const [z,r,c] of [[0,.58,timber],[.13,.48,brass],[.24,.36,iron],[.33,.23,gold]]){
  b.part('band',c,0,0,z,r,.17,r,0,PI/2);
 }
 b.finish(evening);
 return rotor;
}

// Teeth, rim and cross braces share a single instanced batch per gear.
function cog(root,mobile,evening,x,y,z,radius,count){
 const gear=new T.Group();root.add(gear);
 gear.position.set(x,y,z);gear.rotation.x=-PI/2;
 const b=brush(gear,mobile),step=TAU/count;
 for(let i=0;i<count;i++){
  const a=i*step;
  for(const [r,w,h,d,c] of [[radius-.02,.25,.205,.13,oak],[radius-.25,.22,step*radius,.16,brass],[radius-.4,.1,step*radius,.18,iron]]){
   b.tile(c,cos(a)*r,sin(a)*r,0,w,h,d,0,0,a);
  }
 }
 for(let i=0;i<4;i++)b.tile(brass,0,0,0,2*radius-.46,.145,.1,0,0,i*PI/4);
 b.finish(evening);
 return gear;
}

// The open front lets the camera look down into a circular mill house.
// Windows and their carved frames follow the curve of the cutaway.
function gallery(b,merge){
 const {tile,rod,part,disc,loop,dot,halo}=b;
 function lantern(x,y,z){
  disc(timber,x,y-.23,z,.26,.09);disc(brass,x,y-.16,z,.24,.075);
  disc(0xffc464,x,y+.045,z,.198,.35,'light');
  disc(iron,x,y+.25,z,.245,.07);part('spire',iron,x,y+.36,z,.23,.18,.23);
  dot(gold,x,y+.48,z,.055);halo(x,y,z,2.6);
 }
 const radius=10.3;
 for(let j=-4;j<=4;j++){
  const a=j*PI/9,s=sin(a),c=cos(a),height=Math.abs(j)===4?2.65:4.72;
  // u = distance along wall, v = distance inwards from its face.
  const frame=(colour,u,y,v,w,h,d,roll=0,mat)=>tile(colour,s*(radius-v)+c*u,y,-c*(radius-v)+s*u,w,h,d,-a,0,roll,mat);
  const face=(colour,y,v,r,mat)=>part('band',colour,s*(radius-v),y,-c*(radius-v),r,.1,r,-a,PI/2,0,mat);
  frame(timber,0,height/2,0,3.68,height,.29);
  frame(0xc9834c,0,height/2,.16,3.33,height-.4,.12);
  for(const h of [.18,.82,height-.14]){
   frame(timber,0,h,.28,3.78,.29,.42);frame(brass,0,h+.07,.5,3.73,.038,.055);
  }
  frame(dark,1.8,height/2,.22,.32,height+.35,.47);
  frame(oak,1.8,height/2,.47,.22,height+.4,.08);
  if(Math.abs(j)<4){
   // Rim, recess, amber panes and muntins.
   for(const [v,r,col,m] of [[.24,1.35,timber],[.31,1.23,brass],[.39,1.13,iron],[.46,1.045,0xffdb94,'light']]){
    face(col,2.68,v,r,m);frame(col,0,1.87,v,2*r,1.64,.11,0,m);
   }
   for(const u of [-.57,0,.57])frame(oak,u,2.32,.55,.088,u?2.47:2.88,.1);
   for(const h of [1.84,2.67])frame(timber,0,h,.55,2.28,.085,.1);
   frame(iron,0,1,.57,2.91,.16,.58);
   frame(gold,0,1.09,.59,2.9,.047,.64);
   for(const side of [-1,1]){
    frame(timber,1.32*side,4.05,.43,.17,1.34,.23,.9*side);
    frame(iron,side*.26,3.15,.62,.08,1.05,.09,-.51*side);
   }
   halo(s*9.4,2.5,-c*9.4,5);
  }else{
   for(let k=-2;k<=2;k++)frame(oak,k*.63,1.61,.31,.49,1.2,.16);
   frame(timber,0,2.26,.41,3.85,.19,.74);
   lantern(9.42*s,2.64,-9.42*c);
  }
 }
 // Bearing tower and its masonry foundation.
 tile(timber,0,1.91,-8.15,3.17,3.91,1.37);
 for(const s of [-1,1]){
  tile(iron,1.35*s,2.27,-7.2,.42,4.71,.52);
  tile(brass,1.35*s,2.27,-6.907,.118,4.7,.072);
  tile(timber,1.88*s,1.53,-7.5,.33,3.72,.69,0,0,.48*s);
  for(const y of [.3,.8,3.36,4.13])tile(brass,1.35*s,y,-7.19,.57,.14,.69);
  for(const x of [1.2,2.4])rod(brass,s*x,1.13,-7.12,s*(x+1.65),1.13,-7.12,.175,'band');
  // Twin flared wooden hoppers echo the paired sorting lanes.
  const x=s*3.25,c=s<0?jade:coral;
  tile(timber,x,.47,-5.77,1.76,.92,1.22);
  tile(iron,x,.4,-5.11,1.44,.66,.14);
  for(const k of [-1,1])tile(brass,x+k*.74,.49,-5.05,.085,.99,.16);
  part('lip',c,x,1.48,-5.73,1,1.15,.85,0,PI);
  for(const [y,r] of [[1,.91],[1.95,1.02],[2.09,1.08]])disc(y===1.95?timber:brass,x,y,-5.73,r,.12);
  disc(dark,x,2.16,-5.73,.96,.04);
  part('round',0xffd17d,x,2.2,-5.73,.84,.25,.84);
  for(let k=0;k<35;k++){
   const a=k*2.4,r=.78*Math.sqrt(k/35);
   part('bud',k%3===0?linen:0xe9aa4b,x+sin(a)*r,2.45-r*r*.24,-5.73+cos(a)*r,.08,.055,.047,a);
  }
  // Chutes taper through the rear wall into the sorting room.
  tile(oak,x,.26,-4.75,1.53,.09,.88,0,.32);
  for(const k of [-1,1])tile(gold,x+k*.78,.31,-4.75,.085,.14,.95,0,.32);
  if(!merge)tile(c,x,.11,-4.27,1.74,.15,.18);
  lantern(s*4.88,2.35,-6.17);
  rod(timber,s*4.88,-.18,-6.17,s*4.88,2.13,-6.17,.125);
  // Draped pennants from the mill post to the outer window casings.
  const line=t=>[s*(1.53+6.72*t),4.57-.87*sin(t*PI),-7.24+2.82*t];
  for(let i=0;i<11;i++){
   rod(timber,...line(i/11),...line((i+1)/11),.03);
   if(i>1&&i<10)part('gable',[jade,linen,coral,gold][i%4],...line(i/11),.45,.49,.04,-.4*s,0,PI);
  }
 }
 tile(iron,0,4.49,-7.47,3.68,.36,1.13);
 tile(brass,0,4.71,-7.47,3.87,.09,1.14);
 rod(dark,0,3.1,-8.8,0,3.1,-6.58,.53,'band');
 loop(brass,0,3.1,-7.36,1.11);
 for(let j=0;j<2;j++)for(let i=0;i<7;i++)tile(j===0?0x875953:0x936250,(i-3)*.694,.186+j*.39,-7.32,.683,.365,.84);
 // Low balustrade along the exposed balcony.
 for(let i=-8;i<=8;i++){
  const a=i*PI/18,s=sin(a),c=cos(a);
  tile(timber,10.66*s,.32,10.66*c,.26,.76,.26,a);
  tile(brass,10.66*s,.71,10.66*c,.31,.12,.31,a);
  if(i%3===0)lantern(10.66*s,.915,10.66*c);
  if(i===8)break;
  const h=a+PI/36;
  for(const y of [.2,.62])tile(oak,10.62*sin(h),y,10.62*cos(h),1.89,.115,.145,h);
 }
}

function stores(b,side,rnd){
 const {disc,part,rod,dot,tile,puff}=b;
 function cask(x,z,y,h){
  part('lip',oak,x,y+h*.25,z,.53,.5*h,.53,0,PI);
  part('lip',oak,x,y+h*.75,z,.53,.5*h,.53);
  for(const f of [.13,.5,.88])disc(iron,x,y+h*f,z,f===.5?.547:.49,.085);
  disc(brass,x,y+h,z,.45,.05);
  disc(0xf4b267,x,y+h+.028,z,.38,.03);
 }
 function wheat(x,z,y){
  for(let k=0;k<11;k++){
   const a=k*TAU/11,u=x+.42*sin(a),v=z+.42*cos(a),h=y+.65+rnd()*.43;
   rod(0xd59245,x,y-.05,z,u,h,v,.026);
   rod(k%2?gold:0xffb644,u,h,v,u+.14*sin(a),h+.28,v+.14*cos(a),.088,'lip');
  }
 }
 cask(8.15*side,-5.04,0,1.37);wheat(8.15*side,-5.04,1.4);
 cask(9.01*side,-4.09,0,1.08);cask(8.76*side,1.92,0,.82);
 for(const [x,z] of sacks){
  const y=.44+rnd()*.18;
  part('round',rnd()>.5?linen:0xedc081,x*side,.37,z,.47,y,.49);
  disc(0xdba568,x*side,y+.28,z,.18,.18);
  disc(iron,x*side,y+.34,z,.2,.09);
  part('lip',linen,x*side,y+.47,z,.245,.17,.21,0,PI);
 }
 for(const [x,z] of [[6.4,-7.32],[9.72,.58],[7.72,6.26]]){
  tile(timber,x*side,.25,z,1.15,.49,.86);
  for(let k=0;k<7;k++){
   const u=x*side+rnd()-.5,v=z+rnd()-.5;
   puff(k%2?0x4d8b68:0x83a95b,u,.59,v,.34,.17+rnd()*.45,.28);
   if(k%2)dot(k===3?0xf08452:gold,u,1.08,v,.14);
  }
 }
}

// Each conveyor has a separate clutch. Slat seams, chevrons and the
// spokes of its rollers are all animated through a single instance buffer.
function conveyor(root,b,side){
 const x=side*3.25,c=side===1?coral:jade;
 b.tile(dark,x,.02,-.85,2.39,.055,7.24);
 b.tile(side===1?0x903e37:0x216869,x,.063,-.85,1.99,.044,7.04);
 for(const k of [-1,1]){
  b.tile(timber,x+k*1.098,.09,-.85,.2,.13,7.15);
  b.tile(brass,x+k*1.095,.161,-.85,.09,.018,7.17);
  for(let j=0;j<5;j++){
   const z=j*1.72-4.31;
   b.tile(iron,x+k*1.096,.15,z,.235,.046,.25);
   b.disc(gold,x+k*1.096,.187,z,.066,.034);
  }
  const z=-.85+3.43*k;
  b.rod(oak,x-1.01,.009,z,x+1.01,.009,z,.164,'band');
  for(const m of [-1,1])b.rod(c,x+m*1.14,.009,z,x+m*1.23,.009,z,.207,'band');
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),60);
 mesh.name='Feed '+(side===1?'B':'A');root.add(mesh);
 const item=new T.Object3D(),color=new T.Color();
 let i;
 function bar(u,y,z,w,h,d,rx,ry,col){
  item.position.set(u,y,z);item.scale.set(w,h,d);item.rotation.set(rx,ry,0);item.updateMatrix();
  mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,color.set(col));i++;
 }
 const pulse=new T.Color(),hot=new T.Color(0xffda83),rest=new T.Color(0xfff3c5);
 return (t,gain)=>{
  i=0;
  for(let j=0;j<20;j++)bar(x,.093,-4.12+(j*.33+t)%6.6,1.98,.012,.026,0,0,side===1?0x773434:0x194446);
  pulse.copy(rest).lerp(hot,.45+.4*sin(5*t)+.12*gain);
  for(let j=0;j<5;j++)for(const k of [-1,1])for(const m of [-1,1]){
   const z=-3.94+(j*1.255+t)%6.275;
   bar(x+k*.764+m*.074,.107,z,.219,.015,.073,0,m*.72,pulse);
  }
  for(const k of [-1,1])for(const m of [-1,1])for(let j=0;j<5;j++){
   bar(x+k*1.241,.01,-.85+m*3.43,.025,.384,.04,j*PI/5+t*6,0,gold);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 };
}

function flour(root,mobile,rnd){
 const n=mobile?72:184,geo=new T.BufferGeometry();
 const specks=new T.BufferAttribute(new Float32Array(n*3),3);
 const wind=Array.from({length:n},()=>[rnd()*17-8.5,rnd()*4.4,rnd()*9-7.5,.07+rnd()*.23]);
 geo.setAttribute('position',specks);
 const motes=new T.Points(geo,new T.PointsMaterial({color:0xfff2bb,size:.047,transparent:true,opacity:.68,depthWrite:false}));
 motes.name='Flour in the sun';root.add(motes);
 return t=>{
  for(let i=0;i<n;i++){
   const [x,y,z,v]=wind[i];
   specks.setXYZ(i,x+sin(t*.5+y)*.32,.12+(y+t*v)%4.4,z+cos(t*.37+x)*.21);
  }
  specks.needsUpdate=true;
 };
}

export function mill(root,{mobile,reduced,evening,unit}){
 const merge=unit===3,b=brush(root,mobile),rnd=seed(1498);
 loftFloor(root,mobile,merge);
 // Watercourse beyond the balcony, overhung by the orchard canopy.
 b.disc(0x6daca4,0,-1.81,0,110,.22);
 b.disc(timber,0,-.83,0,11.09,1.62);
 for(let i=0;i<100;i++){
  const a=rnd()*TAU,r=11.3+rnd()*15;
  b.tile(i%2?0xcee6ba:0x9fd2b8,r*sin(a),-1.685,r*cos(a),.29+rnd()*1.12,.025,.045);
  if(r>15.3)b.puff([0x67997c,0x55967c,0xbf9b56,0x80a973][i%4],r*sin(a),-1.25,r*cos(a),2+rnd(),1.2+rnd()*2.1,2+rnd());
 }
 // A garland of floating leaves and clumped pines makes the mill race
 // readable from above without requiring another material or shader.
 for(let i=0;i<64;i++){
  const a=i*TAU/64,r=11.6+rnd()*2.92,x=r*sin(a),z=r*cos(a);
  b.disc(0x8bb071,x,-1.65,z,.16+rnd()*.27,.03);
  if(i%3===0)b.dot(i%2?0xfdb78d:linen,x,-1.5,z,.165);
  if(i%2===0){
   const u=14.8*sin(a),v=14.8*cos(a),h=1.82+rnd()*2.7;
   b.disc(0x779560,u,-1.59,v,1.75,.36);
   b.rod(timber,u,-1.82,v,u,h*.4,v,.19);
   for(let k=0;k<3;k++){
    b.part('pine',[0x315f5c,0x52836d,0x7f9f68][k],u,(.5+k*.2)*h-1.4,v,1.33-.26*k,h*.67,1.33-.26*k);
   }
  }
 }
 gallery(b,merge);
 const rotor=windshaft(root,mobile,evening);
 const drives=[];
 for(const side of [-1,1]){
  stores(b,side,rnd);
  const gears=[];
  // Pitch radii and angular speeds are in the same 20:12 ratio as
  // the teeth. Offset the small gear by half a tooth at the mesh point.
  const pitch=Math.hypot(.94,2.33)/32,angle=Math.atan2(-2.33,side*.94);
  for(const [x,z,n] of [[7.81,-2.76,20],[8.75,-.43,12]]){
   const u=x*side,r=n*pitch;
   b.disc(dark,u,.065,z,r+.14,.13);b.disc(iron,u,.154,z,r-.12,.075);
   b.disc(timber,u,.265,z,.49,.49);b.disc(brass,u,.51,z,.376,.1);
   b.disc(iron,u,.589,z,.22,.12);b.disc(gold,u,.661,z,.125,.045);
   gears.push(cog(root,mobile,evening,u,.324,z,r,n));
  }
  drives.push({gears,angle,side,belt:merge?conveyor(root,b,side):null,t:0,boost:0});
 }
 const motes=flour(root,mobile,rnd);
 b.finish(evening);
 let last,step=0,shaft=.57;
 function tick(seconds,q){
  const dt=last==null||reduced?0:Math.min(.08,Math.max(0,seconds-last));
  last=seconds;
  const next=merge?(q?.h?.length||0):(q?.scan??q?.board?.scan??0),picked=q?.h?.[next-1];
  shaft+=dt*(.31+.49*(drives[0].boost+drives[1].boost));rotor.rotation.z=shaft;
  for(const d of drives){
   const {gears,angle,side,belt}=d;
   if(next>step&&(!merge||picked==null||(picked<4?-1:1)===side))d.boost=1;
   d.boost*=Math.exp(-dt*2.1);
   d.t+=dt*(.32+2.1*d.boost);
   gears[0].rotation.z=angle-d.t*side;
   gears[1].rotation.z=angle+PI/12+d.t*5/3*side;
   if(belt)belt(d.t,d.boost);
  }
  motes(reduced?0:seconds);step=next;
 }
 tick(0);
 return tick;
}
