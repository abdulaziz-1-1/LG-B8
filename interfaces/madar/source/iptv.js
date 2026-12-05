(function (w, d) {
  'use strict';
  var data = w.B8LiveTV;
  var storageKey = 'lg.b8.iptv.v1';
  var dictionary = {
    ar:{
      title:'قنوات IPTV', close:'الرئيسية', channels:'كل القنوات', guide:'دليل البرامج', favorites:'المفضلة',
      settings:'مصدر القنوات', prev:'الصفحة السابقة', next:'الصفحة التالية', backChannel:'القناة السابقة',
      nextChannel:'القناة التالية', star:'أضف للمفضلة', unstar:'في المفضلة ★', expand:'تكبير العرض', shrink:'تصغير العرض',
      setup:'إضافة مصدر IPTV', playlist:'رابط قائمة القنوات (M3U)', xmltv:'رابط دليل البرامج (XMLTV) · اختياري',
      load:'حفظ وتحميل', cancel:'رجوع', addSource:'أضف رابط قائمة القنوات من «مصدر القنوات».',
      pick:'اختر قناة واضغط موافق لبدء المشاهدة.', emptyFavorites:'أضف قناة للمفضلة من زر «أضف للمفضلة».',
      emptyGuide:'جدول هذه القناة غير متاح.', loading:'أحمّل قائمة القنوات…', loadingGuide:'أحمّل دليل البرامج…',
      link:'أدخل رابط HTTP أو HTTPS كاملًا.', listError:'تعذّر تحميل قائمة القنوات أو قراءتها. تحقق من الرابط والاتصال.',
      guideError:'القنوات متاحة. تعذّر تحميل دليل البرامج.', noGuide:'القنوات جاهزة. أضف رابط XMLTV لعرض البرامج.',
      noChannels:'القائمة لا تحتوي قنوات قابلة للفتح.', hlsInstead:'هذا رابط بث. أدخل رابط قائمة القنوات (M3U).',
      connecting:'أفتح القناة…', failed:'تعذّر تشغيل القناة. جرّب قناة أخرى أو أعد فتحها.',
      ended:'انتهى البث. اضغط موافق على القناة لإعادة تشغيلها.', now:'الآن', nextShow:'بعده', pause:'البث متوقف. اختر القناة للعودة.',
      progress:'تقدّم البرنامج', schedule:'جدول القناة'
    },
    en:{
      title:'IPTV channels', close:'Home', channels:'All channels', guide:'Program guide', favorites:'Favorites',
      settings:'Channel source', prev:'Previous page', next:'Next page', backChannel:'Previous channel',
      nextChannel:'Next channel', star:'Add favorite', unstar:'Favorited ★', expand:'Expand video', shrink:'Shrink video',
      setup:'Add an IPTV source', playlist:'Channel playlist URL (M3U)', xmltv:'Program guide URL (XMLTV) · optional',
      load:'Save and load', cancel:'Back', addSource:'Add a playlist URL in Channel source.',
      pick:'Select a channel and press OK to watch.', emptyFavorites:'Select a channel and choose Add favorite.',
      emptyGuide:'No schedule available for this channel.', loading:'Loading channels…', loadingGuide:'Loading the program guide…',
      link:'Enter a complete HTTP or HTTPS URL.', listError:'Could not read the playlist. Check the URL and connection.',
      guideError:'Channels are ready. Could not load the program guide.', noGuide:'Channels are ready. Add an XMLTV URL for the program guide.',
      noChannels:'The playlist has no playable channels.', hlsInstead:'This is a stream URL. Enter an M3U channel playlist URL.',
      connecting:'Opening channel…', failed:'Could not play this channel. Select it again or try another.',
      ended:'This stream ended. Select the channel to restart.', now:'Now', nextShow:'Next', pause:'Playback stopped. Select the channel to return.',
      progress:'Program progress', schedule:'Channel schedule'
    }
  };
  function get(id) { return d.getElementById('iptv-' + id); }
  function write(id, value) { get(id).textContent = value; }
  var panel = d.getElementById('iptv'), config = get('config'), video = get('video');
  var rows = [], guide = Object.create(null), mode = 'channels', page = 0, pageSize = 8;
  var current = null, selected = null, tuneTimer, mediaRevision = 0, locale = 'ar';
  var loadRevision = 0, pending = null, lastLoad = 0;
  var settings = {playlist:'',xmltv:'',favorites:[],last:''};
  function t(key) { return dictionary[locale][key]; }
  try {
    var saved = JSON.parse(w.localStorage.getItem(storageKey) || '{}') || {};
    settings.playlist = data.sourceUrl(saved.playlist) || '';
    settings.xmltv = data.sourceUrl(saved.xmltv) || '';
    settings.favorites = Array.isArray(saved.favorites) ? saved.favorites.filter(function (key) {
      return typeof key==='string' && key.length<=1024;
    }).slice(0,300) : [];
    settings.last = typeof saved.last==='string' && saved.last.length<=1024 ? saved.last : '';
  } catch (ignored) {}
  function save() {
    try { w.localStorage.setItem(storageKey,JSON.stringify(settings)); } catch (ignored) {}
  }
  function element(tag, className, value) {
    var node = d.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }
  function byKey(key) {
    return rows.filter(function (channel) { return channel.key===key; })[0] || null;
  }
  function isFavorite(channel) { return channel && settings.favorites.indexOf(channel.key)!==-1; }
  function listing() { return mode==='favorites' ? rows.filter(isFavorite) : rows; }
  function activeIndex(items, channel) {
    return channel ? items.findIndex(function (item) { return item.key===channel.key; }) : -1;
  }
  function focusedKey() { return d.activeElement && d.activeElement.getAttribute('data-channel-key'); }
  function position(channel) {
    var index = activeIndex(listing(),channel);
    if (index >= 0) page = Math.floor(index / pageSize);
  }
  function programLabel(channel, instant) {
    return data.nowAndNext(guide,channel,instant).now;
  }
  function renderList(restoreKey) {
    var list = get('list'), items = listing();
    var pages = Math.max(1,Math.ceil(items.length/pageSize));
    page = Math.min(pages-1,Math.max(0,page));
    list.textContent = '';
    var restore = null;
    var instant = Date.now();
    items.slice(page*pageSize,(page+1)*pageSize).forEach(function (channel) {
      var button = element('button','iptv-channel');
      var program = programLabel(channel,instant);
      button.type = 'button';
      button.setAttribute('data-channel',channel.guideId || channel.ordinal);
      button.setAttribute('data-channel-key',channel.key);
      button.setAttribute('data-tuned',String(!!current && current.key===channel.key));
      button.appendChild(element('span','iptv-num',channel.number));
      var name = element('span','iptv-name',channel.title+(isFavorite(channel)?' ★':''));
      name.dir = 'auto';
      button.appendChild(name);
      button.appendChild(element('span','iptv-now',program ? program.title : channel.group));
      button.onfocus = function () {
        selected = channel;
        if (mode==='guide' || !current) renderProgram();
        else renderStar();
      };
      button.onclick = function () { tune(channel); };
      list.appendChild(button);
      if (channel.key===restoreKey) restore = button;
    });
    if (mode==='favorites' && !items.length) list.appendChild(element('p','iptv-list-note',t('emptyFavorites')));
    get('pages').hidden = pages === 1;
    get('prev').disabled = page===0;
    get('next').disabled = page+1>=pages;
    write('page',(page+1)+' / '+pages);
    if (restore) restore.focus();
  }
  function guideChannel() { return (mode==='guide' && selected) || current || selected; }
  function renderStar() {
    var channel = guideChannel();
    var favorite = !!isFavorite(channel);
    get('star').disabled = !channel;
    get('star').setAttribute('aria-pressed',String(favorite));
    write('star',t(favorite?'unstar':'star'));
  }
  function clock(time) {
    return new Date(time).toLocaleTimeString(locale==='ar'?'ar-SA':'en-GB',{hour:'2-digit',minute:'2-digit'});
  }
  function renderProgram() {
    var featured = current || selected;
    var channel = guideChannel();
    var currentTime = Date.now();
    var airing = featured ? data.nowAndNext(guide,featured,currentTime) : {};
    var progress = get('progress');
    var pieces = [];
    if (airing.now) pieces.push(t('now')+' · '+airing.now.title);
    if (airing.next) pieces.push(t('nextShow')+' · '+airing.next.title);
    write('tuned',featured ? featured.title : '');
    write('program',pieces.join('   /   '));
    progress.hidden = !airing.now;
    if (airing.now) progress.value = (currentTime-airing.now.start)*100/(airing.now.stop-airing.now.start);
    var grid = get('schedule');
    var guideView = get('guide-details');
    guideView.hidden = mode!=='guide';
    grid.textContent = '';
    if (!guideView.hidden) {
      write('schedule-title',channel ? t('schedule')+' · '+channel.title : t('schedule'));
      var schedule = channel ? data.schedule(guide,channel,currentTime,5) : {now:null,upcoming:[]};
      var shows = schedule.now ? [schedule.now].concat(schedule.upcoming) : schedule.upcoming;
      shows.forEach(function (show) {
        var line = element('p','iptv-show');
        line.appendChild(element('time','',clock(show.start)));
        line.appendChild(element('strong','',show.title));
        grid.appendChild(line);
      });
      if (!shows.length) grid.appendChild(element('p','iptv-show',t('emptyGuide')));
    }
    renderStar();
  }
  function renderMode() {
    ['channels','guide','favorites'].forEach(function (name) {
      get(name).setAttribute('aria-pressed',String(mode===name));
    });
    get('channel-prev').disabled = !listing().length;
    get('channel-next').disabled = !listing().length;
    get('expand').disabled = !current;
    write('expand',t(panel.getAttribute('data-expanded')==='true'?'shrink':'expand'));
    renderProgram();
  }
  function changeMode(next) {
    mode = next;
    page = 0;
    var items = listing();
    selected = activeIndex(items,current) >= 0 ? current : items[0] || null;
    position(selected);
    renderList();
    renderMode();
  }
  function changeFavorite() {
    var channel = guideChannel();
    if (!channel) return;
    var index = settings.favorites.indexOf(channel.key);
    if (index < 0) {
      settings.favorites.unshift(channel.key);
      settings.favorites = settings.favorites.slice(0,300);
    } else settings.favorites.splice(index,1);
    save();
    if (mode==='favorites' && index>=0) {
      selected = listing()[0] || null;
      if (!selected) get('favorites').focus();
      position(selected);
    }
    renderList();
    renderMode();
  }
  function showPlayer(message) {
    write('empty',message);
    get('empty').hidden = !message;
  }
  function stop() {
    mediaRevision++;
    clearTimeout(tuneTimer);
    video.pause();
    if (video.hasAttribute('src') || video.firstChild) {
      video.removeAttribute('src');
      video.textContent = '';
      video.load();
    }
    current = null;
  }
  function tune(channel) {
    var restoreKey = focusedKey();
    stop();
    current = selected = channel;
    position(channel);
    renderList(restoreKey);
    renderMode();
    showPlayer(t('connecting'));
    var revision = mediaRevision;
    function failed() {
      if (revision===mediaRevision && current) {
        clearTimeout(tuneTimer);
        showPlayer(t('failed'));
      }
    }
    var url = channel.stream;
    if (/\.m3u8(?:$|[?#])/i.test(url) || /[?&]output=m3u8(?:$|[&#])/i.test(url)) {
      var source = element('source');
      var mime = 'application/vnd.apple.mpegurl';
      source.type = /\.m3u8(?:$|[?#])/i.test(url) ? mime :
        mime+';mediaOption='+encodeURI(JSON.stringify({mediaTransportType:'HLS'}));
      source.src = url;
      source.onerror = failed;
      video.appendChild(source);
    } else video.src = url;
    video.load();
    tuneTimer = setTimeout(failed,22000);
    var playback = video.play();
    if (playback && playback.catch) playback.catch(failed);
  }
  video.addEventListener('playing',function () {
    if (!current || panel.hidden || d.hidden || video.paused) return;
    clearTimeout(tuneTimer);
    if (settings.last!==current.key) {
      settings.last = current.key;
      save();
    }
    showPlayer('');
  });
  video.addEventListener('error',function () {
    if (current && video.error) {
      clearTimeout(tuneTimer);
      showPlayer(t('failed'));
    }
  });
  video.addEventListener('ended',function () { if (current) showPlayer(t('ended')); });
  function step(direction) {
    var items = listing();
    if (!items.length) return;
    var index = activeIndex(items,current);
    if (index < 0) index = direction > 0 ? -1 : 0;
    var next = items[(items.length+index+direction)%items.length];
    if (next!==current || video.paused) tune(next);
  }
  function setExpanded(expanded) {
    panel.setAttribute('data-expanded',String(expanded));
    renderMode();
    if (!d.hidden && !get('expand').disabled) get('expand').focus();
  }
  function download(url, limit) {
    return new Promise(function (resolve,reject) {
      var xhr = new XMLHttpRequest();
      pending = xhr;
      xhr.open('GET',url,true);
      xhr.timeout = 18000;
      xhr.onprogress = function (event) {
        if (event.loaded > limit*4) xhr.abort();
      };
      xhr.onload = function () {
        if (pending===xhr) pending=null;
        if (xhr.status<200 || xhr.status>=300 || xhr.responseText.length>limit) reject(Error('read'));
        else resolve({text:xhr.responseText,base:data.sourceUrl(xhr.responseURL) || url});
      };
      xhr.onerror = xhr.ontimeout = xhr.onabort = function () {
        if (pending===xhr) pending=null;
        reject(Error('read'));
      };
      xhr.send();
    });
  }
  function abortLoad() {
    loadRevision++;
    if (pending) pending.abort();
  }
  function sources(playlist, xmltv, edit) {
    abortLoad();
    lastLoad = 0;
    var revision = loadRevision;
    var status = edit ? 'setup-status' : 'status';
    write(status,t('loading'));
    if (edit) get('load').disabled = true;
    download(playlist,2*1024*1024).then(function (response) {
      if (revision!==loadRevision) return;
      var result = data.parsePlaylist(response.text,{baseUrl:response.base});
      if (!result.channels.length) throw Error('noChannels');
      var same = settings.playlist===playlist && settings.xmltv===xmltv;
      var hadChannel = current && current.key;
      if (!same) {
        stop();
        guide = Object.create(null);
        settings.last = '';
      }
      rows = result.channels.map(function (channel,index) {
        channel.ordinal = String(index+1);
        channel.number = channel.number || channel.ordinal;
        return channel;
      });
      if (hadChannel && same && !byKey(hadChannel)) stop();
      settings.playlist = playlist;
      settings.xmltv = xmltv;
      save();
      closeConfig(false);
      selected = byKey(settings.last) || current || listing()[0];
      position(selected);
      renderList();
      renderMode();
      if (!current) showPlayer(t('pick'));
      if (edit) focusChannel(selected);
      var url = xmltv || result.guideUrl;
      if (!url) { lastLoad=Date.now(); write('status',t('noGuide')); return; }
      write('status',t('loadingGuide'));
      var channelIds = rows.map(function (channel) { return channel.guideId; });
      download(url,5*1024*1024).then(function (response) {
        if (revision!==loadRevision) return;
        guide = data.parseGuide(response.text,{channelIds:channelIds,language:locale});
        lastLoad = Date.now();
        write('status','');
        renderList(focusedKey());
        renderMode();
      }).catch(function () { if (revision===loadRevision) write('status',t('guideError')); });
    }).catch(function (error) {
      if (revision!==loadRevision) return;
      var reason = error.message;
      write(status,t(reason==='hls-stream-is-not-a-channel-list'?'hlsInstead':reason==='noChannels'?'noChannels':'listError'));
      get('load').disabled = false;
      if (edit && !config.hidden) get('load').focus();
    });
  }
  function focusChannel(channel) {
    if (channel) {
      var buttons = get('list').children;
      for (var i=0;i<buttons.length;i++) {
        if (buttons[i].getAttribute('data-channel-key')===channel.key) { buttons[i].focus(); return; }
      }
    }
    get('settings').focus();
  }
  function openConfig() {
    write('setup-status','');
    get('playlist').value = settings.playlist;
    get('xmltv').value = settings.xmltv;
    get('load').disabled = false;
    config.hidden = false;
    get('playlist').focus();
  }
  function closeConfig(cancel) {
    if (config.hidden) return;
    if (cancel && get('load').disabled) abortLoad();
    config.hidden = true;
    get('load').disabled = false;
    if (cancel) get('settings').focus();
  }
  config.querySelector('form').onsubmit = function (event) {
    event.preventDefault();
    if (get('load').disabled) return;
    var playlist = data.sourceUrl(get('playlist').value.trim());
    var xmlInput = get('xmltv').value.trim();
    var xmltv = data.sourceUrl(xmlInput);
    if (!playlist || (xmlInput && !xmltv)) { write('setup-status',t('link')); return; }
    sources(playlist,xmltv || '',true);
  };
  function setLanguage() {
    var ids = {title:'title',close:'close',channels:'channels',guide:'guide',favorites:'favorites',
      settings:'settings',prev:'prev',next:'next','channel-prev':'backChannel','channel-next':'nextChannel',
      'config-title':'setup','playlist-label':'playlist','xmltv-label':'xmltv',load:'load',cancel:'cancel'};
    Object.keys(ids).forEach(function (id) { write(id,t(ids[id])); });
    get('progress').setAttribute('aria-label',t('progress'));
  }
  function open(language) {
    locale = language;
    setLanguage();
    panel.hidden = false;
    mode = 'channels';
    page = 0;
    selected = byKey(settings.last) || rows[0] || null;
    position(selected);
    renderList();
    renderMode();
    showPlayer(t(settings.playlist?'pick':'addSource'));
    write('status','');
    focusChannel(selected);
    if (settings.playlist && (!rows.length || Date.now()-lastLoad > 1800000)) {
      sources(settings.playlist,settings.xmltv,false);
    }
  }
  function close() {
    if (panel.hidden) return;
    abortLoad();
    closeConfig(false);
    panel.hidden = true;
    panel.setAttribute('data-expanded','false');
    stop();
    d.getElementById('open-iptv').focus();
  }
  function pageBy(delta) {
    page+=delta;
    renderList();
    focusChannel(listing()[page*pageSize]);
  }
  function handleKey(code, event) {
    if (code===461 || code===27) {
      if (!config.hidden && d.activeElement.tagName==='INPUT') get('load').focus();
      else if (!config.hidden) closeConfig(true);
      else if (panel.getAttribute('data-expanded')==='true') setExpanded(false);
      else close();
      return true;
    }
    if (!config.hidden) return false;
    var expanded = panel.getAttribute('data-expanded')==='true';
    if (code===33 || code===34 || (expanded && (code===38 || code===40))) {
      if (!event.repeat) step(code===33 || code===40 ? 1 : -1);
      return true;
    }
    if ((code===38 || code===40) && focusedKey()) {
      var items = listing();
      var index = activeIndex(items,byKey(focusedKey()))+(code===40?1:-1);
      if (index<0 || index>=items.length) return false;
      if (Math.floor(index/pageSize)!==page) { page=Math.floor(index/pageSize); renderList(); }
      focusChannel(items[index]);
      return true;
    }
    return false;
  }
  get('close').onclick = close;
  get('settings').onclick = openConfig;
  get('cancel').onclick = function () { closeConfig(true); };
  ['channels','guide','favorites'].forEach(function (name) {
    get(name).onclick = function () { changeMode(name); };
  });
  get('prev').onclick = function () { pageBy(-1); };
  get('next').onclick = function () { pageBy(1); };
  get('channel-prev').onclick = function () { step(-1); };
  get('channel-next').onclick = function () { step(1); };
  get('star').onclick = changeFavorite;
  get('expand').onclick = function () { setExpanded(panel.getAttribute('data-expanded')!=='true'); };
  d.addEventListener('visibilitychange',function () {
    if (d.hidden && !panel.hidden && current) {
      stop();
      setExpanded(false);
      showPlayer(t('pause'));
    }
  });
  setInterval(function () {
    if (panel.hidden || d.hidden || !config.hidden) return;
    renderList(focusedKey());
    renderProgram();
  },30000);
  w.B8IPTV = {
    open:open, close:close, handleKey:handleKey,
    isOpen:function () { return !panel.hidden; },
    focusScope:function () { return config.hidden ? panel : config; }
  };
}(window,document));
