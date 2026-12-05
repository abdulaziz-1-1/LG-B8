'use strict';
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const vm = require('node:vm');
const zlib = require('node:zlib');

const dir = __dirname;
const stage = path.resolve(dir,'../madar-package');
const output = path.resolve(dir,'../../../outputs');
const version = '0.5.1';
const id = 'local.madar.b8';
const tool = path.resolve(dir,'../../b8-lg-cli/node_modules/@webos-tools/cli');
const read = name => fs.readFileSync(path.join(dir,name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const hash = body => "'sha256-"+crypto.createHash('sha256').update(body).digest('base64')+"'";

function pngChunk(name, data) {
  const block = Buffer.concat([Buffer.from(name),data]);
  let crc = 0xffffffff;
  for (const byte of block) {
    crc ^= byte;
    for (let i=0; i<8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const trailer=Buffer.alloc(4),length=Buffer.alloc(4);
  length.writeUInt32BE(data.length);trailer.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([length,block,trailer]);
}
function icon(size) {
  const data=Buffer.alloc((size*3+1)*size);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const offset=y*(size*3+1)+1+x*3;
    const a=x/size-.5,b=y/size-.5;
    const ring=Math.sqrt((a*.81+b*.59)**2+((b*.81-a*.59)*2.4)**2);
    const planet=Math.sqrt((a+.035)**2+(b+.045)**2);
    const moon=Math.sqrt((a-.217)**2+(b+.17)**2);
    let rgb=[250,218,163];
    if (ring>.36&&ring<.386) rgb=[25,74,69];
    if (planet<.208) rgb=[217,95,65];
    if (ring>.36&&ring<.386&&(b*.81-a*.59)>.015) rgb=[25,74,69];
    if (moon<.043) rgb=[25,74,69];
    for(let k=0;k<3;k++) data[offset+k]=rgb[k];
  }
  const head=Buffer.alloc(13);
  head.writeUInt32BE(size,0);head.writeUInt32BE(size,4);head[8]=8;head[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',head),pngChunk('IDAT',zlib.deflateSync(data)),pngChunk('IEND',Buffer.alloc(0))]);
}
fs.mkdirSync(stage,{recursive:true});
const seed=JSON.parse(read('catalog.json'));
const css=read('style.css')+'\n'+read('iptv.css');
const js='window.MadarSeed='+JSON.stringify(seed).replace(/[<\u2028\u2029]/g,x=>'\\u'+x.charCodeAt(0).toString(16).padStart(4,'0'))+';\n'+
  ['oasis.js','tv.js','store.js','iptv-data.js','iptv.js','madar.js'].map(read).join('\n');
new vm.Script(js);
const html=read('index.html')
  .replace("script-src 'self'; style-src 'self'",'script-src '+hash(js)+'; style-src '+hash(css))
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<link rel="stylesheet" href="iptv.css">','')
  .replace('<script src="oasis.js"></script>','')
  .replace('<script src="tv.js"></script>','')
  .replace('<script src="store.js"></script>','')
  .replace('<script src="iptv-data.js"></script>','')
  .replace('<script src="iptv.js"></script>','')
  .replace('<script src="madar.js"></script>',()=>'<script>'+js+'</script>');
if(!html.includes('<script>'+js+'</script>')||!html.includes('<style>'+css+'</style>')||!html.includes(hash(js)))throw Error('Bundle is missing local resources');
fs.writeFileSync(path.join(stage,'index.html'),html);
fs.writeFileSync(path.join(stage,'icon.png'),icon(80));
fs.writeFileSync(path.join(stage,'largeIcon.png'),icon(130));
const metadata={id,version,type:'web',title:'LG B8',vendor:'Local',main:'index.html',icon:'icon.png',
  largeIcon:'largeIcon.png',iconColor:'#fadaa3',resolution:'1920x1080',disableBackHistoryAPI:true,
  appCategory:['home'],requiredPermissions:['org.webosbrew.homechooser.applications'],requiredACG:['application.query','application.launcher','audio.operation']};
fs.writeFileSync(path.join(stage,'appinfo.json'),JSON.stringify(metadata,null,2));
const build=cp.spawnSync(process.execPath,[path.join(tool,'bin/ares-package.js'),'-o',output,stage],{
  encoding:'utf8',env:{...process.env,APPDATA:path.join(dir,'../build-cli-state')}
});
if(build.status!==0)throw Error(build.stderr||build.stdout);
console.log(build.stdout);
