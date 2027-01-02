import {arrangeNotes,freeSlot,slotCount,validSlot,validColor} from './note-slots.js?v=20';

// Preserve posting order for expiry, even when the author moves a square.
// Resolve legacy placements before any removal to avoid shifting other notes.
function placeLegacy(notes){
 arrangeNotes(notes).forEach((note,slot)=>{if(note)note.slot=slot});
}
export function placeNote(notes,author,data,content){
 if(data.slot!==undefined&&!validSlot(data.slot)||data.color!==undefined&&!validColor(data.color))return 'invalid';
 placeLegacy(notes);
 if(notes.length>=slotCount)notes.splice(0,notes.length-slotCount+1);
 const slot=freeSlot(notes,data.slot);
 notes.push({...content,author:author.id,nick:author.nick,at:Date.now(),slot,color:data.color??slot%6});
}
export function changeNote(notes,author,data){
 const note=notes.find(n=>n.id===data.id);
 if(!note)return 'invalid';
 if(note.author!==author.id&&author.role==='student')return 'forbidden';
 placeLegacy(notes);
 if(data.type==='remove'){notes.splice(notes.indexOf(note),1);return}
 if(!validSlot(data.slot))return 'invalid';
 if(notes.some(n=>n!==note&&n.slot===data.slot))return 'slotTaken';
 note.slot=data.slot;
}
