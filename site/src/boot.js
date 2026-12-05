// First-load indicator and start-up failure screen (R3-7, R3-8). A classic script, not a module: it still runs
// where module scripts are refused (a sandboxed iframe without same-origin on a host that sends no CORS
// header), so the page never sits on "Loading…" for ever. main.js reports progress through window.__mp.
(function () {
  var t0 = Date.now();
  var mp = window.__mp = { done: false };
  function $(id) { return document.getElementById(id); }
  function stop() { mp.done = true; clearInterval(timer); }
  mp.progress = function (f, label) {
    if (mp.done) return;
    var pct = Math.max(0, Math.min(100, Math.round(f * 100)));
    var bar = $('boot-bar'), txt = $('boot-text');
    if (bar) { bar.style.width = pct + '%'; bar.parentNode.setAttribute('aria-valuenow', String(pct)); }
    if (txt) txt.textContent = (label || 'Loading') + '… ' + pct + '%';
  };
  mp.started = stop;
  mp.fail = function (title, detail) {
    if (mp.done) return;
    stop();
    var v = $('view'); if (!v) return;
    v.innerHTML = '';
    var h1 = document.createElement('h1'); h1.textContent = 'Math practice';
    var card = document.createElement('div'); card.className = 'card error'; card.setAttribute('role', 'alert');
    var p1 = document.createElement('p'); p1.className = 'verdict'; p1.textContent = title;
    var p2 = document.createElement('p'); p2.textContent = detail;
    var retry = document.createElement('button'); retry.type = 'button'; retry.className = 'btn primary'; retry.textContent = 'Try again';
    retry.addEventListener('click', function () { location.reload(); });
    var open = document.createElement('a'); open.className = 'btn'; open.href = location.href; open.target = '_blank'; open.rel = 'noopener'; open.textContent = 'Open it in its own tab';
    card.append(p1, p2, retry, open);
    v.append(h1, card);
  };
  // a module script (main.js or one of its imports) that can't be fetched fires "error" on its script element
  addEventListener('error', function (e) {
    var s = e.target;
    if (s && s.tagName === 'SCRIPT' && s.type === 'module') {
      mp.fail('This page couldn’t start here.', navigator.onLine === false
        ? 'You’re offline, and the app’s files haven’t been downloaded yet. Connect once, then try again.'
        : 'Its files were blocked. This can happen when the page is shown inside another page. Open it in its own tab, or try again.');
    }
  }, true);
  if (!('noModule' in HTMLScriptElement.prototype)) {
    mp.fail('This browser can’t run this page.', 'It needs a browser from 2018 or later. Try another browser.');
    return;
  }
  var timer = setInterval(function () {
    var s = (Date.now() - t0) / 1000;
    var slow = $('boot-slow'), btn = $('boot-retry');
    if (s >= 8 && slow && slow.hidden) { slow.hidden = false; slow.textContent = 'Still loading. The connection seems slow.'; }
    if (s >= 25 && btn && btn.hidden) { btn.hidden = false; slow.textContent = 'This is taking a long time. You can keep waiting, or try again.'; }
    if (s >= 90 && navigator.onLine === false) mp.fail('Couldn’t start.', 'You’re offline, and the app’s files haven’t been downloaded yet. Connect once, then try again.');
  }, 1000);
  var b = $('boot-retry'); if (b) b.addEventListener('click', function () { location.reload(); });
})();
