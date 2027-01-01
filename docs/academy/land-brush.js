import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {sites} from './land-map.js';

const PI=Math.PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
function gable(){
 const geo=new T.BufferGeometry();
 const vertices=[-.5,0,.5,.5,0,.5,0,1,.5,-.5,0,-.5,.5,0,-.5,0,1,-.5];
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setIndex([0,1,2,5,4,3,0,3,4,0,4,1,0,2,5,0,5,3,1,4,5,1,5,2]);
 const flat=geo.toNonIndexed();flat.computeVertexNormals();return flat;
}
function crown(detail){
 const geo=new T.IcosahedronGeometry(1,detail),pos=geo.getAttribute('position'),normal=geo.getAttribute('normal');
 const color=[];
 // A dark blue-green underside and lemon-cream crown create the painterly
 // dappled look without a forest of per-leaf sprites.
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i);
  const f=T.MathUtils.clamp(.56+.52*y-.14*x+.09*z,0,1);
  const c=new T.Color(0x579699).lerp(new T.Color(0xfff8bd),f);
  c.multiplyScalar(.57+f*.84);
  color.push(...c.toArray());
  const scale=.984+.04*Math.sin(3*x+4*y-5*z);
  pos.setXYZ(i,x*scale,y*scale,z*scale);
  const v=V(x,y,z).lerp(V(normal.getX(i),normal.getY(i),normal.getZ(i)),.17).normalize();
  normal.setXYZ(i,v.x,v.y,v.z);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));return geo;
}

// Sort parts by shared geometry and material. There are no per-window,
// per-lantern, per-branch or per-seat draw calls.
export function brush(parent,mobile){
 const shapes={
  tile:new T.BoxGeometry(),gable:gable(),
  post:new T.CylinderGeometry(1,1,1,6),band:new T.CylinderGeometry(1,1,1,14),
  lip:new T.CylinderGeometry(.83,1,1,12),bud:new T.IcosahedronGeometry(1,0),
  spire:new T.ConeGeometry(1,1,12),pine:new T.ConeGeometry(1,1,8),
  loop:new T.TorusGeometry(1,.062,4,18),leaf:crown(mobile?0:1),
  round:new T.SphereGeometry(1,mobile?10:14,8)
 };
 const ink=paper({lift:.078,depth:.86,scale:.34});
 const matte=new T.MeshLambertMaterial({vertexColors:true});
 const light=new T.MeshBasicMaterial({color:0xffefce});
 const paints={ink,matte,light},batches=new Map();
 const signs=[],halos=[];
 const q=new T.Quaternion(),e=new T.Euler(),matrix=new T.Matrix4();
 const pt=V(0,0,0),scale=V(0,0,0),axis=V(0,1,0),col=new T.Color();
 function part(kind,c,x,y,z,w,h,d,yaw=0,rx=0,rz=0,mat='ink'){
  const key=kind+'-'+mat;
  if(!batches.has(key))batches.set(key,{kind,mat,matrices:[],colors:[]});
  const row=batches.get(key);
  if(typeof yaw==='number')q.setFromEuler(e.set(rx,yaw,rz,'YXZ'));
  else q.copy(yaw);
  matrix.compose(pt.set(x,y,z),q,scale.set(w,h,d));
  row.matrices.push(...matrix.elements);
  col.set(c);row.colors.push(col.r,col.g,col.b);
 }
 function tile(c,x,y,z,w,h,d,yaw,rx,rz,mat){part('tile',c,x,y,z,w,h,d,yaw,rx,rz,mat)}
 function disc(c,x,y,z,r,h,mat){part('band',c,x,y,z,r,h,r,0,0,0,mat)}
 function dot(c,x,y,z,r,mat){part('bud',c,x,y,z,r,r,r,0,0,0,mat)}
 function loop(c,x,y,z,r,rx=0,ry=0,mat){part('loop',c,x,y,z,r,r,r,ry,rx,0,mat)}
 function rod(c,x,y,z,a,b,f,r,kind='post',mat){
  const v=V(a-x,b-y,f-z),h=v.length();
  if(h<.0001)return;
  const rot=new T.Quaternion().setFromUnitVectors(axis,v.normalize());
  part(kind,c,(x+a)*.5,(y+b)*.5,(z+f)*.5,r,h,r,rot,0,0,mat);
 }
 function puff(c,x,y,z,w,h,d=w,yaw=0){part('leaf',c,x,y,z,w,h,d,yaw,0,0,'matte')}
 function halo(x,y,z,size=1){halos.push([x,y,z,size])}
 function sign(id,x,y,z,w){signs.push({id,x,y,z,w})}
 function finish(evening){
  for(const [key,{kind,mat,matrices,colors}] of batches){
   const mesh=new T.InstancedMesh(shapes[kind],paints[mat],matrices.length/16);
   mesh.instanceMatrix.array.set(matrices);
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
   mesh.name='Painted '+key;parent.add(mesh);
  }
  batches.clear();
  shopSigns(parent,signs);
  lamplight(parent,halos,evening);
 }
 return {part,tile,disc,dot,rod,loop,puff,sign,halo,finish};
}

function shopSigns(parent,signs){
 const a=globalThis.document?.createElement('canvas'),g=a?.getContext('2d');
 if(!g||!signs.length)return;
 const h=112,w=576;a.width=w;a.height=h*signs.length;
 const positions=[],uv=[],ix=[];
 for(let i=0;i<signs.length;i++){
  const {id,x,y,z,w:width}=signs[i],j=i*4;
  const site=sites.find(s=>s.id===id);
  g.save();g.translate(w*.5,(i+.5)*h);
  g.fillStyle=({stars:'#514867',market:'#864737',cafe:'#794734',library:'#3b5349'})[id]||'#27504d';
  g.fillRect(-288,-56,576,112);g.lineWidth=3;g.strokeStyle='#efcb88';g.strokeRect(-277,-45,554,90);
  g.fillStyle='#ffdc83';
  for(const s of [-1,1]){
   g.save();g.translate(s*242,0);g.rotate(PI*.25);g.fillRect(-7,-7,14,14);g.restore();
   for(const r of [-1,1]){g.beginPath();g.arc(s*242,r*19,2,0,2*PI);g.fill()}
  }
  g.font='bold 43px Georgia, serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff0c2';
  g.fillText(site.name,0,3,426);g.restore();
  const u=width/2,v=u*h/w;
  positions.push(x-u,y+v,z,x-u,y-v,z,x+u,y-v,z,x+u,y+v,z);
  const top=1-(i+.003)/signs.length,bottom=1-(i+.997)/signs.length;
  uv.push(0,top,0,bottom,1,bottom,1,top);
  ix.push(j,j+1,j+2,j,j+2,j+3);
 }
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
 const sign=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex}));
 sign.name='Painted gilt shop signs';parent.add(sign);
}
function lamplight(parent,halos,evening){
 if(!halos.length)return;
 const mat=new T.ShaderMaterial({
  uniforms:{evening},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
    varying vec2 coord;
    void main(){
      vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      p.xy+=position.xy*instanceMatrix[0].x;
      coord=position.xy*2.;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec2 coord;uniform float evening;
    void main(){
      float s=max(0.,1.-length(coord));
      gl_FragColor=vec4(1.,.53,.19,(.19+.51*evening)*s*s*s);
      #include <colorspace_fragment>
    }`
 });
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,halos.length);
 const a=new T.Matrix4();
 halos.forEach(([x,y,z,r],i)=>mesh.setMatrixAt(i,a.makeScale(r,r,r).setPosition(x,y,z)));
 mesh.name='Candle halos';parent.add(mesh);
}
