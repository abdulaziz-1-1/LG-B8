(function (w, d) {
  'use strict';
  var tv = w.MadarTV;
  var catalog = [
    ['com.gabrielecirulli.app2048.webos', '2048', 'لعبة ألغاز بالأرقام، تلعبها بالريموت.', 'Number puzzle you can play with the remote.', 'Kzuismee/2048-Port-for-WebOS'],
    ['com.lennylxx.iptv', 'IPTV Player', 'شغّل قوائم القنوات التي تضيفها بنفسك.', 'Play channel playlists you add yourself.', 'lennylxx/webos-iptv-player'],
    ['com.limelight.webos', 'Moonlight', 'ابث ألعاب كمبيوترك إلى التلفزيون.', 'Stream games from your computer to the TV.', 'mariotaku/moonlight-tv']
  ];
  var copy = {
    ar:{title:'متجر التطبيقات', close:'العودة للرئيسية', reload:'تحديث القائمة', community:'متجر المجتمع الكامل', loading:'أقرأ الإصدارات والتطبيقات المثبتة…', ready:'اختر تطبيقًا للتثبيت أو التحديث', offline:'تعذّر قراءة المتجر أو التطبيقات المثبتة. أعد المحاولة.', install:'تثبيت', update:'تحديث', open:'فتح', unavailable:'الحزمة غير متاحة لهذا الطراز', managed:'هذا التطبيق مثبت من مصدر آخر', cancel:'إلغاء', working:'جارٍ تنزيل الحزمة والتحقق منها…', success:'تم وتحققنا من الإصدار المثبت.', failed:'تعذّر تأكيد العملية. حدّث القائمة للتحقق من حالة التطبيق.', installed:'المثبت', latest:'المتاح'},
    en:{title:'App store', close:'Back to Home', reload:'Refresh', community:'Full community store', loading:'Checking releases and installed apps…', ready:'Choose an app to install or update', offline:'Could not read the catalog or installed apps. Try again.', install:'Install', update:'Update', open:'Open', unavailable:'No package available for this model', managed:'Installed from another source', cancel:'Cancel', working:'Downloading and verifying the package…', success:'Installed version verified.', failed:'Could not confirm the operation. Refresh to check the app.', installed:'Installed', latest:'Available'}
  };
  function get(id) { return d.getElementById(id); }
  function text(id, value) { get(id).textContent = value; }
  var panel = get('store'), confirm = get('store-confirm');
  var locale, afterChange, selected, busy = false, generation = 0;
  function word(key) { return copy[locale][key]; }
  function status(message) { text('store-status', message); }
  function version(value) { return typeof value === 'string' && /^\d{1,6}(\.\d{1,6}){1,3}$/.test(value); }
  function compare(a, b) {
    var left = a.split('.'), right = b.split('.');
    for (var i=0;i<4;i++) {
      var delta = +(left[i] || 0) - +(right[i] || 0);
      if (delta) return delta;
    }
    return 0;
  }
  function release(entry, project) {
    var manifest = entry && entry.manifest;
    var requirement = entry && entry.requirements;
    var constraint = requirement && requirement.webosRelease;
    var minimum = constraint && /^>=\s*(\d+(?:\.\d+){1,3})$/.exec(constraint);
    if (!manifest || entry.pool !== 'main' || manifest.id !== project[0] ||
        manifest.rootRequired === true || !version(manifest.version) ||
        (constraint && (!minimum || compare('4.0',minimum[1]) < 0))) return null;
    var prefix = 'https://github.com/' + project[4] + '/releases/download/';
    var url = manifest.ipkUrl;
    var sha256 = manifest.ipkHash && manifest.ipkHash.sha256;
    if (typeof url !== 'string' || url.indexOf(prefix) !== 0 ||
        !/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+_(?:all|arm)\.ipk$/.test(url.slice(prefix.length)) ||
        !/^[a-fA-F0-9]{64}$/.test(sha256 || '')) return null;
    return {id:project[0],version:manifest.version,url:url,sha256:sha256};
  }
  function installed(rows, id) {
    return rows.filter(function (item) { return item.id === id; })[0];
  }
  function isHomebrew(app) {
    return app.systemApp !== true && typeof app.folderPath === 'string' &&
      app.folderPath === '/media/developer/apps/usr/palm/applications/' + app.id;
  }
  function requestCatalog() {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET','https://repo.webosbrew.org/api/apps.json');
      xhr.timeout = 12000;
      xhr.onload = function () {
        try {
          var data = JSON.parse(xhr.responseText);
          if (xhr.status !== 200 || !data || !Array.isArray(data.packages)) throw Error('catalog');
          resolve(data.packages);
        } catch (error) { reject(error); }
      };
      xhr.onerror = xhr.ontimeout = reject;
      xhr.send();
    });
  }
  function node(tag, value) {
    var element = d.createElement(tag);
    element.textContent = value;
    return element;
  }
  function render(releases, apps) {
    var grid = get('store-grid');
    var focus = d.activeElement.id;
    grid.textContent = '';
    catalog.forEach(function (project) {
      var app = installed(apps, project[0]);
      var entry = releases.filter(function (row) { return row.id === project[0]; })[0];
      var target = release(entry, project);
      var button = node('button','');
      var card = node('article','');
      card.className = 'store-card';
      card.appendChild(node('strong',project[1]));
      card.appendChild(node('p',project[locale === 'ar' ? 2 : 3]));
      var versions = [];
      if (app && version(app.version)) versions.push(word('installed') + ' ' + app.version);
      if (target) versions.push(word('latest') + ' ' + target.version);
      card.appendChild(node('small',versions.join(' · ')));
      button.id = 'store-app-' + project[0];
      button.type = 'button';
      if (app && (!target || !version(app.version) || compare(target.version,app.version) <= 0 || !isHomebrew(app))) {
        button.textContent = word('open');
        if (!isHomebrew(app)) card.appendChild(node('small',word('managed')));
        button.onclick = function () { tv.launch(app).catch(function () { status(word('failed')); }); };
      } else if (target) {
        var action = app ? 'update' : 'install';
        button.textContent = word(action);
        button.setAttribute('data-action','install');
        button.onclick = function () { ask(target, project[1], action, button); };
      } else {
        button.textContent = word('unavailable');
        button.disabled = true;
      }
      card.appendChild(button);
      grid.appendChild(card);
    });
    var restore = get(focus);
    if (restore && !restore.disabled) restore.focus();
  }
  function load(message) {
    var read = ++generation;
    status(word('loading'));
    var inventory = tv.installedApps().catch(function () {
      return new Promise(function (resolve) { setTimeout(resolve,1000); }).then(tv.installedApps);
    });
    return Promise.all([requestCatalog(), inventory]).then(function (result) {
      if (read !== generation || panel.hidden) return;
      if (!Array.isArray(result[1])) throw Error('inventory');
      render(result[0],result[1]);
      status(message || word('ready'));
    }).catch(function () {
      if (read !== generation || panel.hidden) return;
      get('store-grid').textContent = '';
      status(message ? message + ' ' + word('offline') : word('offline'));
    });
  }
  function ask(app, title, action, origin) {
    if (busy) return;
    selected = {app:app,origin:origin};
    text('store-question', word(action) + ' ' + title + '؟');
    text('store-version', app.version);
    text('store-approve', word(action));
    confirm.hidden = false;
    get('store-cancel').focus();
  }
  function cancel() {
    var origin = selected.origin;
    selected = null;
    confirm.hidden = true;
    origin.focus();
  }
  function back() {
    if (confirm.hidden === false) { cancel(); return; }
    panel.hidden = true;
    get('open-store').focus();
  }
  get('store-close').onclick = back;
  get('store-cancel').onclick = cancel;
  get('store-reload').onclick = function () { if (!busy) load(); };
  get('store-community').onclick = function () {
    tv.launch({id:'org.webosbrew.hbchannel'}).catch(function () { status(word('failed')); });
  };
  get('store-approve').onclick = function () {
    if (!selected || busy) return;
    var job = selected.app;
    cancel();
    busy = true;
    status(word('working'));
    tv.installedApps().then(function (rows) {
      var existing = installed(rows,job.id);
      if (existing && (!isHomebrew(existing) || !version(existing.version) ||
          compare(job.version,existing.version) <= 0)) throw Error('already installed');
      return tv.install(job, function (event) {
        var pct = event.progress;
        status(word('working') + (typeof pct === 'number' && pct >= 0 && pct <= 100 ? ' ' + Math.round(pct) + '%' : ''));
      });
    }).then(function () {
      return tv.installedApps().then(function (rows) {
        var app = installed(rows,job.id);
        if (!app || app.version !== job.version) throw Error('version');
        return load(word('success')).then(afterChange);
      });
    }).catch(function () { return load(word('failed')); }).then(function () { busy = false; });
  };
  w.B8Store = {
    open:function (language, refresh) {
      locale = language;
      afterChange = refresh;
      ['title','close','reload','community','cancel'].forEach(function (key) { text('store-'+key,word(key)); });
      panel.hidden = false;
      get('store-close').focus();
      if (!busy) load();
    },
    back:back,
    isOpen:function () { return !panel.hidden; },
    focusScope:function () { return confirm.hidden ? panel : confirm; }
  };
}(window,document));
