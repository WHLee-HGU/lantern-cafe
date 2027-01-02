// The cable budget counts each undirected link once. The sample tree has
// shortest paths from A but spends more than the minimum spanning tree.
export const ports='ABCDEF';
export const costs={AB:4,AD:3,BC:5,BD:2,BE:6,CE:1,CF:4,DE:4,EF:6};
export const links=Object.keys(costs);
export const suggested=['AB','AD','CE','CF','DE'];
export const damaged='DE';
export const testLink='BC';
export function inspect(edges){
 const used=links.filter(id=>edges.has(id));
 const group=new Set(['A']);
 let changed;
 do{
  changed=false;
  for(const [a,b] of used)if(group.has(a)!==group.has(b)){
   group.add(a);group.add(b);changed=true;
  }
 }while(changed);
 return {lit:[...ports].filter(v=>group.has(v)).join(''),cost:used.reduce((s,id)=>s+costs[id],0),count:used.length};
}
// When a tree link is removed, record both components and every usable
// crossing. The cut property certifies a minimum tree, including ties.
export function cut(tree,id,failed=null){
 const rest=new Set(tree);rest.delete(id);
 const side=inspect(rest).lit,other=[...ports].filter(v=>!side.includes(v)).join('');
 const crossing=links.filter(([a,b])=>a+b!==failed&&side.includes(a)!==side.includes(b)).sort((a,b)=>costs[a]-costs[b]);
 return {id,side,other,crossing,minimum:costs[id]===costs[crossing[0]]};
}
export function checkTree(tree,failed=null){
 if([...tree].some(id=>!links.includes(id)||id===failed))return {reason:'invalid'};
 const {lit,count,cost}=inspect(tree);
 if(lit!==ports)return {reason:'dark',lit};
 if(count!==ports.length-1)return {reason:'cycle'};
 const proof=links.filter(id=>tree.has(id)).map(id=>cut(tree,id,failed));
 const over=proof.find(row=>!row.minimum);
 return over?{reason:'expensive',over}:{ok:true,cost,proof};
}
export function checkCut(tree,candidates){
 const {crossing}=cut(tree,testLink,damaged);
 if([...candidates].some(id=>!crossing.includes(id)))return 'within';
 return crossing.length===candidates.size?'ok':'missing';
}
export function evidence(original,repair,reflection){
 const proof=checkTree(repair,damaged);
 if(!proof.ok||!checkTree(original).ok)throw new Error('Complete both networks first.');
 const names=ids=>ids.map(id=>id+' ('+costs[id]+')').join(', ');
 const summary=tree=>names(links.filter(id=>tree.has(id)))+' = '+inspect(tree).cost;
 const lines=[
  '# Whale mail · Team evidence','',
  '## Skeptic · Counterexample',
  'Sample AI claim — a shortest-path tree from A also minimizes total cable.',
  'Undirected graph, one payment per link. '+names(links)+'.','',
  '- Shortest paths from A — '+summary(new Set(suggested)),
  '- Cheaper spanning tree — '+summary(original),
  '- The first objective minimizes distances from A. The second minimizes the sum of purchased links.','',
  '## Builder · Storm repair',
  'DE failed. Our repaired network — '+summary(repair)+'.','',
  '## Verifier · Cut certificate',
  'For each purchased link we removed it, then listed the two sides and all available links across them. Each removed link has minimum cost on its own cut.','',
  '| Removed | Two sides | Live links in cost order |',
  '|---|---|---|',
  ...proof.proof.map(r=>'| '+r.id+' | '+r.side+' / '+r.other+' | '+names(r.crossing)+' |'),
  '','## Team reflection',
  'How would you revise the AI claim? What test should it run first?','',
  reflection.trim()||'Add your explanation here.'
 ];
 return lines.join('\n')+'\n';
}
