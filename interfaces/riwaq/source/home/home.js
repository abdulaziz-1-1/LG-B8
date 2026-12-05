(function () {
  'use strict';
  var IDS = ['family', 'media', 'system'];
  var KEY = 'riwaq.home.preferences.v1';
  var RETURN_KEY = 'riwaq.home.return.v1';
  var LANG = {
    ar: {
      brand: 'رِواق', settings: 'إعدادات رِواق', close: 'إغلاق', shortcuts: 'اختصاراتي', edit: 'تعديل الاختصارات',
      family: 'مجلس العائلة', media: 'مشغّل الوسائط', system: 'أدوات التلفزيون',
      familyShort: 'دفتر البيت والجلسات', mediaShort: 'الصور والصوت والفيديو', systemShort: 'الوصول إلى وظائف الشاشة',
      familyCopy: 'وقت يجمعكم في جلسة قراءة، ودفتر واحد لما يحتاجه أهل البيت.',
      mediaCopy: 'اعرض صورك وشغّل ملفات الصوت والفيديو على الشاشة الكبيرة.',
      systemCopy: 'اكتشف وظائف التلفزيون المتاحة من داخل رِواق.',
      familyOpen: 'افتح المجلس', mediaOpen: 'افتح المشغّل', systemOpen: 'افتح الأدوات',
      noPins: 'صفّك فارغ. اختر «تعديل الاختصارات» وثبّت ما تستخدمه.', other: 'متاح أيضًا',
      editHint: 'ثبّت ما تستخدمه، وغيّر ترتيبه. يظهر أول اختصار مثبت في المساحة الرئيسية.',
      pin: 'تثبيت', unpin: 'إلغاء التثبيت', earlier: 'تقديم', later: 'تأخير',
      language: 'لغة الواجهة', motion: 'تقليل الحركة', on: 'مفعّل', off: 'تلقائي',
      moved: 'تغيّر ترتيب الاختصارات.', pinned: 'ثُبّت الاختصار.', unpinned: 'أُزيل من صفّ الاختصارات.',
      volatile: 'يتذكّر رِواق خياراتك ما دامت الصفحة مفتوحة.',
      navigate: 'للتنقّل', choose: 'للاختيار', hold: 'ضغطة مطوّلة على الاختصار لتعديله'
    },
    en: {
      brand: 'Riwaq', settings: 'Riwaq settings', close: 'Close', shortcuts: 'My shortcuts', edit: 'Edit shortcuts',
      family: 'Family Majlis', media: 'Media player', system: 'TV tools',
      familyShort: 'Family activities · Arabic', mediaShort: 'Photos, audio and video', systemShort: 'Screen functions',
      familyCopy: 'A shared notebook and guided family activities. The Majlis opens in Arabic.',
      mediaCopy: 'Enjoy your photos, audio and video on the big screen.',
      systemCopy: 'Explore the TV functions available from Riwaq.',
      familyOpen: 'Open Majlis in Arabic', mediaOpen: 'Open media player', systemOpen: 'Open TV tools',
      noPins: 'Your row is empty. Choose Edit shortcuts to pin your favorites.', other: 'Also available',
      editHint: 'Pin your favorites and set their order. Your first pin appears in the featured area.',
      pin: 'Pin', unpin: 'Unpin', earlier: 'Move earlier', later: 'Move later',
      language: 'Interface language', motion: 'Reduce motion', on: 'On', off: 'Automatic',
      moved: 'Shortcut order updated.', pinned: 'Shortcut pinned.', unpinned: 'Shortcut unpinned.',
      volatile: 'Riwaq remembers your choices while this page is open.',
      navigate: 'to move', choose: 'to select', hold: 'Hold OK on a shortcut to edit'
    }
  };
  var GLYPHS = {
    gear: '<path d="M5 7h14M5 17h14"/><circle cx="10" cy="7" r="2.3" fill="currentColor"/><circle cx="15" cy="17" r="2.3" fill="currentColor"/>',
    edit: '<path d="M5 8h14m-14 8h14M9 5 6 8l3 3m6 2 3 3-3 3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    forward: '<path d="M4 12h15m-6-6 6 6-6 6"/>'
  };
  var ART = {
    family: '<path d="M10 94h84M16 88V62q0-22 36-43 36 21 36 43v26zm9 0V62q0-17 27-34 27 17 27 34v26zm9 0V62q0-12 18-24 18 12 18 24v26z"/><path d="M27 99h49"/><circle cx="52" cy="69" r="6"/>',
    media: '<path d="m14 36 62-13 17 11-62 15zm0 0 17 13v40L14 78zm17 13 62-15v41L31 89z"/><path d="m37 43 10-10m4 7 10-10m4 7 10-10"/><path d="m54 55 15 6-15 13z"/>',
    system: '<path d="M12 30h68v46H12zM18 36h56v33H18zM34 82h26m-13-6v6"/><path d="M66 52h23v41H66z" fill="#31483e"/><path d="M72 58h11m-11 5h11"/><circle cx="77.5" cy="74" r="5"/>'
  };
  var translations, featured, activePanel = '', chosen = '', openingFocus = '', returnId = '', hold = null, holdTimer = 0;
  var localAvailable = true, state = readState(), shade = el('shade'), stage = el('stage');
  var initial = /(?:^|[?&])lang=(en|ar)(?:&|$)/.exec(window.location.search);
  if (initial) { state.lang = initial[1]; }
  try { returnId = window.sessionStorage.getItem(RETURN_KEY) || ''; } catch (ignore) {}
  function el(id) { return document.getElementById(id); }
  function node(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (typeof text === 'string') { n.textContent = text; }
    return n;
  }
  function button(id, cls, text, act) {
    var b = node('button', cls, text);
    b.type = 'button'; b.id = id; b.onclick = act; return b;
  }
  function glyph(id) {
    var span = node('span',''); span.setAttribute('aria-hidden','true');
    span.innerHTML = '<svg class="'+id+'" viewBox="0 0 24 24" focusable="false">'+GLYPHS[id]+'</svg>';
    return span.firstChild;
  }
  function labelButton(element, icon, label) {
    element.textContent = ''; element.appendChild(glyph(icon)); element.appendChild(document.createTextNode(label));
  }
  function normalized(raw) {
    var result = {lang:'ar', motion:false, order:IDS.slice(), pins:IDS.slice()};
    if (!raw || typeof raw !== 'object') { return result; }
    result.lang = raw.lang === 'en' ? 'en' : 'ar';
    result.motion = raw.motion === true;
    if (Array.isArray(raw.order)) {
      result.order = [];
      raw.order.concat(IDS).forEach(function (id) {
        if (IDS.indexOf(id) >= 0 && result.order.indexOf(id) < 0) { result.order.push(id); }
      });
    }
    if (Array.isArray(raw.pins)) { result.pins = IDS.filter(function (id) { return raw.pins.indexOf(id) >= 0; }); }
    return result;
  }
  function readState() {
    try { return normalized(JSON.parse(window.localStorage.getItem(KEY) || 'null')); }
    catch (e) { localAvailable = false; return normalized(null); }
  }
  function save() {
    try { window.localStorage.setItem(KEY,JSON.stringify(state)); localAvailable = true; }
    catch (e) { localAvailable = false; }
  }
  function focus(id) {
    var target = id && el(id);
    if (!target || target.disabled || !target.getClientRects().length) { return false; }
    target.focus(); return true;
  }
  function remember(id) {
    returnId = id || 'feature';
    try { window.sessionStorage.setItem(RETURN_KEY,returnId); } catch (ignore) {}
  }
  function pinnedList() { return state.order.filter(function (id) { return state.pins.indexOf(id) >= 0; }); }
  function launch(id, origin) {
    if (IDS.indexOf(id) < 0) { return; }
    remember(origin);
    window.location.href = id === 'family' ? 'family/index.html' : id+'/index.html?lang='+state.lang;
  }
  function card(id) {
    var b = button('card-'+id,'card card-'+id,'',function () { launch(id,b.id); });
    b.setAttribute('data-module',id);
    var art = node('span','card-art'); art.setAttribute('aria-hidden','true');
    art.innerHTML = '<svg viewBox="0 0 105 105" focusable="false">'+ART[id]+'</svg>';
    b.appendChild(art); b.appendChild(node('strong','',translations[id])); b.appendChild(node('small','',translations[id+'Short']));
    return b;
  }
  function updateClock() {
    var time = new Date(), target = el('clock'), label;
    try { label = time.toLocaleTimeString(state.lang === 'ar' ? 'ar-SA' : 'en-GB',{hour:'numeric',minute:'2-digit'}); }
    catch (e) { label = time.getHours()+':'+('0'+time.getMinutes()).slice(-2); }
    if (target.textContent !== label) { target.textContent = label; }
  }
  function renderHome() {
    translations = LANG[state.lang];
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = translations.brand;
    document.body.className = state.motion ? 'reduce-motion' : '';
    el('brand').textContent = translations.brand;
    labelButton(el('options'),'gear',translations.settings);
    labelButton(el('organize'),'edit',translations.edit);
    el('shelf-title').textContent = translations.shortcuts;
    var pins = pinnedList();
    featured = pins[0] || 'family';
    el('feature-title').textContent = translations[featured];
    el('feature-copy').textContent = translations[featured+'Copy'];
    labelButton(el('feature'),'forward',translations[featured+'Open']);
    el('feature').setAttribute('data-module',featured);
    el('cards').textContent = ''; pins.forEach(function (id) { el('cards').appendChild(card(id)); });
    el('empty').textContent = translations.noPins; el('empty').hidden = !!pins.length;
    var more = el('other-apps'); more.textContent = '';
    el('other').hidden = pins.length === IDS.length; el('other-label').textContent = translations.other;
    state.order.forEach(function (id) {
      if (pins.indexOf(id) >= 0) { return; }
      var title = state.lang === 'en' && id === 'family' ? translations.family+' · Arabic' : translations[id];
      var b = button('other-'+id,'mini',title,function () { launch(id,b.id); });
      b.setAttribute('data-module',id); more.appendChild(b);
    });
    var tip = el('control-tip'); tip.textContent = '';
    tip.appendChild(node('kbd','','↔ ↕')); tip.appendChild(document.createTextNode(' '+translations.navigate+'　'));
    tip.appendChild(node('kbd','','OK')); tip.appendChild(document.createTextNode(' '+translations.choose+'　·　'+translations.hold));
    updateClock();
  }
  function status(message) { el('status').textContent = localAvailable ? message : translations.volatile; }
  function mini(id, text, label, disabled, act) {
    var b = button(id,'mini',text,act); b.disabled = disabled; b.setAttribute('aria-label',label); return b;
  }
  function pin(id) {
    var idx = state.pins.indexOf(id), wasPinned = idx >= 0;
    if (wasPinned) { state.pins.splice(idx,1); } else { state.pins.push(id); }
    chosen = id; save(); renderHome(); renderPanel(); focus('pin-'+id);
    status(wasPinned ? translations.unpinned : translations.pinned);
  }
  function movePin(id, step) {
    var pins = pinnedList(), idx = pins.indexOf(id), next = pins[idx+step];
    if (!next) { return; }
    var a = state.order.indexOf(id), b = state.order.indexOf(next);
    state.order[a] = next; state.order[b] = id; chosen = id;
    save(); renderHome(); renderPanel();
    if (!focus((step < 0 ? 'early-' : 'late-')+id)) { focus((step < 0 ? 'late-' : 'early-')+id); }
    status(translations.moved);
  }
  function editor() {
    var body = el('panel-body'), rows = node('ul','rows'), pins = pinnedList();
    body.appendChild(node('p','panel-info',translations.editHint)); body.appendChild(rows);
    pins.concat(state.order.filter(function (id) { return pins.indexOf(id) < 0; })).forEach(function (id) {
      var index = pins.indexOf(id), isPinned = index >= 0, row = node('li','editor-row'+(id === chosen ? ' selected' : ''));
      var title = node('span','editor-choice'); title.appendChild(node('i','point')); title.appendChild(node('strong','',translations[id])); row.appendChild(title);
      var actions = node('div','actions');
      var what = isPinned ? translations.unpin : translations.pin;
      var p = mini('pin-'+id,what,what+' · '+translations[id],false,function () { pin(id); });
      if (isPinned) { p.className += ' is-pinned'; }
      actions.appendChild(p);
      if (isPinned) {
        actions.appendChild(mini('early-'+id,translations.earlier,translations.earlier+' · '+translations[id],index === 0,function () { movePin(id,-1); }));
        actions.appendChild(mini('late-'+id,translations.later,translations.later+' · '+translations[id],index === pins.length-1,function () { movePin(id,1); }));
      }
      row.appendChild(actions); rows.appendChild(row);
    });
  }
  function chooseLanguage(code) {
    state.lang = code; save();
    if (window.location.search && initial) {
      try { history.replaceState(history.state,'',window.location.pathname+'?lang='+code+window.location.hash); } catch (ignore) {}
    }
    renderHome(); renderPanel(); focus('lang-'+code);
  }
  function settingRow(name) {
    var row = node('div','setting-row'); row.appendChild(node('span','setting-name',name));
    el('panel-body').appendChild(row); return row;
  }
  function option(id, label, selected, action) {
    var b = button(id,'switch',label,action); b.setAttribute('aria-pressed',String(selected)); return b;
  }
  function settings() {
    var row = settingRow(translations.language), group = node('div','actions'); row.appendChild(group);
    ['ar','en'].forEach(function (code) {
      var b = option('lang-'+code,code === 'ar' ? 'العربية' : 'English',state.lang === code,function () { chooseLanguage(code); });
      b.lang = code; group.appendChild(b);
    });
    row = settingRow(translations.motion);
    row.appendChild(option('motion',state.motion ? translations.on : translations.off,state.motion,function () {
      state.motion = !state.motion; save(); renderHome(); renderPanel(); focus('motion');
    }));
  }
  function renderPanel() {
    if (!activePanel) { return; }
    el('panel-title').textContent = activePanel === 'edit' ? translations.edit : translations.settings;
    labelButton(el('close-panel'),'close',translations.close);
    el('panel-body').textContent = ''; status('');
    if (activePanel === 'edit') { editor(); } else { settings(); }
  }
  function showPanel(type, origin, selected, track) {
    activePanel = type; openingFocus = origin || 'feature'; chosen = selected || pinnedList()[0] || IDS[0];
    if (track) {
      try { history.pushState({riwaqPanel:type, from:openingFocus, item:chosen},'','#'+type); } catch (ignore) {}
    }
    shade.hidden = false; stage.setAttribute('aria-hidden','true'); renderPanel();
    focus(type === 'edit' ? 'pin-'+chosen : 'lang-'+state.lang);
  }
  function hidePanel() {
    activePanel = ''; shade.hidden = true; stage.removeAttribute('aria-hidden');
    if (focus(openingFocus)) { return; }
    var moved = /^(card|other)-(family|media|system)$/.exec(openingFocus);
    if (!moved || !focus((moved[1] === 'card' ? 'other-' : 'card-')+moved[2])) { focus('organize'); }
  }
  function closePanel() {
    if (activePanel && history.state && history.state.riwaqPanel) { history.back(); }
    else if (activePanel) { hidePanel(); }
  }
  window.addEventListener('popstate',function (event) {
    var stateInfo = event.state;
    if (stateInfo && (stateInfo.riwaqPanel === 'edit' || stateInfo.riwaqPanel === 'settings')) {
      showPanel(stateInfo.riwaqPanel,stateInfo.from,stateInfo.item,false);
    } else if (activePanel) { hidePanel(); }
  });
  function focusables() {
    var buttons = (activePanel ? shade : stage).querySelectorAll('button:not(:disabled)'), array = [];
    for (var i=0;i<buttons.length;i++) { if (buttons[i].getClientRects().length) { array.push(buttons[i]); } }
    return array;
  }
  function spatial(key) {
    var candidates = focusables(), current = document.activeElement;
    if (candidates.indexOf(current) < 0) { if (candidates[0]) { candidates[0].focus(); } return; }
    var start = current.getBoundingClientRect(), horizontal = key === 37 || key === 39, best = null, score = Infinity;
    candidates.forEach(function (target) {
      if (target === current) { return; }
      var r = target.getBoundingClientRect();
      var dx = (r.left+r.right-start.left-start.right)/2, dy = (r.top+r.bottom-start.top-start.bottom)/2;
      var distance = key === 37 ? -dx : key === 39 ? dx : key === 38 ? -dy : dy;
      if (distance < 3) { return; }
      var overlap = horizontal ? r.top < start.bottom && r.bottom > start.top : r.left < start.right && r.right > start.left;
      var weight = distance+Math.abs(horizontal ? dy : dx)*2.1+(overlap ? 0 : 4000);
      if (weight < score) { best = target; score = weight; }
    });
    if (best) { best.focus(); }
  }
  function cancelHold() { clearTimeout(holdTimer); holdTimer = 0; hold = null; }
  document.addEventListener('keydown',function (event) {
    var key = event.keyCode || event.which, target = document.activeElement, id = target && target.getAttribute('data-module');
    if (key === 13 && hold) { event.preventDefault(); return; }
    if (key === 13 && id && !activePanel) {
      event.preventDefault(); hold = {target:target, fired:false};
      holdTimer = setTimeout(function () {
        if (!hold || document.activeElement !== target) { return; }
        hold.fired = true; showPanel('edit',target.id,id,true);
      },700); return;
    }
    if (key >= 37 && key <= 40) { cancelHold(); event.preventDefault(); spatial(key); return; }
    if (activePanel && (key === 461 || key === 27 || key === 8)) { cancelHold(); event.preventDefault(); closePanel(); return; }
    if (activePanel && key === 9) {
      var list = focusables(), current = list.indexOf(target);
      if (list.length && ((event.shiftKey && current <= 0) || (!event.shiftKey && current === list.length-1))) {
        event.preventDefault(); list[event.shiftKey ? list.length-1 : 0].focus();
      }
    }
  });
  document.addEventListener('keyup',function (event) {
    if ((event.keyCode || event.which) !== 13 || !hold) { return; }
    event.preventDefault(); var pressed = hold; cancelHold();
    if (!pressed.fired && document.activeElement === pressed.target) { pressed.target.click(); }
  });
  window.addEventListener('blur',cancelHold);
  shade.onclick = function (event) { if (event.target === shade) { closePanel(); } };
  el('feature').onclick = function () { launch(featured,'feature'); };
  el('options').onclick = function () { showPanel('settings','options','',true); };
  el('organize').onclick = function () { showPanel('edit','organize','',true); };
  el('close-panel').onclick = closePanel;
  function restoreHome() {
    var st = history.state;
    if (st && (st.riwaqPanel === 'edit' || st.riwaqPanel === 'settings')) { showPanel(st.riwaqPanel,st.from,st.item,false); }
    else if (!focus(returnId)) { focus('feature'); }
  }
  renderHome(); restoreHome();
  window.addEventListener('pageshow',function (event) {
    if (event.persisted) { renderHome(); restoreHome(); }
  });
  setInterval(function () { if (!document.hidden) { updateClock(); } },30000);
}());

