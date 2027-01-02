import {trainSpeed,lapLength,trainSeat,coachCount,nearTrain} from './train-route.js';

export const inMotion=t=>!!t?.running&&!t.blocked.length;
export const riding=(state,id)=>!!state.train?.riders.includes(id);
export const cars=t=>t?coachCount(t.riders.length-(t.driver?1:0)):2;
// The server announces stops and corrections. Animate locally between packets.
export function trainDistance(state,now=performance.now()){
 const t=state.train;
 if(!inMotion(t))return t?.distance??0;
 const elapsed=Math.max(0,now-state.trainTime)*.001;
 return Math.min(lapLength,t.distance+trainSpeed*elapsed);
}
export function aboard(t,d,id){
 return t&&trainSeat(d,t.riders,t.driver,id);
}
export function jumpAction(state,p){
 if(!p||state.quest||p.seat||p.hovering||!inMotion(state.train))return;
 if(riding(state,p.id))return 'leave';
 if(nearTrain(p,trainDistance(state),cars(state.train)))return 'board';
}
