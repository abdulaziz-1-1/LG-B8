(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var en = /(?:^|[?&])lang=en(?:&|$)/.test(location.search), type='video', playing=null, opener=null, current=null, gallery=[], position=0;
  var storageKey='riwaq.media.favorites.1', favorites=[], original={}, langNodes=document.querySelectorAll('[data-i18n]');
  var english = {
    home:'Home',brand:'Riwaq',eyebrow:'On the big screen',heading:'My media',intro:'Play your own video or audio, view a photo, or open a file shared from your computer.',
    kind:'Media type',video:'Video',image:'Photo',audio:'Audio',linkHeading:'Direct link',urlLabel:'HTTPS link to your file',titleLabel:'Name for favorites (optional)',
    playUrl:'Open link',save:'Save favorite',directHint:'Use the file link itself. The file loads when you open it.',
    computerHeading:'From computer',codeLabel:'Six-digit sharing code',computerHint:'Choose a file in the sharing tool on your computer, enter its code, and select the matching media type. Keep the tool open on the same network.',
    playCode:'Open shared file',codePrivacy:'This temporary code opens one file.',favorites:'Favorites',favoritesHint:'Links are saved on this device. Files load only when opened.',
    remoteHint:'Arrows to move · OK to select · Back to return home',close:'Close player',skipBack:'Back 10 seconds',skipForward:'Forward 10 seconds',pause:'Pause',stop:'Stop and close',
    previous:'Previous photo',next:'Next photo',viewerHint:'Back closes the player and returns to your library.'
  };
  function word(ar,englishText){return en?englishText:ar;}
  function setText(id,ar,eng){$(id).textContent=word(ar,eng);}
  function options(kind){return kind==='image'||kind==='audio'||kind==='video';}
  function secureUrl(raw) {
    if(typeof raw!=='string'||raw.length>4096||!/^https:\/\//i.test(raw)||/[\s\\\u0000-\u001f\u007f]/.test(raw))return '';
    var a=document.createElement('a');a.href=raw;
    return a.protocol==='https:'&&a.hostname&&!a.username&&!a.password?a.href:'';
  }
  function shareUrl(code,kind){
    code=String(code).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632;}).replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776;});
    return /^\d{6}$/.test(code)&&options(kind)?'http://192.0.2.1:8275/m/'+code+'/'+kind:'';
  }
  function announce(ar,eng){setText('formStatus',ar,eng);}
  function loadFavorites(){
    try{var rows=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(rows)){favorites=rows.filter(function(x){return x&&options(x.kind)&&typeof x.title==='string'&&secureUrl(x.url);}).slice(0,16);}}catch(e){}
  }
  function persist(next){try{localStorage.setItem(storageKey,JSON.stringify(next));favorites=next;return true;}catch(e){announce('تعذّر حفظ التغيير على الجهاز.','Storage is unavailable.');return false;}}
  function label(item){if(item.title)return item.title;var a=document.createElement('a');a.href=item.url;return a.hostname;}
  function make(tag,cls,text){var el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;}
  function button(text,fn){var b=make('button','secondary',text);b.type='button';b.setAttribute('data-focusable','');b.onclick=fn;return b;}
  function list(){
    var box=$('favorites');box.textContent='';$('favoriteCount').textContent=favorites.length+' / 16';
    favorites.forEach(function(item,i){
      var row=make('div','favorite');var b=button(label(item),function(){openItem(item);});
      b.id='fav-'+i;row.appendChild(b);
      row.appendChild(button(word('إزالة','Remove'),function(){if(persist(favorites.filter(function(_,index){return index!==i;}))){list();($('fav-'+Math.min(i,favorites.length-1))||$('saveUrl')).focus();announce('أُزيل الرابط من المفضلة.','Favorite removed.');}}));
      box.appendChild(row);
    });
    if(!favorites.length)box.appendChild(make('p','hint',word('لم تحفظ روابط بعد.','No saved links yet.')));
  }
  function localize(){
    document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';document.title=word('رِواق — وسائطي','Riwaq — My media');
    for(var i=0;i<langNodes.length;i++){var el=langNodes[i],key=el.getAttribute('data-i18n');if(!original[key])original[key]=el.textContent;el.textContent=en?english[key]:original[key];}
    $('language').textContent=en?'العربية':'English';
    $('home').href=$('viewerHome').href='../index.html?lang='+(en?'en':'ar');
    $('seek').setAttribute('aria-label',word('موضع التشغيل','Playback position'));
    list();
  }
  function selectKind(kind){
    type=kind;var buttons=document.querySelectorAll('[data-kind]');
    for(var i=0;i<buttons.length;i++){var on=buttons[i].getAttribute('data-kind')===kind;buttons[i].setAttribute('aria-checked',String(on));buttons[i].className=on?'kind is-selected':'kind';}
  }
  function direct(){
    var url=secureUrl($('sourceUrl').value.trim());
    if(!url){announce('أدخل رابط ملف HTTPS صالحًا.','Enter a valid HTTPS file link.');return null;}
    return {url:url,kind:type,title:$('sourceTitle').value.trim().slice(0,60)};
  }
  function release(){
    if(!playing)return;
    var element=playing;playing=null;element.onerror=element.onload=element.onloadedmetadata=element.ontimeupdate=element.onplay=element.onpause=element.onended=null;
    if(element.pause)element.pause();element.removeAttribute('src');if(element.load)element.load();
    $('stage').textContent='';
  }
  function clock(n){if(!isFinite(n)||n<0)return '–';n=Math.floor(n);return Math.floor(n/60)+':'+('0'+n%60).slice(-2);}
  function updateTime(){
    if(!playing||!playing.pause)return;
    var total=playing.duration,now=playing.currentTime;
    $('elapsed').textContent=clock(now);$('duration').textContent=clock(total);
    $('seek').disabled=!(isFinite(total)&&total>0);
    if(!$('seek').disabled)$('seek').value=Math.round(1000*now/total);
    setText('togglePlay',playing.paused?'تشغيل':'إيقاف مؤقت',playing.paused?'Play':'Pause');
  }
  function play(){
    if(!playing||!playing.play)return;
    var media=playing;
    try{var result=media.play();if(result&&typeof result.catch==='function')result.catch(function(){if(playing===media)setText('playerStatus','اضغط تشغيل للبدء أو تحقق من صيغة الملف.','Press Play to start, or check the file format.');});}catch(e){setText('playerStatus','تعذّر بدء التشغيل.','Could not start playback.');}
  }
  function show(item){
    release();current=item;
    var image=item.kind==='image',media=make(image?'img':item.kind);playing=media;
    $('transport').hidden=image;$('gallery').hidden=!image||gallery.length<2;
    $('imagePosition').textContent=(position+1)+' / '+gallery.length;
    $('viewerTitle').textContent=item.title||word('وسائطي','My media');$('mediaInfo').textContent='';
    setText('playerStatus','جارٍ فتح الملف…','Opening file…');
    media.onerror=function(){if(media!==playing)return;setText('playerStatus','تعذّر فتح الملف. تحقق من الرابط أو رمز المشاركة ونوع الوسائط، فقد لا يدعم الجهاز ترميز الملف.','Could not open the file. Check the link, sharing code and media type. The codec might be unsupported.');};
    if(image){media.alt=item.title||word('صورة','Photo');media.onload=function(){if(media===playing){$('mediaInfo').textContent=media.naturalWidth+' × '+media.naturalHeight;$('playerStatus').textContent='';}};}
    else{
      media.preload='metadata';media.onloadedmetadata=function(){if(media!==playing)return;$('playerStatus').textContent='';updateTime();if(media.videoWidth)$('mediaInfo').textContent=media.videoWidth+' × '+media.videoHeight;};
      media.ontimeupdate=media.onplay=media.onpause=media.onended=updateTime;
    }
    $('stage').appendChild(media);media.src=item.url;if(!image)play();
  }
  function openItem(item){
    opener=document.activeElement;
    gallery=[];position=0;
    if(item.kind==='image'){gallery=favorites.filter(function(x){return x.kind==='image';});for(var i=0;i<gallery.length;i++){if(gallery[i].url===item.url){position=i;break;}}if(!gallery[position]||gallery[position].url!==item.url){gallery=[item].concat(gallery);position=0;}}
    $('library').hidden=true;$('viewer').hidden=false;
    try{history.pushState({riwaqViewer:true},'',location.pathname+location.search+'#playing');}catch(e){}
    show(item);$('closeViewer').focus();
  }
  function hide(){
    release();current=null;gallery=[];$('viewer').hidden=true;$('library').hidden=false;
    if(opener&&document.contains(opener))opener.focus();else $('home').focus();
  }
  function closeViewer(){if($('viewer').hidden)return;if(history.state&&history.state.riwaqViewer)history.back();else hide();}
  function skip(amount){if(!playing||!isFinite(playing.duration))return;try{playing.currentTime=Math.max(0,Math.min(playing.duration,playing.currentTime+amount));}catch(e){}}
  function slide(amount){if(!gallery.length)return;position=(position+amount+gallery.length)%gallery.length;show(gallery[position]);}
  $('closeViewer').onclick=$('stop').onclick=closeViewer;
  $('previousImage').onclick=function(){slide(-1);};$('nextImage').onclick=function(){slide(1);};
  $('skipBack').onclick=function(){skip(-10);};$('skipForward').onclick=function(){skip(10);};
  $('togglePlay').onclick=function(){if(playing&&playing.pause){if(playing.paused)play();else playing.pause();}};
  $('seek').onchange=function(){if(playing&&isFinite(playing.duration)){try{playing.currentTime=playing.duration*Number(this.value)/1000;}catch(e){}}};
  $('playUrl').onclick=function(){var item=direct();if(item)openItem(item);};
  $('saveUrl').onclick=function(){
    var item=direct();if(!item)return;var rows=favorites.filter(function(x){return x.url!==item.url||x.kind!==item.kind;});
    if(rows.length>=16){announce('المفضلة ممتلئة. أزل رابطًا أولًا.','Favorites are full. Remove a link first.');return;}
    if(persist([item].concat(rows))){list();announce('حُفظ الرابط.','Link saved.');}
  };
  $('playCode').onclick=function(){var url=shareUrl($('computerCode').value.trim(),type);if(!url){announce('أدخل الأرقام الستة الظاهرة على الكمبيوتر.','Enter all six digits shown on the computer.');return;}openItem({url:url,kind:type,title:word('من الكمبيوتر','From computer')});};
  var kinds=document.querySelectorAll('[data-kind]');
  for(var i=0;i<kinds.length;i++)kinds[i].onclick=function(){selectKind(this.getAttribute('data-kind'));};
  $('language').onclick=function(){en=!en;try{history.replaceState(history.state,'',location.pathname+'?lang='+(en?'en':'ar'));}catch(e){}localize();};
  window.addEventListener('popstate',function(){if(!$('viewer').hidden)hide();});
  window.addEventListener('pagehide',release);
  document.addEventListener('visibilitychange',function(){if(document.hidden&&playing&&playing.pause)playing.pause();});
  document.addEventListener('keydown',function(e){
    var key=e.keyCode,active=document.activeElement,form=active&&active.tagName==='INPUT';
    if((key===461||key===27)&&!form){e.preventDefault();if(!$('viewer').hidden)closeViewer();else location.href=$('home').href;return;}
    if(key<37||key>40||!active||form&&(key===37||key===39))return;
    var panel=$('viewer').hidden?$('library'):$('viewer'),all=panel.querySelectorAll('[data-focusable]'),rect=active.getBoundingClientRect(),score=Infinity,next=null;
    for(var j=0;j<all.length;j++){var el=all[j],r=el.getBoundingClientRect();if(el===active||el.disabled||!r.width||!r.height)continue;
      var dx=(r.left+r.right-rect.left-rect.right)/2,dy=(r.top+r.bottom-rect.top-rect.bottom)/2;
      var horizontal=key===37||key===39,main=key===37?-dx:key===39?dx:key===38?-dy:dy;
      var overlap=horizontal?(r.top<rect.bottom&&r.bottom>rect.top):(r.left<rect.right&&r.right>rect.left);
      var cost=main+2.5*Math.abs(horizontal?dy:dx)+(overlap?0:1200);
      if(main>3&&cost<score){score=cost;next=el;}
    }if(next){e.preventDefault();next.focus();}
  });
  loadFavorites();localize();$('home').focus();
}());
