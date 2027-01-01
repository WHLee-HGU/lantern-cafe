import {esc,tip,lane,table,formula} from './lessons-paper.js';
export {esc,tip,lane,table,formula,network,label,bars,code} from './lessons-paper.js';

// All traces are deterministic and bounded. Entering the same input on a
// projector and on a student device produces exactly the same states.
export const indices=n=>Array.from({length:n},(_,i)=>i);
export const marks=(list,fn)=>Array.from(list,(x,i)=>fn(i,x)||' ').join('');
export const sum=list=>list.reduce((x,y)=>x+y,0);
export const output=v=>v===Infinity?'∞':v===-Infinity?'−∞':String(v);
export const swap=(a,i,j)=>{ [a[i],a[j]]=[a[j],a[i]] };
export const grid=(rows,cols,values,paint=()=>null)=>table(
 ['',...cols],values.map((row,i)=>[rows[i],...row.map(v=>v==null?'·':output(v))]),
 values.map((row,i)=>marks(row,(j,v)=>paint(i,j,v)))
);
export const costs=(name,val,ko=name)=>'<div class="lab-meter">'+tip(name,ko)+'<b>'+esc(val)+'</b></div>';
export const line=(en,ko)=>tip(en,ko,'div','lab-line');
export function fail(en,ko){
 const error=new RangeError(en);
 error.ko=ko;throw error;
}
export function integers(text,count=[2,9],lo=0,hi=99){
 const raw=text.trim().split(/[\s,]+/u);
 if(raw.length<count[0]||raw.length>count[1]||raw.some(v=>!/^[-+]?\d{1,5}$/.test(v)||+v<lo||+v>hi)){
  const amount=count[0]===count[1]?String(count[0]):count.join('–');
  fail('Enter '+amount+' integers from '+lo+' to '+hi+', separated by spaces.',
    lo+'~'+hi+' 사이 정수 '+amount+'개를 공백으로 구분하세요.');
 }
 return raw.map(Number);
}
export const integer=(text,lo,hi)=>integers(text,[1,1],lo,hi)[0];
export const letters=(text,max=8)=>{
 const v=text.trim().toUpperCase();
 if(!/^[A-Z]+$/.test(v)||v.length>max)fail('Use 1–'+max+' letters from A to Z.','영문자 1~'+max+'개를 사용하세요.');
 return v;
};
export const field=(name,ko,options=null)=>({name,ko,options});
export function lab(title,ko,fields,samples,question,qko,method){
 return {title,ko,fields,samples,question,qko,method};
}
export function simulate(def,input=def.samples[0]){
 if(!Array.isArray(input)||input.length!==def.fields.length||input.some(x=>typeof x!=='string'||x.length>96))fail('Check the input format.','입력 형식을 확인하세요.');
 const values=input.map((x,i)=>{
  const opt=def.fields[i].options;
  if(!opt)return x.trim();
  if(!opt.some(([value])=>value===x))fail('Select a method.','방법을 선택하세요.');
  return x;
 });
 const frames=[];
 function step(line,en,ko,art,meters=''){
  if(frames.length>600)fail('Shorten this example to see the whole trace.','전체 과정을 보려면 더 작은 예를 선택하세요.');
  frames.push({line,en,ko,art,meters});
 }
 function finish(program,cost,en,ko,result){
  return {frames,program:program.split('\n'),cost,en,ko,result,input:values};
 }
 return def.method(values,step,finish);
}
export const keys=field('Keys','Key 목록');
export const source=field('Start','출발점');
export const aToZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const numLane=(arr,roles='',name='Array',ko='배열')=>lane(name,ko,arr,roles);
export const compare=(selected,i,j)=>selected===i?'k':selected===j?'d':'';
export function columns(data,roles='',ids=data.map((_,i)=>i)){
 const peak=Math.max(1,...data.map(v=>Math.abs(v)));
 return '<div class="lab-columns" role="img" aria-label="'+esc(data.join(', '))+'">'+data.map((v,i)=>
  '<div><span data-token="'+esc(ids[i])+'" class="'+(roles[i]==='k'?'alc-key':roles[i]==='d'?'alc-done':roles[i]==='r'?'alc-red':'')+'" style="height:'+(20+78*Math.abs(v)/peak)+'%">'+esc(v)+'</span><small>'+i+'</small></div>'
 ).join('')+'</div>';
}
export function rowTokens(en,ko,values,highlight=-1){
 return lane(en,ko,values.length?values:['∅'],marks(values,i=>highlight===i?'k':'d'));
}
