(function(){
  'use strict';
  var copy={
    ar:{home:'الرئيسية',brand:'رواق',title:'التلفزيون',screen:'معلومات الشاشة',viewport:'مساحة عرض الواجهة',pixel:'بكسل',display:'مساحة الشاشة حسب النظام',read:'قراءة بيانات التلفزيون',refresh:'إعادة القراءة',browser:'متصفح الإنترنت',label:'عنوان الموقع',open:'فتح الموقع',inputs:'مداخل التلفزيون',inputsText:'اضغط زر المصدر في ريموت LG لعرض مداخل الشاشة والأجهزة المتصلة.',preview:'هذه معاينة. تتاح بيانات الجهاز عند فتح النسخة المثبتة على التلفزيون.',previewBrowser:'يفتح الرابط في متصفح المعاينة.',browserFailure:'تعذّر فتح متصفح LG. يمكنك المحاولة مجددًا.',launch:'جارٍ فتح متصفح LG…',badUrl:'اكتب عنوان HTTPS صالحًا وخاليًا من بيانات تسجيل الدخول.',loading:'جارٍ قراءة بيانات الشاشة…',failed:'لم يُرجع التلفزيون بياناته. يمكنك إعادة القراءة.',ok:'قُرئت البيانات المتاحة من التلفزيون.',missing:'لم يُرجع التلفزيون الحقول المطلوبة.',os:'إصدار webOS',board:'نوع لوحة التلفزيون',uhd:'دعم عرض 4K',yes:'مدعوم',no:'غير مدعوم'},
    en:{home:'Home',brand:'Riwaq',title:'Television',screen:'Display information',viewport:'App viewport',pixel:'px',display:'Screen area reported by the system',read:'Read TV information',refresh:'Read again',browser:'Web browser',label:'Website address',open:'Open website',inputs:'TV inputs',inputsText:'Press Input on the LG remote to see inputs and connected devices.',preview:'Preview mode. Device information is available in the installed TV app.',previewBrowser:'The link opens in the preview browser.',browserFailure:'LG Browser could not open the link. You can try again.',launch:'Opening LG Browser…',badUrl:'Enter a valid HTTPS address without sign-in details.',loading:'Reading the television…',failed:'The TV did not return its information. You can try again.',ok:'Read the available information from this TV.',missing:'The TV did not return the requested fields.',os:'webOS version',board:'TV board type',uhd:'4K playback',yes:'Supported',no:'Not supported'}
  };
  function validLink(raw,doc){
    if(typeof raw!=='string'){return '';}
    raw=raw.trim();
    if(!/^https:\/\//i.test(raw) || raw.length>2000 || /[\s\\\x00-\x1f]/.test(raw)){return '';}
    var a=doc.createElement('a');a.href=raw;
    return a.protocol==='https:' && a.hostname && !a.username && !a.password ? a.href : '';
  }
  function readOnce(win,done){
    var service=win.webOS && win.webOS.service, settled=false, timeout;
    function finish(result){if(!settled){settled=true;win.clearTimeout(timeout);done(result);}}
    if(!service || typeof service.request!=='function'){finish(null);return;}
    timeout=win.setTimeout(function(){finish(null);},5000);
    try {
      service.request('luna://com.webos.service.tv.systemproperty',{
        method:'getSystemInfo',parameters:{keys:['sdkVersion','boardType','UHD']},
        onComplete:function(result){finish(result && result.returnValue===true ? result : null);}
      });
    } catch(error){finish(null);}
  }
  function values(response,t) {
    var rows=[];
    if(typeof response.sdkVersion==='string' && response.sdkVersion.length){rows.push([t.os,response.sdkVersion]);}
    if(typeof response.boardType==='string' && response.boardType.length){rows.push([t.board,response.boardType]);}
    if(response.UHD===true || response.UHD==='true'){rows.push([t.uhd,t.yes]);}
    if(response.UHD===false || response.UHD==='false'){rows.push([t.uhd,t.no]);}
    return rows;
  }
  function launch(win,url,fail,ok){
    var dev=win.webOSDev;
    if(!dev || !dev.APP || typeof dev.launch!=='function'){fail();return;}
    try {dev.launch({id:dev.APP.BROWSER,params:{target:url},onSuccess:ok,onFailure:fail});}
    catch(error){fail();}
  }
  function lastHomeTiming(win){
    try {
      var values=JSON.parse(win.localStorage.getItem('riwaq.paint.v1'));
      if(!Array.isArray(values)){return null;}
      for(var i=values.length-1;i>=Math.max(0,values.length-8);i--){
        if(typeof values[i]==='number' && isFinite(values[i]) && values[i]>=0){return Math.round(values[i]);}
      }
    } catch(error){}
    return null;
  }
  function playback(doc){
    var video=doc.createElement('video'),audio=doc.createElement('audio');
    var formats=[
      [video,'H.264 + AAC · MP4','video/mp4; codecs="avc1.42E01E, mp4a.40.2"'],
      [video,'HEVC · MP4','video/mp4; codecs="hvc1.1.6.L93.B0"'],
      [video,'VP9 · WebM','video/webm; codecs="vp9"'],
      [audio,'MP3','audio/mpeg'],[audio,'FLAC','audio/flac']
    ];
    return formats.map(function(format){
      var result=null;
      try{
        if(typeof format[0].canPlayType==='function'){result=format[0].canPlayType(format[2]);}
      }catch(error){}
      return [format[1],result==='probably'||result==='maybe'?result:result===''?'unsupported':'unknown'];
    });
  }
  function glRenderer(doc){
    var canvas=doc.createElement('canvas'),context=null,release;
    canvas.width=1;canvas.height=1;
    try{
      context=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false});
      if(!context){return null;}
      var value=context.getParameter(context.RENDERER);
      return typeof value==='string'&&value.trim()?value:null;
    }catch(error){return null;}
    finally{
      if(context){
        try{release=context.getExtension('WEBGL_lose_context');if(release){release.loseContext();}}catch(error){}
      }
      canvas.width=0;canvas.height=0;
    }
  }
  function run(win,doc){
    var lang=/(?:^\?|&)lang=en(?:&|$)/i.test(win.location.search)?'en':'ar',t=copy[lang];
    var native=!!(win.PalmSystem || win.webOSSystem);
    function el(id){return doc.getElementById(id);}
    var text=doc.querySelectorAll('[data-i]'),i;
    for(i=0;i<text.length;i++){text[i].textContent=t[text[i].getAttribute('data-i')];}
    doc.documentElement.dir=lang==='ar'?'rtl':'ltr';doc.documentElement.lang=lang;
    doc.title=t.title+' · '+t.brand;
    var back=el('back'),read=el('read'),status=el('status'),browser=el('browser-status'),input=el('address'),facts=el('facts');
    var home='../index.html?lang='+lang,request=0;
    back.href=home;
    function goHome(event){event.preventDefault();win.location.replace(home);}
    back.onclick=goHome;
    function row(label,value,target){
      var line=doc.createElement('div'),dt=doc.createElement('dt'),dd=doc.createElement('dd');
      dt.textContent=label;dd.textContent=value;dd.setAttribute('dir','auto');
      line.appendChild(dt);line.appendChild(dd);(target||facts).appendChild(line);return dd;
    }
    var unknown=lang==='ar'?'غير متاح':'Unavailable';
    var desk=row(t.display,unknown),staticRows=2;
    function dimensions(w,h){return w>0 && h>0 ? w+' × '+h+' '+t.pixel : '';}
    function updateSize(){
      el('size').textContent=dimensions(win.innerWidth,win.innerHeight);
      var s=win.screen,reported=s && dimensions(s.width,s.height);
      desk.textContent=reported||unknown;
    }
    updateSize();win.addEventListener('resize',updateSize);
    var elapsed=lastHomeTiming(win);
    row(lang==='ar'?'جاهزية الرئيسية على هذا الجهاز (تحميل الصفحة وإطارا عرض)':'Home page ready on this device (local load + two frames)',
      elapsed===null?(lang==='ar'?'لا يوجد قياس':'Not measured'):elapsed+(lang==='ar'?' مللي ثانية':' ms'));
    staticRows++;
    if(!native){status.textContent=t.preview;browser.textContent=t.previewBrowser;}
    var mediaButton=el('media-toggle'),mediaPanel=el('media-panel'),mediaList=el('media-results'),didReadMedia=false;
    var mediaText=lang==='ar'?{show:'توافق الوسائط',hide:'إخفاء توافق الوسائط',help:'هذه تقديرات محرك الويب الحالي لكل صيغة. يختلف تشغيل الملفات حسب ترميزها.',probably:'مرجّح',maybe:'محتمل',unsupported:'لا يعلن دعمه',unknown:'غير متاح',renderer:'محرّك WebGL'}:
      {show:'Playback support',hide:'Hide playback support',help:'Estimates from this web engine. Playback also depends on how a file was encoded.',probably:'Likely',maybe:'Possible',unsupported:'No support reported',unknown:'Unavailable',renderer:'WebGL renderer'};
    mediaButton.textContent=mediaText.show;
    mediaButton.onclick=function(){
      var opening=mediaPanel.hidden;
      mediaPanel.hidden=!opening;mediaButton.setAttribute('aria-expanded',String(opening));
      mediaButton.textContent=opening?mediaText.hide:mediaText.show;
      if(opening && !didReadMedia){
        didReadMedia=true;el('media-help').textContent=mediaText.help;
        playback(doc).forEach(function(entry){row(entry[0],mediaText[entry[1]],mediaList);});
        var renderer=glRenderer(doc);
        if(renderer){row(mediaText.renderer,renderer,mediaList);}
      }
    };
    read.onclick=function(){
      var active=++request;
      while(facts.children.length>staticRows){facts.removeChild(facts.lastChild);}
      if(!native){status.textContent=t.preview;return;}
      read.setAttribute('aria-busy','true');status.textContent=t.loading;
      readOnce(win,function(response){
        if(request!==active){return;}
        read.removeAttribute('aria-busy');read.textContent=t.refresh;
        if(!response){status.textContent=t.failed;return;}
        var data=values(response,t);
        data.forEach(function(pair){row(pair[0],pair[1]);});
        status.textContent=data.length?t.ok:t.missing;
      });
    };
    el('address-form').onsubmit=function(event){
      event.preventDefault();
      var url=validLink(input.value,doc);
      if(!url){browser.textContent=t.badUrl;input.focus();return;}
      if(!native){win.location.assign(url);return;}
      browser.textContent=t.launch;
      launch(win,url,function(){browser.textContent=t.browserFailure;},function(){browser.textContent='';});
    };
    doc.addEventListener('keydown',function(event){
      var code=event.keyCode||event.which,active=doc.activeElement;
      if(code===461 || code===27 || (code===8 && active!==input)){
        if(active===input){event.preventDefault();el('open').focus();}
        else{goHome(event);}
        return;
      }
      if(code<37 || code>40 || (active===input && (code===37 || code===39))){return;}
      var controls=[back,read,input,el('open'),mediaButton];
      if(controls.indexOf(active)===-1){read.focus();event.preventDefault();return;}
      var rect=active.getBoundingClientRect(),chosen=null,best=Infinity;
      controls.forEach(function(control){
        if(control===active){return;}
        var b=control.getBoundingClientRect();
        var dx=(b.left+b.right-rect.left-rect.right)/2,dy=(b.top+b.bottom-rect.top-rect.bottom)/2;
        var primary=code===37?-dx:code===39?dx:code===38?-dy:dy;
        if(primary<=3){return;}
        var distance=primary+2.5*Math.abs(code===37||code===39?dy:dx);
        if(distance<best){best=distance;chosen=control;}
      });
      event.preventDefault();if(chosen){chosen.focus();}
    });
    read.focus();
  }
  if(typeof module==='object' && module.exports){module.exports={validLink:validLink,readOnce:readOnce,values:values,launch:launch,copy:copy,run:run,lastHomeTiming:lastHomeTiming,playback:playback,glRenderer:glRenderer};}
  else{run(window,document);}
}());
