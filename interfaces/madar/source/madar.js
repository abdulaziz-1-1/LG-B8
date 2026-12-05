(function (w, d) {
  'use strict';
  var tv = w.MadarTV;
  var labels = {
    ar:{featured:'شاهد', apps:'التطبيقات', inputs:'مداخل التلفزيون', tools:'أدوات سريعة', fallback:'آخر قراءة من التلفزيون', available:'جاهز للتعيين كرئيسية', selected:'واجهة Home', preview:'معاينة الكمبيوتر', waiting:'أقرأ حالة التلفزيون…', disconnected:'غير موصول', connected:'متصل', unknown:'', home:'تعيين زر Home', lg:'العودة لواجهة LG', reload:'تحديث القائمة', down:'خفض الصوت', up:'رفع الصوت', error:'تعذّر تنفيذ الأمر على التلفزيون', view:'البث التلفزيوني', open:'افتح', empty:'ما ظهرت تطبيقات في القائمة', detail:'وصول مباشر إلى المحتوى والمداخل', hold:'مطوّل للمفضلة', add:'أُضيف إلى المفضلة', remove:'أُزيل من المفضلة'},
    en:{featured:'Watch', apps:'Apps', inputs:'TV inputs', tools:'Quick controls', fallback:'Last read from TV', available:'Ready to become Home', selected:'Home launcher', preview:'Computer preview', waiting:'Reading the TV…', disconnected:'Disconnected', connected:'Connected', unknown:'', home:'Set Home button', lg:'Restore LG Home', reload:'Refresh lists', down:'Volume down', up:'Volume up', error:'The TV declined the action', view:'Live TV', open:'Open', empty:'The TV returned no apps', detail:'Direct access to apps and inputs', hold:'Hold for favorites', add:'Added to favorites', remove:'Removed from favorites'}
  };
  var language = 'ar', session = 'family', state, holdTimer, held = false, heldOn = null, noticeTimer, request = 0;
  var sessions = {
    family:{name:['العائلة','Family'], hint:['',''], favorites:[], last:''},
    cinema:{name:['سينما','Cinema'], hint:['أفلام ومسلسلات وبث تلفزيوني','Movies, series and live TV'], favorites:[], last:''},
    games:{name:['ألعاب','Games'], hint:['ألعاب التلفزيون ومداخل الأجهزة','TV games and console inputs'], favorites:[], last:''}
  };
  labels.ar.live = 'بيانات التلفزيون مباشرة';
  labels.ar.partial = 'بعض القوائم من آخر قراءة';
  labels.en.live = 'Live TV data';
  labels.en.partial = 'Some lists from last read';
  var storeKey = 'madar.b8.prefs.v1';
  var seed = w.MadarSeed || {apps:[],inputs:[]};
  try {
    var stored = JSON.parse(w.localStorage.getItem(storeKey) || '{}');
    language = stored.language === 'en' ? 'en' : 'ar';
    session = Object.prototype.hasOwnProperty.call(sessions,stored.session) ? stored.session : 'family';
    var preferences = stored.sessions || {};
    Object.keys(sessions).forEach(function (key) {
      var saved = preferences[key] || {};
      var oldFavorites = key==='family' ? stored.favorites : [];
      var items = Array.isArray(saved.favorites) ? saved.favorites : oldFavorites;
      sessions[key].favorites = Array.isArray(items) ? items.filter(validAppId).slice(0,48) : [];
      sessions[key].last = validAppId(saved.last) ? saved.last : '';
    });
  } catch (ignored) {}
  function get(key) { return d.getElementById(key); }
  function write(key, value) { var node=get(key); if (node) node.textContent = value; }
  function t(key) { return labels[language][key]; }
  function validAppId(value) { return typeof value==='string' && /^[a-zA-Z0-9._-]{1,120}$/.test(value); }
  function save() {
    var preferences = {};
    Object.keys(sessions).forEach(function (key) {
      preferences[key] = {favorites:sessions[key].favorites,last:sessions[key].last};
    });
    try {
      w.localStorage.setItem(storeKey,JSON.stringify({language:language,session:session,sessions:preferences}));
    } catch (ignored) {}
  }
  function notify(message) {
    var n = get('notice');
    if (!n) return;
    n.textContent = message; n.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () { n.hidden = true; }, 2700);
  }
  function updateClock() {
    var n = new Date();
    var h = n.getHours();
    var period = h < 5 || h >= 19 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : 'sunset';
    var scene = session==='family' ? session+'-'+period : session;
    if (d.documentElement.getAttribute('data-light') !== scene) {
      d.documentElement.setAttribute('data-light',scene);
      if (session==='family') w.paintOasis(get('oasis'),period);
      else w.paintSession(get('oasis'),session);
    }
    write('greeting',session==='family' ?
      (language === 'ar' ? (h<5?'ليلة هادئة':h<12?'صباح الخير':h<17?'يا هلا بالبيت':'مساء الخير') :
      (h<5?'A quiet night':h<12?'Good morning':h<17?'Welcome home':'Good evening')) :
      sessions[session].name[language==='ar' ? 0 : 1]);
    try { write('today', n.toLocaleDateString(language==='ar'?'ar-SA':'en-GB',{weekday:'long',month:'long',day:'numeric'})); } catch (ignored) {}
    var options = { hour:'2-digit',minute:'2-digit' };
    try { write('clock', n.toLocaleTimeString(language === 'ar' ? 'ar-SA' : 'en-US', options)); }
    catch (ignored) { write('clock', n.toTimeString().slice(0,5)); }
  }
  function element(tag, className, text) {
    var value = d.createElement(tag);
    if (className) value.className = className;
    if (text) value.textContent = text;
    return value;
  }
  function trigger(run) {
    try { var result = run(); if (result && result.catch) result.catch(function () { notify(t('error')); }); }
    catch (ignored) { notify(t('error')); }
  }
  function tile(box, zone, key, mark, name, detail, run, favorite) {
    var button = element('button', zone === 'featured' ? 'spotlight-action' : 'tile');
    button.type = 'button';
    button.setAttribute('data-zone',zone);
    button.setAttribute('data-key',key);
    if (favorite) { button.setAttribute('data-app',favorite); button.title = t('hold'); }
    if (sessions[session].favorites.indexOf(favorite) !== -1) button.setAttribute('data-favorite','true');
    var symbol = element('span','tile-icon',mark);
    symbol.setAttribute('aria-hidden','true');
    button.appendChild(symbol);
    var copy = element('span','tile-copy');
    copy.appendChild(element('strong','tile-name',name));
    if (detail) copy.appendChild(element('span','tile-detail',detail));
    button.appendChild(copy);
    button.onclick = function () { if (!held) trigger(run); };
    box.appendChild(button);
  }
  function byFocusKey(key) {
    var buttons = d.querySelectorAll('[data-key]');
    for (var i=0;i<buttons.length;i++) if (buttons[i].getAttribute('data-key') === key) return buttons[i];
    return null;
  }
  function watchPriority(app) {
    var names = [/^netflix$/i, /^youtube$/i, /شاهد|shahid/i, /^stc tv$/i, /^prime video$/i,
      /^disney\+$/i, /^apple tv$/i, /^plex$/i, /^ibo player$/i, /iptv/i];
    for (var i=0; i<names.length; i++) if (names[i].test(app.title)) return i;
    return names.length;
  }
  function sessionPriority(app) {
    if (session==='cinema') {
      var cinemaNames = [/netflix/i, /شاهد|shahid/i, /^prime video$/i, /^disney\+$/i,
        /^apple tv$/i, /^watch it$/i, /^stc tv$/i, /jellyfin|plex|iptv/i];
      for (var i=0;i<cinemaNames.length;i++) if (cinemaNames[i].test(app.title)) return i;
      return cinemaNames.length+watchPriority(app);
    }
    if (session!=='games') return watchPriority(app);
    if (/2048/.test(app.id)) return 0;
    if (/moonlight|limelight/.test(app.id)) return 1;
    if (/game|pinball|retroarch|scummvm/i.test(app.id)) return 2;
    return 3+watchPriority(app);
  }
  function openEntry(entry) {
    var owner = sessions[session];
    return tv.launch(entry).then(function (reply) {
      owner.last = entry.id;
      save();
      return reply;
    });
  }
  function chooseSession(key) {
    if (session === key) return;
    session = key;
    save();
    render();
    resetAppRail();
  }
  function resetAppRail() {
    var row = get('apps'), first = row.querySelector('button');
    if (!first) return;
    row.scrollLeft = 0;
    var edge = row.getBoundingClientRect();
    var card = first.getBoundingClientRect();
    // Older webOS uses the opposite origin for RTL horizontal scrolling.
    if (card.right > edge.right || card.left < edge.left) row.scrollLeft = row.scrollWidth;
  }
  function render() {
    var active = d.activeElement, key = active && active.getAttribute('data-key');
    var apps = get('apps'), inputs = get('inputs'), tools = get('tools'), featured = get('featured');
    d.documentElement.lang = language;
    d.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    d.documentElement.setAttribute('data-session',session);
    d.title = 'LG B8';
    write('brand',d.title);
    get('session-tabs').setAttribute('aria-label',language==='ar'?'أوضاع الاستخدام':'Home modes');
    Object.keys(sessions).forEach(function (id) {
      write('session-'+id,sessions[id].name[language==='ar'?0:1]);
      get('session-'+id).setAttribute('aria-pressed',String(id===session));
    });
    write('scene-summary',sessions[session].hint[language==='ar'?0:1]);
    write('app-title',session==='games' ? (language==='ar'?'الألعاب والتطبيقات':'Games and apps') : t('apps'));
    write('favorite-hint',language==='ar'?'رقم لفتح التطبيق · ضغطة مطوّلة لمفضلة الوضع':'Press a number to open · Hold OK to pin to this mode');
    write('input-title',t('inputs'));
    write('tool-title',t('tools'));
    write('status',t(state.mode));
    write('lang',language === 'ar' ? 'English' : 'العربية');
    write('open-store',language === 'ar' ? 'متجر التطبيقات' : 'App store');
    write('open-iptv',language === 'ar' ? 'قنوات IPTV' : 'IPTV channels');
    apps.textContent = inputs.textContent = tools.textContent = featured.textContent = '';
    var all = state.apps.slice();
    var favorites = sessions[session].favorites;
    all.sort(function(a,b) {
      var ai=favorites.indexOf(a.id), bi=favorites.indexOf(b.id);
      if (ai<0) ai=999;
      if (bi<0) bi=999;
      return ai-bi || sessionPriority(a)-sessionPriority(b) || a.title.localeCompare(b.title,language);
    });
    all.forEach(function (app, index) {
      tile(apps,'apps','app-'+app.id,app.title.replace(/^(?:ال)/,'').slice(0,1),app.title,'',function () { return openEntry(app); },app.id);
      if(index < 9) {
        var shortcut = element('span','shortcut',String(index+1));
        shortcut.setAttribute('aria-hidden','true');
        apps.lastChild.appendChild(shortcut);
        apps.lastChild.setAttribute('data-shortcut',String(index+1));
      }
    });
    if (!all.length) apps.appendChild(element('p','empty',t('empty')));
    state.inputs.forEach(function (entry) {
      var detail = entry.connected === null ? t('unknown') : t(entry.connected ? 'connected' : 'disconnected');
      tile(inputs,'inputs','input-'+entry.id,String(entry.port),entry.title,detail,function () { return openEntry(entry); });
    });
    var recent = all.concat(state.inputs).filter(function (entry) { return entry.id===sessions[session].last; })[0];
    var live = all.filter(function (entry) { return entry.id==='com.webos.app.livetv'; })[0];
    var activeInput = state.inputs.filter(function (entry) { return entry.connected===true; })[0];
    var play = recent || (session==='family' ? live : session==='games' ? activeInput : null) || all[0];
    if (play) {
      var name = play.id === 'com.webos.app.livetv' ? t('view') : play.title;
      var label = recent ? (language==='ar'?'العودة إلى ':'Return to ') + name : name;
      tile(featured,'featured','watch','▶',label,'',function () { return openEntry(play); });
      featured.lastChild.setAttribute('data-target-app',play.id);
    }
    tile(tools,'tools','set-home','⌂',t('home'),'',function () { return tv.selectHome(true); });
    tile(tools,'tools','original','↩',t('lg'),'',function () { return tv.selectHome(false); });
    tile(tools,'tools','less','−',t('down'),'',function () { return tv.volumeStep(-1); });
    tile(tools,'tools','more','+',t('up'),'',function () { return tv.volumeStep(1); });
    tile(tools,'tools','refresh','↻',t('reload'),'',refresh);
    var next = byFocusKey(key) || (!active || active === d.body || !d.contains(active) ? byFocusKey('watch') || byFocusKey('set-home') : null);
    if (next) next.focus();
    updateClock();
  }
  function refresh() {
    if (!w.WebOSServiceBridge && !w.PalmServiceBridge) return;
    var sequence = ++request;
    write('status', t('waiting'));
    tv.scan().then(function (latest) {
      if (sequence === request) {
        state = {mode:latest.mode,apps:latest.apps || state.apps,inputs:latest.inputs || state.inputs};
        render();
      }
    }, function () {
      if (sequence === request) write('status',t(state.mode));
    });
  }
  function marker(button) {
    var app = button.getAttribute('data-app');
    if (!app) return;
    var favorites = sessions[session].favorites;
    var pos = favorites.indexOf(app);
    if (pos === -1) { favorites.unshift(app); if (favorites.length>48) favorites.pop(); }
    else favorites.splice(pos,1);
    save();
    render();
    notify(t(pos === -1 ? 'add' : 'remove'));
  }
  function move(code, scope, selector) {
    var current = d.activeElement;
    if (!current || current === d.body) { (byFocusKey('watch') || byFocusKey('set-home')).focus(); return; }
    var first = current.getBoundingClientRect();
    var horizontal = code===37||code===39, best = null, distance = Infinity;
    var entries = (scope || d).querySelectorAll(selector || 'button:not([disabled])');
    for (var i=0;i<entries.length;i++) {
      var b=entries[i], r=b.getBoundingClientRect();
      if (b===current || !r.width || !r.height) continue;
      var x=(r.left+r.right-first.left-first.right)/2, y=(r.top+r.bottom-first.top-first.bottom)/2;
      var forward = code===37 ? -x : code===39 ? x : code===38 ? -y : y;
      if (forward<4) continue;
      var lead = horizontal ? r.top<first.bottom&&r.bottom>first.top : r.left<first.right&&r.right>first.left;
      var score = forward + Math.abs(horizontal ? y:x)*2 + (lead ? 0 : 1500);
      if (score<distance) { distance=score;best=b; }
    }
    if (best) best.focus();
  }
  get('lang').onclick = function () { language = language === 'ar' ? 'en' : 'ar'; save(); render(); };
  Object.keys(sessions).forEach(function (id) {
    get('session-'+id).onclick = function () { chooseSession(id); };
  });
  get('open-store').onclick = function () { w.B8Store.open(language, refresh); };
  get('open-iptv').onclick = function () { w.B8IPTV.open(language); };
  d.addEventListener('keydown',function (e) {
    var code = e.keyCode || e.which, b = d.activeElement;
    if (w.B8IPTV.isOpen()) {
      if (w.B8IPTV.handleKey(code,e)) e.preventDefault();
      else if (code>=37 && code<=40 && !(b && b.tagName==='INPUT' && (code===37 || code===39))) {
        e.preventDefault();
        move(code,w.B8IPTV.focusScope(),'button:not([disabled]),input:not([disabled])');
      }
      return;
    }
    if (w.B8Store.isOpen()) {
      if (code>=37 && code<=40) { e.preventDefault(); move(code,w.B8Store.focusScope()); }
      if (code===461 || code===27) { e.preventDefault(); w.B8Store.back(); }
      return;
    }
    var digit = code>=49 && code<=57 ? code-48 : code>=97 && code<=105 ? code-96 : 0;
    if (digit && !d.hidden && d.hasFocus()) {
      var launch = d.querySelector('[data-shortcut="'+digit+'"]');
      if (launch) { e.preventDefault(); if (!e.repeat) launch.click(); }
      return;
    }
    if (code>=37 && code<=40) { e.preventDefault();move(code);return; }
    if (code===461 || code===27) { e.preventDefault();(byFocusKey('watch') || byFocusKey('set-home')).focus();return; }
    if (code===13 && b && b.getAttribute('data-app')) {
      e.preventDefault();
      if (heldOn) return;
      heldOn=b;held=false;
      holdTimer=setTimeout(function () { held=true;marker(b); },650);
    }
  });
  d.addEventListener('keyup',function (e) {
    if ((e.keyCode||e.which)!==13 || !heldOn) return;
    e.preventDefault();clearTimeout(holdTimer);
    if (!held && heldOn===d.activeElement) heldOn.click();
    heldOn=null;held=false;
  });
  w.addEventListener('blur',function(){clearTimeout(holdTimer);heldOn=null;held=false;});
  state = { mode:(w.WebOSServiceBridge || w.PalmServiceBridge) ? 'fallback' : 'preview',
    apps:tv.listApps(seed.apps),inputs:tv.listInputs(seed.inputs) };
  render();
  resetAppRail();
  refresh();
  d.addEventListener('visibilitychange',function(){ if(!d.hidden) { updateClock();refresh(); } });
  d.addEventListener('webOSRelaunch',w.B8IPTV.close);
  w.addEventListener('webOSRelaunch',function () { w.B8IPTV.close(); refresh(); });
  setInterval(function(){if(!d.hidden)updateClock();},30000);
}(window,document));
