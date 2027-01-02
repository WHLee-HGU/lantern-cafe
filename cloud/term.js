// Spring teaching indicators. Each week is a separate bucket, so late alarms
// and old connections cannot insert June activity into the midterm report.
const DAY = 86400000, TERM = '2027-1', PREFIX = 'teaching:' + TERM + ':';
const START = Date.parse('2027-03-01T00:00:00+09:00');
const PURGE = Date.parse('2027-09-01T00:00:00+09:00');
const periods = {mid:8, final:16};
const checks = [2,7,15], dimensions = ['presence','norm','motivation','pressure','avoidance'];
const label = d => new Date(START + (d+0.5)*DAY).toISOString().slice(0,10);
const key = p => PREFIX+'learner:'+p.id;
const total = (items, f) => items.reduce((n,v) => n + Number(!!f(v)),0);
const count = (items, field) => total(items,x=>x[field]);
const pulseKey = (section,w) => PREFIX+'pulse:'+section+':'+w;
const snapshot = p => PREFIX+'closed:'+p;
const read = (kv,k) => JSON.parse(kv.get(k) ?? 'null');
const put = (kv,k,value) => kv.put(k,JSON.stringify(value));
export const periodOK = p => p === 'mid' || p === 'final';
export function termWeek(now = Date.now()){
  const w = Math.floor((now-START)/(7*DAY))+1;
  return w>=1 && w<=16 ? w : 0;
}
function learner(p){
  return p?.role==='student' && (p.section==='A'||p.section==='B');
}
function pulse(kv,section,w){
  return read(kv,pulseKey(section,w)) ?? {responses:0,presence:0,norm:0,motivation:0,pressure:0,avoidance:0};
}
// A record has a random internal account key, a section and weekly flags.
// Never store response text, exact locations, other students' IDs or raw events.
export function observe(kv,p,event,info={},now=Date.now()){
  const w=termWeek(now);
  if(!w || !learner(p))return false;
  const k=key(p), row=read(kv,k) ?? {section:p.section,weeks:{}};
  const old=row.weeks[w], b=old ?? {units:{}};
  if(event==='visit' && old)return false;
  if(event==='pulse'){
    const values=info.values;
    if(!checks.includes(w)||info.week!==w||b.pulse||!Array.isArray(values)||
       values.length!==5||!values.every(x=>Number.isInteger(x)&&x>=1&&x<=5)) return false;
    const sum=pulse(kv,p.section,w);
    sum.responses++;
    dimensions.forEach((name,i)=>{if(values[i]>=4)sum[name]++});
    put(kv,pulseKey(p.section,w),sum);
    b.pulse=true;
  }else if(event==='seat'){
    if(b.seated)return false;
    b.seated=true;
    b.near=!!info.near;
  }else if(event==='ask'||event==='help'){
    if(b[event])return false;
    b[event]=true;
  }else if(event==='lab'||event==='journal'){
    const {unit,kind}=info;
    if(!Number.isInteger(unit)||unit<0||unit>22)return false;
    const u=b.units[unit]??={};
    if(event==='lab'){
      // A seven-bit mask per unit, intersected across units when counting days.
      const bit=1<<Math.floor((now-START)/DAY)%7;
      if((u.days&bit) && (!info.afterSeat||!b.seated||b.afterSeat))return false;
      u.days=(u.days||0)|bit;
      if(info.afterSeat && b.seated)b.afterSeat=true;
    }else if(kind==='attempt'||kind==='mission'){
      if(u.first!==undefined && (kind==='attempt'||u.mission))return false;
      if(u.first===undefined)u.first=kind==='mission';
      if(kind==='mission')u.mission=true;
    }else if(['lab','quest','report','reflection','makeup'].includes(kind)){
      if(u[kind])return false;
      u[kind]=true;
    }else return false;
  }else if(event!=='visit')return false;
  row.weeks[w]=b;
  put(kv,k,row);
  return true;
}
export function termInfo(kv,p,now=Date.now()){
  const w=termWeek(now);
  let pulseWeek=null;
  if(w && checks.includes(w)&&learner(p)&&!read(kv,key(p))?.weeks[w]?.pulse)pulseWeek=w;
  return {termTracking:!!w && learner(p),pulseWeek,termPeriod:now>=START+56*DAY?'final':'mid'};
}
function group(kv,pool,section,nweeks,finishedWeeks){
  const people=pool.filter(r=>section==='All'||r.section===section);
  if(people.length<5)return {section,suppressed:true};
  const units=new Map(), weeks=Array.from({length:nweeks},(_,i)=>({
    week:i+1,students:0,active:0,reviewers:0,seated:0,askers:0,helpers:0
  }));
  const context={near:0,nearReview:0,solo:0,soloReview:0};
  let active=0,reviewers=0,repeatReviewers=0,nNear=0,nSolo=0;
  for(const {weeks:seen} of people){
    const merged={};
    let days=0, near=false,solo=false;
    for(const r of weeks){
      const b=seen[r.week];
      if(!b)continue;
      r.students++;
      if(b.ask)r.askers++;
      if(b.help)r.helpers++;
      if(b.seated){
        r.seated++;
        const side=b.near?'near':'solo';
        context[side]++;
        if(b.near)near=true;else solo=true;
        if(b.afterSeat)context[side+'Review']++;
      }
      if(Object.keys(b.units).length)r.active++;
      let mask=0;
      for(const [i,u] of Object.entries(b.units)){
        const m=merged[i]??={};
        mask|=u.days||0;
        if(u.days)m.reviewers=true;
        if(u.first!==undefined && !m.attempted){m.attempted=true;m.firstPass=u.first}
        for(const k of ['lab','mission','quest','report','reflection','makeup'])if(u[k])m[k]=true;
      }
      if(mask)r.reviewers++;
      for(;mask;mask&=mask-1)days++;
    }
    if(near)nNear++;if(solo)nSolo++;
    if(days)reviewers++;if(days>1)repeatReviewers++;
    if(Object.keys(merged).length)active++;
    for(const [i,u] of Object.entries(merged)){
      if(!units.has(+i))units.set(+i,[]);
      units.get(+i).push(u);
    }
  }
  const stats=[...units].sort(([a],[b])=>a-b).map(([unit,list])=>{
    const data={unit};
    for(const k of ['lab','attempted','firstPass','mission','quest','report','reflection','reviewers','makeup'])
      data[k]=count(list,k);
    if(data.attempted<5)data.firstPass=null;
    return data;
  });
  // Never expose a small section's pulse by subtracting it from a combined total.
  const surveys=[];
  for(const week of checks.filter(w=>w<=finishedWeeks)){
    const a=pulse(kv,'A',week),b=pulse(kv,'B',week);
    if(section==='All'){
      if((a.responses>0&&a.responses<5)||(b.responses>0&&b.responses<5)||a.responses+b.responses<5)continue;
      const sum={week};
      for(const k of ['responses',...dimensions])sum[k]=a[k]+b[k];
      surveys.push(sum);
    }else{
      const result=section==='A'?a:b;
      if(result.responses>=5)surveys.push({week,...result});
    }
  }
  return {section,students:people.length,active,reviewers,repeatReviewers,weeks,units:stats,pulse:surveys,
    context:nNear>=5&&nSolo>=5?context:null};
}
export function termReport(kv,period,now=Date.now()){
  if(!periodOK(period))return null;
  const days=periods[period]*7, end=START+days*DAY, closed=now>=end;
  if(closed){
    const frozen=read(kv,snapshot(period));
    if(frozen)return frozen;
  }
  const status=closed?'closed':now<START?'scheduled':'live';
  const nweeks=closed?periods[period]:termWeek(now);
  const result={term:TERM,period,start:label(0),through:label(days-1),status,
    asOf:status==='scheduled'?null:label(Math.min(days-1,Math.floor((now-START)/DAY))),groups:[]};
  if(!nweeks)return result;
  const pool=[];
  for(const [,raw] of kv.list({prefix:PREFIX+'learner:'})){
    const row=JSON.parse(raw);
    if(Object.keys(row.weeks).some(w=>+w<=nweeks))pool.push(row);
  }
  const split=['A','B'].map(s=>total(pool,r=>r.section===s));
  const hideBoth=split.some(n=>n>0&&n<5);
  result.groups=['All','A','B'].map(s=>s!=='All'&&hideBoth?{section:s,suppressed:true}:group(kv,pool,s,nweeks,closed?nweeks:nweeks-1));
  const [all,a,b]=result.groups;
  if(!all.suppressed&&split.every(Boolean)){
    if(!a.context||!b.context)all.context=null;
    for(const item of all.units){
      if(hideBoth||[a,b].some(g=>g.units.some(u=>u.unit===item.unit&&u.attempted>0&&u.firstPass===null)))
        item.firstPass=null;
    }
  }
  if(closed)put(kv,snapshot(period),result);
  return result;
}
// The same code runs for the daily trigger and on demand. The archived copy
// never contains student keys. Finish both snapshots before expiring the input.
export function closeReports(kv,now=Date.now()){
  for(const period of Object.keys(periods))
    if(now>=START+periods[period]*7*DAY&&!kv.get(snapshot(period)))termReport(kv,period,now);
  if(now>=PURGE&&!kv.get(PREFIX+'purged')){
    for(const prefix of ['learner:','pulse:'])
      for(const [key] of kv.list({prefix:PREFIX+prefix}))kv.delete(key);
    kv.put(PREFIX+'purged','1');
  }
}
