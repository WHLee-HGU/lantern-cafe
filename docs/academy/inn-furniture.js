import {chalk} from './inn-paint.js';
const {PI,cos,sin}=Math,tau=2*PI,oak=0xa46644,wood=0x845036,umber=0x5f3931,ink=0x362332,cream=0xfce5b8,gold=0xd69e53,peach=0xcf8863;
const bookColors=[0x446969,0x955242,0x3e5f70,0xc4835a,0xa06a37,0x76805a,0x884451,0x4a7060,0x635171,0x396b6f];

export function furnishing(root,kit,room,plan,palette,mobile,rand){
 const {part,tile,disc,rod,loop,dot,halo,puff}=kit;
 const {id}=room;
 const library=id==='library',lecture=id==='academy',home=id==='home';
 const cols=bookColors;
 const pick=()=>cols[Math.floor(rand()*cols.length)];
 function book(x,y,z,w,d,a,c,open=false){
  if(!open){
   tile(c,x,y+.064,z,w,.117,d,a);
   tile(cream,x,y+.064,z,w*.954,.073,d*1.016,a);
   tile(gold,x,y+.128,z,w*.513,.022,d*.082,a);
   return;
  }
  for(const s of [-1,1]){
   const u=x+s*.243*w*cos(a),v=z-s*.243*w*sin(a);
   tile(c,u,y+.064,v,w*.502,.071,d*1.05,a,0,s*.119);
   tile(cream,u,y+.107,v,w*.48,.096,d,a,0,s*.119);
   for(let i=-2;i<=2;i++){
    const t=i*.114*d;
    tile(0xb0805b,u+sin(a)*t,y+.16,v+cos(a)*t,w*(i===2?.199:.29),.008,.013,a,0,s*.119);
   }
  }
  tile(0xbe5d43,x,y+.141,z,.035,.01,d+.141,a);
 }
 function tea(x,y,z,s,c,steamy=false){
  disc(cream,x,y+.02,z,.242*s,.047);
  disc(c,x,y+.145*s,z,.137*s,.222*s);
  disc(0x804127,x,y+.256*s,z,.109*s,.016*s);
  loop(c,x+.154*s,y+.159*s,z,.073*s);
  if(steamy){
   // A small heart picked out in pale foam.
   for(const a of [-1,1])disc(cream,x+.022*s*a,y+.265*s,z,.03*s,.007*s);
   dot(cream,x,y+.258*s,z+.027*s,.027*s);
  }
 }
 function blooms(x,y,z,s=1){
  part('lip',palette.cloth,x,y+.146*s,z,.169*s,.307*s,.169*s);
  disc(gold,x,y+.293*s,z,.146*s,.071*s);
  for(let j=0;j<5;j++){
   const t=PI*2*j/5;
   const u=x+.209*s*Math.sin(t),v=z+.209*s*Math.cos(t),h=y+s*(.49+rand()*.27);
   rod(0x6d864b,x,y+.258*s,z,u,h,v,.024*s);
   puff(0x65895b,(u+x)/2,y+.421*s,(v+z)/2,.106*s,.068*s,.076*s,t);
   dot(j%2?0xffdb85:0xe89180,u,h,v,.113*s);dot(cream,u,h+.053*s,v,.053*s);
  }
 }
 function deskLight(x,y,z){
  disc(wood,x,y+.046,z,.26,.092);disc(gold,x,y+.115,z,.172,.082);
  rod(bronze,x,y+.084,z,x,y+.672,z,.044);
  part('lip',palette.cloth,x,y+.694,z,.336,.297,.336);
  disc(gold,x,y+.556,z,.354,.047);dot(gold,x,y+.882,z,.062);
  disc(0xffea9b,x,y+.531,z,.282,.037,'light');halo(x,y+.493,z,1.73);
 }
 const bronze=0xb3743d;
 function shelf({x,z,width,yaw:a}){
  const ux=cos(a),uz=-sin(a),vx=sin(a),vz=cos(a);
  const p=(u,y,v)=>[x+u*ux+v*vx,y,z+u*uz+v*vz];
  const box=(c,u,y,v,w,h,d)=>tile(c,...p(u,y,v),w,h,d,a);
  const n=library?7:home?6:5,h=library?.611:.64,top=n*h+.315;
  box(ink,0,top/2,0,width,top,.696);
  const gaps=Math.round(width/2.3),span=(width-.2)/gaps;
  for(let j=0;j<=gaps;j++){
   const u=-width/2+.1+j*span;
   box(wood,u,top/2+.08,.1,.191,top+.281,.917);
   box(oak,u,top/2,.55,.149,top,.071);
   box(gold,u,top-.149,.59,.155,.101,.077);
  }
  box(umber,0,.141,.091,width+.18,.282,1.019);
  box(oak,0,top+.14,.087,width+.21,.241,1.046);
  box(gold,0,top+.031,.087,width+.29,.058,1.051);
  for(let j=0;j<n;j++){
   const y=j*h+.301;
   box(wood,0,y,.074,width,.098,.924);
   for(let k=0;k<gaps;k++){
    const start=-width/2+.205+k*span;
    const cnt=Math.floor(span/(mobile?.23:.184)),bw=(span-.21)/cnt;
    if((k+j)%5===2){
     for(let q=0;q<3;q++){
      const u=start+.467+(q%2?.057:0);
      box(pick(),u,y+.124+.136*q,.368,.706,.137,.351);
      box(cream,u,y+.127+.136*q,.554,.622,.077,.018);
     }
    }
    for(let i=0;i<cnt;i++){
     if((k+j)%5===2&&i*bw<.902)continue;
     const dy=.318+rand()*.181,u=start+(i+.489)*bw,b=y+.061+dy/2;
     box(pick(),u,b,.334,bw*.924,dy,.389);
     if(i%3!==1)box(i%3?cream:gold,u,b+.045,.533,bw*.709,.042,.018);
    }
   }
  }
  for(const s of [-1,1]){
   const [u,_,v]=p(s*(width/2-.31),0,.192);
   disc(0xa46044,u,top+.453,v,.22,.39);
   for(let i=0;i<5;i++){
    const point=p(s*(width*.5-.28)+.16*cos(i*2),top+.694-.137*i,.298+.101*i);
    puff(i%2?0x759959:0x538055,...point,.23,.165,.19,i);
   }
  }
 }
 function easyChair(x,z,a,c,narrow=false){
  const u=cos(a),v=sin(a),p=(dx,y,dz)=>[x+dx*u+dz*v,y,z+dz*u-dx*v];
  const wide=narrow?.704:.879;
  tile(umber,...p(0,.373,0),wide,.152,.739,a);
  tile(c,...p(0,.485,.008),wide,.126,.774,a);
  for(const k of [-1,1])for(const j of [-1,1]){
   const h=j<0?.998:.343;
   tile(wood,...p(k*(wide*.5-.072),h*.5,j*.302),.088,h,.092,a);
  }
  tile(wood,...p(0,.936,-.303),wide+.036,.366,.129,a);
  tile(c,...p(0,.947,-.303),wide-.118,.272,.171,a);
  if(!narrow){
   part('round',c,...p(0,1.098,-.307),wide*.472,.131,.08,a);
   for(const k of [-1,1]){
    tile(oak,...p(k*.436,.69,-.043),.099,.097,.559,a);
    tile(wood,...p(k*.436,.586,.152),.057,.173,.058,a);
    dot(gold,...p(k*.368,1.145,-.306),.044);
   }
  }
 }
 function couch({x,z,angle:a}){
  const c=palette.cloth;
  const u=cos(a),v=sin(a),p=(dx,y,dz)=>[x+dx*u+dz*v,y,z+dz*u-dx*v];
  tile(wood,...p(0,.3,0),3.01,.311,1.061,a);
  tile(c,...p(0,.79,-.405),3.04,.986,.349,a);
  for(const k of [-1,0,1]){
   const dx=k*.867;
   tile(c,...p(dx,.491,0),.839,.231,.871,a);
   part('round',c,...p(dx,1.081,-.399),.531,.433,.26,a);
   if(k){
    part('round',palette.shade,...p(k*1.428,.603,0),.266,.391,.591,a);
    tile(k>0?0xd68e66:cream,...p(k*.963,.95,-.049),.598,.514,.248,a,-.19,k*.21);
    dot(gold,...p(k*.963,.944,.095),.067);
   }
  }
 }
 function potted({x,z,s}){
  part('lip',0xb46546,x,.346*s,z,.498*s,.675*s,.498*s);
  for(const h of [.526,.661])disc(gold,x,h*s,z,.473*s,.046*s);
  disc(0x654032,x,.712*s,z,.396*s,.099*s);
  for(let i=0;i<11;i++){
   const a=i*2.3999,r=s*(.23+rand()*.5),y=(.93+rand()*1.01)*s;
   const u=x+sin(a)*r,v=z+cos(a)*r;
   rod(0x49705a,x,.704*s,z,u,y,v,.026*s);
   part('leaf',i%2?0x699760:0x46856d,u,y,v,.21*s,.497*s,.112*s,a,.31+rand()*.4,0,'matte');
   if(i%4===0)dot(i%3?0xefab92:0xfae4a3,u,y+.361*s,v,.119*s);
  }
 }
 function woodDesk({x,z,w,d}){
  tile(umber,x,.838,z,w,.131,d);tile(oak,x,.931,z,w+.047,.088,d+.039);
  for(const k of [-1,1])for(const j of [-1,1])tile(wood,x+k*(w/2-.164),.424,z+j*(d/2-.134),.151,.849,.149);
  if(library){
   for(const q of [-1,0,1]){
    deskLight(x,.979,z+q*2.11);
    for(const a of [-1,1])book(x+a*.56,.979,z+q*2.11,.789,.535,-a*PI*.5,pick(),q!==1);
   }
  }else if(home){
   deskLight(x-1.12,.979,z-.31);book(x,.979,z+.13,1.1,.794,.08,0x48635a,true);
   for(let i=0;i<3;i++)book(x+.947,.979+i*.123,z-.261,.685,.512,-.13+i*.167,pick());
   tea(x+.957,.979,z+.31,1,0xe7b86b,true);
   easyChair(room.desk.x-room.x,room.desk.z-room.z,PI,palette.cloth);
  }else{
   for(const offset of [-2.23,-.745,.745,2.23]){
    book(x+offset,.979,z,.713,.497,.103*(rand()-.5),pick(),rand()<.39);
   }
   tile(wood,x,.661,z-.319,w-.412,.362,.118);
  }
 }
 function teaTable({x,z}){
  disc(umber,x,.084,z,.474,.158);disc(oak,x,.429,z,.168,.788);
  disc(gold,x,.226,z,.206,.117);disc(umber,x,.826,z,.836,.177);
  disc(oak,x,.938,z,.857,.087);disc(cream,x,.989,z,.768,.039);
  tea(x+.388,1.013,z+.204,.91,palette.cloth,true);
  if(rand()<.55)book(x-.319,1.011,z+.116,.403,.477,.068,pick());
  else tea(x-.346,1.013,z+.194,.945,0xc36e4c);
  if(rand()<.42)blooms(x,1.011,z-.323,.81);
  else deskLight(x,1.011,z-.336);
 }
 function bar(){
  const {x,z,w}=plan.counter;
  tile(wood,x,.56,z,w,1.121,1.43);
  for(let j=-2;j<=2;j++){
   const u=x+j*1.411;
   tile(umber,u,.55,z+.726,1.314,.768,.139);
   tile(palette.panel,u,.56,z+.812,1.196,.675,.088);
   tile(gold,u,.559,z+.878,.201,.201,.062,0,0,PI/4);
  }
  tile(gold,x,.196,z+.761,w+.074,.058,.14);
  tile(umber,x,1.18,z,w+.231,.178,1.69);
  tile(cream,x,1.293,z,w+.222,.113,1.681);
  // Copper kettle with dark handle and a curved spout.
  const u=x+1.993,y=1.691;
  part('round',brass,u,y,z,.456,.403,.429);
  loop(umber,u-.452,y+.11,z,.313);
  part('lip',gold,u,y+.391,z,.278,.16,.278);
  dot(umber,u,y+.523,z,.087);
  rod(brass,u+.233,y-.09,z,u+.626,y+.11,z,.14);
  rod(brass,u+.63,y+.109,z,u+.784,y+.414,z,.102);
  for(let j=0;j<3;j++)tea(u-.971-.464*j,1.349,z+.386,1.008,j%2?palette.cloth:peach,true);
  blooms(x+3.35,1.35,z-.216,1.39);
  // Two tiers of layer cakes and strawberries beneath a scalloped canopy.
  const px=x-1.866;
  for(const s of [-1,1]){
   tile(gold,px+1.417*s,1.946,z+.11,.063,1.204,.981);
   tile(umber,px,1.956+s*.603,z+.11,3.076,.089,1.049);
  }
  tile(cream,px,1.959,z+.11,2.952,.069,1.04);
  for(let i=0;i<6;i++){
   const a=px+((i%3)-1)*.918,b=1.401+Math.floor(i/3)*.59;
   disc(cream,a,b,z+.139,.362,.064);
   for(let h=0;h<4;h++)disc(h%2?cream:i%2?0xa96042:0xd8896d,a,b+.073+h*.077,z+.139,.302,.085);
   for(let h=0;h<5;h++)dot(h%2?0xb34143:0xfaf0cd,a+sin(h*1.256)*.164,b+.403,z+.139+cos(h*1.256)*.164,.07);
  }
  for(let j=0;j<13;j++)tile(j%2===0?palette.cloth:cream,px+(j-6)*.239,2.521,z+.701,.236,.166,.074);
  const f=7-room.depth;
  tile(wood,x,1.395,f+.237,7.811,2.791,.497);
  tile(umber,x,4.45,f+.091,7.21,3.051,.252);
  chalk(root,x,4.45,f+.251,6.96,2.848,id,room.name);
  for(const y of [1.31,2.056]){
   tile(oak,x,y,f+.564,7.759,.138,.643);
   for(let i=0;i<11;i++){
    const q=x+(i-5)*.668;
    if(i%4===0){
     disc(0x985737,q,y+.359,f+.56,.223,.51);
     disc(gold,q,y+.623,f+.56,.252,.089);
     tile(cream,q,y+.359,f+.773,.193,.142,.043);
    }else tea(q,y+.071,f+.543,1.154,pick());
   }
  }
 }
 const brass=0xc87e3d;
 function podium(){
  const {x,z,w,d}=plan.counter;
  tile(umber,x,.121,z,w,.223,d);
  tile(wood,x,.642,z,w*.779,1.118,d*.733);
  tile(palette.panel,x,.722,z+.486,w*.639,.861,.08);
  tile(gold,x,.737,z+.568,.355,.355,.073,0,0,PI/4);
  tile(umber,x,1.28,z,w,.187,d);book(x,1.379,z,.974,.786,.032,0x804938,true);
  rod(ink,x+.72,1.377,z,x+.72,1.983,z-.056,.036);
  rod(ink,x+.72,1.983,z-.056,x+.54,2.11,z-.24,.046);dot(ink,x+.54,2.11,z-.24,.073);
 }
 for(const box of plan.casework)shelf(box);
 for(const plant of plan.plants)potted(plant);
 for(const seat of plan.chairs)easyChair(seat.x,seat.z,seat.angle,palette.cloth,lecture);
 for(const p of plan.couches)couch(p);
 for(const t of plan.tables)if(library||home||lecture)woodDesk(t);else teaTable(t);
 if(lecture)podium();else if(plan.counter)bar();
 return {book,blooms};
}
