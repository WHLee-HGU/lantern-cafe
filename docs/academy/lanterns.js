import * as T from '../vendor/three.module.min.js';

// The glade is reused between quests. Build a small pool once, with no
// textures, materials or geometries allocated in the animation loop.
export function lanterns(scene,{screen,label,reduced}){
 const stone=new T.CylinderGeometry(.93,1,.15,10);
 const ring=new T.TorusGeometry(.78,.035,6,32);
 const gem=new T.OctahedronGeometry(.33);
 const wood=new T.CylinderGeometry(.22,.33,.38,8);
 const beam=new T.BoxGeometry(1,1,1);
 const material=color=>new T.MeshLambertMaterial({color,flatShading:true});
 const base=material(0x716158),dark=material(0x365958),green=material(0x3c9376),copper=material(0xc7844f);
 const amber=new T.MeshBasicMaterial({color:0xffd583}),ivory=new T.MeshBasicMaterial({color:0xffffda});
 const inactive=material(0x9ed0c9),warning=material(0xda7655);
 const pool=Array.from({length:8},(_,index)=>{
  const root=new T.Group(),tag=label('rune');
  const plinth=new T.Mesh(stone,base),disk=new T.Mesh(stone,dark),border=new T.Mesh(ring,copper);
  const lamp=new T.Mesh(gem,amber),foot=new T.Mesh(wood,copper);
  plinth.position.y=.055;disk.scale.set(.93,.65,.93);disk.position.y=.15;
  border.rotation.x=-Math.PI/2;border.position.y=.21;
  lamp.position.y=1.01;foot.position.y=.36;
  root.add(plinth,disk,border,lamp,foot);scene.add(root);root.visible=false;tag.hidden=true;
  tag.setAttribute('role','button');tag.tabIndex=0;
  tag.onclick=()=>current?.choose(index);
  tag.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tag.onclick()}};
  return {root,tag,disk,lamp,border};
 });
 const ties=Array.from({length:24},()=>{const line=new T.Mesh(beam,base);scene.add(line);line.visible=false;return line});
 let current,board;
 function set(q){
  current=q;board=q?.board;
  pool.forEach(({root,tag,disk,lamp,border},id)=>{
   const p=board?.pads[id];root.visible=!!p;tag.hidden=!p;
   if(!p)return;
   root.position.set(p.x,0,p.z);disk.material=p.lit?green:dark;
   tag.textContent=p.label;tag.className='rune'+(p.lit?' lit':'');
   lamp.material=p.lit?amber:inactive;border.material=p.lit?ivory:copper;
  });
  const links=board?[...board.links,...board.path.slice(1).map((j,i)=>[board.path[i],j,true])]:[];
  ties.forEach((line,k)=>{
   const e=links[k];line.visible=!!e;if(!e)return;
   const a=board.pads[e[0]],b=board.pads[e[1]];
   const x=b.x-a.x,z=b.z-a.z;
   line.scale.set(Math.hypot(x,z),.065,e[2]?.17:.115);
   line.position.set((a.x+b.x)/2,e[2]?.09:.04,(a.z+b.z)/2);
   line.rotation.y=-Math.atan2(z,x);line.material=e[2]?amber:base;
  });
 }
 function tick(q,t){
  if(board!==q?.board)set(q);
  if(!board)return;
  for(const p of board.pads){
   const a=pool[p.id],target=q.target===p;
   const miss=q.error?.id===p.id&&t-q.error.at<600;
   const phase=t*.0027+p.id;
   a.lamp.material=miss?warning:target?ivory:p.lit?amber:inactive;
   a.lamp.position.y=(p.lit?1.3:.96)+(reduced?0:.125*Math.sin(phase));
   a.lamp.rotation.y=reduced?.4:phase;
   a.border.scale.setScalar(target&&!reduced?1+.13*Math.sin(phase*3):1);
   screen(a.tag,p.x,1.63,p.z);
  }
 }
 return {tick};
}

// Outdoor gateways awaken when their first class is released. Each has a
// click surface separate from the decorative orbit and the moving sparks.
export function gateways(scene,sites,units,{reduced,screen,label,open}){
 const hoop=new T.TorusGeometry(.96,.044,6,40);
 const star=new T.OctahedronGeometry(.12),disk=new T.CircleGeometry(.92,32);
 const gold=new T.MeshBasicMaterial({color:0xffdb91});
 const group=new T.Group();group.name='Lecture gateways';scene.add(group);
 const portals=sites.map((s,n)=>{
  const root=new T.Group(),orb=new T.Group();
  const ring=new T.Mesh(hoop,gold);
  const light=new T.Mesh(disk,new T.MeshBasicMaterial({
   color:[0x85d7ce,0xffc696,0xbaafec,0xffc3a8][n%4],transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide
  }));
  ring.scale.y=light.scale.y=1.23;
  const outer=new T.Mesh(hoop,gold);outer.scale.set(1.22,1.22,1.22);outer.rotation.x=Math.PI*.5;
  const axis=new T.Object3D(),stars=new T.InstancedMesh(star,gold,15);
  for(let j=0;j<15;j++){
   const angle=j*Math.PI*2/15;
   axis.position.set(1.09*Math.sin(angle),1.33*Math.cos(angle),0);
   axis.scale.set(.65,j%3===0?1.65:.72,.65);
   axis.rotation.z=-angle;axis.updateMatrix();stars.setMatrixAt(j,axis.matrix);
  }
  orb.add(ring,light,stars);root.add(orb,outer);
  root.position.set(s.x+2.45,.09,s.z+.17);group.add(root);root.visible=false;
  const tag=label('spot doorway');tag.textContent='✧ 3D quest';tag.dataset.ko='단원별 3D 미션 입장';
  tag.hidden=true;tag.onclick=()=>open(s.id);
  const indexes=units.flatMap((u,index)=>u.site===s.id?[index]:[]);
  return {s,root,orb,light,stars,tag,indexes};
 });
 function tick(player,state,t,yaw,show){
  for(const {s,root,orb,light,stars,tag,indexes} of portals){
   const d=player&&show?Math.hypot(player.x-root.position.x,player.z-root.position.z):Infinity;
   root.visible=d<=26&&indexes.some(i=>player.role!=='student'||state.open.includes(i));
   if(!root.visible){tag.hidden=true;continue}
   orb.position.y=1.35+(reduced?0:.08*Math.sin(t*.002+s.x));
   orb.rotation.y=yaw;
   if(!reduced){
    stars.rotation.z=.16*Math.sin(t*.001+s.z);
    light.material.opacity=.31+.1*Math.cos(t*.002);
   }
   if(!player.seat&&d<7)screen(tag,root.position.x,2.97,root.position.z);else tag.hidden=true;
  }
 }
 function tryEnter(player,ray){
  if(!player||player.seat)return false;
  for(const {root,s,light} of portals){
   if(!root.visible)continue;
   const d=Math.hypot(player.x-root.position.x,player.z-root.position.z);
   if(ray?d<11&&ray.intersectObject(light,false).length>0:d<1.75){open(s.id);return true}
  }
  return false;
 }
 return {tick,tryEnter};
}
