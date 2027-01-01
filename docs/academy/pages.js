// Map the original PDF page numbers to each unit's teaching material.
// Excludes cover contacts, old grading/quiz announcements and closing slides.
const last=[22,28,26,33,34,25,22,24,24,34,26,20,37,23,31,50,49,21,30,27,31,46,27];
export const referencePages=last.map((end,unit)=>Array.from({length:end-1},(_,i)=>i+2)
 .filter(i=>unit>0||i>=5&&i!==17));
