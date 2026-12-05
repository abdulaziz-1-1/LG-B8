(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.B8LiveTV = factory();
}(this, function () {
  'use strict';

  function validateText(text, limit) {
    if (typeof text !== 'string' || text.length > limit) throw new Error('invalid-or-oversize-input');
    return text.replace(/^\uFEFF/, '');
  }

  function clean(value, limit) {
    return (value || '').trim().replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, limit);
  }

  function streamUrl(raw, base) {
    if (typeof raw !== 'string' || !raw || raw.length > 4096 || /[\x00-\x20\x7f<>\\]/.test(raw)) return null;
    try {
      var url = base ? new URL(raw, base) : new URL(raw);
      return /^https?:$/.test(url.protocol) && url.hostname && !url.username && !url.password ? url.href : null;
    } catch (error) {
      return null;
    }
  }

  function channelInfo(line) {
    var info = { title: '', guideId: '', group: '', number: '' };
    var attributes = Object.create(null);
    var quote = '';
    var i;
    for (i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === quote) quote = '';
      else if (!quote && (ch === '"' || ch === "'")) quote = ch;
      else if (!quote && ch === ',') break;
    }
    if (i === line.length) return info;
    var fields = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g;
    var descriptor = line.slice(0, i);
    var match;
    while ((match = fields.exec(descriptor))) {
      attributes[match[1].toLowerCase()] = match[2] || match[3] || match[4] || '';
    }
    info.title = clean(line.slice(i + 1), 160) || clean(attributes['tvg-name'], 160);
    info.guideId = clean(attributes['tvg-id'], 128);
    info.group = clean(attributes['group-title'], 100);
    info.number = clean(attributes['tvg-chno'], 24);
    return info;
  }

  function parsePlaylist(input, options) {
    options = options || {};
    var text = validateText(input, 2 * 1024 * 1024);
    if (/^#EXT-X-(?:TARGETDURATION|MEDIA-SEQUENCE|STREAM-INF|I-FRAME-STREAM-INF):/im.test(text)) {
      throw new Error('hls-stream-is-not-a-channel-list');
    }
    var lines = text.split(/\r\n|\r|\n/);
    var base = options.baseUrl ? streamUrl(options.baseUrl) : null;
    var seen = Object.create(null);
    var keyCount = Object.create(null);
    var channels = [];
    var skipped = 0, duplicates = 0;
    var pending = null;
    var guideUrl = null;
    lines.forEach(function (original) {
      var line = original.trim();
      if (!line) return;
      if (/^#EXTM3U\b/i.test(line)) {
        var guide = /(?:^|\s)(?:x-tvg-url|url-tvg)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s]+))/i.exec(line);
        if (guide) guideUrl = streamUrl((guide[1] || guide[2] || guide[3]).split(',')[0].trim(),base);
        return;
      }
      if (/^#EXTINF:/i.test(line)) {
        if (pending) skipped++;
        pending = channelInfo(line.slice(8));
        return;
      }
      if (/^#EXTGRP:/i.test(line)) {
        if (pending && !pending.group) pending.group = clean(line.slice(8), 100);
        return;
      }
      if (line.charAt(0) === '#') return;
      var url = streamUrl(line, base);
      if (!url) {
        skipped++;
        pending = null;
        return;
      }
      if (seen[url]) {
        duplicates++;
        pending = null;
        return;
      }
      if (channels.length >= 5000) throw new Error('too-many-channels');
      var channel = pending || channelInfo('');
      pending = null;
      channel.title = channel.title || clean(new URL(url).hostname, 160);
      channel.stream = url;
      var identity = JSON.stringify([channel.guideId, channel.number, channel.title, channel.group]);
      keyCount[identity] = (keyCount[identity] || 0) + 1;
      channel.key = JSON.stringify([identity, keyCount[identity]]);
      seen[url] = true;
      channels.push(channel);
    });
    if (pending) skipped++;
    return { channels: channels, guideUrl:guideUrl, skipped: skipped, duplicates: duplicates };
  }

  function guideTime(value) {
    var fields = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:\s*(?:([+-])(\d{2})(\d{2})|(?:UTC|GMT)))?$/i.exec((value || '').trim());
    if (!fields) return null;
    var y = +fields[1], m = +fields[2], d = +fields[3], h = +fields[4], min = +fields[5], sec = +(fields[6] || 0);
    if (y < 1000 || m < 1 || m > 12 || d < 1 || h > 23 || min > 59 || sec > 59 || +fields[8] > 23 || +fields[9] > 59) return null;
    var local = Date.UTC(y, m - 1, d, h, min, sec);
    if (new Date(local).getUTCDate() !== d) return null;
    var offset = fields[7] ? (+fields[8] * 60 + +fields[9]) * (fields[7] === '-' ? -1 : 1) : 0;
    return local - offset * 60000;
  }

  function titles(node, language) {
    var all = node.getElementsByTagName('title');
    for (var i = 0; i < all.length; i++) {
      var code = (all[i].getAttribute('lang') || '').toLowerCase();
      if (code.split('-')[0] === language) return clean(all[i].textContent, 240);
    }
    return all.length ? clean(all[0].textContent, 240) : '';
  }

  function parseGuide(input, options) {
    options = options || {};
    var text = validateText(input, 5 * 1024 * 1024)
      .replace(/<!DOCTYPE\s+tv\s+SYSTEM\s+(?:"xmltv\.dtd"|'xmltv\.dtd')\s*>/i, '');
    if (/<!\s*(?:DOCTYPE|ENTITY)/i.test(text)) throw new Error('xml-declarations-unsupported');
    var Parser = options.parser || (typeof DOMParser === 'function' && DOMParser);
    if (!Parser) throw new Error('xml-parser-unavailable');
    var parsed = new Parser().parseFromString(text, 'text/xml');
    if (!parsed.documentElement || parsed.documentElement.nodeName !== 'tv' || parsed.getElementsByTagName('parsererror').length) {
      throw new Error('invalid-xmltv');
    }
    var selected = null;
    if (options.channelIds) {
      selected = Object.create(null);
      options.channelIds.forEach(function (id) { if (id) selected[id] = true; });
    }
    var programs = parsed.documentElement.getElementsByTagName('programme');
    var byChannel = Object.create(null);
    if (programs.length > 35000) throw new Error('too-many-guide-programs');
    var language = (options.language || 'ar').toLowerCase();
    for (var i = 0; i < programs.length; i++) {
      var source = programs[i];
      var id = clean(source.getAttribute('channel'), 128);
      if (!id || (selected && !selected[id])) continue;
      var start = guideTime(source.getAttribute('start'));
      var stop = guideTime(source.getAttribute('stop'));
      var title = titles(source, language);
      if (start === null || (stop !== null && stop <= start) || !title) continue;
      if (!byChannel[id]) byChannel[id] = [];
      byChannel[id].push({ start: start, stop: stop, title: title });
    }
    Object.keys(byChannel).forEach(function (key) {
      var items = byChannel[key];
      items.sort(function (a, b) { return a.start - b.start; });
      for (var pos = 0; pos < items.length - 1; pos++) {
        if (items[pos].stop === null && items[pos + 1].start > items[pos].start) items[pos].stop = items[pos + 1].start;
      }
    });
    return byChannel;
  }

  function schedule(catalog, channel, instant, count) {
    var list = catalog[channel.guideId] || [];
    var low = 0, high = list.length;
    while (low < high) {
      var mid = Math.floor((low + high) / 2);
      if (list[mid].start <= instant) low = mid + 1;
      else high = mid;
    }
    var current = low ? list[low - 1] : null;
    if (current && (current.stop === null || instant >= current.stop)) current = null;
    return { now:current, upcoming:list.slice(low,low+count) };
  }

  function nowAndNext(catalog, channel, instant) {
    var result = schedule(catalog,channel,instant,1);
    return {now:result.now,next:result.upcoming[0] || null};
  }

  function searchable(text) {
    return text.toLowerCase().replace(/[\u0640\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .replace(/[٠-٩]/g, function (n) { return String(n.charCodeAt(0) - 1632); });
  }

  function search(channels, filters) {
    filters = filters || {};
    var words = searchable(filters.query || '').trim().split(/\s+/);
    var favorites = null;
    if (filters.favoriteKeys) {
      favorites = Object.create(null);
      filters.favoriteKeys.forEach(function (key) { favorites[key] = true; });
    }
    return channels.filter(function (channel) {
      if (favorites && !favorites[channel.key]) return false;
      if (filters.group && filters.group !== channel.group) return false;
      var view = searchable([channel.title, channel.group, channel.number].join(' '));
      return words.every(function (word) { return view.indexOf(word) !== -1; });
    });
  }

  return { parsePlaylist:parsePlaylist, parseGuide:parseGuide, nowAndNext:nowAndNext, schedule:schedule,
    sourceUrl:streamUrl, search:search };
}));
