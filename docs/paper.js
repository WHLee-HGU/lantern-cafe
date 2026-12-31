import * as T from './vendor/three.module.min.js';

// The same small, seamless sheet is used on every island. R is the tooth of
// the paper, G is broken pastel strokes and B is the underlying colour wash.
// This is material data, not a colour image, so leave it in NoColorSpace.
let sheet;
function paperStock(){
 if(sheet)return sheet;
 const n=256,mask=n-1,size=n*n;
 let seed=0x6e726f;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const at=(x,y)=>(x&mask)+n*(y&mask);
 const pulp=new Float32Array(size),wax=new Float32Array(size),wash=new Float32Array(size);
 for(let i=0;i<size;i++)pulp[i]=(rnd()+rnd()+rnd()-1.5)*.35;
 // Little pale fibres with darker undersides, crossing the edge of the tile.
 for(let i=0;i<4900;i++){
  const x=rnd()*n,y=rnd()*n,angle=rnd()*Math.PI,l=2+rnd()**2*8;
  const dx=Math.cos(angle),dy=Math.sin(angle),tone=.045+.14*rnd();
  for(let j=0;j<l;j++){
   const u=Math.floor(x+j*dx),v=Math.floor(y+j*dy);
   pulp[at(u,v)]+=tone;
   pulp[at(u,v+1)]-=tone*.67;
  }
 }
 // Pigment catches in little broken, diagonal strokes of varying lengths.
 for(let i=0;i<5600;i++){
  const x=rnd()*n,y=rnd()*n,angle=(i%5?-.61:.93)+.44*(rnd()-.5);
  const dx=Math.cos(angle),dy=Math.sin(angle),length=3+rnd()*15,ink=(rnd()-.5)*.62;
  for(let k=0;k<length;k++){
   const u=Math.floor(x+dx*k),v=Math.floor(y+dy*k);
   if(rnd()<.19)continue;
   wax[at(u,v)]+=ink;
   wax[at(u,v+1)]+=ink*.39;
  }
 }
 // Periodic, softly varying areas of uneven pigment beneath the fibres.
 for(const step of [4,12,32]){
  const knots=Float32Array.from({length:step*step},()=>rnd()-.5);
  const get=(i,j)=>knots[(i%step)+(j%step)*step];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=i*step/n,b=j*step/n,u=Math.floor(a),v=Math.floor(b),x=a-u,y=b-v;
   const p=x*x*(3-2*x),q=y*y*(3-2*y);
   wash[i+n*j]+=.39*((1-p)*((1-q)*get(u,v)+q*get(u,v+1))+p*((1-q)*get(u+1,v)+q*get(u+1,v+1)));
  }
 }
 const bytes=new Uint8ClampedArray(size*4);
 for(let i=0;i<size;i++){
  bytes[4*i]=127.5+255*pulp[i];
  bytes[4*i+1]=127.5+255*wax[i];
  bytes[4*i+2]=127.5+255*wash[i];
  bytes[4*i+3]=255;
 }
 sheet=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
 sheet.name='Pastel paper';
 sheet.wrapS=sheet.wrapT=T.RepeatWrapping;
 sheet.minFilter=T.LinearMipmapLinearFilter;
 sheet.magFilter=T.LinearFilter;
 sheet.generateMipmaps=true;
 sheet.needsUpdate=true;
 return sheet;
}

// Measure in metres before rotation, so a long beam and a short book have
// the same fibre size. Keep the original bind coordinates on the swimming
// whale, and the instance offset for individual planks on the same bridge.
const coordinates=`
 vec3 paperMetres = position;
 #ifdef USE_INSTANCING
  paperMetres *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  paperMetres += instanceMatrix[3].xyz;
 #endif
 vPaperPoint = paperMetres * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
`;

// Triplanar sampling also covers the UV-less cliffs. Never sample in screen
// space, and use ordinary filtered lookups so distant fibres fade to paper.
const pigment=`
 vec3 piece = vPaperPoint * uPaperScale;
 vec3 axes = cross(dFdx(piece),dFdy(piece));
 axes *= axes;
 axes /= max(dot(axes,vec3(1.0)), 1.e-24);
 vec3 grain = texture2D(uPaperStock,piece.yz).rgb * axes.x
            + texture2D(uPaperStock,piece.zx).rgb * axes.y
            + texture2D(uPaperStock,piece.xy).rgb * axes.z - 0.5;
 vec3 pigment = sqrt(max(diffuseColor.rgb,vec3(0.0)));
 float grey = dot(pigment,vec3(.27,.61,.12));
 pigment = mix(pigment,vec3(grey),.052);
 float chalk = uPaperLift + uPaperDepth*(.102*grain.x + .113*grain.y + .071*grain.z);
 pigment = mix(pigment,vec3(.985,.917,.845),chalk);
 pigment *= 1.0 + uPaperDepth * (.19*grain.x + .18*grain.y + .058*grain.z);
 pigment = max(pigment,vec3(.01));
 diffuseColor.rgb = pigment*pigment;
`;
const compress=`
 vec3 bright = max(outgoingLight - vec3(.65),vec3(0.0));
 outgoingLight += bright / (1.0 + 2.9*bright) - bright;
`;

// Keep Three's diffuse lighting, vertex paint, maps, fog and skinning.
// Paper has no view-dependent reflection. Material variants share a program.
export function paper({lift=.115,depth=1,scale=.38,...options}={}){
 const mat=new T.MeshLambertMaterial(options);
 mat.name='Pastel on paper';
 mat.customProgramCacheKey=()=> 'pastel-paper-v1';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uPaperStock={value:paperStock()};
  shader.uniforms.uPaperLift={value:lift};
  shader.uniforms.uPaperScale={value:scale};
  shader.uniforms.uPaperDepth={value:depth};
  shader.vertexShader='varying vec3 vPaperPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+coordinates);
  shader.fragmentShader=`varying vec3 vPaperPoint;
   uniform sampler2D uPaperStock;
   uniform float uPaperLift;
   uniform float uPaperScale;
   uniform float uPaperDepth;
  `+shader.fragmentShader
   .replace('#include <color_fragment>', '#include <color_fragment>\n'+pigment)
   .replace('#include <opaque_fragment>',compress+'\n#include <opaque_fragment>');
 };
 return mat;
}
