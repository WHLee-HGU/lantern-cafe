import * as T from '../vendor/three.module.min.js';
import {buildWhale} from '../leviathan.js';
import {seed} from './land-map.js';
import {whalePath} from './flight-route.js';

// Reuse the original world's articulated paper humpback and its stitched constellations.
// The academy has different mountains, so we replace only the root transform of the swim.
export function nightPassage(scene,reduced){
 const sky=new T.Group();sky.name='Night passage';scene.add(sky);
 const swim=buildWhale(sky),whale=sky.getObjectByName('Starbound humpback');
 // The sky is above the valley's ground fog. Keep the markings readable from the tower.
 whale.traverse(part=>{if(part.material)part.material.fog=false});
 const rnd=seed(7319),count=235,positions=new Float32Array(count*3),sizes=[],tints=[];
 const dust=Array.from({length:count},(_,i)=>{
  sizes.push(i%11===0?1.85:.45+rnd());
  const col=new T.Color([0xffdb89,0xd5f6ff,0xc6cbff,0xfff3ca][i%4]);
  tints.push(col.r,col.g,col.b);
  return {u:rnd(),w:rnd()-.5,h:rnd()-.5,s:rnd()*6};
 });
 const geo=new T.BufferGeometry(),points=new T.BufferAttribute(positions,3);
 geo.setAttribute('position',points);geo.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
 geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
 const mat=new T.ShaderMaterial({
  blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  vertexShader:`attribute float size;attribute vec3 tint;varying vec3 vTint;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(size*145./max(-p.z,1.),1.,24.);
    vTint=tint*(1.-smoothstep(34.,90.,-p.z));
   }`,
  fragmentShader:`varying vec3 vTint;
   void main(){
    vec2 p=abs(gl_PointCoord*2.-1.);
    float light=pow(max(0.,1.-length(p)),2.)+.84*max(0.,1.-min(p.x,p.y)*9.-max(p.x,p.y));
    gl_FragColor=vec4(vTint,light);
    #include <colorspace_fragment>
   }`
 });
 const wake=new T.Points(geo,mat);wake.name='Whale stardust';wake.frustumCulled=false;sky.add(wake);
 return {sky,tick(seconds,phase=2){
  const t=reduced?0:seconds;
  const v=whalePath(seconds);
  swim(t);
  whale.position.set(v.x,v.y,v.z);
  whale.rotation.y=v.heading;
  wake.visible=phase!==0;
  if(!wake.visible)return v;
  for(let i=0;i<count;i++){
   const p=dust[i],u=(p.u+t*.048)%1;
   const path=whalePath(seconds-4-u*12);
   const w=(3+10*u)*p.w;
   points.setXYZ(i,path.x+w*path.tz,path.y+p.h*(2+8*u)+Math.sin(t*.43+p.s)+u*u*4,path.z-w*path.tx);
  }
  points.needsUpdate=true;
  return v;
 }};
}

// Two small paper wings unfold behind a flying sticker. Their cream edges stay legible at night.
export function wings(){
 const group=new T.Group();
 const shape=new T.Shape();
 shape.moveTo(.28,-.12);
 shape.bezierCurveTo(.46,.52,.86,.27,1.45,.73);
 shape.quadraticCurveTo(1.45,.29,1.01,.19);
 shape.quadraticCurveTo(1.20,.19,1.22,.23);
 shape.quadraticCurveTo(1.13,-.08,.82,-.08);
 shape.quadraticCurveTo(.96,-.07,.99,-.02);
 shape.quadraticCurveTo(.87,-.38,.28,-.23);
 shape.closePath();
 const geometry=new T.ShapeGeometry(shape);
 const edge=new T.LineBasicMaterial({color:0xd59a4c,transparent:true});
 const feather=new T.MeshBasicMaterial({color:0xfff0bc,side:T.DoubleSide,transparent:true});
 const line=new T.BufferGeometry().setFromPoints(shape.getPoints(9));
 for(const side of [-1,1]){
  const half=new T.Mesh(geometry,feather);half.scale.x=side;
  const seam=new T.Line(line,edge);seam.position.z=.005;half.add(seam);
  group.add(half);
 }
 return group;
}
