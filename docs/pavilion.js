import * as T from './vendor/three.module.min.js';
import {paper} from './paper.js';

// World coordinates in metres. The four tables follow the order of the
// bookshelves, the window, the big table, and the upholstered bench.
const localTables = [
  {x:-4.35,z:-4.10,r:1.16}, {x:4.55,z:-4.18,r:1.08},
  {x:-4.75,z:4.37,r:1.35}, {x:4.62,z:4.28,r:1.06}
];
const localSeats = [
  {id:'a1',x:-5.83,z:-4.10,ax:-6.36,az:-3.05},
  {id:'a2',x:-4.35,z:-2.62,ax:-3.50,az:-1.83},
  {id:'a3',x:-2.87,z:-4.10,ax:-1.83,az:-3.70},
  {id:'b1',x: 3.09,z:-4.18,ax: 2.03,az:-3.85},
  {id:'b2',x: 6.01,z:-4.18,ax: 6.84,az:-3.47},
  {id:'c1',x:-6.43,z: 4.37,ax:-6.98,az: 3.30},
  {id:'c2',x:-4.75,z: 6.05,ax:-3.69,az: 6.52},
  {id:'c3',x:-3.07,z: 4.37,ax:-2.05,az: 3.88},
  {id:'d1',x: 4.00,z: 5.42,ax: 2.86,az: 5.44},
  {id:'d2',x: 5.24,z: 5.42,ax: 6.38,az: 5.44}
];
const localBlocks = [
  [-10,-8,10,-7.40], [-10,-7.4,-7.63,-2.35], [-7.63,-7.5,-5.03,-6.94],
  [7.50,-7.4,10,-5.34], [8.95,-5.34,10,-2.00],
  [-10,2.06,-8.18,6.86], [8.04,2.06,10,6.44],
  [3.46,5.00,5.78,5.85]
];
// Halls face away from the central promenade. Only Z is reflected, so the
// study groups and chair IDs stay in the same order in both painted cafés.
export const halls = [
  {x:0,  z:0,  sign:1,  prefix:''},    {x:-20,z:16,sign:1, prefix:'a2-'},
  {x:20, z:16, sign:1,  prefix:'a3-'}, {x:0,  z:48,sign:-1,prefix:'b1-'},
  {x:-20,z:32, sign:-1, prefix:'b2-'}, {x:20, z:32,sign:-1,prefix:'b3-'}
];
export function hallFor(world) {
  if (!world || world.z <= 8) return 0;
  return (world.z >= 24 ? 3 : 0) + (world.x <= -10 ? 1 : world.x >= 10 ? 2 : 0);
}
export const tables = halls.flatMap(h=>localTables.map(t=>({x:h.x+t.x,z:h.z+t.z*h.sign,r:t.r})));
export const seats = halls.flatMap((h,hall)=>localSeats.map(s=>({
  hall,id:h.prefix+s.id,x:h.x+s.x,z:h.z+h.sign*s.z,ax:h.x+s.ax,az:h.z+h.sign*s.az
})));
export const blocks = halls.flatMap(h=>localBlocks.map(([l,t,r,b])=>[
  l+h.x,h.z+(h.sign===1?t:-b),r+h.x,h.z+(h.sign===1?b:-t)
]));
const PI = Math.PI, TAU = PI*2, {sin,cos} = Math;
const oak = 0x985e48, cedar = 0xc4815a, walnut = 0x573342, dark = 0x352032;
const bronze = 0x985941, brass = 0xd39558, gold = 0xf1c680, cream = 0xffe2bb;
const teal = 0x377979, wine = 0xb35354, blue = 0x40567a, pine = 0x406e5e;
const bindings = [wine,0x874761,0xb75c3e,blue,0x3e6a79,teal,pine,0xb88044,0x755172];
const sides = [-1,1];

function texture(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Paper grain, compass, cutout rugs and contact shadows share a single
// floor atlas. Deck world coordinates run from its top left (-10,-8).
function parquet(random,star) {
  return texture(2048,1638,(c,w,h) => {
    c.scale(w/20,h/16); c.translate(10,8);
    const seam=star?'#78698c':'#9d6e5b', paper=star?'#e7ddec':'#f3ddbc';
    const ink=star?'#544d72':'#70504a', shadow=star?'#342c48':'#462b33';
    c.fillStyle=seam; c.fillRect(-10,-8,20,16);
    function stroke(color,width) { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
    function ring(r,color,width) {
      c.beginPath(); c.arc(0,0,r,0,TAU); stroke(color,width);
    }
    function disc(r,color) {
      c.beginPath(); c.arc(0,0,r,0,TAU); c.fillStyle=color; c.fill();
    }
    function haze(x,z,rx,rz,color) {
      c.save(); c.translate(x,z); c.scale(rx,rz);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
    }
    // Wide strips of apricot or lavender paper. Five wandering strokes use
    // the same draws per board as before, keeping the seeded room intact.
    for(let row=0;row<32;row++) {
      const z=row*.5-8;
      for(let x=-10-random()*3.7;x<10;) {
        const length=3+random()*2.45;
        const tone=(star?53:57)+random()*7;
        const grain=c.createLinearGradient(0,z,0,z+.5);
        const hue=star?247:23, sat=star?24:46;
        grain.addColorStop(0,'hsl('+hue+','+sat+'%,'+(tone+2)+'%)');
        grain.addColorStop(1,'hsl('+(hue-3)+','+sat+'%,'+(tone-1)+'%)');
        c.fillStyle=grain; c.fillRect(x+.006,z+.006,length-.012,.488);
        for(let j=0;j<5;j++) {
          const v=z+.062+(j+random()*.55)*.083;
          const start=x+.06+random()*length*.35;
          const step=(x+length-start-.06)*(.35+random()*.65)/5;
          c.beginPath(); c.moveTo(start,v);
          for(let k=0;k<5;k++) {
            c.quadraticCurveTo(start+(k+.24+random()*.52)*step,v+(random()-.5)*.065,
              start+(k+1)*step,v+(random()-.5)*.037);
          }
          stroke(j%2?ink+'28':paper+'3c',j%2?.013:.022);
        }
        if(random()<.5) {
          const u=x+random()*(length-1)+.5;
          c.beginPath(); c.ellipse(u,z+.26,.14,.029,0,0,TAU);
          stroke(ink+'21',.012);
        }
        x+=length;
      }
    }
    haze(0,-7.5,13,6,shadow+'79');
    for(const side of sides){
      haze(side*9.6,0,3.2,9,shadow+'83');
      for (const z of [-2.23,2.36]) haze(side*8.7,z,2.7,3.4,star?'#b3ddf64f':'#ffd08f60');
    }

    // Each rug stacks a scalloped cutout, a paper border and a field of
    // folded petals. The lower layers peek out on the shadow side.
    const rugs=star?['#567997','#a06882','#766291','#518589']:
                    ['#b36254','#46817c','#b57846','#546f87'];
    function scallop(r,n,color) {
      c.beginPath(); c.moveTo(r,0);
      for(let i=1;i<=n;i++) {
        const a=i*TAU/n, mid=a-PI/n;
        c.quadraticCurveTo((r+.13)*cos(mid),(r+.13)*sin(mid),r*cos(a),r*sin(a));
      }
      c.closePath(); c.fillStyle=color; c.fill();
    }
    for(const [i,t] of localTables.entries()) {
      const r=t.r+1.03, count=[24,20,28,24][i];
      c.save(); c.translate(t.x,t.z);
      c.save(); c.translate(-.022,.05); scallop(r,count,shadow+'55'); c.restore();
      scallop(r,count,rugs[i]); disc(r-.04,paper); disc(r-.105,rugs[i]);
      ring(r-.14,ink+'62',.024); ring(r-.51,paper+'9a',.022);
      for(let j=0;j<count;j++) {
        c.rotate(TAU/count);
        for(const side of sides) {
          c.beginPath(); c.moveTo(0,r-.46);
          c.quadraticCurveTo(.19*side,r-.34,0,r-.19);
          c.closePath(); c.fillStyle=side<0?paper+'bf':paper+'6b'; c.fill();
        }
        c.save(); c.rotate(PI/count); c.translate(0,r-.34);
        disc(.041,paper+'be'); c.restore();
      }
      c.restore();
      haze(t.x,t.z-.23,3.5,3.5,star?'#bbdcf64f':'#ffca7f66');
      haze(t.x-.09,t.z+.18,t.r*1.48,t.r*1.37,shadow+'ae');
      haze(t.x,t.z,.86,.85,shadow+'dc');
    }
    for(const s of localSeats.slice(0,8)) {
      const t=localTables[s.id.charCodeAt(0)-97];
      haze(s.x-.05,s.z+.06,.74,.65,shadow+'a6');
      c.save(); c.translate(s.x,s.z); c.rotate(Math.atan2(s.x-t.x,s.z-t.z));
      for(const dx of sides) for(const dz of sides)
        haze(dx*.305,dz*.297,.16,.14,shadow+'a4');
      c.restore();
    }
    for(const [x,z,rx,rz] of [[4.62,5.42,1.78,.82],[-8.2,-4.4,1.7,3.7],[-8.94,4.4,1.8,3.6],
      [8.87,4.3,1.65,3.2],[8.2,-6.28,2.6,1.95]])
      haze(x,z,rx,rz,shadow+'c9');

    // Eight folded winds, compass ticks and the two eccentric orbits.
    const face=star?'#54587e':'#426e70', fold=star?'#aaa8ce':'#d9a172';
    c.save(); c.translate(-.025,.055); disc(1.89,shadow+'58'); c.restore();
    disc(1.89,face); disc(1.71,ink+'3b');
    for(const r of [1.61,1.69,1.855,.47]) ring(r,paper+'bf',r===1.855?.04:.023);
    for(let i=0;i<96;i++) {
      c.rotate(TAU/96);
      c.beginPath(); c.moveTo(0,1.82); c.lineTo(0,i%4?1.772:1.714);
      stroke(paper+'d6',i%4?.016:.032);
    }
    for(let i=0;i<8;i++) {
      c.rotate(PI/4);
      for(const side of sides) {
        c.beginPath(); c.moveTo(0,0); c.lineTo(.197*side,.38);
        c.lineTo(0,i%2?1.77:1.18); c.closePath();
        c.fillStyle=side<0?fold:paper; c.fill();
      }
      c.save(); c.translate(0,1.88); disc(.082,paper); disc(.042,face); c.restore();
    }
    disc(.185,face); ring(.175,paper,.035); disc(.091,fold);
    for(const s of sides) {
      c.beginPath(); c.ellipse(0,0,3.18,1.70,s*.53,0,TAU);
      stroke(ink+'44',.05); stroke(paper+'b8',.024);
      c.save(); c.rotate(s*.53); c.translate(3.18*s,0);
      disc(.103,face); disc(.067,paper); c.restore();
    }
    c.lineWidth=.033; c.strokeStyle=paper+'a6';
    c.strokeRect(-9.76,-7.76,19.52,15.52);
  });
}

function buildHall(star) {
  let seed=124579;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const root=new T.Group();
  root.name=star?'별빛 카페':'등불 카페';
  const palette=new Map([[oak,0x555883],[cedar,0x92809e],[walnut,0x302e50],
    [bronze,0x705d7b],[brass,0xcf9f7b],[gold,0xf1d59f],[wine,0x99587e],
    [teal,0x39798b],[0xffec9b,0xb7ecf2],[0xffefad,0xd0f3fc],[0xa85d33,0x51678a]]);
  // The frames are cut from ochre paper, even on the little metal fittings.
  const wood=paper(), metal=paper({lift:.08,depth:.76,scale:.46}),
    velvet=paper({lift:.14,depth:1.18,scale:.34});
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const glass=new T.MeshBasicMaterial({color:0xbac5e2,transparent:true,opacity:.042,depthWrite:false,side:T.DoubleSide});
  const plane=new T.PlaneGeometry(), cube=new T.BoxGeometry();
  const bulb=new T.SphereGeometry(1,12,8), leaf=new T.SphereGeometry(1,7,5);
  const cylinder=new T.CylinderGeometry(1,1,1,24);
  const rod=new T.CylinderGeometry(1,1,1,7);
  const dome=new T.CylinderGeometry(.53,1,1,12), point=new T.CylinderGeometry(.02,1,1,8);
  const loop=new T.TorusGeometry(1,.045,5,32);
  const flared=new T.CylinderGeometry(1,.74,1,12);
  const batches=new Map(), pose=new T.Matrix4(), rot=new T.Quaternion();
  const pos=new T.Vector3(), scale=new T.Vector3(), angles=new T.Euler(), up=new T.Vector3(0,1,0);
  let base=new T.Matrix4();
  function at(x,y,z,yaw,build) {
    const old=base;
    base=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).premultiply(old);
    build(); base=old;
  }
  function put(geo,mat,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const key=geo.id+'-'+mat.id;
    if(!batches.has(key)) batches.set(key,{geo,mat,items:[]});
    if(rx instanceof T.Quaternion)rot.copy(rx);
    else rot.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
    pose.compose(pos.set(x,y,z),rot,scale.set(w,h,d)).premultiply(base);
    batches.get(key).items.push([pose.clone(),star ? palette.get(color)??color : color]);
  }
  const box=(x,y,z,w,h,d,color,mat=wood,rx=0,ry=0,rz=0)=>put(cube,mat,color,x,y,z,w,h,d,rx,ry,rz);
  const cyl=(x,y,z,r,h,color,mat=wood,geo=cylinder)=>put(geo,mat,color,x,y,z,r,h,r);
  const ball=(x,y,z,w,h,d,color,mat=wood)=>put(bulb,mat,color,x,y,z,w,h,d);
  const ring=(x,y,z,r,color,rx=PI/2)=>put(loop,metal,color,x,y,z,r,r,r,rx);
  function link(a,b,r,color,mat=metal) {
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), h=v.length();
    if(h<.0001)return;
    const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    put(rod,mat,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,q);
  }
  const glows=[];
  const halo=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,star?'#d4efffb0':'#ffe4b6ad'); g.addColorStop(.17,star?'#9adcf961':'#ffc58b61');
    g.addColorStop(.47,star?'#92acdf20':'#ffaa6624'); g.addColorStop(1,star?'#92acdf00':'#ffaa6600');
    c.fillStyle=g; c.fillRect(0,0,128,128);
  });
  function shine(x,y,z,size,strength=.65) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,depthWrite:false,blending:T.AdditiveBlending,
      transparent:true,opacity:strength,toneMapped:false}));
    sprite.position.set(x,y,z).applyMatrix4(base);
    sprite.scale.set(size,size,1); root.add(sprite);
    glows.push({sprite,strength,phase:random()*TAU,size});
  }
  const floor=new T.Mesh(new T.PlaneGeometry(20,16),paper({
    map:parquet(random,star),lift:.041,depth:.96,scale:.32
  }));
  floor.rotation.x=-PI/2; floor.receiveShadow=true; root.add(floor);
  box(0,-.25,0,20,.49,16,walnut);
  for(const s of sides) {
    box(s*9.94,-.18,0,.12,.32,16,oak);
    box(s*9.97,-.12,0,.06,.055,16,brass,metal);
    box(0,-.19,s*7.92,20,.36,.16,oak);
    box(0,-.09,s*7.97,20,.055,.06,brass,metal);
    for(let i=-4;i<=4;i++)box(i*2.1,-.48,s*7.72,.27,.39,.5,bronze,metal);
  }

  // Observatory framework. Ribs of two finishes follow the same arch.
  function arc(x,y,z,rx,ry,r,color,mat=wood,segments=28) {
    let a=[x+rx,y,z];
    for(let j=1;j<=segments;j++){
      const t=PI*j/segments, b=[x+rx*cos(t),y+ry*sin(t),z];
      link(a,b,r,color,mat); a=b;
    }
  }
  function pillar(x,z,h) {
    cyl(x,h/2,z,.155,h,walnut);
    for(const a of [0,PI/2,PI,PI*1.5])cyl(x+.151*cos(a),h/2,z+.151*sin(a),.018,h,brass,metal,rod);
    for(const [y,r,d,col] of [[.24,.245,.48,bronze],[.53,.225,.09,gold],[.66,.18,.08,brass],
      [1.7,.18,.063,brass],[h-.42,.205,.13,bronze],[h-.28,.24,.1,gold],[h-.12,.28,.21,bronze]])
      cyl(x,y,z,r,d,col,metal);
  }
  for(const s of sides) {
    pillar(s*9.7,-7.68,7.44); pillar(s*5.16,-7.68,7.44);
    for(const z of [-2.23,2.36]) pillar(s*9.7,z,7.45);
    at(s*9.7,0,0,PI/2,()=>{
      arc(-.07,3.52,0,2.30,1.95,.165,walnut);
      arc(-.07,3.52,-s*.115,2.24,1.88,.052,gold,metal);
      arc(4.94,3.5,0,2.73,2.51,.17,oak);
      arc(4.94,3.5,-s*.12,2.66,2.42,.042,brass,metal);
      box(2.71,7.34,0,10.56,.29,.31,walnut);
      box(2.71,7.18,0,10.56,.046,.33,brass,metal);
    });
    arc(s*7.43,3.85,-7.68,2.27,2.65,.18,oak);
    arc(s*7.43,3.85,-7.54,2.16,2.56,.045,brass,metal);
  }
  box(0,.344,-7.74,19.5,.69,.46,walnut);
  box(0,.72,-7.70,19.52,.105,.55,cedar);
  box(0,.63,-7.48,19.5,.05,.077,brass,metal);
  for(let i=-9;i<=9;i++){
    box(i,.335,-7.49,.08,.63,.08,bronze,metal);
    box(i,.36,-7.442,.094,.094,.036,gold,metal,0,0,PI*.25);
  }
  box(0,7.34,-7.65,19.62,.33,.35,walnut);
  box(0,7.17,-7.63,19.62,.065,.38,brass,metal);
  put(plane,glass,0xffffff,0,4.04,-7.89,19.48,6.52,1);
  for(const x of [-7.43,-3.42,3.42,7.43]) {
    box(x,4,-7.79,.086,6.5,.105,bronze,metal);
    box(x,4,-7.727,.014,6.5,.029,gold,metal);
  }
  for(const y of [1.48,5.23]){
    box(0,y,-7.76,19.34,.068,.084,bronze,metal);
    for(const x of [-7.43,-3.42,3.42,7.43]) {
      ball(x,y,-7.70,.125,.125,.056,brass,metal);
      ball(x,y,-7.65,.06,.06,.032,gold,metal);
    }
  }
  arc(0,3.15,-7.64,5.16,4.09,.183,walnut,wood,48);
  arc(0,3.15,-7.48,5.06,4.0,.047,brass,metal,48);
  arc(0,3.15,-7.53,4.81,3.79,.043,brass,metal,48);
  for(let j=0;j<=20;j++){
    const a=j*PI/20;
    link([4.81*cos(a),3.15+3.79*sin(a),-7.52],[5.06*cos(a),3.15+4*sin(a),-7.52],.022,gold);
  }
  for(const x of [-8.7,-4.85,-2.71,2.71,4.85,8.7]) {
    box(x,7.38,-2.68,.16,.17,10.35,oak);
    box(x,7.27,-2.68,.05,.048,10.35,brass,metal);
  }
  box(0,7.41,2.36,19.6,.23,.23,walnut);
  box(0,7.41,-2.23,19.6,.23,.23,walnut);

  // Pierced lanterns with a fluted cup, a luminous core and suspended finials.
  function lantern(x,y,z,k,top=7.3) {
    at(x,y,z,0,()=>{
      link([0,.69*k,0],[0,top-y,0],.018*k,bronze);
      ring(0,.68*k,0,.093*k,brass,0);
      ball(0,.51*k,0,.099*k,.121*k,.099*k,brass,metal);
      cyl(0,.35*k,0,.37*k,.27*k,bronze,metal,point);
      cyl(0,.23*k,0,.37*k,.065*k,gold,metal);
      ball(0,0,0,.284*k,.344*k,.284*k,0xffec9b,lit);
      for(let j=0;j<8;j++){
        const a=j*PI*.25, x=.315*k*cos(a), z=.315*k*sin(a);
        link([x,.24*k,z],[x*.69,-.26*k,z*.69],.017*k,bronze);
        ball(.93*x,.092*k,.93*z,.029*k,.043*k,.029*k,brass,metal);
      }
      ring(0,.073*k,0,.31*k,gold); ring(0,-.183*k,0,.244*k,brass);
      cyl(0,-.283*k,0,.251*k,.093*k,bronze,metal,flared);
      ball(0,-.352*k,0,.125*k,.075*k,.125*k,gold,metal);
      ball(0,-.449*k,0,.054*k,.098*k,.054*k,brass,metal);
      shine(0,0,.18*k,2.68*k,.85);
    });
  }
  for(const s of sides) {
    lantern(s*2.71,3.28,-5.94,1.01);
    lantern(s*4.85,3.84,-2.23,1.13);
    lantern(s*8.70,2.96,-2.23,.86);
    lantern(s*8.70,3.58,2.36,.93);
    lantern(s*4.85,4.55,2.36,.87);
  }

  function mug(x,y,z,hue=cream){
    cyl(x,y+.015,z,.177,.03,hue);
    ring(x,y+.03,z,.154,brass);
    cyl(x,y+.125,z,.111,.196,hue,wood,flared);
    cyl(x,y+.224,z,.094,.009,0x421825);
    ring(x,y+.226,z,.106,gold);
    put(loop,metal,brass,x+.106,y+.14,z,.065,.073,.19);
    ball(x-.016,y+.23,z,.042,.004,.029,cream);
  }
  function books(x,y,z,n){
    for(let i=0;i<n;i++){
      const color=bindings[Math.floor(random()*bindings.length)];
      at(x,y+i*.101,z,random()*.44-.22,()=>{
        box(0,.05,0,.415,.074,.301,cream);
        for(const v of [.01,.09])box(0,v,0,.444,.02,.32,color,velvet);
        box(0,.05,.156,.441,.096,.031,color,velvet);
        for(const s of sides)box(.15*s,.05,.173,.017,.082,.007,gold,metal);
        box(0,.103,0,.174,.006,.102,brass,metal);
      });
    }
  }
  function journal(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      box(0,.022,0,.695,.043,.425,walnut);
      box(0,.051,0,.027,.056,.425,brass,metal);
      for(const s of sides) {
        box(.169*s,.059,0,.318,.05,.387,cream,wood,0,0,.08*s);
        for(let i=0;i<6;i++)
          box(s*.169,.098,-.125+i*.048,i===5?.129:.212,.007,.01,0x734332,wood,0,0,.08*s);
      }
      box(.256,.103,.07,.016,.01,.437,blue,wood,0,.12);
    });
  }
  function lamp(x,y,z){
    cyl(x,y+.04,z,.18,.078,bronze,metal,flared);
    cyl(x,y+.088,z,.125,.036,brass,metal);
    cyl(x,y+.33,z,.029,.51,brass,metal);
    ball(x,y+.215,z,.062,.072,.062,gold,metal);
    ball(x,y+.608,z,.158,.145,.158,0xffefad,lit);
    cyl(x,y+.72,z,.272,.202,bronze,metal,dome);
    ring(x,y+.62,z,.274,gold);ring(x,y+.808,z,.15,gold);
    ball(x,y+.86,z,.044,.066,.044,gold,metal);
    shine(x,y+.568,z+.108,1.82,.91);
  }
  function chair(s){
    const t=localTables[s.id.charCodeAt(0)-97];
    at(s.x,0,s.z,Math.atan2(s.x-t.x,s.z-t.z),()=>{
      const color=[wine,teal,0xb46a28][s.id.charCodeAt(0)-97];
      for(const dx of sides)for(const dz of sides) {
        link([dx*.305,.01,dz*.297],[dx*.238,.49,dz*.226],.042,walnut,wood);
        cyl(dx*.295,.071,dz*.285,.05,.09,brass,metal);
      }
      cyl(0,.428,0,.39,.097,oak);
      cyl(0,.472,0,.394,.027,brass,metal);
      ball(0,.493,0,.381,.057,.373,color,velvet);
      for(let i=-2;i<=2;i++){
        const x=.145*i, z=.381-.09*(i/2)**2;
        link([x,.46,z],[x*1.19,1.22-.058*i*i,z+.08],i%2===0?.033:.02,oak,wood);
      }
      arc(0,1.01,.409,.353,.273,.044,oak,wood,14);
      arc(0,1.01,.412,.356,.316,.016,brass,metal,14);
      for(const d of sides)ball(.35*d,1.004,.405,.054,.057,.054,brass,metal);
      box(0,1.08,.462,.132,.132,.032,brass,metal,0,0,PI/4);
    });
  }
  for(const s of localSeats.slice(0,8))chair(s);
  at(4.62,0,5.42,0,()=>{
    box(0,.25,0,2.25,.40,.77,walnut);
    box(0,.393,0,2.3,.075,.81,brass,metal);
    box(0,.49,0,2.34,.12,.83,teal,velvet);
    box(0,.885,.39,2.32,.85,.105,walnut);
    box(0,.902,.346,2.22,.719,.143,teal,velvet);
    box(0,1.302,.39,2.37,.051,.123,brass,metal);
    for(let j=-4;j<=4;j++) {
      for(const y of [.777,1.019])ball(j*.244,y,.267,.024,.024,.03,gold,metal);
      box(j*.244,.92,.449,.022,.48,.022,brass,metal);
    }
    for(const s of sides){
      box(s*1.102,.63,0,.131,.45,.85,oak);
      box(s*1.102,.858,0,.145,.036,.885,brass,metal);
      ball(s*1.10,1.396,.39,.07,.091,.07,gold,metal);
    }
  });
  for(const [i,{x,z,r}] of localTables.entries()) at(x,0,z,0,()=>{
    cyl(0,.08,0,.53,.156,walnut,wood,dome);
    cyl(0,.091,0,.52,.048,brass,metal);
    cyl(0,.46,0,.17,.756,oak);
    for(const y of [.204,.67,.777])cyl(0,y,0,.206,.059,brass,metal);
    ball(0,.368,0,.247,.16,.247,walnut);
    cyl(0,.748,0,.673,.193,oak,wood,flared);
    cyl(0,.856,0,r*.96,.142,walnut);
    cyl(0,.882,0,r,.045,brass,metal);
    cyl(0,.942,0,r,.086,cedar);
    cyl(0,.985,0,r*.963,.009,i===3?0x8d4731:oak);
    cyl(0,.991,0,r*.875,.004,brass,metal);
    cyl(0,.994,0,r*.857,.003,i===3?0x355f53:0xa85d33);
    for(let j=0;j<16;j++){
      const a=TAU*j/16;
      box(.915*r*sin(a),.994,.915*r*cos(a),.055,.009,.055,gold,metal,0,a+PI/4);
    }
    lamp(0,1,-.23);
    journal(-.17,1,.46,-.17+i*.18);
    books(.565,1,-.21,2+i%3);
    mug(-.63,1,.075,i===3?0x85cec4:cream);
    if(i===2 || i===0)mug(.57,1,.48,0xadd8ca);
  });

  function plant(x,y,z,size){
    at(x,y,z,0,()=>{
      cyl(0,.31*size,0,.353*size,.62*size,teal,wood,flared);
      for(const h of [.073,.527,.61])ring(0,size*h,0,(.27+.155*h)*size,brass);
      cyl(0,.622*size,0,.32*size,.013*size,dark);
      for(let i=0;i<22;i++){
        const a=i*2.4, r=(.19+random()*.39)*size;
        const y=(.89+random()*.87)*size;
        const xx=r*sin(a), zz=r*cos(a);
        link([0,.53*size,0],[xx,y,zz],.012*size,pine,velvet);
        put(leaf,velvet,[0x698342,0x39603b,0x88a35d,0x25655a][i%4],xx,y,zz,
          size*.11,size*.054,size*(.17+random()*.16),random()*.83-.65,a,.11);
      }
    });
  }
  function shelf(x,z,length,n,yaw){
    at(x,0,z,yaw,()=>{
      const h=n*.51+.31;
      box(0,h/2,-.17,length,h,.099,dark);
      for(const s of sides) {
        box(s*length*.5,h/2,0,.142,h,.56,oak);
        box(s*length*.5,h/2,.281,.042,h,.017,brass,metal);
        ball(s*length*.5,h+.12,0,.094,.129,.094,brass,metal);
      }
      for(let i=0;i<=n;i++){
        const y=i*.51+.181;
        box(0,y,0,length+.12,.09,.55,oak);
        box(0,y+.016,.283,length+.12,.019,.022,brass,metal);
        if(i===n)break;
        let dx=-length*.5+.095;
        while(dx<length*.5-.25) {
          const w=.067+random()*.117, h=.208+random()*.195;
          const col=bindings[Math.floor(random()*bindings.length)];
          const depth=.217+random()*.09;
          box(dx+w*.5,y+.046+h*.5,.014,w,h,depth,col,velvet);
          for(const line of [.049,h-.051])
            box(dx+w*.5,y+.048+line,depth*.5+.018,w*.9,.015,.011,brass,metal);
          if(random()<.4)box(dx+w*.5,y+.05+h*.5,depth*.5+.018,w*.6,.066,.008,cream);
          dx+=w+.008;
        }
      }
    });
  }
  shelf(-6.42,-7.353,2.51,6,0);
  shelf(-9.473,-5.04,4.05,7,PI*.5);
  shelf(8.618,-7.21,2.03,4,0);
  shelf(-9.43,4.784,3.77,3,PI*.5);
  plant(-7.21,3.298,-7.304,.705);
  plant(-8.97,0,2.742,1.101);
  plant(8.257,0,-5.969,1.205);
  plant(9.386,0,-2.802,.745);
  plant(8.914,0,2.977,1.078);
  plant(8.973,0,5.728,.812);
  plant(2.34,.788,-7.679,.443);
  plant(-3.81,.788,-7.679,.476);
  books(3.65,.788,-7.657,3);
  books(-2.31,.788,-7.657,2);

  // Brass espresso machine with pressure dials, cups and a bakery stand.
  at(-8.225,0,-4.813,PI/2,()=>{
    box(0,.559,0,4.4,1.117,.91,walnut);
    for(let i=-5;i<=5;i++){
      box(i*.392,.553,.456,.365,.894,.041,i%2?oak:cedar);
      box(i*.392,.883,.488,.071,.071,.033,brass,metal,0,0,PI/4);
    }
    for(const y of [.143,1.023])box(0,y,.481,4.40,.046,.06,brass,metal);
    box(0,1.161,0,4.538,.128,1.027,oak);
    box(0,1.179,.513,4.515,.042,.027,gold,metal);
    box(.49,1.277,0,1.44,.102,.75,bronze,metal);
    box(.49,1.666,-.192,1.38,.76,.315,0x183d39);
    box(.49,1.989,0,1.48,.337,.618,bronze,metal);
    put(cylinder,metal,brass,.49,2.123,0,.298,1.464,.298,0,0,PI/2);
    for(const v of [.092,.509,.908]){
      put(cylinder,metal,brass,v,2.019,.336,.131,.052,.131,PI*.5);
      put(cylinder,wood,cream,v,2.019,.367,.095,.016,.095,PI*.5);
      box(v,2.019,.38,.014,.114,.009,dark,wood,0,0,.48);
      cyl(v,1.752,.115,.089,.174,bronze,metal);
      cyl(v,1.646,.115,.028,.103,gold,metal);
      mug(v,1.335,.127);
    }
    for(const v of [-.041,.461,.89])mug(v,2.397,0);
    for(const v of [-1.883,-1.441])mug(v,1.231,.05);
    for(const y of [1.334,1.64]){
      cyl(-.876,y,0,.377,.033,brass,metal);
      for(let j=0;j<6;j++) {
        const a=j*PI/3;
        ball(-.876+.214*cos(a),y+.081,.211*sin(a),.118,.076,.096,j%2?0xdaa159:0xb26426);
      }
    }
    cyl(-.876,1.557,0,.024,.624,gold,metal);
    ball(-.876,1.884,0,.057,.053,.057,brass,metal);
    lamp(1.758,1.226,.012);
  });
  // A brass armillary sphere carried on an oak pedestal by the balcony.
  at(8.971,0,4.446,-.43,()=>{
    cyl(0,.091,0,.55,.181,walnut);
    cyl(0,.592,0,.175,1.01,bronze,metal);
    cyl(0,1.127,0,.653,.134,oak);
    ring(0,1.139,0,.659,gold);
    cyl(0,1.368,0,.139,.355,brass,metal,dome);
    ball(0,2.037,0,.305,.305,.305,blue);
    for(let i=0;i<4;i++)put(loop,metal,i%2?gold:brass,0,2.037,0,.621,.621,.621,.62*i,i*.18);
    link([-.317,1.39,0],[.317,2.69,0],.024,gold);
    ball(.317,2.69,0,.065,.065,.065,gold,metal);
  });
  // Each primitive/material pair costs one draw, even the hundreds of tiny
  // gilded spines. The only individual translucent objects are the light halos.
  const color = new T.Color();
  const distant=new T.Group(),shell=[],round=[],fire=[];
  distant.add(floor.clone());
  for(const {geo,mat,items} of batches.values()){
    const batch=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,tint],i)=>{
      batch.setMatrixAt(i,matrix);
      batch.setColorAt(i,color.setHex(tint));
      // Collapse distant halls to the major silhouettes, arches and lights.
      // No book lettering, cutlery, handles or translucent halos at this LOD.
      scale.setFromMatrixScale(matrix);
      if(mat===lit)fire.push([matrix,tint]);
      else if(geo===cube&&Math.max(scale.x,scale.y,scale.z)>.405)shell.push([matrix,tint]);
      else if(geo===rod&&scale.x>.038 || geo===cylinder&&scale.x>.11 ||
              (geo===dome||geo===flared||geo===point)&&scale.x>.185)round.push([matrix,tint]);
    });
    batch.computeBoundingSphere();
    batch.receiveShadow = mat===wood || mat===velvet;
    root.add(batch);
  }
  const simple=paper({depth:.55});
  for(const [geo,mat,items] of [[cube,simple,shell],[new T.CylinderGeometry(1,1,1,7),simple,round],
                               [new T.SphereGeometry(1,7,5),lit,fire]]){
    const batch=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,tint],i)=>{
      batch.setMatrixAt(i,matrix); batch.setColorAt(i,color.setHex(tint));
    });
    batch.computeBoundingSphere(); distant.add(batch);
  }
  batches.clear();
  function update(seconds) {
    for(const {sprite,phase,size,strength} of glows){
      const pulse=sin(seconds*1.38+phase)+.37*sin(seconds*3.4+phase);
      sprite.material.opacity=strength*(.91+.082*pulse);
      const d=size*(1+.029*pulse);
      sprite.scale.set(d,d,1);
    }
  }
  return {root,distant,update};
}

// A north–south promenade with two crosswalks lands directly on all six
// decks. The two outer wings additionally meet along their open inner edges.
function promenade(scene){
  const root=new T.Group();root.name='별의 회랑';scene.add(root);
  const cube=new T.BoxGeometry(), rod=new T.CylinderGeometry(1,1,1,7), gem=new T.OctahedronGeometry(1);
  const matte=paper({scale:.34});
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const groups=new Map(), pose=new T.Object3D(), up=new T.Vector3(0,1,0);
  const amber=0xffcd72,ice=0x96f2ff,ink=0x30223b;
  function add(geo,mat,color,x,y,z,a,b,c,rotation=0){
    pose.position.set(x,y,z);pose.scale.set(a,b,c);
    if(rotation instanceof T.Quaternion)pose.quaternion.copy(rotation);
    else pose.rotation.set(0,rotation,0);
    pose.updateMatrix();
    const key=geo.id+'-'+mat.id;
    if(!groups.has(key))groups.set(key,{geo,mat,items:[]});
    groups.get(key).items.push([pose.matrix.clone(),color]);
  }
  const plank=(x,y,z,w,h,d,color,yaw=0)=>add(cube,matte,color,x,y,z,w,h,d,yaw);
  function beam(a,b,size,col,mat=matte){
    const v=new T.Vector3().subVectors(b,a),len=v.length();
    const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    add(rod,mat,col,(b.x+a.x)/2,(b.y+a.y)/2,(b.z+a.z)/2,size,len,size,q);
  }
  // Dual ropes, gold posts and lanterns follow every edge except the exits.
  function rail(x,z,dx,dz,steps){
    const p=(s,h)=>new T.Vector3(x+dx*s/steps,h,z+dz*s/steps);
    for(let j=0;j<=steps;j++){
      const color=p(j,0).z<24?amber:ice;
      beam(p(j,-.24),p(j,1.05),.068,ink);
      beam(p(j,.85),p(j,1.04),.089,brass);
      const head=p(j,1.14);
      add(gem,lit,color,head.x,head.y,head.z,.103,.172,.103);
      if(j===steps)break;
      for(const h of [.59,.96]){
        let last=p(j,h);
        for(let k=1;k<=5;k++){
          const f=k/5,next=p(j+f,h-.215*sin(f*PI));
          beam(last,next,.022,h>.8?gold:bronze);
          last=next;
        }
      }
    }
  }
  plank(0,-.254,24,4.38,.426,32,ink);
  for(let i=0;i<80;i++){
    const z=8.2+i*.4,star=i>=40;
    plank(0,-.038,z,4.34,.076,.392,star?[0x514468,0x57547c,0x544369][i%3]:[oak,0x9b502e,0x824427][i%3]);
    if(i%4===3)plank(0,.006,z,.225,.015,.225,star?ice:amber,PI/4);
  }
  for(const s of sides){
    for(const x of [1.61,1.71,2.1])plank(s*x,.005,24,.037,.018,32,brass);
    for(const [z,d,n] of [[8,6.26,3],[17.74,12.52,6],[33.74,6.26,3]])rail(s*2.12,z,0,d,n);
    for(const z of [16,32]){
      plank(s*6.09,-.255,z,7.82,.43,3.59,ink);
      for(let j=0;j<20;j++){
        plank(s*(2.17+(j+.5)*.3915),-.038,z,.382,.076,3.57,
          z===16?(j%2?oak:0x9a5033):(j%2?0x4a4779:0x595587));
      }
      for(const t of sides){
        rail(s*2.12,z+t*1.739,7.8*s,0,4);
        plank(s*6.09,.006,z+t*1.386,7.82,.018,.04,gold);
      }
    }
    // Mark the matching wing thresholds where the cafés meet.
    for(const t of sides)rail(s*20+2.42*t,24,7.26*t,0,4);
    for(const z of [8,40]){
      const col=z===8?amber:ice;
      plank(2.27*s,2.987,z,.225,5.974,.225,ink);
      plank(2.27*s,5.84,z,.329,.223,.329,brass);
      add(gem,lit,col,2.27*s,6.278,z,.235,.469,.235);
      plank(1.325*s,5.47,z,.029,.738,.029,gold);
    }
  }
  for(const z of [8,40])plank(0,5.84,z,4.54,.11,.154,brass);
  for(const z of [16,32]){
    for(const s of sides){
      plank(9.778*s,5.84,z,.119,.119,4.55,brass);
      for(const t of sides)plank(9.778*s,5.47,z+1.18*t,.036,.738,.036,gold);
    }
  }
  // A single two-sided letterpress atlas keeps signs legible from either side.
  const titles=['서가홀','창가홀','다락홀'];
  const atlas=texture(1024,576,c=>{
    c.textAlign='center'; c.textBaseline='middle';
    for(let i=0;i<6;i++){
      const b=i>2;
      c.save();c.translate(b?512:0,i%3*192);
      c.fillStyle=b?'#183966':'#502131';c.fillRect(0,0,512,192);
      c.strokeStyle=b?'#94eaff':'#f9c465';c.lineWidth=4;c.strokeRect(6,6,500,180);
      c.lineWidth=2;c.strokeRect(14,14,484,164);
      c.fillStyle=b?'#b9f7fa':'#ffda91';c.font='bold 37px "Malgun Gothic",sans-serif';
      c.fillText(b?'별빛 카페':'등불 카페',256,55);
      c.fillStyle='#fff9dc';c.font='bold 69px "Malgun Gothic",sans-serif';
      c.fillText(titles[i%3],256,122);
      for(const x of [69,443]){
        c.save();c.translate(x,96);c.rotate(PI/4);c.fillRect(-10,-10,20,20);c.restore();
      }
      c.restore();
    }
  });
  const pos=[],uv=[];
  halls.forEach((h,i)=>{
    const center=h.x===0,x=h.x/2,z=center?h.z+h.sign*8:h.z;
    for(const sign of sides) {
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const d=(u-.5)*2.72*sign,off=.021*sign;
        pos.push(x+(center?d:off),5.12+(v-.5)*1.02,z+(center?off:-d));
        uv.push(((i>2?1:0)+.004+u*.992)/2,1-((i%3)+.007+(1-v)*.986)/3);
      }
    }
  });
  const letters=new T.BufferGeometry();
  letters.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  letters.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  root.add(new T.Mesh(letters,new T.MeshBasicMaterial({map:atlas,toneMapped:false})));

  // A kinetic brass orrery over the shared crossing, safely above head height.
  const crown=new T.Group();crown.position.set(0,5.34,24);root.add(crown);
  const hoop=new T.TorusGeometry(1,.017,5,64);
  const goldMat=paper({color:0xe9b973,lift:.07});
  for(let j=0;j<3;j++){
    const ring=new T.Mesh(hoop,goldMat);ring.scale.setScalar(1.25+j*.409);
    ring.rotation.set(.38+j*.48,j*1.046,.3);crown.add(ring);
  }
  crown.add(new T.Mesh(new T.IcosahedronGeometry(.68,1),
    new T.MeshBasicMaterial({color:0xffe2a1,toneMapped:false})));
  const orbs=new T.InstancedMesh(gem,lit,23);
  for(let i=0;i<23;i++){
    const a=i*TAU/23;
    pose.position.set(2.054*cos(a),.7*sin(a*2),2.054*sin(a));
    pose.rotation.set(.2,a,.1);pose.scale.set(.079,.18,.079);pose.updateMatrix();
    orbs.setMatrixAt(i,pose.matrix);orbs.setColorAt(i,new T.Color(i%2?amber:ice));
  }
  crown.add(orbs);
  for(const {geo,mat,items} of groups.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(col))});
    mesh.computeBoundingSphere();root.add(mesh);
  }
  return seconds=>{crown.rotation.y=seconds*.162;crown.position.y=5.34+.13*sin(seconds*.91)};
}

export function buildPavilion(scene){
  const templates=[buildHall(false),buildHall(true)];
  const lods=halls.map((h,i)=>{
    const source=templates[i<3?0:1];
    const full=i%3===0?source.root:source.root.clone();
    const far=i%3===0?source.distant:source.distant.clone();
    for(const group of [full,far]){
      group.position.set(h.x,0,h.z);
      group.scale.z=h.sign;
      scene.add(group);
    }
    // Mesh clones share vertex data, materials and textures, including the
    // animated halo materials. Do not tick every chair in every room.
    return {full,far,h};
  });
  const animateWalkway=promenade(scene);
  return function update(seconds,focus=halls[0]){
    for(const {h,full,far} of lods){
      const d=Math.hypot(focus.x-h.x,focus.z-h.z);
      full.visible=d<14.4;
      far.visible=!full.visible;
    }
    for(const t of templates)t.update(seconds);
    animateWalkway(seconds);
  };
}
