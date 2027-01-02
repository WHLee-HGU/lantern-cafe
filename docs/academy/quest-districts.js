import * as T from '../vendor/three.module.min.js';
import {brush} from './land-brush.js';
import {seed} from './land-map.js';
import {floorPaper} from './quest-scenery-floor.js';

const {sin,cos,PI}=Math,turn=2*PI;
const gold=0xe7aa50,ivory=0xffdfa0,cream=0xffe8bb,ink=0x483541,
 walnut=0x683d32,oak=0xad6340,mint=0x66af96,teal=0x2f6964,red=0xbb4d42;
const colors=[red,0x428884,gold,0x53627d,0xb36553,0x697c49,0x925565];

export function district(root,{site,mobile,reduced,evening}){
 const id=site.id||site,rnd=seed(id.charCodeAt(0)*79+id.length*7+97);
 const shade=floorPaper(root,id,mobile,rnd);
 function moving(x,y,z,draw){
  const group=new T.Group(),b=brush(group,mobile);
  draw(b);b.finish(evening);group.position.set(x,y,z);root.add(group);
  return group;
 }
 const art=brush(root,mobile);
 const build={academy,library,cafe,stars,market,lake,woods,rail,garden,tower}[id];
 const tick=build({...art,moving,shade,rnd,mobile});
 art.finish(evening);
 return (seconds,q)=>{
  const step=q.h.length,progress=Math.min(1,step/Math.max(1,q.board.total));
  tick(reduced?0:seconds,progress,step);
 };
}

function lantern(b,x,y,z,r=.24){
 b.disc(ink,x,y,z,r*.55,r*2.21);
 b.part('round',0xffb552,x,y,z,r,r*1.04,r,0,0,0,'light');
 b.disc(gold,x,y-r*1.08,z,r*.61,r*.18);
 b.halo(x,y,z,r*10);
}
function blossom(b,x,y,z,r,c){
 for(let k=0;k<5;k++){
  const a=k*turn/5;
  b.part('bud',c,x+sin(a)*r*.59,y,z+cos(a)*r*.59,r*.43,r*.32,r*.6,a);
 }
 b.dot(0xffc452,x,y+.23*r,z,.44*r);
}
function bush(b,x,z,r=1,c=0x9eae67){
 const {shade,rnd,puff}=b;
 shade(x,z,1.6*r,1.4*r);
 puff(c,x,r*.42,z,r,.73*r,r*.91);
 for(let j=0;j<5;j++){
  const a=turn*j/5;
  puff(c,x+.68*r*sin(a),.24*r,z+.67*r*cos(a),.47*r,.42*r,.43*r);
  if(rnd()<.64)blossom(b,x+.73*r*sin(a),.67*r,z+.73*r*cos(a),.152*r,rnd()>.45?0xf5b58e:cream);
 }
}
function pot(b,x,y,z,r=.54){
 b.shade(x,z,1.7*r,1.5*r);
 b.part('lip',0xb05c3d,x,y+.59*r,z,r,1.18*r,r,0,PI);
 b.disc(0xd7794c,x,y+1.09*r,z,r*1.051,r*.26);
 b.disc(walnut,x,y+1.21*r,z,r*.92,r*.1);
 for(let i=0;i<8;i++){
  const a=i*turn/8;
  b.part('leaf',i%3?0x85bc75:mint,x+sin(a)*r*.56,y+(i%2?1.7:1.54)*r,z+cos(a)*r*.56,r*.33,r*.27,r*1.02,a,i%2?-.75:-.35,0,'matte');
 }
}
function pennantLine(b,x,z,u,v,y,dip){
 let a=x,h=y,c=z;
 for(let i=1;i<=15;i++){
  const f=i/15,bx=x+(u-x)*f,by=y-sin(PI*f)*dip,bz=z+(v-z)*f;
  b.rod(walnut,a,h,c,bx,by,bz,.025);
  if(i%3===2)lantern(b,(a+bx)*.5,(h+by)*.5-.23,(c+bz)*.5,.16);
  else b.part('gable',colors[i%colors.length],(a+bx)/2,(h+by)/2,(c+bz)/2,.39,.56,.05,Math.atan2(z-v,u-x),PI);
  a=bx;c=bz;h=by;
 }
}
function teacup(b,x,y,z,s,col){
 b.disc(cream,x,y+.03*s,z,.47*s,.06*s);
 b.part('lip',col,x,y+.27*s,z,.33*s,.45*s,.33*s,0,PI);
 b.disc(walnut,x,y+.496*s,z,.29*s,.012*s);
 b.loop(cream,x+.32*s,y+.29*s,z,s*.17);
}
function table(b,x,z,c){
 b.shade(x,z,1.45,1.3);
 b.disc(walnut,x,.5,z,.126,1);b.disc(walnut,x,.07,z,.51,.13);
 b.disc(ink,x,.94,z,.82,.1);b.disc(c,x,1.028,z,.86,.095);
 teacup(b,x-.24,1.07,z+.11,.85,cream);
 lantern(b,x+.39,1.3,z-.22,.19);
 for(const d of [-1,1]){
  b.disc(walnut,x,.28,z+d*1.2,.18,.56);b.disc(red,x,.54,z+d*1.2,.44,.2);
  b.shade(x,z+d*1.2,.71,.68);
 }
}

// Leave the entrance clear when the camera swings round to the far side.
function bench(b,x,z,c){
 b.shade(x,z,2.2,1.05);
 for(const d of [-1,1]){
  b.tile(walnut,x+d, .38,z,.18,.76,.86);
  b.tile(walnut,x+d,.76,z+.38,.15,1.24,.13);
 }
 for(const d of [-1,0,1])b.tile(c,x,.77,z+.29*d,2.94,.13,.25);
 b.tile(c,x,1.26,z+.38,2.94,.34,.13);
}
function academy(b){
 const {tile,disc,part,moving,shade}=b;
 for(const s of [-1,1]){
  bench(b,4.55*s,8.35,oak);bush(b,7.02*s,6.93,.91);
  // Two sheltered arcades and the paired school spires.
  tile(0xe8bc86,s*7,1.56,-10.2,9.5,3.12,1.4);
  tile(0x553d3b,s*7,3.08,-9.9,9.75,.28,2.32);
  part('gable',0x47716c,s*7,3.16,-9.94,2.52,1.14,9.75,PI/2);
  for(let j=0;j<5;j++){
   const x=s*(3.1+1.93*j);
   tile(teal,x,1.58,-9.45,1.12,1.6,.13);
   tile(ivory,x,1.63,-9.38,.97,1.34,.12,0,0,0,'light');
   tile(walnut,x,1.6,-9.29,.054,1.4,.076);
   tile(walnut,x,1.7,-9.29,1,.075,.076);
   disc(cream,x-.91*s,1.53,-8.94,.19,3.05);
  }
  disc(0xe8bf86,s*10,1.75,-6.3,1.34,3.5);
  disc(teal,s*10,3.45,-6.3,1.56,.29);
  part('spire',0x446a71,s*10,4.92,-6.3,1.61,3.12,1.61);
  b.dot(gold,s*10,6.57,-6.3,.24);
  pennantLine(b,s*1.55,-7.67,s*9.92,-5.02,3.29,.92);
  for(let j=0;j<5;j++)bush(b,s*(9.7-.36*j),-3.75+j*2.29,1.08);
  shade(s*6,-9,6.6,2.65);
  for(let j=0;j<7;j++)bush(b,s*(3.88+j*1.15),-8,.61);
 }
 shade(0,-8.95,4.4,2.43);
 for(let i=0;i<4;i++)tile(i%2?0xbda285:0xd2b493,0,.1+i*.21,-9.53-i*.22,5.1-i*.1,.23,4.77);
 for(const s of [-1,1]){
  tile(walnut,s*1.52,2.04,-8.41,.55,3.7,1.52);
  for(const y of [.93,3.4])tile(gold,s*1.52,y,-8.41,.76,.26,1.81);
  lantern(b,s*1.5,2.1,-7.44,.29);
 }
 tile(teal,0,3.87,-8.46,4.4,.35,2.33);
 part('gable',0xbf5c44,0,4.02,-8.46,4.61,1.35,2.51);
 tile(gold,0,5.38,-8.46,.18,.18,2.67);
 const bell=moving(0,3.66,-8.38,k=>{
  k.disc(walnut,0,-.29,0,.11,.58);k.part('round',gold,0,-1.11,0,.78,.96,.78);
  k.part('lip',0xe39b38,0,-1.4,0,.93,.92,.93);
  k.disc(ivory,0,-1.85,0,1,.17);k.disc(0x8d5131,0,-1.95,0,.86,.12);
  k.dot(gold,0,-2.13,0,.32);
 });
 return (t,p)=>bell.rotation.z=.13*Math.sin(t*1.94)+.44*sin(p*turn);
}

function library(b){
 const {tile,shade,moving,rnd}=b;
 function shelf(x,z,side,rows){
  function piece(c,a,y,d,w,h,l){
   if(side)tile(c,x+side*d,y,z+a,l,h,w);else tile(c,x+a,y,z+d,w,h,l);
  }
  const height=.3+.83*rows;
  shade(x,z,side?1.53:2.62,side?2.62:1.74);
  piece(ink,0,height/2,-.41,3.74,height,.17);
  for(let j=0;j<rows;j++){
   const y=.17+.83*j;
   piece(oak,0,y,0,3.71,.15,1.06);
   for(let a=-1.68;a<1.56;){
    const w=.12+rnd()*.17,h=.43+rnd()*.25;
    const d=.22+rnd()*.11;
    piece(colors[Math.floor(rnd()*colors.length)],a+w/2,y+.08+h/2,d-.26,w,h,.52);
    piece(gold,a+w/2,y+.09+h*.7,d,w*.79,.038,.048);
    a+=w+.021;
   }
  }
  for(const s of [-1,1])piece(walnut,1.83*s,height/2,0,.19,height,1);
  piece(walnut,0,height,0,4,.21,1.2);piece(gold,0,height-.1,.48,3.95,.08,.08);
 }
 for(const s of [-1,1]){
  shelf(s*4.27,-8.65,0,4);shelf(s*9.3,5.72,-s,1);
  bench(b,s*4.65,8.23,teal);shelf(s*8.13,-8.65,0,4);
  shelf(s*9.3,-5.86,-s,4);shelf(s*9.3,-2,-s,3);shelf(s*9.3,1.86,-s,2);
  pot(b,7.92*s,0,4.91,.58);
  lantern(b,7.5*s,3.96,-8.55,.36);
  for(let i=0;i<5;i++)tile(colors[i],6.85*s,.12+.22*i,-6.85,1.45,.22,1,rnd()*.52);
 }
 for(const x of [4.25,5.32])tile(oak,x,1.76,-7.42,.14,3.83,.13,0,-.32);
 for(let i=0;i<8;i++)tile(0xd69555,4.79,.16+i*.45,-6.91-i*.15,1.2,.11,.21);
 tile(0x3e5151,0,2,-9.8,5.12,4,.27);
 for(let i=-2;i<=2;i++)tile(ivory,i*.82,2,-9.55,.68,3.5,.16,0,0,0,'light');
 shade(0,-8.57,3,2.2);
 tile(walnut,0,.7,-8.52,3.7,1.4,1.76);tile(oak,0,1.46,-8.52,4,.17,1.98);
 for(const s of [-1,1])lantern(b,1.65*s,1.85,-8.52);
 const book=moving(0,1.97,-8.17,k=>{
  for(const s of [-1,1]){
   k.tile(red,.68*s,.18,0,1.56,.13,1.8,0,0,.27*s);
   k.tile(cream,.61*s,.39,0,1.36,.28,1.71,0,0,.27*s);
   for(let i=0;i<6;i++)k.tile(0x986446,.57*s,.539,-.64+i*.21,.82+(i%3)*.07,.025,.043,0,0,.27*s);
  }
  k.tile(red,0,.4,.6,.14,.066,1.45);
  k.halo(0,.36,0,4);
 });
 return (t,p)=>{book.position.y=1.89+.13*sin(t*1.63)+p*.45;book.rotation.x=.37;book.rotation.y=.17*sin(t)+p*.36};
}

function cafe(b){
 const {tile,disc,part,shade,moving}=b;
 tile(0xa96a43,0,2,-10.73,24,4,.28);
 for(let i=-11;i<=11;i++)tile(i%2?walnut:0x8f5535,i,2,-10.53,.94,3.97,.22);
 for(const s of [-1,1]){
  const x=s*5.7;
  for(let j=0;j<7;j++){
   const z=-8.93+j*2.3,h=j<4?2.97:1.15;
   tile(walnut,s*11.21,h*.5,z,.26,h,2.32);
   tile(oak,s*11.21,h,z,.49,.17,2.35);
   if(j<4)for(let k=0;k<3;k++)tile(ivory,s*11.05,1.9,z+(k-1)*.56,.088,1.56,.47,0,0,0,'light');
  }
  table(b,5.95*s,7.79,oak);
  tile(0x2c5047,x,2,-10.32,5.1,3.12,.2);
  for(let j=-3;j<=3;j++){
   for(let k=0;k<2;k++){
    const u=x+j*.61,y=.97+k*1.22,h=.55+.07*(j%3);
    disc(k?colors[(j+4)%7]:0xcb945b,u,y+h/2,-9.82,.242,h);
    disc(gold,u,y+h,-9.82,.264,.1);
    tile(cream,u,y+h/2,-9.59,.31,.17,.065);
   }
  }
  for(const y of [.85,2.07,3.29])tile(oak,x,y,-9.95,5.16,.21,1.05);
  for(const z of [-4.66,-.89,2.92])table(b,9.32*s,z,oak);
  pot(b,s*8.09,0,-6.93,.73);
  pot(b,s*7.54,0,5.5);
  for(let i=0;i<4;i++)teacup(b,(2.76+1.04*i)*s,1.62,-8.16,.98,colors[i+1]);
 }
 shade(0,-8.2,10.77,2.42);
 tile(walnut,0,.77,-8.49,14.15,1.54,1.46);
 for(let i=-10;i<=10;i++)tile(i%2?teal:0x375e54,.65*i,.79,-7.74,.61,1.18,.16);
 tile(gold,0,1.48,-8.49,14.4,.11,1.86);tile(oak,0,1.57,-8.49,14.6,.13,1.87);
 for(let i=-9;i<=9;i++){
  const c=i%2?0xd5794e:cream;
  tile(c,i*.87,3.79,-9.93,.87,.14,1.96,0,.31);
  tile(c,i*.87,3.3,-9.01,.87,.43,.11);
  part('round',c,i*.87,3.09,-9.01,.43,.26,.081);
 }
 for(const x of [-6.1,-3.03,3.03,6.1]){
  b.rod(ink,x,2.56,-8.93,x,3.5,-8.93,.032);
  lantern(b,x,2.53,-8.93,.35);
 }
 // A tall blue teapot with a curved spout and rising wisps.
 disc(cream,0,1.7,-8.12,1.13,.15);
 part('round',0x70aaa0,0,2.41,-8.12,1.08,.86,.86);
 disc(gold,0,3.03,-8.12,.73,.14);
 part('round',teal,0,3.17,-8.12,.64,.19,.64);
 b.dot(gold,0,3.41,-8.12,.19);
 b.loop(teal,-1.04,2.46,-8.12,.53);
 b.rod(mint,.48,2.33,-8.12,1.37,2.54,-8.12,.25);
 b.rod(mint,1.31,2.52,-8.12,1.63,3.12,-8.12,.21);
 disc(gold,1.63,3.1,-8.12,.24,.12);
 const steam=moving(1.63,3.29,-8.12,k=>{
  for(let j=0;j<7;j++)k.dot(cream,sin(j*1.03)*.1,j*.133,0,.076+j*.017,'light');
 });
 return (t,p)=>{steam.rotation.z=sin(t*2)*.26;steam.position.y=3.32+.09*sin(t*2);steam.scale.setScalar(.81+.53*p)};
}

function stars(b){
 const {disc,part,rod,shade,moving}=b;
 const blue=0x41476b,lilac=0xb8a0bf;
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const a=.31+i*.32,x=9.54*sin(a)*s,z=-9.54*cos(a),h=3.35-i*.41;
   shade(x,z,1.43,1.43);
   disc(blue,x,h/2,z,.22,h);
   for(const y of [.16,h-.12])disc(gold,x,y,z,.39,.24);
   lantern(b,x,h+.29,z,.33);
   if(i){
    const u=9.54*sin(a-.32)*s,v=-9.54*cos(a-.32);
    rod(0xb38b73,u,1.21,v,x,1.21,z,.074);
    for(let j=1;j<5;j++){
     const f=j*.2;
     rod(lilac,u+(x-u)*f,0,v+(z-v)*f,u+(x-u)*f,1.21,v+(z-v)*f,.045);
    }
   }
  }
  for(const [x,z] of [[5.51,-6.83],[8.42,-3.04],[8.93,1.64],[4.35,8.44]])table(b,x*s,z,0xa291b8);
  for(let j=0;j<4;j++){
   const x=(4.69+j*1.12)*s,h=2.3+sin(j*2)*.67,z=-8.75+j*.49;
   b.dot(ivory,x,h,z,.15,'light');b.halo(x,h,z,1.95);
   if(j)rod(gold,x,h,z,x-1.12*s,2.3+sin((j-1)*2)*.67,z-.49,.025);
  }
 }
 shade(0,-8.95,3.7,2.3);
 disc(blue,0,.53,-8.55,2.19,1.06);disc(gold,0,1.06,-8.55,2.23,.15);
 disc(lilac,0,1.19,-8.55,2.14,.14);
 const moon=moving(0,2.8,-8.4,k=>{
  // Two gilded horns curve around a hanging star.
  for(let i=0;i<=32;i++){
   const f=i/32,a=1.23+f*4.73,r=.035+sin(PI*f)*.56;
   k.part('round',0xffcf68,1.12*cos(a),1.12*sin(a),0,r,r,r*.63,0,0,0,'light');
  }
  for(let j=0;j<4;j++)k.part('bud',0xffcc60,.38,.28,0,.185,.65,.17,0,0,j*PI/4,'light');
  k.halo(.26,.24,0,4.7);
 });
 for(let i=0;i<14;i++){
  const a=turn*i/14,r=10.81;
  part('round',i%3?blue:0x7a6389,r*sin(a),.23,r*cos(a),1.64,.55,1.14);
 }
 return (t,p)=>{moon.rotation.z=.14*sin(.89*t)+p*.43;moon.position.y=2.84+.16*sin(t*1.68)};
}

function market(b){
 const {tile,disc,dot,shade,moving,rnd}=b;
 function stall(x,z,c,kind){
  shade(x,z,3.11,2.19);
  tile(walnut,x,.61,z,4.16,1.22,1.5);
  for(let i=-4;i<=4;i++){
   const u=x+i*.49,col=i%2?cream:c;
   tile(col,u,2.92,z,.49,.14,2.31,0,.23);
   tile(col,u,2.51,z+1.13,.49,.37,.16);
   b.part('round',col,u,2.35,z+1.13,.245,.19,.1);
   tile(i%2?oak:0xb57346,u,.58,z+.79,.44,1.07,.15);
  }
  for(const s of [-1,1])tile(walnut,x+s*1.94,1.56,z-.41,.15,3.1,.19);
  tile(oak,x,1.2,z,4.48,.17,1.77);tile(gold,x,1.04,z+.88,4.42,.067,.09);
  for(let k=0;k<3;k++){
   const u=x+(k-1)*1.32;
   tile(0xdf965a,u,1.36,z+.43,1.28,.21,.93);
   for(let j=0;j<8;j++){
    const a=u+(j%3-1)*.35,f=z+.58-Math.floor(j/3)*.32;
    dot([0xe66d44,0xeab743,0x86b453,0xa56788][(k+kind)%4],a,1.58+rnd()*.07,f,.232);
    dot(0x5e8947,a+.075,1.83,f,.094);
   }
  }
 }
 for(const s of [-1,1]){
  stall(11.94*s,-2.1,s>0?red:gold,2);
  stall(5.8*s,9.65,s>0?gold:teal,1);
  stall(4.24*s,-8.75,s>0?teal:red,1+s);stall(8.96*s,-7.65,s>0?0xd18348:teal,2+s);
  for(let j=0;j<4;j++){
   const x=s*(8.75+rnd()*.16),z=-4.51+j*2.45;
   shade(x,z,1.38,1.21);
   if(j%2)pot(b,x,0,z,.74);
   else{
    disc(oak,x,.71,z,.69,1.4);
    for(const y of [.19,1.22])disc(ink,x,y,z,.71,.12);
    disc(0xd09259,x,1.43,z,.72,.078);lantern(b,x,1.78,z,.27);
   }
  }
  b.rod(walnut,9.6*s,0,-3.69,9.6*s,3.53,-3.69,.091);
  pennantLine(b,9.6*s,-3.69,2.06*s,-8.84,3.5,.68);
 }
 shade(0,-8.49,2.26,1.43);
 tile(walnut,0,1.54,-8.94,.54,3.08,.6);tile(oak,0,.24,-8.75,3.31,.46,1.21);
 b.part('spire',ivory,0,3.75,-8.14,.24,.5,.21,0,PI);
 const wheel=moving(0,2.07,-8.43,k=>{
  k.rod(ink,0,0,-.2,0,0,0,1.53,'band');k.loop(gold,0,0,0,1.5);
  for(let i=0;i<12;i++){
   const a=i*turn/12;
   k.part('gable',[red,teal,gold,cream][i%4],1.393*cos(a),1.393*sin(a),.064,.74,1.4,.13,0,0,a+PI/2);
   k.dot(ivory,1.15*cos(a),1.15*sin(a),.15,.09,'light');
  }
  k.dot(gold,0,0,.14,.34);
 });
 return (t,p)=>wheel.rotation.z=.43*t+p*turn*.65;
}

function lake(b){
 const {shade,moving,rnd,disc,rod}=b;
 for(let i=0;i<62;i++){
  const a=turn*i/62,r=8.5+rnd()*5,x=sin(a)*r,z=cos(a)*r;
  const size=.29+rnd()*.46;
  if(Math.abs(x)>8.3&&Math.abs(x)<10.97&&z<.17&&z>-7.65)continue;
  shade(x,z,size*1.35,size*1.2,'#17667289');
  disc(i%3?0x69b48b:0x408875,x,-.027,z,size,.055);
  if(i%5===0)blossom(b,x,.088,z,.43,i%2?0xffc2ac:0xffe6cb);
  if(i%4===0){
   for(let j=0;j<5;j++){
    const h=.49+rnd(),u=x+rnd()*.42,v=z+rnd()*.41,s=.45*(rnd()-.5);
    rod(0x698743,u,-.05,v,u+s,h,v,.029);rod(0x935539,u+s,h,v,u+s,h+.27,v,.081);
   }
  }
 }
 for(let i=0;i<18;i++){
  const a=turn*i/18,x=sin(a)*12.83,z=cos(a)*12.83;
  b.part('bud',0x548083,x,0,z,2.2,.79,1.66);
  if(z<2)bush(b,x,z,1.43,0x89ac70);
 }
 // A timber jetty, glowing paper lanterns, and a little canopied boat.
 for(const s of [-1,1]){
  const x=s*9.6;
  for(let j=0;j<12;j++)b.tile(j%2?0xb17851:oak,x,.18,-7+j*.62,2.36,.23,.59);
  for(const d of [-1,1])for(const z of [-6.95,-.31]){
   disc(walnut,x+d,.29,z,.19,1.26);disc(gold,x+d,.87,z,.2,.09);lantern(b,x+d,1.16,z,.23);
  }
 }
 const boat=moving(-2,0,-8.65,k=>{
  k.part('round',walnut,0,.02,0,2.74,.43,1.02);
  k.part('round',0xd59357,0,.35,0,2.51,.11,.91);
  for(const s of [-1,1]){
   k.tile(walnut,0,.47,.71*s,4.03,.28,.12);
   for(const d of [-1,1]){
    k.tile(walnut,2.18*d,.56,.49*s,1.27,.27,.15,d*s*.47,0,d*.32);
    k.tile(walnut,.97*d,1.21,s*.62,.081,1.62,.081);
   }
   k.tile(0xbb5b3b,.3,1.94,.51*s,2.84,.15,1.27,0,.5*s);
   lantern(k,1.55,1.31,s*.63,.29);
  }
  k.tile(oak,.29,2.26,0,3.12,.15,.2);
  k.rod(ink,-1.47,.57,0,-2.17,.05,1.97,.056);
 });
 const koi=moving(0,0,0,k=>{
  for(let i=0;i<5;i++){
   const a=i*turn/5,x=sin(a)*7.37,z=cos(a)*7.37;
   k.part('round',i%2?0xffa349:cream,x,-.059,z,.53,.119,.18,a);
   k.part('bud',red,x,-.024,z,.18,.105,.19,a);
   k.part('bud',0xf9bb62,x-.54*cos(a),-.026,z+.54*sin(a),.27,.083,.24,a);
   k.dot(ink,x+.32*cos(a),.039,z-.32*sin(a),.056);
  }
 });
 return (t,p)=>{
  boat.position.set(-2.43+p*4.86+.5*sin(t*.28),.048*sin(t*1.51),-8.65);
  boat.rotation.set(.053*sin(t),.21*sin(.52*t),.026*cos(t));koi.rotation.y=t*.14+.94*p;
 };
}

function woods(b){
 const {shade,moving,rnd,part,rod,puff}=b;
 function trunk(x,z,s){
  shade(x,z,2.9*s,2.25*s,'#223c30b5');
  part('lip',0x764932,x,1.95*s,z,.73*s,4.5*s,.69*s);
  for(let i=0;i<6;i++){
   const a=i*turn/6,u=sin(a)*s,v=cos(a)*s;
   rod(0x6f4734,x,1.4*s,z,x+1.31*u,0,z+1.31*v,.22*s);
   rod(oak,x,2*s,z,x+1.32*u,3.82*s,z+1.32*v,.21*s);
   puff(i%2?0x9bb958:0x5e9c61,x+1.3*u,4.22*s,z+1.29*v,1.73*s,1.2*s);
  }
  puff(0xa1b85b,x,5.32*s,z,2.21*s,1.83*s);
 }
 function mushroom(x,z,r,c){
  shade(x,z,r*1.33,r*1.33);
  part('lip',cream,x,.67*r,z,.32*r,r*1.34,.32*r);
  part('round',cream,x,1.14*r,z,r,.31*r,r);
  part('round',c,x,1.36*r,z,1.05*r,.69*r,1.05*r);
  for(let i=0;i<8;i++){
   const a=i*turn/8;
   b.dot(cream,x+.73*r*sin(a),r*1.81,z+.73*r*cos(a),.126*r);
  }
  b.dot(cream,x,r*2.03,z,.14*r);
 }
 for(let i=0;i<10;i++){
  const a=-1.67+i*.37;
  trunk(sin(a)*11.95,-cos(a)*11.95,.76+rnd()*.49);
 }
 for(let i=0;i<28;i++){
  const a=i*turn/28,r=9.45+rnd()*.93,x=sin(a)*r,z=cos(a)*r;
  bush(b,x,z,.8+rnd()*.53,i%2?0x7d9c5b:0x528f63);
  if(i%2===0)mushroom(x*.93,z*.93,.56+rnd()*.43,i%4?0xc94d37:0xde8a3e);
 }
 for(const s of [-1,1]){
  mushroom(s*6.74,-6.58,1.65,0xce533a);
  mushroom(s*5.31,-7.22,.78,0xdf8547);
  for(let j=0;j<8;j++){
   const a=-1.37+j*.34,x=s*8.43*cos(a),z=8.43*sin(a);
   for(let i=0;i<5;i++)part('leaf',0xb0ba5e,x,.36,z,.14,.11,.79,i*1.31,-.54,0,'matte');
  }
 }
 // A natural gateway and a flock of paper moths.
 for(const s of [-1,1]){
  rod(0x684131,2.33*s,0,-8.38,1.64*s,2.64,-8.85,.43);
  rod(0x684131,1.64*s,2.56,-8.85,0,3.57,-8.65,.39);
  for(let j=0;j<4;j++)puff(0x648540,1.72*s-j*.49*s,2.86+.28*j,-8.71,.78,.59);
 }
 b.rod(ink,0,3.6,-8.32,0,2.47,-8.32,.04);lantern(b,0,2.13,-8.32,.47);
 const moths=moving(0,1,0,k=>{
  for(let i=0;i<24;i++){
   const a=turn*i/24,x=8.53*sin(a),z=8.53*cos(a),y=.33+1.08*rnd();
   k.dot(ivory,x,y,z,.071,'light');k.halo(x,y,z,1.38);
   if(i%3)continue;
   for(const s of [-1,1])k.part('bud',0xf9bd6c,x+.136*s,y+.08,z,.18,.26,.068,0,0,-.63*s,'light');
  }
 });
 return (t,p)=>{moths.rotation.y=t*.108+p*.83;moths.position.y=.83+.25*sin(2.8*t)};
}

function garden(b){
 const {shade,moving,rnd,disc,rod,part}=b;
 for(let i=0;i<12;i++){
  const a=i*turn/12,x=9.56*sin(a),z=9.56*cos(a),c=[0xf7c477,0xf2998b,0xce95ac,cream][i%4];
  shade(x,z,2.6,1.85);
  part('band',0xb57553,x,.29,z,2.13,.57,1.18,a);
  part('band',0xd59569,x,.57,z,2.18,.18,1.22,a);
  part('band',0x648644,x,.69,z,2.02,.18,1.09,a);
  for(let j=0;j<15;j++){
   const d=j*2.4,r=Math.sqrt(j/15),u=1.83*cos(d)*r,v=.98*sin(d)*r;
   const X=x+u*cos(a)+v*sin(a),Z=z-u*sin(a)+v*cos(a),y=.94+.41*rnd();
   rod(teal,X,.73,Z,X,y,Z,.038);
   blossom(b,X,y,Z,.26+rnd()*.14,j%4?c:cream);
  }
  if(z<0)bush(b,x*1.23,z*1.23,1.52);
 }
 for(const s of [-1,1]){
  disc(teal,1.9*s,1.6,-8.95,.16,3.2);
  for(let i=0;i<11;i++){
   const a=i*PI/20,u=1.9*cos(a)*s,h=3.2+1.9*sin(a);
   rod(teal,u,h,-8.95,1.9*cos(a+.16)*s,3.2+1.9*sin(a+.16),-8.95,.131);
   b.puff(0x8aad55,u,h,-8.95,.35,.32);
   blossom(b,u,h+.11,-8.67,.2,i%2?red:cream);
  }
  lantern(b,s*1.88,2.46,-8.69,.27);
 }
 // The dial is in the paving. Two hands on the gate advance with a solve.
 b.rod(oak,0,2.72,-9,0,2.72,-8.38,1.44,'band');
 b.rod(cream,0,2.72,-8.47,0,2.72,-8.29,1.32,'band');b.loop(gold,0,2.72,-8.24,1.39);
 for(let j=0;j<12;j++)b.dot(0x7b5537,1.13*sin(j*turn/12),2.72+1.13*cos(j*turn/12),-8.17,.088);
 const hands=moving(0,2.72,-8.08,k=>{
  k.rod(teal,0,0,0,0,1.08,0,.068);k.rod(ink,0,0,0,.71,.24,0,.098);k.dot(gold,0,0,.04,.188);
 });
 return (t,p)=>hands.rotation.z=-.085*t-turn*p;
}

function tower(b){
 const {rod,disc,part,shade,moving}=b;
 const navy=0x313a54;
 for(let i=0;i<24;i++){
  const a=i*turn/24,u=sin(a),v=cos(a),x=9.39*u,z=9.39*v;
  const h=z<-.1?1.25:.76;
  shade(x,z,1.95,1.53);
  b.tile(navy,x,h*.5,z,2.52,h,1.3,a);
  b.tile(gold,x,h,z,2.52,.084,1.49,a);
  if(i%3===0){
   disc(navy,x,h+.37,z,.52,.78);disc(gold,x,h+.78,z,.62,.11);
   b.dot(ivory,x,h+1.11,z,.33,'light');b.halo(x,h+1.11,z,2.02);
  }
 }
 for(const s of [-1,1]){
  const x=6.81*s,z=-6.61;
  disc(0x566078,x,1.08,z,.92,2.16);disc(gold,x,2.13,z,1.02,.16);
  part('round',s>0?0xcc8261:0x6fa1b3,x,3.21,z,1,1,1);
  for(let j=0;j<2;j++)part('loop',j?gold:ivory,x,3.21,z,1.37+j*.15,1.37+j*.15,1.37+j*.15,0,1.4,.41*s);
 }
 shade(0,-8.63,3.58,2.81);
 disc(0x5f6683,0,.38,-8.66,2.52,.76);disc(gold,0,.76,-8.66,2.33,.13);
 for(const s of [-1,1]){
  rod(oak,1.44*s,.74,-8.11,0,2.66,-8.41,.21);
  rod(navy,1.14*s,.76,-9.58,0,2.66,-8.41,.2);
 }
 b.dot(gold,0,2.56,-8.41,.57);
 const scope=moving(0,2.82,-8.41,k=>{
  function barrel(c,start,end,r){k.rod(c,start,0,0,end,0,0,r,'band')}
  barrel(navy,-2.12,.85,.61);barrel(0x497081,.73,2.43,.77);
  barrel(ink,-2.79,-2.03,.29);barrel(gold,-2.79,-2.62,.36);
  for(const x of [-2.05,-1.21,.65])barrel(gold,x,x+.19,.7);
  barrel(0xbd7650,2.27,2.71,.91);barrel(gold,2.67,2.83,1.04);
  barrel(navy,2.83,2.91,.94);barrel(0x6fc1d4,2.91,2.96,.78);
  k.rod(ivory,2.96,.28,-.21,3,.28,-.21,.21,'band','light');
  k.rod(gold,-.28,.62,0,-.28,.89,0,.09);k.rod(teal,-.81,.9,0,.51,.9,0,.18);
  k.halo(3,0,0,2.59);
 });
 return (t,p)=>scope.rotation.set(0,-.69+.2*sin(.39*t)+p*.6,.26+.14*sin(.7*t)+.18*p,'YXZ');
}

function rail(b){
 const {tile,disc,moving,rnd,shade}=b;
 tile(0x8d6148,0,.093,-7.82,35,.18,.31);
 for(let i=-23;i<=23;i++)tile(walnut,.71*i,.07,-9.68,.3,.17,2.69);
 for(const z of [-10.54,-8.82])tile(0x636369,0,.195,z,34,.19,.2);
 for(const s of [-1,1]){
  const x=s*9.43;
  bench(b,s*5.36,8.39,teal);
  for(let j=0;j<4;j++){
   const u=s*(4.85+j*3.02);
   b.part('pine',0x688759,u,1.68,-13.47,1.41,3.36,1.41);
   b.part('pine',0x799665,u,2.83,-13.47,1.18,2.87,1.18);
  }
  for(const z of [-6.18,-1.48]){
   shade(x,z,1.12,1.23);
   disc(ink,x,1.63,z,.13,3.26);disc(teal,x,.34,z,.28,.68);
   lantern(b,x,3.34,z,.31);b.part('spire',teal,x,3.87,z,.51,.6,.51);
  }
  for(const z of [-4.55,1.18,2.51]){
   const u=x+rnd()*.57;
   shade(u,z,1.32,1.12);
   tile(oak,u,.59,z,1.38,1.18,1.22);
   for(const k of [-1,1])tile(walnut,u+k*.41,.61,z,.121,1.24,1.26);
   tile(cream,u,.69,z+.62,.51,.3,.076);
  }
  for(let j=0;j<6;j++)bush(b,s*(j*1.74+1),-12.56,1.33);
 }
 const train=moving(0,0,-9.68,k=>{
  const green=0x236462;
  function wheel(x,r){
   for(const s of [-1,1]){
    k.rod(ink,x,r+.28,s*.91,x,r+.28,s*1.18,r,'band');
    k.rod(red,x,r+.28,s*1.18,x,r+.28,s*1.23,r*.79,'band');
    k.rod(gold,x,r+.28,s*1.23,x,r+.28,s*1.29,r*.27,'band');
   }
  }
  k.tile(ink,0,1.11,0,6.32,.38,2.16);k.tile(red,0,1.33,0,6.56,.15,2.24);
  k.rod(green,-.82,2.07,0,2.78,2.07,0,.92,'band');
  for(const x of [-.73,.95,2.42])k.rod(gold,x,2.07,0,x+.12,2.07,0,.96,'band');
  k.rod(ink,2.74,2.07,0,2.96,2.07,0,.96,'band');k.rod(ivory,2.96,2.07,0,3.19,2.07,0,.36,'band','light');
  k.disc(ink,1.97,3.19,0,.31,1.22);k.disc(red,1.97,3.82,0,.48,.28);
  k.disc(gold,.26,2.99,0,.29,.51);k.tile(green,-1.93,2.12,0,2.28,1.86,2.16);
  k.tile(ink,-1.93,3.51,0,2.63,.2,2.65);k.part('round',0x975246,-1.93,3.64,0,1.44,.23,1.43);
  for(const x of [-2.42,-1.45]){
   k.tile(oak,x,2.65,0,.91,1.24,2.27);k.tile(ivory,x,2.65,0,.69,.98,2.34,0,0,0,'light');
  }
  for(const x of [-2.34,-.66,.91,2.31])wheel(x,x<0?.78:.56);
  for(const s of [-1,1])k.tile(0xb9ac87,0,1,1.35*s,4.92,.11,.09);
  for(let i=0;i<2;i++){
   const x=-6.34-5.84*i;
   k.tile(ink,x,1.17,0,6.04,.31,1.81);k.tile(0xa65045,x,2.01,0,5.49,1.79,2.32);
   k.tile(green,x,3.04,0,5.66,.27,2.57);
   for(let j=-2;j<=2;j++)k.tile(ivory,x+j,2.21,0,.75,.86,2.37,0,0,0,'light');
   wheel(x-1.75,.59);wheel(x+1.75,.59);
  }
 });
 const steam=moving(0,0,0,k=>{
  for(let i=0;i<6;i++)k.dot(cream,-.18*i-.12*i*i,i*.31,0,.22+i*.088);
 });
 train.add(steam);
 return (t,p)=>{
  train.position.x=-2.93+p*7+.55*sin(.5*t);
  steam.position.set(1.97,4.1+.16*sin(2*t),0);steam.rotation.z=.16*sin(1.37*t);
 };
}
