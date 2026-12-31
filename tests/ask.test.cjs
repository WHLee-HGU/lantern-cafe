'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(path.join(__dirname,'../docs/ask.js'),'utf8');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent=''}
 append(...nodes){this.children.push(...nodes)}
 setAttribute(k,v){this[k]=v}
 get(key){return this.children.find(n=>n.className===key||n.textContent===key)||
  this.children.map(c=>c.get(key)).find(Boolean)}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose()}
 remove(){this.removed=true}
 focus(){this.focused=true}
 select(){this.selected=true}
 setSelectionRange(start,end){this.range=[start,end]}
}
function app(useClipboard=true){
 const body=new Element('body'),window={},written=[];
 vm.runInNewContext(script,{window,document:{createElement:n=>new Element(n),body},
  navigator:useClipboard?{clipboard:{writeText:async s=>written.push(s)}}:{}});
 return {body,written,open:window.cafeAsk.open};
}
const message={title:'물길의 축제',unit:'merge',kind:'과제 미션',content:'어느 등불이 먼저일까요?\n왼쪽과 오른쪽',
 context:'접수한 순서',draft:'내 비공개 답안',question:'동점 처리란?',name:'별명123',url:'https://example.com/#room=private'};
test('Composer makes local Markdown, updates the selected prompt and includes a draft only by opt-in',async()=>{
 const {open,written,body}=app();open(message);
 const [dlg]=body.children, preview=dlg.get('askPreview'),answer=dlg.get('askAnswer').children[0];
 assert.ok(dlg.open);assert.equal(written.length,0);
 assert.match(preview.value,/안정적인 병합/);assert.match(preview.value,/> 어느 등불이 먼저일까요\?\n> 왼쪽/);
 assert.doesNotMatch(preview.value,/비공개|별명123|room=/);
 dlg.get('풀이 점검').onclick();
 const [question]=dlg.get('askQuestion').children;question.value='처음에 놓친 조건은?';question.oninput();
 assert.match(preview.value,/처음에 놓친 조건은/);assert.match(preview.value,/근거가 부족/);
 answer.checked=true;answer.onchange();assert.match(preview.value,/내 비공개 답안/);
 answer.checked=false;answer.onchange();await dlg.get('askCopy').onclick();
 assert.deepEqual(written,[preview.value]);assert.doesNotMatch(written[0],/비공개/);
 dlg.get('askX').onclick();assert.equal(dlg.removed,true);
});
test('Clipboard denial selects full Markdown and reading cannot include a draft',async()=>{
 const {open,body}=app(false);open({...message,kind:'HTML 자료'});
 const [dlg]=body.children,preview=dlg.get('askPreview');
 assert.ok(!dlg.get('askAnswer'));assert.doesNotMatch(preview.value,/비공개/);
 await dlg.get('askCopy').onclick();
 assert.ok(preview.selected&&preview.focused);
 assert.deepEqual(preview.range,[0,preview.value.length]);
});
test('New course sections can define a contextual question without a custom experiment or an external service',()=>{
 const seen=[];
 const node=()=>({children:[],dataset:{},classList:{add(){}},setAttribute(){},addEventListener(){},closest(){return null},
  append(child){this.children.push(child)}});
 const chapter=node();chapter.dataset.ask='후보에 가운데 등불도 포함해야 하나요?';
 chapter.cloneNode=()=>({
  textContent:'공개 문단과 입력값',
  querySelector(){return {textContent:'등불 찾기'}},
  querySelectorAll(selector){
   return selector.includes('textarea')&&selector.includes('[data-private]')?[{remove:()=>{this.textContent='공개 문단'}}]:[];
  }
 });
 const document={body:node(),title:'이진 탐색',createElement:node,querySelector:()=>null,
  querySelectorAll:sel=>sel==='[data-ask]'?[chapter]:[],addEventListener(){}};
 const window={cafeAsk:{open:q=>seen.push(q)},getSelection:()=>null};window.parent=window;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../docs/materials/reading-ask.js'),'utf8'),{document,window});
 assert.equal(seen.length,0);chapter.children[0].onclick();
 assert.equal(seen[0].question,chapter.dataset.ask);
 assert.equal(seen[0].content,'공개 문단');assert.equal(seen[0].context,'등불 찾기');
});
