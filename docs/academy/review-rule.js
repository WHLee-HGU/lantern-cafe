import {seats} from './land-map.js';
import {indoorSeats} from './inn-map.js';

// The signed-in seat is authoritative, even when a study table and bench are adjacent.
export const reviewSites=['cafe','stars','library'];
const studySeats=new Set([...seats,...indoorSeats].filter(s=>reviewSites.includes(s.site)).map(s=>s.id));
export const atReviewSeat=player=>studySeats.has(player?.seat);
export const currentUnit=(open,current)=>open.includes(current)?current:open.at(-1)??null;

export function isReview(open,current,unit,mode,journal){
 if(!open.includes(unit)||unit===currentUnit(open,current))return false;
 const done=journal?.[unit]||{};
 // A first field assignment remains playable at its destination. A replay is review.
 if(mode==='quest')return !!done.quest;
 if(mode==='mission'||mode==='attempt')return !!done.mission;
 return mode==='lecture'||mode==='read'||mode==='makeup';
}
export function needsReviewSeat(player,open,current,unit,mode,journal){
 return player?.role==='student'&&!atReviewSeat(player)&&isReview(open,current,unit,mode,journal);
}
