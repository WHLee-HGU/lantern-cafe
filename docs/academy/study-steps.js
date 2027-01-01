// Lab includes Concepts and Questions. Make-up reinforces a passed mission
// and does not gate the main five-part learning path.
export const steps=[
 {key:'lecture',en:'Lab',ko:'실습',bit:1},
 {key:'mission',en:'Mission',ko:'미션',bit:2},
 {key:'quest',en:'3D quest',ko:'3D 퀘스트',bit:4},
 {key:'report',en:'Report',ko:'보고서',bit:16},
 {key:'reflect',en:'Reflection',ko:'자기평가',bit:32},
 {key:'makeup',en:'Make-up',ko:'추가 연습',bit:8}
];
export const mainSteps=steps.slice(0,5);
export function completion(r={}){
 const answered=r.answers?.length===3&&r.answers.every(s=>s.trim());
 return (r.read?1:0)|(r.mission?2:0)|(r.quest?4:0)|(r.makeup?8:0)|
   (answered?16:0)|(r.rating||r.note?.trim()?32:0);
}
export function pathProgress(record){
 const flags=completion(record);
 const done=mainSteps.filter(s=>flags&s.bit).length;
 return {flags,done,next:mainSteps.find(s=>!(flags&s.bit))};
}
