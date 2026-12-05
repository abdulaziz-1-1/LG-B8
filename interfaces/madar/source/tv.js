(function (w) {
  'use strict';
  var chooser = 'org.webosbrew.homechooser';
  var admin = 'luna://' + chooser + '.service/';
  var application = 'luna://com.webos.applicationManager/';

  function call(path, payload, progress) {
    return new Promise(function (resolve, reject) {
      var Bridge = w.WebOSServiceBridge || w.PalmServiceBridge;
      if (!Bridge) { reject(new Error('preview')); return; }
      var bridge = new Bridge(), done = false;
      var timer = setTimeout(function () { finish(new Error('timeout')); }, progress ? 240000 : 4500);
      function finish(error, reply) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { bridge.cancel(); } catch (ignored) {}
        if (error) reject(error); else resolve(reply);
      }
      bridge.onservicecallback = function (raw) {
        try {
          var data = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (!data || data.returnValue !== true) {
            finish(new Error(String(data && data.errorCode || 'rejected')));
          } else if (progress && data.finished !== true) {
            progress(data);
          } else finish(null, data);
        } catch (error) { finish(error); }
      };
      try { bridge.call(path, JSON.stringify(payload || {})); } catch (error) { finish(error); }
    });
  }

  function id(value) { return typeof value === 'string' && /^[a-zA-Z0-9._-]{1,120}$/.test(value); }
  function listApps(rows) {
    var seen = Object.create(null);
    return (Array.isArray(rows) ? rows : []).filter(function (app) {
      if (!app || !id(app.id) || seen[app.id] || typeof app.title !== 'string' || !app.title.trim() ||
          app.visible === false || app.launchable === false || /^com\.webos\.app\.(?:acrhdmi|hdmi|livemenu|livezoom)/.test(app.id) ||
          app.id === chooser || app.id === 'local.madar.b8' || app.id === 'local.riwaq.b8') return false;
      seen[app.id] = true;
      return true;
    }).slice(0, 100).map(function (app) {
      return { id: app.id, title: app.title.trim().slice(0, 64), params: {} };
    });
  }

  function listInputs(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (row) {
      return row && /^com\.webos\.app\.hdmi[1-4]$/.test(row.id);
    }).map(function (row) {
      var port = Number(row.port || row.id.slice(-1));
      return { id: row.id, title: String(row.label || 'HDMI ' + port).slice(0, 64),
        port: port, connected: typeof row.connected === 'boolean' ? row.connected : null,
        signal: typeof row.signal === 'boolean' ? row.signal : null, params: {} };
    }).sort(function (a, b) { return a.port - b.port; });
  }

  function scan() {
    return call(admin + 'getInfo').then(function (info) {
      if (!info.root || !info.permitted) throw new Error('access');
      return Promise.all([call(admin + 'listApps'), call(admin + 'listInputs')]).then(function (results) {
        return { mode: info.isSelectedHome ? 'selected' : 'available', apps: listApps(results[0].apps),
          inputs: listInputs(results[1].inputs) };
      });
    }).catch(function () {
      return Promise.all([
        call(application + 'listApps').then(function (r) { return listApps(r.apps); }, function () { return null; }),
        call('luna://com.webos.service.eim/getAllInputStatus').then(function (r) {
          return listInputs((r.devices || []).map(function (entry) {
            return { id:entry.appId, label:entry.label, port:entry.port, connected:entry.connected };
          }));
        }, function () { return null; })
      ]).then(function (lists) {
        if (!lists[0] && !lists[1]) throw new Error('no-live-inventory');
        return { mode:lists[0] && lists[1] ? 'live' : 'partial', apps:lists[0], inputs:lists[1] };
      });
    });
  }

  w.MadarTV = {
    scan: scan, listApps: listApps, listInputs: listInputs,
    installedApps: function () { return call(admin+'listApps').then(function (reply) { return reply.apps; }); },
    install: function (app, progress) {
      return call('luna://org.webosbrew.hbchannel.service/install',
        {id:app.id,ipkUrl:app.url,ipkHash:app.sha256,subscribe:true},progress);
    },
    launch: function (entry) {
      if (!entry || !id(entry.id)) return Promise.reject(new Error('bad-target'));
      return call(application + 'launch', { id: entry.id, params: {} });
    },
    selectHome: function (select) {
      return call(application + 'launch', { id: chooser, params: select ? { request: 'local.madar.b8' } : {} });
    },
    volumeStep: function (key) { return call('luna://com.webos.audio/' + (key < 0 ? 'volumeDown' : 'volumeUp')); }
  };
}(window));
