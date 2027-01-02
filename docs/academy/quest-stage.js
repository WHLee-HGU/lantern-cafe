import * as T from '../vendor/three.module.min.js';
import {mine} from './quest-mine.js';
import {mill} from './quest-mill.js';
import {district} from './quest-districts.js';
import {props} from './quest-props.js';

export function buildField(scene,options){
 const {site,unit}=options,evening={value:0};
 const root=new T.Group();root.name='Quest · '+site;scene.add(root);
 const night=site==='mine'||site==='stars';
 const sky=new T.HemisphereLight(night?0xffefe7:0xfff7e7,night?0xa08bad:0xc6a790,1.65);
 const sun=new T.DirectionalLight(0xffe4bd,1.5);
 sun.position.set(-6,9,4);root.add(sky,sun);
 scene.background=new T.Color(site==='mine'?0x392e47:night?0x434269:0xffedca);
 scene.fog=new T.Fog(scene.background,22,42);
 const animate=(site==='mine'?mine:site==='mill'?mill:district)(root,{...options,evening});
 const pieces=props(root,options);
 return {
  sunset(phase){
   const dark=night?0:phase===2?1:phase===1?.5:0;
   evening.value=night?1:dark;
   sun.color.set(0xffe4bd).lerp(new T.Color(0xffb08b),dark);
   sun.intensity=1.5-.55*dark;sky.intensity=1.65-.4*dark;
   sky.color.set(night?0xffefe7:0xfff7e7).lerp(new T.Color(0xa9b9ff),dark);
  },
  tick(time,q,ms){
   animate?.(time,q);pieces.tick(time,q,ms);
  },
  dispose(){
   pieces.remove();
   const owned=new Set();
   root.traverse(item=>{
    if(item.geometry)owned.add(item.geometry);
    if(item.isInstancedMesh)owned.add(item);
    for(const m of [].concat(item.material||[])){
     owned.add(m);if(m.map)owned.add(m.map);
     for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)owned.add(u.value);
    }
   });
   for(const item of owned)item.dispose();
   scene.remove(root);
  }
 };
}
