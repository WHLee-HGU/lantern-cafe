import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {brush} from './land-brush.js';
import {seed} from './land-map.js';

const tau=2*Math.PI, sides=[-1,1];
// Amber, opal and rose quartz. Each prism has its own bright edges and a pale core.
const seams=[
 [0x9d392c,0xf27b24,0xffbf36,0xffe087,0xfff8d2],
 [0x255070,0x238699,0x52cfc0,0xa5f4d8,0xefffe6],
 [0x692f62,0xa24676,0xea8181,0xffb88d,0xffecd0]
];
function crystals(root,random){
 const vertices=[],colors=[];
 const palettes=seams.map(a=>a.map(n=>new T.Color(n).toArray()));
 function cluster(x,y,z,size,k){
  const p=palettes[k];
  function face(a,b,c,i,j=i,l=j){
   vertices.push(...a,...b,...c);colors.push(...p[i],...p[j],...p[l]);
  }
  for(let j=0;j<7;j++){
   const a=tau*j/6+random()*.3,h=size*(j ? .28+.52*random() : 1);
   const drift=j ? .35+random()*.57 : .13,w=h*(.16+.08*random());
   const ring=(i,t)=>[
    x+Math.cos(a)*size*(j ? .18+t*drift*.57 : t*drift)+w*Math.cos(a+tau*i/6),
    y+h*t,z+Math.sin(a)*size*(j ? .18+t*drift*.57 : t*drift)+w*Math.sin(a+tau*i/6)
   ];
   const tip=ring(0,1);tip[0]-=w*Math.cos(a);tip[2]-=w*Math.sin(a);
   for(let i=0;i<6;i++){
    const b=ring(i,-.06),c=ring(i+1,-.06),d=ring(i,.72),e=ring(i+1,.72),t=[2,3,1,2,1,2][i];
    face(b,c,d,0,1,t);face(d,c,e,t,1,t);face(d,e,tip,t,t+1,4);
   }
  }
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='Faceted mineral beds';root.add(mesh);
 }
 return {cluster,finish};
}

// Paint shadows, light pools, mineral flecks and fractures into one static texture.
function shale(root,mobile,spots){
 const random=seed(3015),size=mobile?768:1280,canvas=globalThis.document?.createElement('canvas');
 const g=canvas?.getContext('2d');
 let map=null;
 if(g){
  canvas.width=canvas.height=size;
  g.scale(size/32,size/32);g.translate(16,16);
  g.fillStyle='#211e35';g.fillRect(-16,-16,32,32);
  function stain(x,z,r,color){
   const v=g.createRadialGradient(x,z,0,x,z,r);
   v.addColorStop(0,color);v.addColorStop(1,color.slice(0,7)+'00');
   g.fillStyle=v;g.fillRect(x-r,z-r,r*2,r*2);
  }
  stain(0,0,10.8,'#94747fff');stain(-4,1,6,'#52668982');stain(4,1,6,'#ba724258');
  for(let i=0;i<1250;i++){
   const x=(random()-.5)*25,z=(random()-.5)*25;
   const r=.08+random()**3*.83;
   g.fillStyle=random()<.5?'#20163020':'#d3a89917';g.beginPath();
   for(let j=0;j<6;j++)g.lineTo(x+Math.cos(tau*j/6)*r,z+Math.sin(tau*j/6)*r*(.22+.64*random()));
   g.closePath();g.fill();
  }
  for(let j=0;j<35;j++){
   let a=tau*j/35,x=Math.cos(a)*9,z=Math.sin(a)*9;
   g.beginPath();g.moveTo(x,z);
   for(let i=0;i<8;i++){
    const t=a+random()*2.1-1.05;
    x-=Math.cos(t)*.48;z-=Math.sin(t)*.48;g.lineTo(x,z);
   }
   g.lineWidth=.03;g.strokeStyle='#241e3875';g.stroke();
  }
  for(const [x,z,r,k] of spots){
   stain(x,z,r*1.62,['#ffa141ee','#31ceb6bc','#ff826ecc'][k]);
   stain(x,z,r*.68,'#361e47d0');
  }
  for(let i=0;i<1400;i++){
   const a=random()*tau,r=Math.sqrt(random())*10;
   g.fillStyle=i%5?'#ffde9d44':'#ffbf70ad';
   g.fillRect(r*Math.cos(a),r*Math.sin(a),.016+.068*random(),.035);
  }
  map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 }
 const floor=new T.Mesh(new T.PlaneGeometry(32,32),paper({map,color:map?0xffffff:0x726071,lift:.09,depth:.86,scale:.25}));
 floor.name='Mineral dust';floor.rotation.x=-Math.PI/2;root.add(floor);
 const pit=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshBasicMaterial({color:0x19162a}));
 pit.rotation.x=-Math.PI/2;pit.position.y=-.04;root.add(pit);
}

export function mine(root,{mobile,reduced,evening,unit}){
 const lift=Number(unit)===18;
 const random=seed(lift?837:175),pick=a=>a[Math.floor(random()*a.length)];
 const rock=lift?[0x323450,0x404466,0x44566a,0x38334d,0x566584]:[0x352c4a,0x423553,0x695067,0x554357,0x544360];
 const wood=0x92543a,grain=0xd58a4b,metal=0x413446,brass=0xffba51;
 const art=brush(root,mobile),{part,tile,dot,disc,rod,halo,loop}=art;
 const {cluster,finish}=crystals(root,random),spots=[];
 function seam(x,y,z,s,k=0){
  cluster(x,y,z,s,k);spots.push([x,z,s,k]);if(k===0)halo(x,y+.58*s,z,s*1.52);
 }
 function lamp(x,y,z,s=1){
  disc(metal,x,y+.3*s,z,.24*s,.08*s);
  disc(brass,x,y-.29*s,z,.21*s,.075*s);
  disc(0xffe89b,x,y,z,.165*s,.52*s,'light');
  for(const dx of sides)tile(wood,x+dx*s*.165,y,z+.06*s,.029*s,.54*s,.04*s);
  loop(brass,x,y+.4*s,z,.096*s);
  halo(x,y,z+.09,2.6*s);spots.push([x,z,1.5*s,0]);
 }
 // The low front rim keeps the camera clear. A full-depth recess is left for the shaft.
 for(let layer=0;layer<3;layer++){
  const n=24+layer*8;
  for(let i=0;i<n;i++){
   const a=tau*i/n,r=10+layer*2.3+random()*.65,x=r*Math.sin(a),z=-r*Math.cos(a);
   if(Math.abs(x)<2&&z<0&&layer<2)continue;
   const h=z>1 ? .22+.67*random() : 1.36+Math.min(1,-z*.14+.25)*(1.3+random()*2.9+layer);
   const w=1.58+random()*.92;
   part('bud',pick(rock),x,-.05,z,w,h,2,a,random()*.24,random()*.24);
   if(z<0)part('post',pick(rock),x,.27*h,z,w*.73,h,w*.75,a,.1,-.13);
   if(!layer){
    const t=.87+.04*random();
    part('bud',pick(rock),x*t,.04,z*t,1.53,h*.46,.86,a,.11,.12);
   }
  }
 }
 for(let i=0;i<(mobile?140:240);i++){
  const a=random()*tau,r=7.77+random()*3.58,x=r*Math.sin(a),z=-r*Math.cos(a),w=.07+random()**3*.55;
  if(Math.abs(x)<2.4&&z<0)continue;
  part('bud',pick(rock),x,.06,z,w,w*(.38+random()*.67),w*.86,a);
 }
 for(const s of sides){
  const k=lift?1:0;
  seam(s*(lift?3.06:2.88),.35,-7.25,lift?2.8:2.2,k);
  seam(s*(lift?4.65:5.82),.2,-6.62,1.45,s<0?2:1-k);
  seam(s*7.65,.08,-2.25,s<0?1.65:2.31,1-k);
  seam(s*7.74,.04,1.5,s<0?1.6:1.1,k);
  seam(s*6.18,.08,5.19,.93,2);
  seam(s*3.26,.06,7.44,.81,1-k);
  for(let i=0;i<7;i++){
   const a=.34+.26*i,r=10.7;
   seam(Math.sin(a)*r*s,.6, -Math.cos(a)*r,1.21+random()*2.24,pick([0,0,1,2]));
  }
 }

 const gateZ=-7.42,portal=lift?4.5:3.24,shutters=[];
 // The two branches close independently, matching the levers in the playable area.
 if(!lift)for(const s of sides){
  const x=s*4.32,z=-6.07,gate=new T.Group(),shutter=brush(gate,mobile);
  tile(0x1e1223,x,1.19,z-.14,1.82,2.39,.19);
  for(const t of sides){
   tile(wood,x+t*.93,1.21,z,.19,2.41,.24);
   tile(metal,x+t*.93,2.06,z,.24,.19,.28);
   dot(brass,x+t*.93,2.06,z+.15,.051);
   tile(grain,x+t*.31,1.02,z-.038,.049,1.05,.025);
   tile(grain,x,1.54,z-.038,.68,.052,.025);
   rod(wood,x+t*.31,.52,z-.038,x+t*.76,.01,z+.025,.048,'tile');
   rod(0xcd9152,x+t*.76,.017,z,x+t*.37,.017,-3.63,.046,'tile');
   shutter.rod(0xf5b250,-.68,.85+t*.68,.068,.68,.85-t*.68,.068,.113,'tile');
  }
  tile(grain,x,2.38,z,2.31,.23,.43);
  for(let i=0;i<6;i++)shutter.tile(i%2?wood:0x67352d,0,.15+i*.28,0,1.73,.26,.1);
  shutter.finish(evening);gate.position.set(x,1.74,z+.06);root.add(gate);
  gate.name=s<0?'C tunnel':'D tunnel';shutters.push(gate);
 }
 // Rough voussoirs above the central opening.
 for(let i=-4;i<=4;i++){
  const a=i*.34;
  part('bud',pick(rock),Math.sin(a)*2.19,portal-1.35+Math.cos(a)*1.96,gateZ-1.21,1.21,1.02,1.47,a,.17,-a);
 }
 // Oak trestles and a pair of brass-capped winches over the mine entrance.
 for(const s of sides){
  const x=s*1.71;
  tile(wood,x,portal*.5,gateZ,.37,portal,.45);
  tile(grain,x-.11*s,portal*.5,gateZ+.24,.067,portal,.054);
  for(const y of [.3,portal-.91,portal-.14]){
   tile(metal,x,y,gateZ,.45,.28,.51);
   dot(brass,x,y,gateZ+.27,.09);
  }
  rod(wood,x,portal-1.18,gateZ+.04,s*.64,portal,gateZ+.04,.26,'tile');
  rod(grain,x,portal-1.18,gateZ+.18,s*.64,portal,gateZ+.18,.065,'tile');
  tile(wood,s*2.18,portal-.14,gateZ+.49,.14,.18,1.31);
  rod(metal,s*2.18,portal-.16,gateZ+1,s*2.18,portal-.98,gateZ+1,.035);
  lamp(s*2.18,portal-1.38,gateZ+1,1.26);
  tile(0x211629,x,1.43,gateZ-1.98,.35,2.91,3.6);
  if(lift){
   rod(metal,s*1.25,0,gateZ,s*1.25,portal,gateZ,.081);
   rod(brass,s*.96,0,gateZ+.28,s*.96,portal+.15,gateZ+.28,.038);
  }
  // An ore crate, rope-bound timbers and a pick resting against the wall.
  const u=s*6.35;
  for(const i of [0,1]){
   const cx=u+i*s*.62,cz=-4.65+i*.92;
   tile(wood,cx,.51,cz,1.04,1,1);
   for(const t of sides){
    tile(grain,cx+t*.45,.52,cz+.52,.098,1.04,.07);
    tile(grain,cx,.54+t*.41,cz,1.16,.12,1.16);
   }
   rod(grain,cx-.44,.14,cz+.54,cx+.44,.93,cz+.54,.1,'tile');
   rod(grain,cx-.51,1.05,cz-.49,cx+.51,1.05,cz+.49,.105,'tile');
  }
  rod(wood,u-.32,.08,-3.97,u+.36,1.52,-4.38,.06);
  rod(metal,u-.11,1.62,-4.38,u+.81,1.25,-4.38,.11);
  dot(brass,u+.36,1.47,-4.31,.1);
  // A bowed cable of tiny golden light bulbs, sagging between the headframe and the rock.
  function cable(f){return [s*(2.16+5.26*f),portal-.1-(lift?2:1)*f-1.09*Math.sin(Math.PI*f),gateZ+3.8*f]}
  for(let i=0;i<12;i++){
   const v=cable(i/12);rod(metal,...v,...cable((i+1)/12),.025);
   if(i%2){dot(0xffed9d,...v,.093,'light');halo(...v,1.27)}
  }
  const [tx,ty,tz]=cable(1);
  tile(wood,tx,ty*.5,tz,.2,ty,.2);
  tile(brass,tx,ty-.16,tz,.235,.09,.235);
  for(const t of sides){
   const x2=t*5.38,z2=s*5.78;
   disc(wood,x2,.31,z2,.18,.64);lamp(x2,.89,z2,.75);
   for(let j=1;j<=9;j++){
    const r=.06+random()*.11,h=.15+random()*.26,x=x2+t*random()*.95,z=z2+s*random()*.91;
    disc(0xc79885,x,h*.5,z,r*.27,h);
    part('round',pick([0xdf6a43,0xc45540,0xffbc76]),x,h,z,r,r*.71,r);
    dot(0xffd89e,x-.05,h+r*.54,z,r*.21,'light');
   }
  }
 }
 tile(0x120f20,0,1.44,gateZ-3.41,3.9,2.93,.2);
 tile(wood,0,portal,gateZ,4.92,.38,.55);
 tile(grain,0,portal+.15,gateZ+.27,4.98,.09,.07);
 for(const s of sides){
  tile(metal,s*1.67,portal,gateZ,.29,.43,.59);
  dot(brass,s*1.67,portal,gateZ+.29,.076);
 }
 if(!lift){
  for(let i=-16;i<=13;i++){
   const z=i*.59;
   tile(i%3?0x623f3b:0x794e3f,0,.003,z,1.51,.02,.21);
   for(const s of sides)dot(0xbd8360,.65*s,.015,z,.044);
  }
  for(const s of sides){
   tile(metal,s*.52,.024,-.9,.14,.027,17.7);
   tile(0xc18961,s*.52,.04,-.9,.062,.013,17.7);
  }
 }else{
  // Part of the lifting chain is sunk into a circular stone-lined shaft.
  disc(0x170f22,0,.021,gateZ+.16,1.57,.04);
  loop(brass,0,.057,gateZ+.16,1.56,Math.PI*.5);
  for(let i=0;i<16;i++){
   const a=tau*i/16;
   tile(pick(rock),Math.sin(a)*1.61,.1,gateZ+.16+Math.cos(a)*1.61,.57,.16,.2,a);
  }
 }
 const carriage=new T.Group(),car=brush(carriage,mobile);
 carriage.name=lift?'Ore elevator':'Sliding timber gate';
 carriage.position.z=gateZ+.32;root.add(carriage);
 const drum=new T.Group(),gear=brush(drum,mobile);
 drum.position.set(0,portal,gateZ+.37);
 drum.name='Hoist pulley';root.add(drum);
 gear.loop(brass,0,0,0,.49);
 gear.loop(metal,0,0,-.06,.42);
 for(let i=0;i<8;i++){
  const a=i*tau/8;
  gear.rod(grain,0,0,0,Math.sin(a)*.46,Math.cos(a)*.46,0,.046);
 }
 gear.dot(brass,0,0,.036,.15);gear.finish(evening);
 if(lift){
  car.tile(wood,0,.26,0,2.4,.27,1.56);
  for(const s of sides){
   car.tile(metal,s*1.05,.91,0,.14,1.57,1.52);
   car.tile(brass,s*1.05,1.65,0,.17,.13,1.59);
   car.tile(wood,0,.56,s*.73,2.28,.44,.14);
  }
  for(let i=0;i<23;i++){
   const x=(random()-.5)*1.81;
   car.part('pine',pick([0x56bbbf,0xa7e9c5,0xffb547]),x,.92,(random()-.5)*1.03,.23,.87+random()*.44,.25,.1,0,-x*.46,'light');
  }
 }else{
  for(let i=-4;i<=4;i++)car.tile(i%2?wood:0x713f38,i*.32,1.19,0,.298,2.4,.14);
  for(const s of sides){
   car.tile(metal,0,1.19+s*.91,.1,2.98,.23,.15);
   car.rod(grain,-1.32,1.19+s*.91,.19,1.32,1.19-s*.91,.19,.14,'tile');
   for(const t of sides)car.dot(brass,t*1.28,1.19+s*.91,.234,.08);
  }
 }
 car.finish(evening);finish();art.finish(evening);shale(root,mobile,spots);
 const dust=new T.BufferGeometry(),flecks=[];
 for(let j=0;j<(mobile?64:112);j++){
  const a=random()*tau,r=5.7+random()*3.9;
  flecks.push(r*Math.sin(a),random()*2.46,r*Math.cos(a));
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(flecks,3));
 const motes=new T.Points(dust,new T.PointsMaterial({color:lift?0xadffe9:0xffdb79,size:.061,transparent:true,depthWrite:false}));
 motes.name='Drifting ore dust';root.add(motes);
 let progress=0,last;
 return function tick(seconds,q){
  const goal=Math.min(1,(q?.h?.length||0)/2);
  const dt=last===undefined?0:Math.min(.1,Math.max(0,seconds-last));
  progress=last===undefined||reduced?goal:T.MathUtils.damp(progress,goal,4.1,dt);
  shutters.forEach((gate,i)=>{
   const y=q?.h?.includes(i+4) ? .03 : 1.74;
   gate.position.y=last===undefined||reduced?y:T.MathUtils.damp(gate.position.y,y,6.2,dt);
  });
  last=seconds;
  carriage.position.y=progress*(lift?2.39:1.94);
  drum.rotation.z=-tau*progress;
  if(!reduced){
   motes.position.y=.25+.24*Math.sin(seconds*.73);
   motes.rotation.y=seconds*.034;
   motes.material.opacity=.72+.25*Math.sin(seconds*1.4);
  }
 };
}
