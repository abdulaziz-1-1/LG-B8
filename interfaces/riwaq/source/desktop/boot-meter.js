(function () {
  'use strict';
  // Bound the sample to navigation start -> two animation frames after load.
  if (!window.performance || typeof performance.now !== 'function' || !window.requestAnimationFrame) return;
  function sample() {
    if (document.hidden) return;
    requestAnimationFrame(function () {requestAnimationFrame(function () {
      if (document.hidden) return;
      var duration=Math.round(performance.now());
      if (!isFinite(duration) || duration<=0) return;
      try {
        var key='riwaq.paint.v1', previous=JSON.parse(localStorage.getItem(key)||'[]');
        if (!Array.isArray(previous)) previous=[];
        previous.push(duration);localStorage.setItem(key,JSON.stringify(previous.slice(-8)));
      } catch (e) { /* Storage can be unavailable on some launch paths. */ }
    });});
  }
  if (document.readyState==='complete') sample(); else window.addEventListener('load',sample);
}());
