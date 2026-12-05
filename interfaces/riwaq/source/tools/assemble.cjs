'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const crypto=require('node:crypto'),vm=require('node:vm');
const stage=path.resolve(process.argv[2]),old=path.resolve(process.argv[3]),root=path.resolve(__dirname,'..');
function copy(src,dst){fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst);}
function json(file,obj){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(obj,null,2)+'\n');}
fs.mkdirSync(stage,{recursive:true});
const copyWs=(src,dst)=>copy(path.join(root,src),path.join(stage,dst));
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n?/g,'\n');
const hash=value=>"'sha256-"+crypto.createHash('sha256').update(value).digest('base64')+"'";
function standalone(page,css,scripts) {
  const javascript=scripts.join('\n;\n');
  new vm.Script(javascript);
  const html=page.replace("script-src 'self'; style-src 'self'; img-src 'self'",
    'script-src '+hash(javascript)+'; style-src '+hash(css)+'; img-src')
    .replace(/<link rel="stylesheet" href="[^"]+">/,()=>'<style>'+css+'</style>')
    .replace(/\s*<script src="[^"]+"(?: defer)?><\/script>/,'')
    .replace('</body>',()=>'<script>'+javascript+'</script>\n</body>');
  if (!html.includes('script-src '+hash(javascript)) || !html.includes('style-src '+hash(css)) ||
      /<script\s+src=|<link\s+rel="stylesheet"/i.test(html)) throw Error('Missing packaged asset or policy');
  return html;
}
const atrium=fs.readFileSync(path.join(root,'home','atrium.svg')).toString('base64');
const homeCss=read('home/style.css').replace("url('atrium.svg')","url('data:image/svg+xml;base64,"+atrium+"')");
fs.writeFileSync(path.join(stage,'index.html'),standalone(read('home/index.html'),homeCss,
  [read('home/home.js'),read('desktop/boot-meter.js')]));
copyWs('system/index.html','system/index.html');
copyWs('system/lg/LICENSE-2.0.txt','system/lg/LICENSE-2.0.txt');
fs.mkdirSync(path.join(stage,'media'),{recursive:true});
fs.writeFileSync(path.join(stage,'media','index.html'),standalone(read('media/index.html'),read('media/media.css'),[read('media/media.js')]));
const oldApp=path.join(old,'work','b8-tv-v11','app');
for(const name of ['icon.png','largeIcon.png'])copy(path.join(oldApp,name),path.join(stage,name));
const family=fs.readFileSync(path.join(oldApp,'index.html'),'utf8');
fs.mkdirSync(path.join(stage,'family'),{recursive:true});
fs.writeFileSync(path.join(stage,'family','index.html'),family.replace('<div class="head-tools">','<div class="head-tools"><a class="shortcut" data-key="to-riwaq" href="../index.html">رِواق</a>'));
copy(path.join(oldApp,'webOSTV-LICENSE.txt'),path.join(stage,'family','webOSTV-LICENSE.txt'));
const id='local.riwaq.b8',version='2.0.1';
json(path.join(stage,'appinfo.json'),{id,version,vendor:'Riwaq',type:'web',main:'index.html',title:'رِواق',icon:'icon.png',largeIcon:'largeIcon.png',iconColor:'#122622',resolution:'1920x1080',requiredACG:['application.launcher','systemconfig.query']});
json(path.join(stage,'resources','en','appinfo.json'),{title:'Riwaq'});
const cli=path.join(old,'work','b8-lg-cli','node_modules','@webos-tools','cli','bin','ares-package.js');
const out=path.join(root,'artifacts');
const env={...process.env,APPDATA:path.join(root,'pc-state')};
for(const args of [['-o',out,stage],['--info-detail',path.join(out,id+'_'+version+'_all.ipk')]]){
  const run=cp.spawnSync(process.execPath,[cli,...args],{encoding:'utf8',env});
  if(run.status!==0)throw Error(run.stdout+' '+run.stderr);console.log(run.stdout);
}
