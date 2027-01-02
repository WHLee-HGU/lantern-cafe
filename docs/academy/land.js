import * as T from '../vendor/three.module.min.js';
import {railOffset} from './train-route.js';
import {seed,trees,poles} from './land-map.js?v=21';
import {lawn,windflowers} from './land-meadow.js?v=21';
import {skyLight} from './land-sky.js?v=18';
import {brush} from './land-brush.js';
import {architecture} from './land-homes.js?v=14';
import {drawValley} from './valley-art.js?v=15';
import {landmarks} from './land-mill.js?v=21';

export {sites,seats,walkable,cameraRoom} from './land-map.js?v=21';
const {PI,sin,cos}=Math;
function orchard(kit,mobile){
 const {part,dot,disc,puff,rod,tile}=kit,random=seed(7348);
 const leaves=[0x96b964,0x6ea674,0x97b160,0x72a25b,0x528f67,0x558f61];
 for(const [x,z,s] of trees){
  const foreground=Math.abs(x)<10&&z>-27&&z<8;
  const nearGarden=x>8&&x<23&&z>-24&&z<-12;
  const pine=z<-31&&x>16||random()<.14&&!foreground&&!nearGarden;
  const oak=0x86553d;
  const h=(foreground&&z>-5?4.44:3.75+random()*.94)*s;
  const t=(random()-.5)*s;
  const cherry=nearGarden||(!foreground&&random()<.073);
  const c=cherry?0xf2ae94:leaves[Math.floor(random()*leaves.length)];
  rod(oak,x,-.24,z,x+t*.4,h*.67,z,.301*s);
  part('lip',0x82523c,x,.36*s,z,.41*s,.72*s,.41*s);
  if(pine){
   for(let j=0;j<4;j++){
    const size=(2-j*.305)*s;
    part('pine',[0x34665a,0x397462,0x498862,0x78a363][j],
      x,2.7*s+j*1.17*s,z,size,3.13*s,size,j*2);
   }
   continue;
  }
  const spin=random()*2*PI;
  for(let j=0;j<3;j++){
   const b=spin+2*PI*j/3,a=x+t+1.42*s*sin(b),u=z+1.42*s*cos(b);
   const y=h+(.17+random()*.75)*s;
   rod(j%2?0x754837:oak,x+t*.28,h*(.36+j*.091),z,a,y-.1,u,.174*s);
   puff(c,a,y,u,1.66*s,1.34*s,1.53*s,b);
   if(foreground||nearGarden||(!mobile&&j===0)){
    const edge=cherry?0xf6bcab:0x9fbd67;
    for(let k=0;k<3;k++){
     const w=b+k*2.18,r=(.33+random()*.385)*s;
     puff(k===0?edge:c,a+1.37*s*sin(w),y+(.43-k*.39)*s,u+1.32*s*cos(w),r,r*.82,r*1.13,w);
    }
   }
  }
  puff(c,x+t,h+1.79*s,z,2.03*s,1.64*s,1.94*s,spin);
  if(foreground){
   for(let j=0;j<10;j++){
    const a=random()*2*PI,d=.85+random()*.92,r=.2+random()*.45;
    puff(j%2?0x609259:0x96ae67,x+d*sin(a),r*.58,z+d*cos(a),r,r*.86,r,a);
    if(j%2===0)dot(j===2?0xffdb80:0xfbb8a8,x+d*sin(a),r*1.35,z+d*cos(a),.1);
   }
  }
 }
 // Spruce tree line and little rolling hummocks frame the outer meadow.
 for(let i=0;i<178;i++){
  const side=i%4,d=(i/178-.5)*125;
  const x=side<2?d:(side===2?-1:1)*(66+random()*8);
  const z=side>=2?d:(side?-1:1)*((side?62:52)+random()*9);
  const r=1.45+random()*1.34;
  part('pine',i%2?0x4d8376:0x527965,x,r,z,r,r*3.57,r,i*1.6);
  if(i%4===0)part('bud',0x78a168,x,-.7,z,7,3.5+random()*5,6,i);
 }
 for(let i=0;i<36;i++){
  const a=2*PI*i/36;
  const dist=74+Math.max(0,18-railOffset(74*sin(a),74*cos(a)));
  part('bud',0x7eac86,dist*sin(a),-.5,dist*cos(a),13,5+random()*8,14,a);
 }
 // Split rail fence and fieldstone edging beside the entry.
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const x=s*(3.4+.165*i),z=-9.24-1.89*i;
   const u=s*(3.4+.165*(i+1)),v=z-1.89;
   disc(0xa97047,x,.457,z,.093,.914);
   dot(0xe7b672,x,.924,z,.123);
   if(i<5)for(const y of [.327,.733])rod(0xd19869,x,y,z,u,y,v,.112,'tile');
  }
  for(let j=0;j<25;j++){
   const x=s*(2.16+random()*.99),z=-15.82-random()*6.8;
   if(s>0&&x<3.03)continue;
   const size=.081+random()*.16;
   part('bud',j%2?0xe3c09d:0xe5cca4,x,.003,z,size,size*.45,size*.85,j);
  }
 }
 // Brass pointers in the foreground, with no text competing with class labels.
 for(const [x,z] of [[-4,-.2],[11.7,-15],[-11,23],[35,-7.6]]){
  for(const [s,y,c] of [[1,1.91,0x457369],[-1,1.46,0x9c5740]]){
   tile(c,x+s*.12,y,z+.094,1.35,.333,.12);
   part('gable',c,x+s*.798,y,z+.094,.333,.295,.12,0,0,-s*PI/2);
   for(const t of [-1,1])rod(0xffdf96,x+s*.409,y+t*.083,z+.18,x+s*.539,y,z+.18,.031);
   tile(0xf0c576,x+s*.043,y,z+.17,.115,.115,.045,0,0,PI*.25);
  }
 }
}

function driftingSeeds(root,clock,evening,mobile){
 const random=seed(2630),positions=[],colors=[];
 for(let n=0;n<(mobile?290:640);n++){
  const near=n<100;
  positions.push((random()-.5)*(near?32:104),.55+random()*4.3,(random()-.5)*(near?27:97)-(near?12:0));
  colors.push(1,.74+random()*.25,.34+random()*.46);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexColors:true,
  uniforms:{clock,evening},
  vertexShader:`
   uniform float clock;
   varying vec3 tint;varying float fade;
   void main(){
    vec3 p=position;
    float t=p.x*2.+p.z+clock*.71;
    p+=vec3(.54*sin(t*.5),.39*sin(t),.44*cos(t*.4));
    vec4 q=modelViewMatrix*vec4(p,1.);
    tint=color; fade=(.47+.35*sin(t*1.87))*(1.-smoothstep(8.,27.,-q.z));
    gl_PointSize=clamp(38./max(.5,-q.z),1.,8.);
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   varying vec3 tint;varying float fade;uniform float evening;
   void main(){
    vec2 p=abs(gl_PointCoord-.5);
    float a=(1.-smoothstep(.23,.48,p.x+p.y))*fade;
    gl_FragColor=vec4(tint,a*(.58+.42*evening));
    #include <colorspace_fragment>
   }`
 });
 const motes=new T.Points(g,mat);motes.name='Thistledown';root.add(motes);
}

// Warm pools under the lanterns cost one draw call across the whole valley.
function amberPools(root){
 const lamp=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    varying vec2 coord;varying float fade;
    void main(){
     coord=position.xz*2.;
     vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
     fade=1.-smoothstep(9.,34.,-p.z);
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec2 coord;varying float fade;
    void main(){
     float r=max(0.,1.-dot(coord,coord));
     gl_FragColor=vec4(1.,.42,.08,.27*fade*r*r);
     #include <colorspace_fragment>
    }`}),poles.length);
 const m=new T.Matrix4();
 poles.forEach(([x,z],i)=>lamp.setMatrixAt(i,m.makeScale(8.3,1,8.3).setPosition(x,.018,z)));
 lamp.visible=false;lamp.name='Lantern pools';root.add(lamp);return lamp;
}

export function buildLand(scene,{mobile=false,reduced=false}={}){
 const root=new T.Group();root.name='Highbell Valley';scene.add(root);
 const time={value:0},evening={value:0},still=!!(reduced?.matches??reduced);
 const light=skyLight(scene,time,evening,mobile);
 lawn(root,mobile);
 const kit=brush(root,mobile);
 const gables=architecture(kit,seed(619813),mobile);
 const move=landmarks(root,kit,gables,mobile);
 orchard(kit,mobile);
 drawValley(kit);
 kit.finish(evening);
 const tint=windflowers(root,time,mobile),lamps=amberPools(root);
 driftingSeeds(root,time,evening,mobile);
 function sunset(on){
  light.set(on);tint(on);lamps.visible=!!on;
 }
 function tick(seconds){
  if(still||!Number.isFinite(seconds))return;
  time.value=seconds;light.move();move(seconds);
 }
 return {tick,sunset};
}
