import {esc,label} from './lessons-paper.js';

// A stable drawing for both A–E labs. A↔C takes the high arc so its weight
// clears B. Reciprocal routes use different arcs, even for edited cases.
const points=[[34,148],[166,61],[350,61],[350,211],[166,241]];
export function routeMap(edges,{directed=true,weighted=false,hot=[],ends=[],active=[],kept=[]}={}){
 const paths=[],weights=[],legend=[];
 const twinArcs=directed&&edges.some(([a,b])=>a===0&&b===2)&&edges.some(([a,b])=>a===2&&b===0);
 const id=i=>'ABCDE'[i];
 for(const [e,[a,b,w]] of edges.entries()){
  const [x,y]=points[a],[u,v]=points[b],dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
  const pair=directed&&edges.some(([i,j])=>i===b&&j===a);
  const high=Math.min(a,b)===0&&Math.max(a,b)===2;
  const bend=pair&&!high?39:0;
  const cx=high?154:(x+u)/2-dy*bend/len;
  const cy=high?(pair&&a===2?-123:-54):(y+v)/2+dx*bend/len;
  const angle=Math.atan2(v-cy,u-cx);
  const toX=u-25*Math.cos(angle),toY=v-25*Math.sin(angle);
  const ink=active.includes(e)?'#ae5e2a':kept.includes(e)?'#28685d':'#718c83';
  const width=active.includes(e)?5:kept.includes(e)?4:2.6;
  const arrow=directed?'<path fill="'+ink+'" d="M0 0 L-12 -6 L-12 6 Z" transform="translate('+toX+' '+toY+') rotate('+(angle*180/Math.PI)+')"/>':'';
  paths.push('<g data-edge="'+id(a)+id(b)+'"><path d="M'+x+' '+y+' Q'+cx+' '+cy+' '+toX+' '+toY+'" stroke="'+ink+'" stroke-width="'+width+'" fill="none"/>'+arrow+'</g>');
  legend.push(id(a)+(directed?' → ':' – ')+id(b)+(weighted?' ('+w+')':''));
  if(!weighted)continue;
  // Move labels off of the crossing between D→A and B→E.
  const offsets={AC:.67,CA:.33,DA:.34,AD:.66,BE:.30,EB:.70};
  const t=offsets[id(a)+id(b)]??.5;
  const at=(p,q,r)=>(1-t)**2*p+2*t*(1-t)*q+t*t*r;
  const half=String(w).length*6+7;
  weights.push('<g transform="translate('+at(x,cx,toX)+' '+at(y,cy,toY)+')"><rect x="-'+half+'" y="-14" width="'+(half*2)+'" height="28" rx="8" fill="'+(active.includes(e)?'#f5c57c':'#fff9e8')+'"/><text y="1" fill="#633815">'+esc(w)+'</text></g>');
 }
 const nodes=points.map(([x,y],i)=>{
  const [fill,line,ink]=hot.includes(i)?['#f4c57b','#ae672d','#432614']:ends.includes(i)?['#275f56','#1f4840','#ffffef']:['#fffcf3','#718c83','#214141'];
  return '<g transform="translate('+x+' '+y+')"><circle r="22" stroke-width="2.5" stroke="'+line+'" fill="'+fill+'"/><text y="1" fill="'+ink+'">'+id(i)+'</text></g>';
 });
 return '<svg viewBox="0 '+(twinArcs?'-42 388 316':'-8 388 282')+'" role="img" aria-label="'+esc(legend.join(', '))+'">'+paths.join('')+weights.join('')+nodes.join('')+'</svg>';
}

export function alongside(graph,grid,[graphTitle,graphKo],[tableTitle,tableKo]){
 return '<div class="lab-pair"><div class="pair-graph">'+label(graphTitle,graphKo)+graph+'</div><div class="pair-grid">'+label(tableTitle,tableKo)+grid+'</div></div>';
}
