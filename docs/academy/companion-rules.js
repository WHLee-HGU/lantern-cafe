// A habitat is a small patch of the open world, not a lesson or a study seat.
// Its starting point is on a walkable approach to the south, facing the animal.
export const habitats=[
 [-1.45,-13.35,'By the first bend on the way to the academy.','아카데미 쪽으로 가는 첫 굽이 근처를 살펴보세요.'],
 [-24.9,19.1,'By the western end of the library terrace.','도서관 테라스 서쪽 끝에서 기다려요.'],
 [12.2,-13.1,'Beside the western garden lamp.','시간의 정원 서쪽 가로등 옆에 있어요.'],
 [-45.1,16,'On the far side of the mill, past the lamp.','풍차 옆 가로등을 지나 더 서쪽을 보세요.'],
 [-13.8,19.7,'Near the library’s eastern tables.','도서관 동쪽 테이블 근처예요.'],
 [-26.8,-40.1,'Between the west lamp and the observatory.','서쪽 가로등과 관측소 사이에 있어요.'],
 [12.4,20.9,'Beside the terrace at Starlight Café.','별빛 카페 테라스 가장자리예요.'],
 [-44.7,-14.2,'At the western end of the market stalls.','시장 가판대가 끝나는 서쪽을 찾아보세요.'],
 [-21,-37.5,'Beside the path from the observatory to the bell tower.','관측소에서 종탑으로 이어지는 길가예요.'],
 [41.6,19.3,'At the bend below the mine entrance.','광산 입구 아래쪽 굽이에 있어요.'],
 [30.32,-25,'On the island in the northwest corner of the lake.','호수 북서쪽 작은 섬 위에서 기다려요.'],
 [37.32,-25,'Two bridges north of the south shore.','남쪽 호숫가에서 다리를 두 개 건너 북쪽 섬으로 가 보세요.'],
 [20,-38,'Just west of the woodland gateway.','숲 입구 서쪽을 살펴보세요.'],
 [-37,-12,'By the road leading out of the market.','시장 밖으로 이어지는 도로 근처예요.'],
 [24,-35.9,'Along the eastern edge of the forest entrance.','숲 입구 동쪽 가장자리에 있어요.'],
 [-3.6,35.3,'Below the station clock, near the west lamp.','들꽃 역 시계 아래 서쪽 가로등 근처예요.'],
 [44.32,-25,'On the northern island with three paths.','세 다리가 만나는 북쪽 섬이에요.'],
 [4.6,37.7,'South of the eastern station lamp, just before the tracks.','역 동쪽 가로등 아래, 철로 직전이에요.'],
 [48.6,18.25,'Under the eastern eaves of the mine.','광산 동쪽 처마 아래를 찾아보세요.'],
 [-40.5,19.4,'Where the mill path turns toward the library.','풍차 길이 도서관 쪽으로 꺾이는 곳이에요.'],
 [-11,-3.2,'Between the terrace and the path to Lantern Café.','등불 카페 테라스와 진입로 사이예요.'],
 [19.45,-32.6,'At the turn on the way into the woods.','숲으로 향하는 굽이에 있어요.'],
 [5.3,-31.5,'Beneath the academy’s eastern windows.','아카데미 동쪽 창문 아래에 있어요.']
].map(([x,z,clue,ko,approach=4.5],unit)=>({x,z,clue,ko,unit,approach,startX:x+([10,11,16].includes(unit)?-1.32:1.52)}));
export const collectionBonus=200;
export const isCompanion=i=>Number.isInteger(i)&&i>=0&&i<habitats.length;
export function canFind(i,journal,open,staff=false){
 if(!isCompanion(i))return false;
 const r=journal?.[i];
 return staff||(open.includes(i)&&!!(i===0||r?.read||r?.mission||r?.quest));
}
export function addCompanion(member,player,i,open){
 if(!isCompanion(i))return 'invalid';
 const staff=player.role!=='student';
 if(!canFind(i,member.journal,open,staff))return 'locked';
 if(player.seat||Math.hypot(player.x-habitats[i].x,player.z-habitats[i].z)>3.15)return 'closer';
 member.collection??=[];
 if(member.collection.includes(i))return;
 member.collection.push(i);
 if(!staff&&member.collection.length===habitats.length&&!member.albumComplete){
  member.albumComplete=true;member.xp+=collectionBonus;
 }
}
export function walkWith(member,i){
 if(i!==null&&(!isCompanion(i)||!member.collection?.includes(i)))return 'locked';
 member.companion=i;
}
