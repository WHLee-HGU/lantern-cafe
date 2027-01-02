import test from 'node:test';
import assert from 'node:assert/strict';
import {arrangeNotes,freeSlot,nextSlot,slotCount,pageSize,pageCount,pageOf,validSlot,validColor} from '../docs/academy/note-slots.js';
import {placeNote,changeNote} from '../docs/academy/wall-state.js';
import {campusBoard} from '../docs/academy/campus-board.js';

const owner={id:'a',nick:'Fern',role:'student'};
const visitor={id:'b',nick:'Moss',role:'student'};
const note=id=>({id,text:'Meet me at the bell',sketch:[[10,12],[23,43]]});

test('layout reserves explicit slots before placing legacy and duplicate records without mutating them',()=>{
 const notes=[{id:0},{id:1,slot:0},{id:2,slot:0},{id:3,slot:3},{id:4,slot:120}];
 const original=structuredClone(notes);
 const slots=arrangeNotes(notes);
 assert.equal(slots.length,120);
 assert.deepEqual(slots.slice(0,5).map(n=>n.id),[1,0,2,3,4]);
 assert.ok(slots.slice(5).every(n=>n===null));
 assert.equal(freeSlot(notes,0),5);
 assert.equal(freeSlot(notes,29),29);
 assert.deepEqual(notes,original);
});

test('the six papers and four pages of thirty slots accept only in-range integer IDs',()=>{
 assert.deepEqual([pageSize,pageCount,slotCount],[30,4,120]);
 for(let i=0;i<120;i++){
  assert.equal(validSlot(i),true);
  assert.equal(validColor(i),i<6);
  assert.equal(pageOf(i),Math.floor(i/30));
 }
 for(const bad of ['0',null,false,{},-1,120,.25,NaN,Infinity]){
  assert.equal(validColor(bad),false);assert.equal(validSlot(bad),false);
 }
});

test('post 31 rolls over to page two, with cross-page moves and collision fallback on the chosen page',()=>{
 const notes=[];
 for(let i=0;i<30;i++)placeNote(notes,owner,{},note(i));
 assert.equal(nextSlot(arrangeNotes(notes),null,0),30);
 placeNote(notes,visitor,{},note(30));
 assert.deepEqual(notes.map(n=>n.slot),Array.from({length:31},(_,i)=>i));
 assert.equal(changeNote(notes,owner,{type:'moveNote',id:2,slot:119}),undefined);
 assert.equal(nextSlot(arrangeNotes(notes),null,3),90);
 placeNote(notes,visitor,{slot:119},note(31));
 assert.equal(notes.at(-1).slot,90);
 assert.equal(freeSlot(notes,30),31);
 assert.equal(freeSlot(notes,2),2);
 for(let i=91;i<119;i++)placeNote(notes,visitor,{slot:i},note(i));
 assert.equal(nextSlot(arrangeNotes(notes),null,3),2);
 assert.equal(changeNote(notes,owner,{type:'moveNote',id:2,slot:120}),'invalid');
 assert.equal(placeNote(notes,owner,{slot:120},note(120)),'invalid');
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
 changeNote(notes,owner,{type:'moveNote',id:0,slot:119});
 placeNote(notes,visitor,{slot:0},note(119));
 assert.equal(freeSlot(notes),-1);
 const before=arrangeNotes(notes);
 placeNote(notes,visitor,{color:3},note(120));
 const after=arrangeNotes(notes);
 assert.equal(notes.length,120);
 assert.equal(after[119].id,120);assert.equal(after[119].color,3);
 assert.deepEqual(after.slice(0,-1),before.slice(0,-1));
 assert.deepEqual(notes.map(n=>n.id),Array.from({length:slotCount},(_,i)=>i+1));
});

test('all four pages fit the plaza cork board without clipping later pages',t=>{
 const previous=globalThis.document,marks=[];
 t.after(()=>{globalThis.document=previous});
 const ink={translate(x,y){marks.push([x,y])},clearRect(){},fillRect(){},save(){},restore(){},scale(){},rotate(){}};
 const canvas={getContext:()=>ink};
 globalThis.document={createElement:()=>canvas};
 const board=campusBoard({add(){}});
 board.update(Array.from({length:120},(_,slot)=>({slot})));
 assert.equal(marks.length,120);
 assert.equal(new Set(marks.map(String)).size,120);
 assert.ok(marks.every(([x,y])=>x>20&&x<canvas.width-20&&y>20&&y<canvas.height-20));
});
