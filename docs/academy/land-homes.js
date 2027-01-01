import {desks,poles,seats,buildings} from './land-map.js';

const PI=Math.PI,tau=2*PI;
const stone=0xeedabc,cream=0xffefce,umber=0x73483c,oak=0x965837,maroon=0x873e32,
 ink=0x413440,gold=0xe6ae55,copper=0xbd7241,patina=0x337470,slate=0x374961,
 mint=0x669580,rose=0xb45a43,pages=0xffe6be;
const pane=0xffda84;
const flowers=[0xfdb795,0xf5d77a,0xf3bcbe,0xfff3d7,0xe78a76];

export function architecture(kit,rand,mobile){
 const {part,tile,disc,dot,rod,loop,puff,sign,halo}=kit;
 function sill(x,y,z,w){
  tile(umber,x,y,z,w,.22,.31);tile(oak,x,y+.08,z,w+.1,.07,.35);
  for(let j=0;j<6;j++){
   const a=x+w*(j/6-.42),b=y+.14+rand()*.11;
   puff(j%2?0x83ad60:0x59965e,a,b,z,.19,.135,.145);
   dot(flowers[j%5],a,b+.09,z+.11,.091);
  }
 }
 function window(x,y,z,w,h,shutters,plant=false){
  const glass=rand()<.52?0x56777a:0xeebd7c;
  tile(umber,x,y,z,w+.19,h+.22,.12);
  tile(cream,x,y,z+.079,w+.083,h+.116,.067);
  if(glass===0xeebd7c){
   tile(0xffdf9b,x,y,z+.131,w,h,.043,0,0,0,'light');
   halo(x,y,z+.32,2.6*Math.max(w,h));
  }else tile(glass,x,y,z+.131,w,h,.043);
  tile(cream,x,y,z+.165,.063,h+.1,.08);tile(cream,x,y+.13,z+.167,w+.07,.069,.082);
  for(const d of [-1,1])if(shutters){
   const q=x+d*(w*.685+.12);
   tile(shutters,q,y,z+.06,w*.34,h+.19,.15);
   for(const k of [-1,1])tile(0x34534c,q,y+k*h*.36,z+.151,w*.32,.068,.055);
  }
  tile(umber,x,y-h*.5-.12,z+.112,w+.36,.16,.33);
  if(plant)sill(x,y-h*.5-.013,z+.24,w+.27);
 }
 function arch(x,y,z,w,h,c,door=false){
  const r=w*.5,t=h-r;
  tile(umber,x,y+t*.5,z,w+.34,t,.18);
  part('band',umber,x,y+t,z,r+.17,.19,r+.17,0,PI/2);
  part('band',c,x,y+t,z+.115,r,.12,r,0,PI/2);
  tile(c,x,y+t*.5,z+.115,w,t,.125);
  const inset=door?gold:umber;
  tile(inset,x,y+t,z+.201,w+.15,.093,.1);
  tile(inset,x,y+h*.5,z+.201,.067,h,.099);
  if(door){
   for(const s of [-1,1]){
    dot(gold,x+s*.16,y+t*.48,z+.268,.084);
    tile(umber,x+s*w*.26,y+t*.26,z+.198,w*.38,t*.26,.088);
    tile(cream,x+s*(r+.29),y+t*.5,z,.28,t,.41);
    tile(cream,x+s*(r+.29),y+t,z,.43,.24,.5);
   }
   for(let j=0;j<11;j++){
    const angle=(j+.5)*PI/11;
    tile(j===5?gold:cream,x+(r+.29)*Math.cos(angle),y+t+(r+.29)*Math.sin(angle),z+.08,
      (r+.29)*.27,j===5?.49:.277,.39,0,0,angle-PI*.5);
   }
  }else{
   tile(inset,x,y+t*.49,z+.201,w,.06,.08);
   tile(cream,x,y-.06,z,w+.43,.17,.35);
  }
 }
 function chimney(x,z,h){
  tile(0xab6c54,x,h-1.32,z,.81,2.64,.84);
  tile(0x865039,x,h-.23,z,.97,.29,.95);
  tile(maroon,x,h,z,1.04,.21,1.05);
  for(const p of [-1,1])disc(0x995939,x+.232*p,h+.217,z,.137,.35);
 }
 function ridge(x,y,z,w,d,rise,c,trim){
  // Dormers, eaves and ridge lines are separate from the infill. Cream on
  // the verge and dark trim underneath form a drawn edge from a distance.
  part('gable',stone,x,y-.04,z,d,rise,w,PI/2);
  const slope=Math.atan2(rise,d/2),len=Math.hypot(d/2,rise);
  for(const s of [-1,1]){
   tile(c,x,y+rise*.5,z+s*d*.25,w+.91,.27,len+.61,0,s*slope);
   for(let k=1;k<5;k++)tile(trim,x,y+.118+k*rise/5,z+s*(d*.5-k*d/10+.074),w+.94,.045,.118,0,s*slope);
   tile(umber,x,y-.15,z+s*(d*.5+.17),w+1,.26,.34);
   for(const end of [-1,1])tile(cream,x+end*(w/2+.405),y+rise*.5,z+s*d*.25,.19,.36,len+.66,0,s*slope);
  }
  tile(trim,x,y+rise+.1,z,w+1,.23,.34);
 }
 function dormer(x,y,z,w,h,d,tint){
  part('gable',cream,x,y,z,w,h,d);
  const slope=Math.atan2(h,w/2),len=Math.hypot(w/2,h);
  for(const s of [-1,1]){
   tile(tint,x+s*w*.25,y+h*.5,z,w*.055,len+.35,d+.31,0,0,s*slope);
   tile(umber,x+s*w*.25,y+h*.5,z+d*.5+.17,w*.07,len+.44,.18,0,0,s*slope);
  }
  tile(umber,x,y+.01,z+d*.5+.08,w+.25,.15,.26);
  tile(umber,x,y+h*.45,z+d*.5+.049,.15,h*.98,.15);
  loop(umber,x,y+h*.37,z+d*.5+.24,.3*h);
  part('band',patina,x,y+h*.37,z+d*.5+.183,.291*h,.14,.291*h,0,PI/2);
  tile(cream,x,y+h*.37,z+d*.5+.28,.041,.56*h,.062);
  tile(cream,x,y+h*.37,z+d*.5+.28,.56*h,.04,.062);
 }
 function bunting(x,y,z,w,n,sag,palette){
  let prev=[x-w*.5,y,z];
  for(let i=1;i<=n;i++){
   const t=i/n,q=x+w*(t-.5),h=y-4*t*(1-t)*sag;
   rod(umber,...prev,q,h,z,.022);
   const c=palette[i%palette.length];
   part('gable',c,(prev[0]+q)/2,(prev[1]+h)/2,z,w/n*.72,w/n*.8,.037,0,0,PI);
   prev=[q,h,z];
  }
 }
 function clockFace(x,y,z,r){
  for(const [ratio,c,offset] of [[1.15,umber,0],[1.08,gold,.09],[.984,patina,.15],[.91,cream,.2]])
   part('band',c,x,y,z+offset,r*ratio,.1,r*ratio,0,PI*.5);
  loop(copper,x,y,z+.24,r*.93);
  for(let j=0;j<12;j++){
   const a=j*PI/6;
   tile(umber,x+.762*r*Math.sin(a),y+.762*r*Math.cos(a),z+.315,.067*r,(j%3?.128:.214)*r,.045,0,0,-a);
  }
  rod(ink,x,y,z+.33,x-r*.24,y+r*.432,z+.33,.054);
  rod(ink,x,y,z+.35,x+r*.643,y+.238*r,z+.35,.035);dot(copper,x,y,z+.366,r*.092);
 }
 function spire(x,y,z,r,h,c){
  part('spire',c,x,y+h*.5,z,r,h,r);
  disc(ink,x,y,z,r+.032,.23);
  for(let i=1;i<6;i++){
   const s=i/6;
   disc(i===1||i===5?gold:slate,x,y+h*s,z,r*(1-s)+.06,.094);
  }
  disc(gold,x,y+h+.18,z,.053,1.51);dot(gold,x,y+h+.11,z,.195);
  part('gable',rose,x+.643,y+h+.704,z,.72,1.18,.047,0,0,-PI/2);
 }
 function turret(x,z,r,h,c){
  disc(stone,x,h*.5,z,r,h);disc(0xb89e86,x,.4,z,r+.13,.8);
  for(const height of [1.06,h*.42,h*.85,h-.51])disc(0xb78e72,x,height,z,r+.155,.207);
  for(const height of [1.3,h*.44,h*.872,h-.28])disc(cream,x,height,z,r+.12,.16);
  for(let j=0;j<8;j++){
   const a=j*PI*.25;
   tile(cream,x+r*Math.sin(a),h-.65,z+r*Math.cos(a),.34,.72,.43,a);
   for(const off of [.31,.68]){
    const u=x+(r-.037)*Math.sin(a),v=z+(r-.037)*Math.cos(a);
    tile(umber,u,h*off,v,r*.37,h*.206,.23,a);
    tile((j%3?0x406477:pane),u+.12*Math.sin(a),h*off,v+.12*Math.cos(a),r*.254,h*.168,.067,a);
    tile(umber,u+.18*Math.sin(a),h*off,v+.18*Math.cos(a),r*.27,.08,.054,a);
   }
  }
  spire(x,h,z,r*1.23,r*2.6,c);
 }
 function school(){
  const z=-39.8,front=-35.67;
  tile(stone,0,3.85,z,22.8,7.7,8.1);
  ridge(0,7.68,z,22.85,8.05,3.72,slate,0x55798a);
  for(const h of [.36,3.94,7.44])tile(0xb79c83,0,h,z,23.42,.41,8.41);
  for(const h of [.62,4.17,7.63])tile(cream,0,h,z,23.55,.13,8.46);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++){
    const x=s*(4.16+i*2.42);
    arch(x,.87,front,1.31,2.41,0x496e70);
    arch(x,4.72,front,1.22,2.15,i===0?pane:0x64748a);
    tile(cream,x+s*1.17,3.73,front+.04,.24,7.39,.45);
    if(i!==1)dormer(x,7.76,front-1.55,2.26,1.92,3.34,patina);
   }
   turret(11.6*s,-36.6,2.29,s>0?10.73:9.45,s>0?0x39646a:0x486580);
   turret(8.87*s,-43.34,1.43,s>0?13.35:12.85,slate);
   chimney(s*5.78,z-.75,12.49);
   for(let i=0;i<7;i++)puff(0x50775c,3*s+s*i*1.09,.5,front+.57,.84,.52+rand()*.37,.68);
  }
  // A high central clock with a copper flèche and pennant.
  tile(0xe4c7a1,0,6.37,-38.5,6.18,12.74,6.2);
  for(const h of [.47,5.36,8.48,12.44]){
   tile(0xa47756,0,h,-38.5,6.7,.31,6.75);
   tile(cream,0,h+.18,-38.5,6.79,.145,6.83);
  }
  for(const s of [-1,1]){
   tile(cream,2.78*s,6.5,-35.28,.45,12.83,.54);
   tile(0xa94c45,2.225*s,6.55,-34.91,.695,2.85,.1);
   part('gable',0xa94c45,2.225*s,5.2,-34.91,.695,.46,.097,0,0,PI);
   tile(gold,2.225*s,7.12,-34.82,.37,.37,.08,0,0,PI/4);
   spire(s*2.86,12.71,-35.7,.64,1.55,slate);
  }
  arch(0,.025,-35.24,3.16,4.28,0x27605b,true);
  for(const s of [-1,0,1])arch(s*1.06,6.2,-35.24,.67,1.77,s===0?pane:0x425365);
  sign('academy',0,5.19,-35,4.57);
  clockFace(0,10.54,-35.29,1.424);
  part('lip',0x386267,0,13.59,-38.5,4.21,1.75,4.21,PI/12);
  disc(0x2f4454,0,12.78,-38.5,4.27,.238);
  spire(0,14.47,-38.5,3.54,5.21,0x3a5369);
  // Bell-tower approach. Festive flags are held up by brass finials.
  bunting(0,4.41,-24,6,13,.68,[gold,0x538e83,rose,cream]);
 }
 function cottage(id,idx,roof,trim,shutters){
  const [x,z,w,d]=buildings[idx],front=z+d/2;
  tile(stone,x,2.98,z,w,5.96,d);
  for(const [h,c] of [[.31,0xac8069],[.58,cream],[3.25,umber],[5.96,umber]]){
   tile(c,x,h,z,w+.16,h===.31?.62:.2,d+.22);
  }
  for(const j of [-1,1]){
   for(const r of [1.79,w*.5-.21])tile(umber,x+j*r,3.05,front+.06,.223,5.89,.27);
   for(const outer of [false,true]){
    const px=x+j*(outer?w*.5-1.67:w*.17+.17);
    window(px,4.62,front,1.12,1.51,outer?shutters:false,outer);
    if(id==='library'){
     // The library has open bookcases instead of shop windows. Each
     // coloured strip is a spine with a small paper label.
     tile(umber,px,1.77,front,1.61,2.25,.19);
     for(let r=0;r<3;r++){
      const y=.75+r*.686;
      tile(oak,px,y,front+.235,1.64,.095,.475);
      for(let b=0;b<8;b++){
       const tint=[patina,gold,maroon,slate,rose,mint],h=.34+rand()*.23;
       const u=px+(b-3.5)*.18;
       tile(tint[Math.floor(rand()*6)],u,y+.048+h/2,front+.266,.159,h,.285);
       tile(cream,u,y+.165,front+.411,.116,.055,.012);
      }
     }
    }else window(px,1.72,front,1.36,1.49,outer?shutters:false,true);
   }
   for(const r of [-.21,.21]){
    const dz=z+d*r,edge=x+j*w*.5;
    tile(umber,edge,2,dz,.23,2.48,1.68);
    tile(0x638784,edge+j*.124,2,dz,.079,2.22,1.47);
    tile(cream,edge+j*.134,2,dz,.093,2.25,.08);
    tile(cream,edge+j*.134,2,dz,.099,.093,1.5);
    tile(umber,edge+j*.058,4.73,dz,.23,1.67,1.19);
    tile(0x68737a,edge+j*.158,4.73,dz,.111,1.49,.97);
   }
   for(const k of [0,1,2])puff(0x4c8354,x+j*(w/2-1.75-k*.94),.4,front+.305,.65,.46,.39);
   chimney(x+j*(w*.36),z-.33,9.6+rand());
  }
  arch(x,0,front+.013,1.83,2.87,shutters,true);
  window(x,4.62,front,1.42,1.55,false);
  ridge(x,5.95,z,w,d,2.99,roof,trim);
  if(id==='library'){
   for(const side of [-1,1])dormer(x+side*2.94,5.97,front-1.56,3.12,2.23,3.47,roof);
  }else dormer(x,5.97,front-1.56,4.43,3.17,3.47,roof);
  if(id==='stars'){
   const y=7.14;
   part('band',0x343955,x,y,front+.511,.848,.092,.848,0,PI/2);
   part('band',0xffde88,x-.074,y,front+.601,.667,.08,.667,0,PI/2,0,'light');
   part('band',0x343955,x+.16,y+.16,front+.659,.609,.071,.609,0,PI/2);
   for(let k=0;k<5;k++){
    const a=k*1.4;
    tile(gold,x+.24+.31*Math.sin(a),y+.19+.31*Math.cos(a),front+.715,.134,.134,.04,0,0,PI*.25);
   }
   for(const s of [-1,1])spire(x+s*5.1,9.41,z-.32,1.08,2.21,slate);
  }
  tile(umber,x,3.57,front+.24,4.19,.95,.29);
  sign(id,x,3.57,front+.403,4.07);
  for(const j of [-1,1]){
   const q=x+j*w*.285;
   if(id==='library'){
    tile(patina,q,2.96,front+.47,w*.39,.124,1.26,0,.21);
    tile(gold,q,2.76,front+1.081,w*.39,.134,.128);
   }else for(let i=-4;i<=4;i++){
     const k=q+i*.485,c=i%2?cream:trim;
     tile(c,k,2.91,front+.51,.49,.102,1.22,0,.34);
     tile(c,k,2.61,front+1.085,.49,.19,.12);
   }
   for(let i=0;i<5;i++){
    const u=x+j*(w*.5-.18-rand()*.24);
    puff(0x56925e,u,5.86-i*.36,front+.28,.31+.15*rand(),.38,.28);
    dot(flowers[i],u,5.83-i*.36,front+.54,.093);
   }
  }
 }
 function lantern(x,z,h){
  const y=h-.58;
  disc(0x5b5050,x,.24,z,.224,.48);
  part('post',0x37494a,x,y*.5,z,.084,y,.084);
  for(const a of [.48,y-.48,y-.29,y+.39])disc(gold,x,a,z,a<2?.136:.213,.08);
  part('lip',0xffdf94,x,y+.04,z,.228,.58,.228,0,0,0,'light');halo(x,y,z,2.75);
  for(const k of [-1,1])for(const j of [-1,1])
   tile(ink,x+.135*k,y+.04,z+.135*j,.035,.65,.035);
  disc(ink,x,y+.35,z,.296,.11);
  part('spire',patina,x,y+.568,z,.346,.37,.346);dot(gold,x,y+.78,z,.087);
 }
 function seating(){
  for(const {x,z,site} of desks){
   const lib=site==='library';
   if(lib)tile(umber,x,.809,z,1.31,.16,1.195);
   else{
    disc(umber,x,.777,z,.697,.18);disc(0xd1985e,x,.895,z,.699,.087);
    disc(pages,x,.951,z,.63,.032);
   }
   disc(oak,x,.41,z,.117,.73);disc(umber,x,.066,z,.374,.126);
   if(lib){
    for(let j=0;j<4;j++){
     const q=[0x934b3d,0x395753,0x9a7654,0x6e4457][j];
     tile(q,x+.088*(j%2),.959+j*.108,z-.28,.44,.1,.354,j*.08);
    }
    tile(pages,x-.118,.916,z+.237,.817,.035,.478,-.12);
   }else{
    const q=site==='cafe'?0xa45536:0x557290;
    disc(q,x+.32,1.058,z+.169,.109,.16);
    disc(0x4d281c,x+.32,1.14,z+.169,.086,.023);
    if(!mobile)loop(q,x+.442,1.063,z+.169,.057);
    tile(patina,x-.21,1.015,z-.14,.425,.073,.52,.25);
    tile(pages,x-.21,1.053,z-.14,.388,.035,.464,.25);
   }
  }
  for(const {x,z,id,site} of seats){
   const s=Number(id.slice(1))%2?1:-1;
   const c=site==='cafe'?rose:site==='stars'?0x75557e:patina;
   tile(umber,x,.386,z,.726,.14,.714);
   tile(c,x,.476,z,.683,.093,.679);
   for(const k of [-1,1])for(const j of [-1,1]){
    const h=k===s?1.03:.365;
    tile(oak,x+k*.295,h/2,z+j*.29,.072,h,.072);
   }
   tile(umber,x+s*.299,1.009,z,.114,.15,.723);
   tile(c,x+s*.299,.84,z,.076,.197,.598);
  }
 }
 school();cottage('cafe',1,0xa74b38,0xd7764a,0x317567);
 cottage('stars',2,0x4e5179,0x837c9f,0x36546d);
 cottage('library',3,0x38645c,0x719679,0x784834);
 seating();
 poles.forEach(([x,z],i)=>lantern(x,z,i===4||i===5?4.65:3.2));
 return {window,arch,bunting,ridge,dormer,clockFace,spire};
}
