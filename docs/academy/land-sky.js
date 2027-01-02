import * as T from '../vendor/three.module.min.js';
import {seed} from './land-map.js';
import {skyChart,catalogue,paintObject} from './celestial.js?v=15';

let chart;
function nightTexture(mobile){
 if(!chart){
  const art=skyChart(mobile?2048:3584,false);if(!art)return null;
  chart=new T.CanvasTexture(art);
  chart.colorSpace=T.SRGBColorSpace;chart.wrapS=T.RepeatWrapping;
 }
 return chart;
}
// One atlas for the eight distant objects. Keep their fine ink lines at telescope
// magnification, with precisely the same bearings for a walker and a viewer.
let skyBodies;
function planets(mobile){
 if(!skyBodies){
  const sheet=document.createElement('canvas'),n=mobile?384:640;
  sheet.width=n*4;sheet.height=n*2;
  const ink=sheet.getContext('2d'),positions=[],coords=[],indices=[];
  const r=Math.PI/180;
  for(const [i,p] of catalogue.entries()){
   const col=i%4,row=i>>2;
   paintObject(ink,p,(col+.5)*n,(row+.5)*n,n/8);
   const rotation=new T.Euler(p.alt*r,-p.az*r,0,'YXZ');
   const radius=4*Math.tan(p.r*r);
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const corner=new T.Vector3(x*radius,y*radius,-1).applyEuler(rotation);
    positions.push(...corner.toArray());
    coords.push((col+.5+x*.5)/4,1-(row+.5-y*.5)/2);
   }
   const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const geometry=new T.BufferGeometry(),texture=new T.CanvasTexture(sheet);
  texture.colorSpace=T.SRGBColorSpace;
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geometry.setIndex(indices);
  const material=new T.ShaderMaterial({
   uniforms:{bodies:{value:texture}},transparent:true,depthWrite:false,
   vertexShader:`varying vec2 paper;
    void main(){
     paper=uv;
     vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
     gl_Position=p.xyww;
    }`,
   fragmentShader:`uniform sampler2D bodies;varying vec2 paper;
    void main(){
     gl_FragColor=texture2D(bodies,paper);
     #include <colorspace_fragment>
    }`
  });
  skyBodies={geometry,material};
 }
 const mesh=new T.Mesh(skyBodies.geometry,skyBodies.material);
 mesh.name='Celestial objects';mesh.frustumCulled=false;mesh.renderOrder=-88;
 return mesh;
}
// Small high-contrast sparkles at infinite distance. Their positions are
// fixed in the sky when walking through the world or turning the camera.
function constellations(scene,clock,mobile){
 const rnd=seed(561),coords=[],sparkles=[];
 for(let i=0;i<(mobile?970:1640);i++){
  const angle=rnd()*2*Math.PI,y=.13+.8*rnd(),r=Math.sqrt(1-y*y);
  coords.push(Math.cos(angle)*r,y,Math.sin(angle)*r);
  sparkles.push(1.45+6.4*rnd()**4,rnd()*2*Math.PI);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geom.setAttribute('glint',new T.Float32BufferAttribute(sparkles,2));
 const strength={value:0};
 const paint=new T.ShaderMaterial({
  uniforms:{clock,strength},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock;attribute vec2 glint;varying float pulse;
   void main(){
    pulse=.76+.24*sin(glint.y+clock*(.6+glint.x*.16));
    gl_PointSize=glint.x*pulse;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=p.xyww;
   }`,
  fragmentShader:`
   uniform float strength;varying float pulse;
   void main(){
    vec2 u=abs(gl_PointCoord-.5);
    float d=1.-smoothstep(.025,.43,u.x+u.y);
    gl_FragColor=vec4(1.,.92,.76,pulse*d*strength);
    #include <colorspace_fragment>
   }`
 });
 const lights=new T.Points(geom,paint);
 lights.frustumCulled=false;lights.name='Firefly stars';lights.renderOrder=-90;scene.add(lights);
 return f=>{strength.value=f;lights.visible=f>0};
}

// A small skydome drawn at the far plane. The horizon uses the same colour
// as the aerial perspective, so distant ridges dissolve rather than pop out.
export function skyLight(scene,clock,evening,mobile){
 const night={value:false},atlas={value:null},sparkle=constellations(scene,clock,mobile);
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{evening,atlas,night,clock},
  vertexShader:`
    varying vec3 ray;
    void main(){
      ray=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=p.xyww;
    }`,
  fragmentShader:`
    varying vec3 ray;
    uniform float evening;
    uniform sampler2D atlas;
    uniform bool night;
    uniform float clock;
    void main(){
      vec3 d=normalize(ray);
      float f=smoothstep(-.09,.8,pow(max(.0,d.y),.72));
      vec3 day=mix(vec3(.803,.894,.854),vec3(.184,.546,.808),f);
      vec3 dusk=mix(vec3(1.,.545,.313),vec3(.159,.126,.365),f);
      vec3 light=normalize(vec3(-.43,.29-.13*evening,-1.));
      float closeToSun=max(.0,dot(d,light));
      float glow=pow(closeToSun,12.)*.36+pow(closeToSun,140.)*.48;
      vec3 c=mix(day,dusk,evening)+mix(vec3(.61,.46,.28),vec3(.95,.38,.13),evening)*glow;
      c=mix(c,vec3(1.,.926,.686),smoothstep(.99875,.99904,closeToSun));
      if(night){
       float u=.5+atan(d.x,-d.z)/6.2831853;
       float v=max(0.,asin(clamp(d.y,-1.,1.))/1.57079633);
       // Unwrap the longitudinal derivatives before mip selection at ±180°.
       vec2 uv=vec2(u,v);
       vec2 dx=dFdx(uv),dy=dFdy(uv);
       dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
       c=textureGrad(atlas,uv,dx,dy).rgb;
       float veil=v-.25-.055*sin(u*25.1327+clock*.075)-.019*sin(u*69.115+clock*.18);
       float curtain=exp(-340.*veil*veil)*(.5+.5*sin(u*43.982-clock*.14));
       c+=curtain*vec3(.011,.058,.053);
       // A faint moving trail at a fixed bearing in the world, shared by both cameras.
       float cycle=clock/9.;
       float age=fract(cycle)*4.;
       if(age<1.){
        vec2 arc=vec2(fract(u-.618034*floor(cycle)-.44)-.5,v-.57);
        vec2 dust=arc*vec2(4.,1.)+vec2(.107,.18)*age;
        float along=dot(dust,vec2(.511,.86));
        float across=dot(dust,vec2(.86,-.511));
        float streak=exp(-550000.*across*across)*smoothstep(-.001,.002,along)*max(0.,1.-along*13.);
        float head=exp(-76000.*dot(dust,dust));
        c+=vec3(.72,.94,1.)*(head+streak*.7)*sin(age*3.14159);
       }
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }));
 sky.name='Apricot sky';sky.frustumCulled=false;sky.renderOrder=-99;scene.add(sky);
 const sun=new T.DirectionalLight(),air=new T.HemisphereLight();
 scene.add(sun,air);
 scene.background=new T.Color(0xcce5dc);
 scene.fog=new T.FogExp2(0xe3f0e8,.0124);
 const rand=seed(9475),tau=Math.PI*2;
 const clouds=[],pt=new T.Object3D();
 for(let i=0;i<20;i++){
  const yaw=tau*(i+rand()*.51)/20,r=105+rand()*38,y=18+rand()*25;
  const x=Math.sin(yaw)*r,z=Math.cos(yaw)*r;
  const width=10+rand()*12;
  for(let j=0;j<8;j++){
   const w=(j-3.5)/3.5,s=1-.6*w*w;
   pt.position.set(x+w*width*.83,y+s*rand()*2,z+w*width*.34);
   pt.scale.set(width*(.22+rand()*.26),(.6+rand()*3.7)*s,4+rand()*3);
   pt.updateMatrix();clouds.push(pt.matrix.clone());
  }
 }
 const puff=new T.IcosahedronGeometry(1,mobile?0:1);
 const colors=[],coords=puff.getAttribute('position');
 for(let i=0;i<coords.count;i++){
  const tint=new T.Color(0xaec9da).lerp(new T.Color(0xfff9e5),Math.min(1,.8+coords.getY(i)*.8));
  colors.push(...tint.toArray());
 }
 puff.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const cloud=new T.InstancedMesh(puff,new T.MeshBasicMaterial({fog:false,vertexColors:true}),clouds.length);
 clouds.forEach((m,i)=>cloud.setMatrixAt(i,m));cloud.name='Slow clouds';scene.add(cloud);
 const peakColor=new T.Color(0xbacde3),riseColor=new T.Color(0x6aa598);
 const peaks=new T.MeshBasicMaterial({fog:false,vertexColors:true});
 const hills=new T.MeshBasicMaterial({fog:false,vertexColors:true});
 // Individually cut paper ridges. Build a ring around the whole playable area,
 // not a painted backdrop locked to one viewpoint.
 for(let n=0;n<3;n++){
  const pos=[],col=[],count=172,pts=[],r=132-n*22;
  const vertex=(p,c)=>{pos.push(...p);col.push(...c.toArray())};
  for(let i=0;i<count;i++){
   const angle=tau*i/count;
   const rare=(1+Math.sin(angle*7+n*.78))*.5;
   const h=(16+9*rare+rand()*10+Math.sin(angle*13+n*.3)*7)*(1-n*.3);
   const radius=r+rand()*8;
   const at=(d,y)=>[Math.sin(angle)*d,y,Math.cos(angle)*d];
   pts.push([at(radius,h),at(radius-3,h*(.72+rand()*.23)),at(radius-13,-1)]);
  }
  for(let i=0;i<count;i++){
   const a=pts[i],b=pts[(i+1)%count],wash=rand()*.12;
   const shade=peakColor.clone().lerp(riseColor,n*.49).lerp(new T.Color(0xfff3dc),wash);
   const base=new T.Color(0xc9dfd4);
   const cap=shade.clone().lerp(new T.Color(0xfffaef),n===0?.7:.02);
   vertex(a[0],cap);vertex(b[0],cap);vertex(a[1],cap);
   vertex(b[0],cap);vertex(b[1],cap);vertex(a[1],cap);
   vertex(a[1],shade);vertex(b[1],shade);vertex(a[2],base);
   vertex(b[1],shade);vertex(b[2],base);vertex(a[2],base);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const mesh=new T.Mesh(geo,n===0?peaks:hills);mesh.material.side=T.DoubleSide;
  mesh.name='Layered mountain ridge';scene.add(mesh);
 }
 function tint(color,a,b,f){color.setHex(a).lerp(new T.Color(b),f)}
 let objects;
 function set(phase){
  const f=phase?1:0,dark=phase===2;
  if(dark&&!atlas.value)atlas.value=nightTexture(mobile);
  night.value=dark&&!!atlas.value;
  if(night.value&&!objects){objects=planets(mobile);scene.add(objects)}
  if(objects)objects.visible=night.value;
  sparkle(dark?1:f*.35);
  tint(sun.color,0xffedd0,0xffb370,f);sun.intensity=2.07-f*.48;
  sun.position.set(-30,37-f*22,20);
  tint(air.color,0xebf6ff,0xf1dafa,f);tint(air.groundColor,0xe6ced0,0xc0a2bf,f);
  air.intensity=1.81-f*.56;
  tint(scene.fog.color,0xe0efe6,0xf2c3ab,f);
  scene.fog.density=.0124+f*.001;
  tint(cloud.material.color,0xfffdf7,0xffc59c,f);
  tint(hills.color,0xffffff,0xc695ad,f);
  tint(peaks.color,0xffffff,0xd3a7bb,f);
  if(dark){
   sun.color.setHex(0x96beff);sun.intensity=1.04;sun.position.set(-10,35,7);
   air.color.setHex(0xa9bafe);air.groundColor.setHex(0x9a85bb);air.intensity=.98;
   scene.fog.color.setHex(0x596a94);scene.fog.density=.016;
   cloud.material.color.setHex(0x54527e);
   hills.color.setHex(0x4d5981);peaks.color.setHex(0x7c77a3);
  }
  cloud.visible=!dark;
  evening.value=f;
 }
 set(0);
 return {set,move(){cloud.rotation.y=clock.value*.0015}};
}
