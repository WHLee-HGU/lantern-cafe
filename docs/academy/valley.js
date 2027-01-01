// Shared rest positions are outside all release gates and study terraces.
// Bench backs face north. Neighbours can sit together without earning study credit.
export const benches=[
 [-2.98,-2.65,'Clover lane','클로버 길'],
 [4.25,1.85,'Sunrise lawn','해맞이 잔디밭'],
 [4.85,-21,'Bell walk','종탑 산책로'],
 [-13.4,-29,'West arcade','서쪽 아케이드'],
 [-28.8,-7.2,'Market lane','장터 길'],
 [-31.6,16.9,'Millstream','풍차 개울'],
 [-8.7,17.6,'Willow shade','버드나무 그늘'],
 [3.3,24,'Station meadow','역 앞 들판'],
 [33.6,18.8,'Amber path','호박빛 오솔길'],
 [38,-5.8,'Lakeside','호숫가'],
 [14,-6.8,'Garden bend','정원 굽이'],
 [13.5,-32,'Pine pass','솔숲 고개']
].map(([x,z,name,ko],i)=>({x,z,name,ko,i}));
export const restSeats=benches.flatMap(({x,z,i})=>[-1,1].map(side=>({
 id:'b'+(i*2+Number(side>0)),x:x+.64*side,z,dir:-side,bench:i,rest:true
})));
// Frame benches facing the reader while clearing the signpost and tree trunks.
export const restAngle=seat=>({b0:.53,b1:.18,b4:-.29,b5:.29})[seat]??0;
const restIds=new Set(restSeats.map(s=>s.id));
export const resting=seat=>restIds.has(seat);
export const noticeBoard={x:3.18,z:-4.46};
export const keepsakes=[
 ['mushroom',-4.7,-4.9,'The lantern cap','등불 버섯',
  'Walk from the centre toward Lantern Café. A tiny light grows by the first tree.','중앙에서 등불 카페로 향하세요. 첫 나무 근처에 작은 불빛이 자랍니다.',
  'One spore splits into two every midnight. Count backward from a forest of 32. Just five nights ago there was one.','한밤마다 포자 하나가 둘로 나뉩니다. 32개가 된 숲을 거슬러 올라가면 닷새 전에는 하나였어요.'],
 ['fox',-20,22.2,'The bookmark fox','책갈피 여우',
  'Behind the library tables, a reader faces the meadow to the south.','버들 도서관의 야외 테이블을 지나 남쪽 초원을 보세요.',
  'The fox opens a 128-page book in the middle. After seven yes-or-no questions she can always name your page.','여우가 128쪽 책을 가운데에서 펼쳤습니다. 예 또는 아니요로 답하는 질문 일곱 개면 어떤 쪽이든 찾을 수 있어요.'],
 ['bottle',34,-8.55,'A letter under glass','유리병 편지',
  'Look west of the first bridge over Lantern Lake.','등불 호수에 놓인 첫 다리의 서쪽을 살펴보세요.',
  'A letter crossed one bridge every morning. The first copy to arrive had crossed the fewest bridges. It was signed “BFS”.','아침마다 편지가 다리 하나씩을 건넜습니다. 가장 먼저 도착한 편지가 가장 적은 다리를 건넜지요. 보낸 이는 BFS였습니다.'],
 ['bell',-6,-31,'The echo bell','메아리 종',
  'Listen near the west end of the academy steps.','아카데미 계단 서쪽 끝에서 귀를 기울여 보세요.',
  'The bell calls out to a smaller bell, and that one to a smaller bell still. The smallest stays silent. Every echo finds its way home.','종이 더 작은 종을 부르고, 그 종은 더 작은 종을 부릅니다. 가장 작은 종은 말이 없어요. 그제야 메아리가 돌아옵니다.'],
 ['clock',18.85,-10.6,'A clock with two hands','두 바늘 시계',
  'Follow the road that leaves Time Garden for the lake.','시간의 정원에서 호수로 향하는 길을 따라가세요.',
  'One hand advances a mark, the other two. If the track is a loop they will meet again. The gardener calls them Tortoise and Hare.','한 바늘은 한 칸, 다른 바늘은 두 칸씩 갑니다. 길이 고리라면 다시 만나겠지요. 정원사는 두 바늘을 거북이와 토끼라고 부릅니다.'],
 ['parcel',-4.1,37.6,'The last parcel','마지막 소포',
  'At Meadow Station, walk past the western lamp toward the tracks.','들꽃 역 서쪽 가로등에서 철로를 향해 걸어가세요.',
  'Six parcels arrived in order. The last was placed on top and left first. A stack, disguised as a delivery service.','소포 여섯 개가 차례로 도착했어요. 맨 위에 올린 마지막 소포가 가장 먼저 떠났습니다. 이 배달부는 stack을 쓰네요.'],
 ['moon',-37.9,17.15,'Moonflower','달맞이꽃',
  'The mill casts a long shadow toward the library. A silver bud waits there.','풍차에서 도서관으로 뻗은 길에 은빛 꽃봉오리가 기다립니다.',
  'The petals open in groups of 1, 1, 2, 3, 5 and 8. The next bloom will have 13. The miller keeps only the last two counts.','꽃잎이 1, 1, 2, 3, 5, 8장씩 피어납니다. 다음은 13장이겠지요. 방앗간 주인은 마지막 두 수만 기억합니다.']
].map(([id,x,z,name,ko,clue,clueKo,story,storyKo])=>({id,x,z,name,ko,clue,clueKo,story,storyKo}));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function nearby(p){
 if(!p||p.seat)return {};
 const bench=benches.find(b=>distance(p,b)<2.45);
 const egg=keepsakes.find(k=>distance(p,k)<2.2);
 return {bench,egg,board:distance(p,noticeBoard)<3.35};
}
