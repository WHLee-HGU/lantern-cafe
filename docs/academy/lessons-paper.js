// Shared by the lecture slides and algorithm traces. Keep student inputs in
// text nodes or escape them before placing them in an HTML/SVG attribute.
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tip=(text,ko,tag='span',cls='')=>'<'+tag+' class="'+cls+'" data-ko="'+esc(ko)+'">'+esc(text)+'</'+tag+'>';
const label=(en,ko)=>tip(en,ko,'span','alc-caption');
const formula=text=>'<div class="alc-formula">'+esc(text)+'</div>';
const cls={d:'alc-done',k:'alc-key',m:'alc-mute',r:'alc-red'};
const lane=(en,ko,items,roles='')=>'<div class="alc-block">'+label(en,ko)+'<div class="alc-lane'+(items.length>=7?' alc-dense':'')+'">'+items.map((v,i)=>'<div class="alc-cell '+(cls[roles[i]]||'')+'">'+(Array.isArray(v)?tip(...v):esc(v))+'</div>').join('')+'</div></div>';
function table(headers,rows,roles=[]){
 const body=[headers,...rows].map((row,y)=>row.map((v,x)=>'<span class="'+(cls[roles[y-1]?.[x-1]]||(!x||!y?'alc-mute':''))+'">'+esc(v)+'</span>').join('')).join('');
 return '<div class="alc-table" style="grid-template-columns:repeat('+headers.length+',minmax(0,1fr))">'+body+'</div>';
}
const bars=(en,ko,values,total)=>'<div class="alc-block">'+label(en,ko)+values.map(([text,v,left=0])=>'<div class="alc-bar"><span style="width:'+v*75/total+'%;margin-left:'+left*75/total+'%"></span>'+esc(text)+'</div>').join('')+'</div>';
/** A tiny vector diagram in logical coordinates. Node labels, mark, radius, optional annotation.
 * Edges are [from, to, mark, optional weight]. Marks: d = visited, k = active, r = red.
 */
function network(nodes,edges,dir=false,height=214){
 const lines=edges.map(([i,j,mark,w])=>{
  const [x,y]=nodes[i],[a,b,,,radius=24]=nodes[j],dx=a-x,dy=b-y,h=Math.hypot(dx,dy);
  const u=dx/h,v=dy/h;
  const xe=a-(radius+3)*u,ye=b-(radius+3)*v;
  const color=({d:'#28685d',k:'#ae5e2a',r:'#ac4641',m:'#c7cbbf'})[mark]||'#a0afa1';
  const end=dir?'<path d="M0 0L-11 -6L-11 6Z" fill="'+color+'" transform="translate('+xe+' '+ye+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')"/>':'';
  const caption=w==null?'':'<g transform="translate('+((a+x)/2)+' '+((b+y)/2)+')"><circle r="13" fill="#fff8df"/><text y="1" fill="#653819">'+esc(w)+'</text></g>';
  return '<path d="M'+x+' '+y+' L'+xe+' '+ye+'" stroke="'+color+'" stroke-width="'+(mark==='m'?2:mark?4:2.6)+'" '+(mark==='m'?'stroke-dasharray="6 6"':'')+' fill="none"/>'+end+caption;
 }).join('');
 const points=nodes.map(([x,y,t,mark,r=24,sub])=>{
  const [fill,stroke,ink]=({d:['#275f56','#1f4840','#ffffef'],k:['#f4c57b','#ae672d','#432614'],r:['#9f4543','#903a3a','#fff'],m:['#dae3d4','#83a294','#213e38']})[mark]||['#fffcf3','#8a9d8a','#214141'];
  const ko=({Shirt:'셔츠',Socks:'양말',Shoes:'신발',Coat:'외투'})[t];
  return '<g '+(ko?'data-ko="'+ko+'" ':'')+'transform="translate('+x+' '+y+')"><g class="'+(mark==='k'?'alc-active-node':'')+'"><circle cy="3" r="'+r+'" fill="#d0cfb9"/><circle r="'+r+'" stroke-width="2" stroke="'+stroke+'" fill="'+fill+'"/><text y="1" fill="'+ink+'">'+esc(t)+'</text>'+(sub==null?'':'<text y="'+(r+17)+'" fill="#273f35">'+esc(sub)+'</text>')+'</g></g>';
 }).join('');
 const legend=nodes.map(([,,v])=>v).join(', ')+' · '+edges.map(([i,j,,w])=>nodes[i][2]+(dir?' → ':' – ')+nodes[j][2]+(w==null?'':' ('+w+')')).join(', ');
 return '<svg viewBox="0 0 480 '+height+'" role="img" aria-label="'+esc(legend)+'">'+lines+points+'</svg>';
}
function code(lines,focus=-1){
 return '<div class="alc-code">'+lines.map((line,i)=>'<div class="'+(focus===i?'alc-lit':'')+'"><i>'+String(i+1).padStart(2,'0')+'</i><code>'+esc(line)+'</code></div>').join('')+'</div>';
}

export {esc,tip,label,formula,cls,lane,table,bars,network,code};
