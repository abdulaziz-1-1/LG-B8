'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'madar-screen-'));
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-extensions','--disable-background-networking','--disable-sync','--no-first-run',
  '--disable-gpu','--hide-scrollbars','--user-data-dir='+temp,'--remote-debugging-pipe','about:blank'
],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
const pending=new Map();
let rest=Buffer.alloc(0),seq=0;
browser.stdio[4].on('data',chunk=>{
  rest=Buffer.concat([rest,chunk]);
  let stop;
  while((stop=rest.indexOf(0))!==-1) {
    const msg=JSON.parse(rest.subarray(0,stop));rest=rest.subarray(stop+1);
    const reply=pending.get(msg.id);
    if(reply){pending.delete(msg.id);msg.error?reply.reject(Error(msg.error.message)):reply.resolve(msg.result);}
  }
});
const command=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const id=++seq;pending.set(id,{resolve,reject});
  browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
});
async function main(){
  const {targetId}=await command('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await command('Target.attachToTarget',{targetId,flatten:true});
  const call=(m,p)=>command(m,p,sessionId);
  const read=async expression=>{
    const r=await call('Runtime.evaluate',{expression,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  };
  await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
  const entry=path.resolve(__dirname,'../madar-package/index.html');
  await call('Page.navigate',{url:pathToFileURL(entry).href});
  for(let i=0;i<50;i++){
    if(await read("Boolean(document.querySelector('[data-shortcut]'))"))break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  await call('Page.bringToFront');
  const state=await read("({apps:document.querySelectorAll('#apps button').length,hdmi:document.querySelectorAll('#inputs button').length,shortcuts:document.querySelectorAll('[data-shortcut]').length,fit:document.documentElement.scrollHeight<=innerHeight,paint:Array.from(document.getElementById('oasis').getContext('2d').getImageData(400,50,1,1).data),date:document.getElementById('today').textContent,light:document.documentElement.getAttribute('data-light')})");
  assert.equal(state.shortcuts,9);assert.equal(state.hdmi,4);assert.ok(state.fit&&state.paint[3]&&state.date);
  const shots=path.resolve(__dirname,'../../../outputs');
  const pic=await call('Page.captureScreenshot',{format:'jpeg',quality:90});
  fs.writeFileSync(path.join(shots,'Madar-Oasis-B8.jpg'),Buffer.from(pic.data,'base64'));
  await read("window.probe=0;document.querySelector('[data-shortcut=\"2\"]').onclick=function(){window.probe++}");
  const key=async (windowsVirtualKeyCode,key)=>{for(const type of ['rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,windowsVirtualKeyCode});};
  await key(50,'2');assert.equal(await read('window.probe'),1);
  await key(40,'ArrowDown');assert.equal(await read("document.activeElement.getAttribute('data-zone')"),'apps');
  await read("document.getElementById('lang').click()");assert.equal(await read('document.documentElement.dir'),'ltr');
  console.log(JSON.stringify({...state,twoOpensSecond:true,focusNavigation:true,english:true}));
}
const timer=setTimeout(()=>{console.error('Local render timed out');browser.kill();process.exitCode=1;},23000);
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>{clearTimeout(timer);browser.kill();});
browser.on('exit',()=>fs.rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:150}));
