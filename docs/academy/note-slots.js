// Slots are stable IDs shared across screen sizes. Reserve explicit positions
// first so old notes without positions never cover a newer pinned note.
export const slotCount=30;
export const validSlot=value=>Number.isInteger(value)&&value>=0&&value<slotCount;
export const validColor=value=>Number.isInteger(value)&&value>=0&&value<6;
export function arrangeNotes(notes){
 const slots=Array(slotCount).fill(null),waiting=[];
 for(const note of notes.slice(-slotCount)){
  if(validSlot(note.slot)&&!slots[note.slot])slots[note.slot]=note;
  else waiting.push(note);
 }
 for(const note of waiting)slots[slots.indexOf(null)]=note;
 return slots;
}
export function freeSlot(notes,wanted){
 const slots=arrangeNotes(notes);
 return validSlot(wanted)&&!slots[wanted]?wanted:slots.indexOf(null);
}
