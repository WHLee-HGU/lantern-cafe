'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../docs',name),'utf8');
const base='https://example.test/lantern-cafe/',token='#room=sample_classroom_yyyyyyyyy';
const link=base+'?view=3d&hall=3'+token;
const key='lantern-cafe:home-v1';
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent=''}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(k,v){this[k]=v}
 get(key){return this.children.find(n=>[n.className,n.textContent,n.id,n.tag].includes(key))||this.children.map(n=>n.get(key)).find(Boolean)}
 get childElementCount(){return this.children.length}
 getContext(){return {fillRect(){}}}
 showModal(){this.open=true}
 click(){this.clicked=true;return this.onclick?.()}
 close(){this.open=false;this.onclose?.()}
 remove(){this.removed=true}
 scrollIntoView(){}
}
function launch({agent='Windows Chrome',href=link,storage=new Map(),standalone=false}={}){
 const events={}, location={href,replace:url=>location.href=url},localStorage={getItem:k=>storage.get(k),
  setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const window={addEventListener:(k,fn)=>events[k]=fn,matchMedia:()=>({matches:standalone})};
 const document={head:new Node('head'),body:new Node('body'),getElementById:id=>document.body.get(id),
  createElement:tag=>new Node(tag)};
 const history={replaceState:(a,b,url)=>location.href=url};
 const copy=[],files=[];
 const navigator={userAgent:agent,clipboard:{writeText:async url=>copy.push(url)}};
 class FixtureURL extends URL{
  static createObjectURL(blob){files.push(blob);return 'blob:sample'}
 }
 const ctx=vm.createContext({window,document,navigator,history,location,localStorage,URL:FixtureURL,Blob,setTimeout:()=>{}});
 for(const f of ['shortcut.js','vendor/room-qr.js'])vm.runInContext(read(f),ctx,{filename:f});
 return {document,events,copy,files,storage,location,open:(s=link)=>window.cafeShortcut.open(s,'별빛 카페 · 서가홀'),body:document.body};
}
test('App launch restores the pinned room, view and hall but does not override ordinary invitations',()=>{
 const storage=new Map();
 const c=launch({storage});c.open();
 assert.equal(c.document.head.get('link').rel,'manifest');
 c.body.get('pinHome').click();assert.equal(storage.get(key),link);
 assert.equal(launch({storage,href:base+'?launch=home'}).location.href,link);
 assert.equal(launch({storage,href:base+token}).location.href,base+token);
 assert.equal(launch({storage,href:base}).location.href,base);
 c.body.get('pinClear').click();assert.equal(storage.has(key),false);
});
test('Install is explicit and approval saves a single room. Cancel leaves the previous setting.',async()=>{
 for(const outcome of ['accepted','dismissed']){
  const c=launch();c.storage.set(key,base+token);c.open();
  let prompts=0,prevented=false;
  c.events.beforeinstallprompt({preventDefault:()=>prevented=true,prompt:()=>++prompts,userChoice:Promise.resolve({outcome})});
  const install=c.body.get('pinMainAction');
  assert.equal(install.hidden,false);assert.ok(prevented);assert.equal(prompts,0);
  await install.click();await install.click();assert.equal(prompts,1);assert.ok(install.hidden);
  assert.equal(c.storage.get(key),outcome==='accepted'?link:base+token);
 }
});
test('Safari pins the document, provides platform steps, shares no personal information and generates its QR on demand',async()=>{
 const c=launch({agent:'iPhone Safari'});
 assert.equal(c.document.head.children.length,0);
 c.open(base+'?view=3d&hall=3&name=do-not-include&code=private'+token);
 assert.equal(c.body.get('select').value,'ios');assert.equal(c.body.get('pinFile').hidden,true);
 assert.equal(c.storage.size,0);assert.equal(c.copy.length,0);
 await c.body.get('주소 복사').click();assert.deepEqual(c.copy,[link]);
 assert.equal(c.body.get('canvas'),undefined);
 c.body.get('QR 보기').click();assert.ok(c.body.get('canvas').width>=550);
});
test('Shortcut files contain only an HTTPS classroom link with a safe extension',async()=>{
 for(const [agent,ext] of [['Windows Chrome','.url'],['Macintosh Safari','.webloc']]){
  const c=launch({agent});c.open();c.body.get('pinFile').click();
  assert.equal(c.files.length,1);
  const text=await c.files[0].text();
  assert.ok(c.body.get('a').download.endsWith(ext));
  if(ext==='.url')assert.equal(text,'[InternetShortcut]\r\nURL='+link+'\r\n');
  else assert.ok(text.includes('<string>'+link.replace('&','&amp;')+'</string>'));
 }
});
test('Unrelated addresses are refused and a lost installation can rejoin using its invitation',()=>{
 for(const url of ['https://invalid.test/lantern-cafe/'+token,base+'other/'+token,'file:///sample','javascript:alert(1)',link+'\r\nanother=1']){
  const storage=new Map([[key,url]]);
  const c=launch({href:base+'?launch=home',storage});
  c.open(url);assert.equal(c.body.children.length,0);
  assert.equal(c.location.href,base+'?launch=home');
  c.events.DOMContentLoaded();c.body.get('input').value=link;c.body.get('이 방 열기').click();
  assert.equal(c.location.href,link);assert.equal(storage.get(key),link);
 }
});
test('Manifest is scoped to this project with non-private launch URL and native-size icons',()=>{
 const m=JSON.parse(read('site.webmanifest'));
 assert.equal(m.start_url,'./?launch=home');assert.equal(m.scope,'./');assert.equal(m.display,'standalone');
 for(const icon of [...m.icons,{src:'icon-180.png',sizes:'180x180'}]){
  const png=fs.readFileSync(path.join(__dirname,'../docs',icon.src));
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
 }
});
