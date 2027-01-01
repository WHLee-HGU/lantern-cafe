import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {seed} from './land-map.js';
import {skyLight} from './land-sky.js?v=15';
import {brush} from './land-brush.js';

const {PI,cos,sin}=Math,TAU=2*PI;
const honey=0xeab563,bronze=0xaa6937,teal=0x367673;
const cream=0xffe8bf,wood=0x885441,shade=0x31574d;
const paint=[0xffe7ae,0xf89b83,0xffbb62,0xf4e8ff,0xd7acf6];

// A quiet common stage for the trials. Leave a clear 9.3-metre radius,
// including the approach from the south and the view down onto the pads.
function meadow(root,mobile){
 const size=mobile?768:1280;
 const canvas=globalThis.document?.createElement('canvas');
 const g=canvas?.getContext('2d'),rand=seed(5003);
 let map=null;
 if(g){
  canvas.width=canvas.height=size;
  g.setTransform(size/44,0,0,size/44,size/2,size/2);
  const circle=(x,z,w,d,c,a=0)=>{
   g.fillStyle=c;g.beginPath();g.ellipse(x,z,w,d,a,0,TAU);g.fill();
  };
  const ring=(r,c,t)=>{
   g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  };
  const light=(x,z,r,t)=>{
   const a=g.createRadialGradient(x,z,0,x,z,r);a.addColorStop(0,t);a.addColorStop(1,'transparent');
   g.fillStyle=a;g.fillRect(x-r,z-r,2*r,2*r);
  };
  g.fillStyle='#468060';g.fillRect(-22,-22,44,44);
  light(.2,-.2,14,'#cbce77');
  for(let k=0;k<220;k++){
   const x=rand()*42-21,z=rand()*42-21;
   light(x,z,rand()*4+1,k%3?'#50764c78':'#bbc87d79');
  }
  for(let k=0;k<10600;k++)circle(rand()*44-22,rand()*44-22,.019+rand()*.225,.017+rand()*.06,k%3?'#d5df8e32':'#14333425',rand()*PI);
  // A ring of ink, sunlit moss, and petals frames the playable ground.
  ring(9.27,'#718453',1.02);ring(9.16,'#384b48',.76);ring(9.17,'#cba562',.651);
  ring(9.22,'#ffdf92',.46);ring(9.218,'#588469',.39);
  ring(8.67,'#f5d79d',.067);ring(8.56,'#f5d79d',.022);
  for(let j=0;j<168;j++){
   g.save();g.rotate(TAU*j/168);
   const c=j%2?'#f6c17a':'#ffe4af';
   circle(9.22,0,.107,.047,c,PI*.25);
   circle(9.22,0,.107,.047,c,-PI*.25);
   if(j%7===0){
    circle(8.683,0,.137,.061,'#d99958');circle(8.683,0,.098,.047,'#fff0bd');
    for(const s of [-1,1])circle(8.44,.098*s,.131,.043,'#d8d797',s*.629);
   }
   g.restore();
  }
  for(let i=0;i<315;i++){
   const a=rand()*TAU,r=9.6+rand()*1.31;
   light(sin(a)*r,cos(a)*r,.25+rand()*.841,'#1e473c55');
  }
  for(let i=0;i<64;i++){
   const a=TAU*i/64;
   circle(10.87*sin(a),10.87*cos(a),.22+.26*rand(),.22+.17*rand(),i%2?'#c79771':'#d1ba8e',a);
  }
  for(let i=0;i<4;i++)circle((i%2-.5)*.3,-9.81-.433*i,.953,.356,i%2?'#efe0aa':'#c3b183');
  map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 }
 const stage=new T.Mesh(new T.PlaneGeometry(44,44),paper({map,color:map?0xffffff:0x7c9a66,depth:.66,scale:.34,lift:.044}));
 stage.name='Moss & gold clearing';stage.rotation.x=-PI/2;root.add(stage);
 const skirt=new T.Mesh(new T.PlaneGeometry(158,158),paper({color:0x4c7961}));
 skirt.rotation.x=-PI/2;skirt.position.y=-.039;root.add(skirt);
}

function arbor(kit){
 const {disc,part,rod,tile,puff,dot,loop,halo}=kit;
 const z=-13.74;
 for(const [h,r,c] of [[.015,3.55,0x9d8871],[.171,3.26,0xd4b082],[.284,3.01,cream]])disc(c,0,h,z,r,.205);
 for(let j=0;j<8;j++){
  const a=(j+.5)*PI/4,x=sin(a)*2.654,v=z+cos(a)*2.654;
  part('lip',cream,x,2.41,v,.197,4.16,.197);
  for(const h of [.481,.72,3.716,4.296])disc(h===.481?bronze:honey,x,h,v,.255,.12);
  disc(teal,x,.972,v,.218,.318);
  for(let k=0;k<5;k++){
   const t=2.42*k+a;
   puff(k%2?0x589263:0x8bb95f,x+.167*cos(t),4.46-k*.29,v+.22*sin(t),.276,.24,.289,t);
   dot(paint[(j+k)%5],x+.221*cos(t),4.49-k*.29,v+.24*sin(t),.107);
  }
  const b=a+PI/4;
  rod(wood,x,4.39,v,2.654*sin(b),4.39,z+2.654*cos(b),.104);
  if(j%2===0){
   const u=sin(a)*2.28,w=z+cos(a)*2.28;
   rod(bronze,u,4.37,w,u,3.62,w,.022);
   part('bud',0xffcd73,u,3.52,w,.153,.361,.153,0,0,0,'light');halo(u,3.49,w,1.892);
  }
 }
 for(const [y,r,c] of [[4.433,3.25,bronze],[4.562,3.441,teal],[4.676,3.38,honey]])disc(c,0,y,z,r,.153);
 // Overlapping, gently tapered tiers give the canopy its bell silhouette.
 for(let i=0;i<5;i++){
  const r=3.348*(1-i*.157),h=.334+i*.118;
  part('lip',i%2?0x40857d:0x427571,0,4.731+.334*i+.059*i*(i-1)+h/2,z,r,h,r);
  disc(i%2?teal:0x8caf88,0,4.751+.334*i+.059*i*(i-1),z,r+.046,.072);
 }
 part('spire',teal,0,8.139,z,1.071,1.682,1.071);dot(honey,0,8.994,z,.14);
 // Brass armillaries behind the centre of the portal.
 for(let i=0;i<3;i++)loop(i===0?honey:bronze,0,2.489,z,1.303-.261*i,.21*i,.653*i);
 dot(0xffda83,0,2.489,z,.287,'light');halo(0,2.489,z,3.56);
 for(const s of [-1,1]){
  tile(0xe9b36b,s*.57,2.489,z-.01,.189,.189,.064,0,0,PI/4);
  for(let i=0;i<6;i++){
   const x=s*(3.15+i*.63),v=-13.11+.223*i;
   puff(i%2?0x366b57:0x689a58,x,.63,v,1.035,.92+.641*sin(i*.9),1.023,i);
  }
 }
}
function woods(kit,mobile){
 const {part,dot,puff,rod,tile}=kit,rand=seed(28101);
 const get=(list)=>list[Math.floor(rand()*list.length)];
 for(let j=0;j<114;j++){
  const a=j*2.399998,r=16.3+rand()*31;
  const x=sin(a)*r,z=-cos(a)*r,s=.79+rand()*1.24;
  if(z>2&&Math.abs(x)<14)continue;
  if(Math.abs(x)<4&&z<-15&&z>-26)continue;
  rod(wood,x,0,z,x,4*s,z,.294*s);
  for(let i=0;i<4;i++){
   const w=(2.119-i*.298)*s;
   part('pine',[0x28504b,0x376858,0x478469,0x6b9666][i],x,(2.782+i*1.336)*s,z,w,3.61*s,w,a);
  }
 }
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const a=-1.041+j*.568,z=(14.16+rand()*1.67)*sin(a);
   const x=side*Math.max(z>0?12.73:0,(14.16+rand()*1.67)*cos(a));
   const h=4.89+rand()*1.87,coral=j===0||j===3;
   rod(0x794e40,x,0,z,x+side*.531,h,z,.432);
   for(let k=0;k<5;k++){
    const b=TAU*k/5,x1=x+cos(b)*1.81,v=z+sin(b)*1.81,y=h+.83*sin(b);
    rod(wood,x,h*.43,z,x1,y,v,.241);
    puff(coral?0xe89c7b:0x79a35e,x1,y,v,2.042,2.07,1.972,b);
   }
   puff(coral?0xefba89:0x86ae67,x,h+1.36,z,2.431,1.83,2.498,a);
   // A few hanging leaves echo a weeping willow.
   for(let k=0;k<7;k++){
    const u=x-side*(2.17+rand()*.815),v=z+(rand()-.5)*4;
    for(let b=0;b<5;b++)puff(coral?0xcca168:0x638e4f,u+.099*sin(b),h-.261*b-rand()*.314,v,.217,.262,.155,b);
   }
  }
 }
 const petals=mobile?152:281;
 for(let i=0;i<petals;i++){
  const a=TAU*i/petals,r=10.687+rand()*2.329;
  const x=r*sin(a),z=-r*cos(a);
  if(Math.abs(x)<1.648&&z<-9.29)continue;
  const s=(.23+rand()*.381)*(z>5?.674:1);
  puff(get([0x488568,0x83a561,0x6ba55d,0x94ba78]),x,s*.74,z,1.46*s,s*1.41,s*1.45,a);
  if(i%4===1){
   const y=1.772*s;
   part('post',cream,x,y*.5,z,.073,y,.073);
   part('lip',i%3?0xc96853:0xc57d56,x,y,z,s*.832,s*.551,s*.832);
   part('bud',i%3?0xe48965:0xf2b678,x,y+.249*s,z,.72*s,.363*s,.72*s);
  }
  for(let j=0;j<4;j++){
   const t=a+j*2.31,q=x+cos(t)*s,v=z+sin(t)*s;
   dot(get(paint),q,s*1.717+rand()*.183,v,.047+rand()*.079);
  }
 }
 for(let j=0;j<(mobile?860:1430);j++){
  const a=rand()*TAU,r=9.629+rand()**2*5.6;
  if(r>11.5&&cos(a)<-.7||Math.abs(sin(a))<.106&&cos(a)>.86)continue;
  const x=sin(a)*r,z=-cos(a)*r,h=.098+rand()*.31;
  part('gable',get([0x669355,0x578c53,0x8dac70]),x,.008,z,.147,h,.037,a,.29,rand()-.5);
  if(j%4===0)tile(get(paint),x,.028,z,.061,.031,.148,a);
 }
}

// Each flower-light gradually opens five paper petals and changes from
// celadon to gold. The progress field runs symmetrically towards the portal.
function procession(root,kit,mobile,still){
 const {disc,dot,part,halo}=kit,n=18,count=n*5;
 const cores=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),n);
 const petals=new T.InstancedMesh(new T.IcosahedronGeometry(1,mobile?0:1),paper({depth:.71}),count);
 const poses=[];
 for(let i=0;i<n;i++){
  const side=i%2?-1:1;
  const f=Math.floor(i/2)/8,a=side*(2.591-2.288*f),r=10.036;
  const x=Math.sin(a)*r,z=-cos(a)*r,h=z>4?.565:1.079+.163*Math.cos(i*2);
  disc(shade,x,.128,z,.369,.254);disc(honey,x,.247,z,.342,.069);
  part('lip',teal,x,h*.52,z,.199,h,.199);
  disc(bronze,x,h,z,.291,.125);dot(honey,x,h+.079,z,.248);
  halo(x,h+.36,z,1.651);
  poses.push({x,z,h:h+.29,f});
 }
 for(const mesh of [cores,petals]){
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),12);root.add(mesh);
 }
 cores.name='Lantern procession';petals.name='Petals waking';
 const a=new T.Object3D(),c=new T.Color(),lit=new T.Color(0xffdf7b),tip=new T.Color(0xf99e70);
 const update=(progress,t)=>{
  for(let i=0;i<n;i++){
   const {x,z,h,f}=poses[i];
   const v=T.MathUtils.smoothstep(progress,f*.8,f*.8+.2);
   const up=still?0:v*.046*sin(t*2.4+i*3.47);
   a.position.set(x,h+.121+up,z);a.scale.set(.202+v*.092,.27+v*.154,.202+v*.092);
   a.rotation.set(0,i,0);a.updateMatrix();
   cores.setMatrixAt(i,a.matrix);cores.setColorAt(i,c.setHex(0x619378).lerp(lit,v));
   for(let j=0;j<5;j++){
    const b=TAU*j/5+i;
    a.position.set(x+sin(b)*(.182+.159*v),h+up-.093*v,z+cos(b)*(.182+.159*v));
    a.scale.set(.132+.09*v,.306+.08*v,.123);a.rotation.set(.117+v*.936,b,0,'YXZ');a.updateMatrix();
    const k=i*5+j;
    petals.setMatrixAt(k,a.matrix);petals.setColorAt(k,c.setHex(0x7faa69).lerp(tip.setHex(paint[i%5]),v));
   }
  }
  for(const m of [cores,petals]){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 };
 update(0,0);return update;
}

function pollen(root,clock,level,mobile){
 const rand=seed(636),g=new T.BufferGeometry(),xyz=[];
 for(let i=0;i<(mobile?108:206);i++){
  const a=rand()*TAU,r=8.5+rand()*5;
  xyz.push(r*sin(a),.11+rand()*3.43,-r*cos(a));
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const mat=new T.ShaderMaterial({
  uniforms:{clock,level},transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock; uniform float level; varying float fade;
    void main(){
     vec3 p=position;
     float a=clock*.76+p.x*2.47+p.z*1.29;
     p+=vec3(.35*cos(a),(.27+.31*level)*sin(a),.38*cos(a*.73));
     p.y+=.6*level;
     fade=(.29+.53*level)*(.66+.36*cos(a*2.27));
     vec4 q=modelViewMatrix*vec4(p,1.);
     gl_PointSize=clamp((46.+42.*level)/max(.2,-q.z),1.,8.);
     gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`
    varying float fade;
    void main(){
     vec2 d=abs(gl_PointCoord-.5);
     gl_FragColor=vec4(1.,.85,.37,fade*(1.-smoothstep(.11,.49,d.x+d.y)));
     #include <colorspace_fragment>
    }`
 });
 const points=new T.Points(g,mat);points.name='Firefly trail';root.add(points);
}

export function buildGlade(scene,{mobile=false,reduced=false}={}){
 const still=Boolean(reduced?.matches??reduced);
 const root=new T.Group();scene.add(root);root.name='Lantern Glade';
 const clock={value:0},evening={value:0},level={value:0};
 const sky=skyLight(scene,clock,evening,mobile);
 meadow(root,mobile);
 const kit=brush(root,mobile);arbor(kit);woods(kit,mobile);
 const open=procession(root,kit,mobile,still);kit.finish(evening);
 pollen(root,clock,level,mobile);
 let target=0;
 function sunset(enabled){
  sky.set(enabled);
  scene.fog.density=enabled?.017:.0148;
 }
 function bloom(progress){
  target=T.MathUtils.clamp(Number.isFinite(progress)?progress:0,0,1);
  if(still){level.value=target;open(target,0)}
 }
 function tick(seconds){
  if(!Number.isFinite(seconds)||still)return;
  const dt=T.MathUtils.clamp(seconds-clock.value,0,.19);
  const was=level.value;
  level.value=T.MathUtils.damp(was,target,5.6,dt);
  if(Math.abs(target-level.value)<.0008)level.value=target;
  clock.value=seconds;sky.move();
  if(level.value||was)open(level.value,seconds);
 }
 sunset(false);
 return {tick,sunset,bloom};
}
