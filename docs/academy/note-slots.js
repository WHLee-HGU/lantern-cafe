// Slots are stable IDs shared across screen sizes. Reserve explicit positions
// first so old notes without positions never cover a newer pinned note.
export const pageSize=30,pageCount=4,slotCount=pageSize*pageCount;
export const pageOf=slot=>Math.floor(slot/pageSize);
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
// In a race, keep the post on the selected page when possible. A full
// page rolls forward to the next available one, wrapping around once.
export function nextSlot(slots,wanted,start=validSlot(wanted)?pageOf(wanted):0){
 if(validSlot(wanted)&&!slots[wanted])return wanted;
 const n=slots.indexOf(null,start*pageSize);
 return n>=0?n:slots.indexOf(null);
}
export function freeSlot(notes,wanted){
 return nextSlot(arrangeNotes(notes),wanted);
}
