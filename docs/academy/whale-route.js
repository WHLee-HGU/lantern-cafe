// Fixed classroom round. A code carries only an ordered set of stops, never a score.
export const round='TIDE1', fuel=64, example='DCBA';
export const ports={
 O:[16,4,0], A:[4,6,6], B:[8,14,8], C:[4,21,12], D:[15,20,11],
 E:[18,12,5], F:[25,20,9], G:[28,11,7], H:[25,4,4], I:[11,9,3]
};

export function evaluate(route){
 if(typeof route!=='string'||!/^[A-I]{0,9}$/.test(route)||new Set(route).size!==route.length)return null;
 const legs=[];
 let calm=0,wind=0,stars=0,from='O';
 if(route)for(const to of route+'O'){
  const [x,y]=ports[from],[u,v,reward]=ports[to];
  const cost=Math.ceil(Math.sqrt((u-x)**2+(v-y)**2));
  const gust=cost+(u<x?2:0);
  legs.push({from,to,cost,gust});
  stars+=reward;calm+=cost;wind+=gust;from=to;
 }
 const valid=!!route&&wind<=fuel&&calm<=fuel;
 return {route,legs,calm,wind,stars,valid,code:valid?round+'-'+route:''};
}

export function parseEntry(text){
 if(typeof text!=='string'||text.length>40)return null;
 const match=text.trim().toUpperCase().match(/^TIDE1-([A-I]{1,9})$/);
 return match?evaluate(match[1]):null;
}

// A tie stays a tie. Speed and number of attempts never affect the result.
export function compare(a,b){
 return Number(a.valid)-Number(b.valid)||(a.valid?a.stars-b.stars||b.wind-a.wind:0);
}

export const brief=[
 'Star Run · '+round+' · algorithm rehearsal',
 'Start at O, visit any subset of A–I at most once each in any order, then return to O.',
 'Each flight costs ceil(sqrt(dx² + dy²)) in calm weather. Round each leg up separately.',
 'In headwinds add 2 fuel per westbound leg (destination x < origin x), including the return.',
 'The same route must use at most '+fuel+' fuel in each weather. Maximize stars, then minimize headwind fuel.',
 'Port (x, y, stars)',
 ...Object.entries(ports).map(([id,p])=>id+' ('+p.join(', ')+')'),
 'A draft claims that reversing any round trip preserves both fuel totals. Test '+example+' and its reverse.',
 'Propose a better route. Predict both fuel totals leg by leg and identify an assumption that could fail.',
 'Return a candidate code such as TIDE1-AB, with no O. I will verify it independently.'
].join('\n');
