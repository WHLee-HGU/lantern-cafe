import * as T from '../vendor/three.module.min.js';
import {brush} from './land-brush.js';
import {trainPose,lapLength,carSpacing,coachCount} from './train-route.js';

const iron=0x34303d,umber=0x6b4040,red=0xb24e3e,copper=0xc47a46,gilt=0xf6bd63,
 jade=0x23635b,sage=0x489682,cream=0xffe5af,coal=0x253746,light=0xffdc8b;
const sides=[-1,1],pi=Math.PI;
const maxCoaches=coachCount(100),wheelRadius=.456;
const heading=p=>-Math.atan2(p.tz,p.tx);

function tracks(root,mobile){
 const {tile,finish}=brush(root,mobile);
 const n=Math.ceil(lapLength/.836),step=lapLength/n;
 // Connect the endpoints of each rail separately (different radii on a bend).
 for(let i=0;i<n;i++){
  const p=trainPose(step*i),q=trainPose(step*(i+1));
  tile(i%3?0x765048:0x996749,p.x,.038,p.z,.234,.074,2.65,heading(p));
  for(const s of sides){
   const x=p.x-.96*s*p.tz,z=p.z+.96*s*p.tx;
   const dx=q.x-.96*s*q.tz-x,dz=q.z+.96*s*q.tx-z;
   tile(0x55505a,x+dx*.5,.118,z+dz*.5,Math.hypot(dx,dz)+.005,.102,.129,-Math.atan2(dz,dx));
   if(!mobile)tile(0xb58c60,x,.095,z,.152,.065,.35,heading(p));
  }
 }
 finish({value:0});
}

function chassis(tile){
 tile(iron,0,.81,0,5.61,.32,2.19);
 tile(iron,-2.99,.705,0,.98,.17,.24);
 tile(umber,0,1.016,0,5.69,.149,2.46);
 for(const s of sides){
  tile(red,s*2.78,.886,0,.15,.31,2.41);
  tile(copper,0,.951,s*1.237,5.64,.095,.036);
 }
}
function engine(kit){
 const {tile,disc,rod,part,dot,halo}=kit;
 chassis(tile);
 // Open cab and a curved, ribbed enamel canopy.
 tile(jade,-2.67,1.297,0,.159,.47,2.33);
 tile(umber,-1.69,1.1,0,2.12,.06,2.38);
 tile(iron,-.675,1.788,0,.199,1.316,2.21);
 for(const s of sides){
  const z=s*.49;
  rod(copper,-.75,2.07,z,-.827,2.07,z,.241,'band');
  rod(cream,-.809,2.07,z,-.844,2.07,z,.186,'band');
  rod(iron,-.861,2.07,z,-.861,2.19,z+.082*s,.018);
 }
 rod(gilt,-.799,1.362,.63,-1.117,1.901,.63,.049);
 dot(red,-1.117,1.901,.63,.119);
 for(const s of sides){
  const z=s*1.144;
  for(const x of [-2.65,-.73]){
   tile(umber,x,2.42,z,.138,2.02,.138);
   tile(gilt,x,3.24,z,.225,.155,.225);
  }
  tile(jade,-1.69,1.32,z,2.06,.55,.139);
  tile(gilt,-1.69,1.6,z,2.04,.062,.155);
  tile(gilt,-1.69,1.329,z*1.07,.266,.266,.049,0,0,pi/4);
  tile(umber,-1.68,3.37,z,2.57,.198,.223);
  tile(gilt,-1.68,3.357,z*1.099,2.58,.063,.032);
  tile(iron,-.974,.608,z*1.113,.765,.107,.33);
  tile(copper,-.974,.613,z*1.26,.78,.092,.032);
  // Long brass handrail above the footplate.
  rod(gilt,-.69,1.66,s*.97,2.46,1.66,s*.97,.046);
  for(const x of [-.27,1,2.33])disc(copper,x,1.36,s*.97,.04,.61);
 }
 for(let i=-4;i<=4;i++){
  const a=i*.103;
  tile(jade,-1.69,.78+2.934*Math.cos(a),2.934*Math.sin(a),2.666,.155,.329,0,a);
  for(const s of sides)tile(gilt,-1.69+s*1.326,.78+2.934*Math.cos(a),2.934*Math.sin(a),.054,.122,.329,0,a);
 }
 // Boiler, firebox and the lantern at the prow.
 function barrel(c,x,r,w,mat){
  rod(c,x-w*.5,1.863,0,x+w*.5,1.863,0,r,'band',mat);
 }
 barrel(jade,.927,.831,3.213);
 for(const x of [-.42,.54,1.53,2.351])barrel(gilt,x,.869,.086);
 barrel(coal,2.462,.883,.289);
 barrel(copper,2.6,.741,.114);barrel(iron,2.662,.644,.069);
 barrel(gilt,2.717,.385,.066);barrel(light,2.754,.311,.054,'light');halo(2.85,1.86,0,4.36);
 for(let i=0;i<10;i++){
  const a=i*pi/5;
  dot(gilt,2.701,1.863+.535*Math.sin(a),.535*Math.cos(a),.055);
 }
 for(const s of sides){
  disc(iron,2.574,1.234,s*.96,.135,.429);
  dot(light,2.574,1.447,s*.96,.133,'light');halo(2.625,1.447,s*.96,1.74);
 }
 // Bell-shaped stack, steam dome, whistle and cowcatcher.
 disc(iron,1.942,2.986,0,.31,1.061);
 for(const h of [2.71,3.15])disc(gilt,1.942,h,0,.376,.093);
 part('lip',red,1.942,3.434,0,.463,.439,.463,0,pi);
 disc(gilt,1.942,3.64,0,.517,.076);disc(coal,1.942,3.685,0,.403,.023);
 disc(copper,.394,2.744,0,.355,.371);
 part('round',gilt,.394,2.909,0,.355,.262,.355);
 disc(gilt,-.344,2.909,.352,.085,.6);disc(copper,-.344,3.14,.352,.141,.223);
 for(let i=-4;i<=4;i++){
  const z=.255*i;
  rod(red,2.69,.828,z,3.19-.223*Math.abs(z),.297,z,.089,'tile');
 }
 tile(iron,3.068,.334,0,.199,.105,2.31);
}

function coach({tile,dot,disc}){
 chassis(tile);
 tile(0xb77851,0,1.093,0,5.45,.071,2.33);
 for(const x of [-1.78,0,1.78]){
  tile(0x97624a,x,1.15,0,1.47,.119,2.08);
  tile(umber,x-.689,1.357,0,.116,.506,2.08);
 }
 for(const s of sides){
  tile(red,s*2.694,1.255,0,.114,.425,2.353);
  tile(copper,s*2.694,1.507,0,.141,.101,2.405);
  tile(red,0,1.249,s*1.16,5.483,.414,.137);
  tile(cream,0,1.491,s*1.16,5.505,.077,.153);
  tile(umber,0,1.56,s*1.16,5.544,.081,.197);
  for(const x of [-1.78,0,1.78]){
   tile(umber,x,1.264,s*1.233,1.56,.312,.054);
   tile(jade,x,1.264,s*1.261,1.466,.238,.04);
   tile(gilt,x,1.264,s*1.286,.18,.18,.033,0,0,pi*.25);
   for(const d of sides)tile(sage,x+d*.42,1.264,s*1.286,.465,.041,.033);
  }
  for(const x of [-2.639,2.639]){
   tile(umber,x,1.508,s*1.15,.146,.836,.146);
   disc(gilt,x,1.941,s*1.15,.125,.099);
   dot(light,x,2.066,s*1.15,.149,'light');
   disc(iron,x,2.212,s*1.15,.135,.065);
  }
 }
}

function wheelset({rod,tile,part}){
 for(const s of sides){
  const disk=(color,z,r,width)=>part('band',color,0,0,z*s,r,width,r,0,pi/2);
  disk(iron,.967,wheelRadius,.327);
  disk(copper,1.136,.408,.044);disk(red,1.166,.339,.047);
  for(let i=0;i<4;i++)tile(gilt,0,0,1.194*s,.698,.043,.038,0,0,i*pi/4);
  disk(iron,1.222,.134,.091);disk(gilt,1.275,.087,.037);
  rod(cream,.244,0,1.195*s,.244,0,1.269*s,.06);
 }
}

// Replicate the brush batches for entire cars. The maximum-length train uses
// the same draw count as two coaches, including the rotating wheel details.
function fleet(parent,mobile,name,build,capacity,bounds){
 const template=new T.Group(),kit=brush(template,mobile);
 build(kit);kit.finish({value:0});
 const transform=new T.Matrix4(),base=new T.Matrix4();
 const parts=template.children.map(source=>{
  const n=source.count,mesh=new T.InstancedMesh(source.geometry,source.material,n*capacity);
  mesh.name=name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const colors=new Float32Array(3*n*capacity);
  for(let j=0;j<capacity;j++)colors.set(source.instanceColor.array,3*n*j);
  mesh.instanceColor=new T.InstancedBufferAttribute(colors,3);
  mesh.boundingSphere=bounds;parent.add(mesh);
  return {mesh,n,source};
 });
 return (index,matrix)=>{
  for(const {mesh,n,source} of parts){
   for(let k=0;k<n;k++){
    source.getMatrixAt(k,base);mesh.setMatrixAt(index*n+k,transform.multiplyMatrices(matrix,base));
   }
   mesh.count=n*(index+1);mesh.instanceMatrix.needsUpdate=true;
  }
 };
}

// Soft contact shading follows the train without an extra shadow pass.
function contactShadow(root,bounds){
 const plane=new T.PlaneGeometry(6.92,3.82,12,8),positions=plane.attributes.position,colors=[];
 plane.rotateX(-pi/2);
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i)/3.46,z=positions.getZ(i)/1.91;
  colors.push(.04,.023,.059,.53*(1-x**4)*(1-z**4));
 }
 plane.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 const shadow=new T.InstancedMesh(plane,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false
 }),maxCoaches+1);
 shadow.name='Meadow train shadow';shadow.boundingSphere=bounds;root.add(shadow);
 return shadow;
}

export function railway(outdoor,{mobile=false,reduced=false}={}){
 const root=new T.Group(),loco=new T.Group(),evening={value:0};
 root.name='Meadow Railway';loco.name='Meadow locomotive';outdoor.add(root);root.add(loco);
 tracks(root,mobile);
 const kit=brush(loco,mobile);engine(kit);kit.finish(evening);
 const bounds=new T.Sphere(),shadow=contactShadow(root,bounds);
 const coaches=fleet(root,mobile,'Open coaches',coach,maxCoaches,bounds);
 const wheels=fleet(root,mobile,'Meadow wheels',wheelset,3*(maxCoaches+1),bounds);
 const cloud=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
  new T.MeshLambertMaterial({color:0xfff4df,transparent:true,opacity:.53,depthWrite:false}),8);
 cloud.name='Whistle steam';cloud.frustumCulled=false;root.add(cloud);
 const pose=new T.Matrix4(),turn=new T.Matrix4(),axle=new T.Matrix4();
 let last,count;
 function tick(distance,running,seconds,phase,n=2){
  evening.value=phase?1:0;
  if(distance!==last||count!==n){
   const middle=trainPose(distance-.5*n*carSpacing);
   bounds.center.set(middle.x,1.2,middle.z);bounds.radius=n*carSpacing*.5+4.3;
   last=distance;count=n;
   shadow.count=n+1;shadow.instanceMatrix.needsUpdate=true;
   turn.makeRotationZ(-distance/wheelRadius);
   for(let i=0;i<=n;i++){
    const p=trainPose(distance-i*carSpacing),angle=heading(p);
    pose.makeRotationY(angle).setPosition(p.x,0,p.z);
    if(i===0){loco.position.set(p.x,0,p.z);loco.rotation.y=angle}
    else coaches(i-1,pose);
    shadow.setMatrixAt(i,pose.setPosition(p.x,.183,p.z));
    for(let k=0;k<3;k++){
     const x=(k-1)*1.86;
     axle.multiplyMatrices(pose,turn).setPosition(p.x+x*p.tx,.625,p.z+x*p.tz);
     wheels(i*3+k,axle);
    }
   }
  }
  cloud.visible=running&&!reduced;
  if(cloud.visible){
   for(let i=0;i<cloud.count;i++){
    const t=(i/cloud.count+seconds*.71)%1;
    const r=(.18+.67*t)*Math.min(1,4-4*t),p=trainPose(distance+1.94-7*t);
    pose.makeScale(r,1.16*r,r).setPosition(p.x+Math.sin(13*t)*t*.53,3.79+3.93*t,p.z+.67*t);
    cloud.setMatrixAt(i,pose);
   }
   cloud.instanceMatrix.needsUpdate=true;
  }
 }
 tick(0,false,0,0);
 return {tick};
}
