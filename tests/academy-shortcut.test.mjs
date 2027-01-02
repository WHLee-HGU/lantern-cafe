import test from 'node:test';
import assert from 'node:assert/strict';

test('the shortcut panel detects the device and saves only the public academy entrance',async t=>{
 const gate='https://whlee-hgu.github.io/lantern-cafe/academy/';
 const ids={},created=[];
 let file,blob;
 class Element {
  constructor(tag){
   this.tag=tag;this.dataset={};this.classList={toggle(){}};
   created.push(this);
  }
  click(){if(this.download)file=this.download;else this.onclick()}
  append(){} replaceChildren(){} remove(){} addEventListener(){} setAttribute(){}
  showModal(){this.open=true}
 }
 globalThis.document={
  getElementById:id=>ids[id]??=new Element(id),
  createElement:tag=>new Element(tag),addEventListener(){}
 };
 globalThis.location={href:gate+'?view=student&screen=train#private'};
 t.mock.method(URL,'createObjectURL',value=>{blob=value;return 'blob:test'});
 t.mock.method(globalThis,'setTimeout',()=>{});
 const {shortcut}=await import('../docs/academy/pin.js');
 const primary=()=>created.find(el=>!el.hidden&&el.tag==='button');
 for(const [agent,touch,id] of [['Windows',0,'win'],['Macintosh',0,'mac'],['Macintosh',5,'ios'],['iPhone',1,'ios'],['Android',2,'android']]){
  Object.defineProperty(globalThis,'navigator',{value:{userAgent:agent,maxTouchPoints:touch},configurable:true});
  created.length=0;shortcut();
  const device=created.find(el=>el.tag==='select');
  assert.equal(device.value,id);
  assert.equal(created.find(el=>el.tag==='input').value,gate);
  if(id==='win'||id==='mac'){
   primary().click();
   const mac=id==='mac';
   assert.equal(file,'Highbell Academy'+(mac?'.webloc':'.url'));
   const text=await blob.text();
   if(mac){
    assert.equal(text.match(/<string>([^<]+)<\/string>/)[1],gate);
    assert.doesNotMatch(text,/preview|student|private/);
   }else assert.equal(text,'[InternetShortcut]\r\nURL='+gate+'\r\n');
  }else{
   assert.equal(created.find(el=>el.tag==='a'&&!el.hidden).href,gate);
   assert.equal(primary().textContent,'Copy address');
   device.value='win';device.onchange();
   assert.equal(primary().textContent,'Download Windows shortcut');
  }
 }
});
