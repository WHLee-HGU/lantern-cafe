import test from 'node:test';
import assert from 'node:assert/strict';
import {arrangeNotes,freeSlot,slotCount,validSlot,validColor} from '../docs/academy/note-slots.js';
import {placeNote,changeNote} from '../docs/academy/wall-state.js';

const owner={id:'a',nick:'Fern',role:'student'};
const visitor={id:'b',nick:'Moss',role:'student'};
const note=id=>({id,text:'Meet me at the bell',sketch:[[10,12],[23,43]]});

test('layout reserves explicit slots before placing legacy and duplicate records without mutating them',()=>{
 const notes=[{id:0},{id:1,slot:0},{id:2,slot:0},{id:3,slot:3},{id:4,slot:30}];
 const original=structuredClone(notes);
 const slots=arrangeNotes(notes);
 assert.equal(slots.length,30);
 assert.deepEqual(slots.slice(0,5).map(n=>n.id),[1,0,2,3,4]);
 assert.ok(slots.slice(5).every(n=>n===null));
 assert.equal(freeSlot(notes,0),5);
 assert.equal(freeSlot(notes,29),29);
 assert.deepEqual(notes,original);
});

test('the six papers and thirty slots accept only in-range integer IDs',()=>{
 for(let i=0;i<30;i++){
  assert.equal(validSlot(i),true);
  assert.equal(validColor(i),i<6);
 }
 for(const bad of ['0',null,false,{},-1,30,.25,NaN,Infinity]){
  assert.equal(validColor(bad),false);assert.equal(validSlot(bad),false);
 }
});

test('a contested post keeps its colour and drawing while a contested move leaves the original intact',()=>{
 const notes=[];
 assert.equal(placeNote(notes,owner,{slot:9,color:0},note('one')),undefined);
 assert.equal(placeNote(notes,visitor,{slot:9,color:5},note('two')),undefined);
 assert.deepEqual(notes.map(n=>[n.slot,n.color]),[[9,0],[0,5]]);
 const original=structuredClone(notes);
 const move={type:'moveNote',id:'one',slot:0};
 assert.equal(changeNote(notes,owner,move),'slotTaken');
 assert.equal(changeNote(notes,visitor,{...move,slot:8}),'forbidden');
 assert.deepEqual(notes,original);
 assert.equal(changeNote(notes,{role:'ta1'},{...move,slot:8}),undefined);
 original[0].slot=8;
 assert.deepEqual(notes,original);
});

test('a full wall replaces only the oldest note, even if it was moved after posting',()=>{
 const notes=[];
 for(let i=0;i<slotCount-1;i++)placeNote(notes,owner,{slot:i},note(i));
 changeNote(notes,owner,{type:'moveNote',id:0,slot:29});
 placeNote(notes,visitor,{slot:0},note(29));
 assert.equal(freeSlot(notes),-1);
 const before=arrangeNotes(notes);
 placeNote(notes,visitor,{color:3},note(30));
 const after=arrangeNotes(notes);
 assert.equal(notes.length,30);
 assert.equal(after[29].id,30);assert.equal(after[29].color,3);
 assert.deepEqual(after.slice(0,-1),before.slice(0,-1));
 assert.deepEqual(notes.map(n=>n.id),Array.from({length:slotCount},(_,i)=>i+1));
});
