'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const api=require('./system.js');
const tr=api.copy.en,doc={createElement:()=>new URL('https://example.org/')};
assert.equal(api.validLink(' https://example.org ',doc),'https://example.org/');
for(const bad of ['http://example.org','javascript:alert(1)','https://user:secret@example.org','https://example.org\\bad']) {assert.equal(api.validLink(bad,doc),'');}
let pending,out,called=0;
const win={setTimeout,clearTimeout,webOS:{service:{request:(uri,options)=>{assert.equal(uri,'luna://com.webos.service.tv.systemproperty');pending=options;}}}};
api.readOnce(win,response=>{called++;out=response;});
assert.equal(pending.method,'getSystemInfo');
assert.deepEqual(pending.parameters.keys,['sdkVersion','boardType','UHD']);
pending.onComplete({returnValue:true,boardType:'mock',UHD:'false'});
assert.deepEqual(api.values(out,tr),[[tr.board,'mock'],[tr.uhd,tr.no]]);
pending.onComplete({returnValue:false});
assert.equal(called,1);
api.readOnce(win,r=>out=r);
pending.onComplete({returnValue:false, sdkVersion:'unused'});
assert.equal(out,null);
delete win.webOS;
api.readOnce(win,r=>out=r);
assert.equal(out,null);
assert.deepEqual(api.values({UHD:'unknown',sdkVersion:null},tr),[]);
const fired=[];
api.launch({webOSDev:{APP:{BROWSER:'APP_BROWSER'},launch:o=>{assert.equal(o.id,'APP_BROWSER');assert.equal(o.params.target,'https://example.org/');o.onSuccess();}}},'https://example.org/',()=>fired.push(false),()=>fired.push(true));
api.launch({},'https://example.org/',()=>fired.push(false),()=>fired.push(true));
assert.deepEqual(fired,[true,false]);
function timing(value){return api.lastHomeTiming({localStorage:{getItem:()=>value}});}
assert.equal(timing('[-10,80,103.8]'),104);
assert.equal(timing('["32",-2]'),null);
assert.equal(timing(null),null);
assert.equal(timing('{'),null);
assert.equal(api.lastHomeTiming({}),null);
const mediaDoc={createElement:tag=>tag==='audio'?{}:{canPlayType:mime=>{
  if(mime.indexOf('avc1')!==-1){return 'probably';}
  if(mime.indexOf('vp9')!==-1){return 'maybe';}
  return '';
}}};
assert.deepEqual(api.playback(mediaDoc).map(entry=>entry[1]),['probably','unsupported','maybe','unknown','unknown']);
assert.ok(api.playback({createElement:()=>({canPlayType(){throw Error('denied');}})}).every(entry=>entry[1]==='unknown'));
const glCalls=[];
const gl={RENDERER:7937,getParameter:key=>{glCalls.push(key);return 'mock renderer';},getExtension:name=>{glCalls.push(name);return {loseContext:()=>glCalls.push('released')};}};
function canvasDoc(context){return {createElement:()=>({getContext:()=>context})};}
assert.equal(api.glRenderer(canvasDoc(gl)),'mock renderer');
assert.deepEqual(glCalls,[7937,'WEBGL_lose_context','released']);
assert.equal(api.glRenderer(canvasDoc(null)),null);
assert.equal(api.glRenderer(canvasDoc({RENDERER:7937,getParameter(){throw Error('denied');},getExtension:()=>null})),null);
const html=fs.readFileSync(require('path').join(__dirname,'index.html'),'utf8');
for(const tag of ['style','script']){
  const source=html.match(new RegExp('<'+tag+'>([^]*?)</'+tag+'>'))[1];
  const hash=crypto.createHash('sha256').update(source).digest('base64');
  assert.ok(html.includes(tag+"-src 'sha256-"+hash+"'"));
}
assert.ok(html.includes("connect-src 'none'"));
assert.ok(html.includes('id="media-panel" hidden') && html.includes('aria-controls="media-panel" aria-expanded="false"'));
console.log('PASS bilingual source, opt-in service contract, missing and denied results, UHD false vs unknown, safe browser links and failure, timing edge cases, exact packaged script and style hashes.');
