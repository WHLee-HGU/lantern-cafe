// The menu and XP thresholds are shared with the classroom server.
// A complete pass through 23 units (read, mission, make-up and field quest)
// can earn 3,335 XP before any seated study bonuses.
export const drinks=[
 ['tea','Meadow tea','들꽃차',0,5],['latte','Maple latte','단풍 라테',60,10],
 ['soda','Lake soda','호수 소다',150,15],['cocoa','Fireside cocoa','벽난로 코코아',300,25],['milky','Star milk','별빛 우유',450,40]
];
export const levels=[
 0,30,60,90,120,150,180,210,255,300,345,395,450,520,600,
 690,790,900,1020,1150,1290,1440,1600,1770,1950,2140,2340,2550,2770,3000
];
export const level=xp=>levels.filter(n=>n<=xp).length;
export const perks=[
 [1,'Wave and meadow tea','손 흔들기와 들꽃차'],
 [3,'Jump, board a moving train and order maple latte','점프, 운행 중인 열차 승하차와 단풍 라테'],
 [6,'Dance and lake soda','춤과 호수 소다'],
 [10,'Drive the Meadow Express and order fireside cocoa','들꽃 열차 운전과 벽난로 코코아'],
 [13,'Star milk','별빛 우유'],
 [15,'Animal companion','동물 친구'],
 [20,'Fly over campus and swim with the sky whale','캠퍼스 비행과 하늘고래 동행'],
 [25,'Amber study','호박빛 서재'],
 [30,'Scholar title','학자 칭호']
];
