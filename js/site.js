/* Be Fit After 60 — site scripts */
(function () {
  // ---- Mobile menu ----
  var btn = document.querySelector('.menu-btn');
  var nav = document.querySelector('.nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ---- Pricing pop-up ----
  var dlg = document.getElementById('pricing');
  document.querySelectorAll('[data-pricing]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (dlg && dlg.showModal) { e.preventDefault(); dlg.showModal(); }
    });
  });
  if (dlg) {
    dlg.querySelector('.close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  // ---- Forms: on preview copies (not the live site) they cannot send ----
  var live = /befitafter60\.com$|github\.io$/.test(location.hostname);
  if (!live) {
    document.querySelectorAll('form[data-form]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        f.querySelector('.form-status').textContent = 'Preview only: this form will send to Joe once the site is live.';
      });
    });
  } else {
    // Live site: send in the background and show the thank-you page within a few seconds
    document.querySelectorAll('form[data-form]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        var hp = f.querySelector('input[name="_honey"]');
        if (hp && hp.value) return;            // spam bot: let it go the slow way
        if (!window.fetch || !window.FormData) return;
        e.preventDefault();
        var btn = f.querySelector('button[type="submit"]');
        if (btn.disabled) return;
        btn.disabled = true; btn.setAttribute('data-label', btn.textContent); btn.textContent = 'Sending…';
        var st = f.querySelector('.form-status'); if (st) st.textContent = 'Sending your message…';
        var next = (f.querySelector('input[name="_next"]') || {}).value || '/thanks.html';
        var done = false;
        function go() { if (!done) { done = true; location.href = next; } }
        function fallback() { if (!done) { done = true; HTMLFormElement.prototype.submit.call(f); } }
        var url = f.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        try {
          fetch(url, { method: 'POST', body: new FormData(f), headers: { 'Accept': 'application/json' }, keepalive: true })
            .then(function (r) { if (r.ok) go(); else fallback(); })
            .catch(fallback);
        } catch (err) { fallback(); return; }
        setTimeout(go, 3500);                   // the message keeps sending even after the page changes
      });
    });
  }

  // ---- Testimonial videos: only one plays at a time ----
  var vids = document.querySelectorAll('.tv video');
  vids.forEach(function (v) {
    v.addEventListener('play', function () {
      vids.forEach(function (o) { if (o !== v) o.pause(); });
      if (window.__heroMute) window.__heroMute();
    });
  });

  // ---- Video header (Vimeo) ----
  var hero = document.getElementById('hero');
  if (!hero) return;
  var frame = hero.querySelector('iframe');
  var muteBtn = hero.querySelector('.mute');
  var capBox = hero.querySelector('.hero-captions');
  var playHint = hero.querySelector('.hero-play');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RATIO = 16 / 9;

  // Size the video to cover the header (crops the sides on tall phone screens, keeps the center)
  function cover() {
    var w = hero.clientWidth, h = hero.clientHeight;
    var vw = w, vh = w / RATIO;
    if (vh < h) { vh = h; vw = h * RATIO; }
    frame.style.width = Math.ceil(vw) + 2 + 'px';
    frame.style.height = Math.ceil(vh) + 2 + 'px';
  }
  cover();
  window.addEventListener('resize', cover);

  var base = frame.getAttribute('data-src');
  var params = 'muted=1&loop=1&controls=0&title=0&byline=0&portrait=0&autopause=0&playsinline=1&dnt=1&texttrack=false';
  frame.src = base + (base.indexOf('?') > -1 ? '&' : '?') + params + (reduce ? '&autoplay=0' : '&autoplay=1');
  // Fallback: reveal the video even if the Vimeo controls script can't load
  if (!reduce) frame.addEventListener('load', function () { setTimeout(function () { hero.classList.add('playing'); }, 1500); });

  // ---- Our own captions (from Joe's caption file) so they always fit the visible part of the video ----
  var cues = [];
  function secs(t) { var p = t.trim().split(':'); var n = 0; for (var i = 0; i < p.length; i++) n = n * 60 + parseFloat(p[i]); return n; }
  if (capBox) fetch(capBox.getAttribute('data-src')).then(function (r) { return r.text(); }).then(function (txt) {
    txt.replace(/\r/g, '').split(/\n\n+/).forEach(function (b) {
      var lines = b.split('\n'), k = -1;
      for (var i = 0; i < lines.length; i++) if (lines[i].indexOf('-->') > -1) { k = i; break; }
      if (k < 0) return;
      var t = lines[k].split('-->');
      cues.push({ a: secs(t[0]), b: secs(t[1].trim().split(' ')[0]), text: lines.slice(k + 1).join(' ').trim() });
    });
  }).catch(function () {});
  var shown = '';
  function showCaption(time) {
    var c = '';
    for (var i = 0; i < cues.length; i++) if (time >= cues[i].a && time <= cues[i].b + 0.25) { c = cues[i].text; break; }
    if (c === shown) return;
    shown = c;
    capBox.innerHTML = c ? '<span>' + c.replace(/[<>&]/g, '') + '</span>' : '';
  }

  var icons = {
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
    on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>'
  };
  var muted = true, paused = reduce;
  function render() {
    muteBtn.innerHTML = muted ? icons.off : icons.on;
    muteBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    muteBtn.setAttribute('title', muted ? 'Turn sound on' : 'Turn sound off');
    muteBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    hero.classList.toggle('paused', paused);
  }
  render();

  function start() {
    if (!window.Vimeo || !window.Vimeo.Player) return;
    var player = new Vimeo.Player(frame);
    player.disableTextTrack().catch(function () {});
    player.on('play', function () { hero.classList.add('playing'); paused = false; render(); });
    player.on('pause', function () { paused = true; render(); });
    player.on('timeupdate', function (d) { if (capBox) showCaption(d.seconds); });
    muteBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      muted = !muted;
      player.setMuted(muted).catch(function () {});
      if (!muted) {
        player.setVolume(1).catch(function () {});
        player.play().catch(function () {});
      }
      render();
    });
    // Tap or click anywhere on the video to pause / resume (no visible button needed)
    function toggle() { if (paused) { player.play().catch(function () {}); } else { player.pause().catch(function () {}); } }
    hero.addEventListener('click', function (e) { if (!e.target.closest('.mute')) toggle(); });
    // When a testimonial starts playing, quiet the header video
    window.__heroMute = function () { if (!muted) { muted = true; player.setMuted(true).catch(function () {}); render(); } };
  }
  var s = document.createElement('script');
  s.src = 'https://player.vimeo.com/api/player.js';
  s.onload = start;
  s.onerror = function () { muteBtn.style.display = 'none'; };
  document.head.appendChild(s);
})();

// ---- Short looping class clip (Fairfield page) ----
(function () {
  var on = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
  var off = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.clip').forEach(function (box) {
    var v = box.querySelector('video'), b = box.querySelector('.mute');
    function render() {
      b.innerHTML = v.muted ? off : on;
      b.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
      b.setAttribute('title', v.muted ? 'Turn sound on' : 'Turn sound off');
      b.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      box.classList.toggle('paused', v.paused);
    }
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    v.addEventListener('play', render); v.addEventListener('pause', render); v.addEventListener('volumechange', render);
    b.addEventListener('click', function (e) { e.stopPropagation(); v.muted = !v.muted; if (!v.muted) { v.volume = 1; v.play(); } });
    box.addEventListener('click', function (e) { if (e.target.closest('.mute')) return; if (v.paused) { v.dataset.user = ''; v.play(); } else { v.dataset.user = 'paused'; v.pause(); } });
    render();
  });
})();

// ---- Silent looping activity videos (About page) ----
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.act-video').forEach(function (v) {
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); v.setAttribute('controls', ''); return; }
  });
})();

// ---- Keep Joe's age current (birthday May 4) ----
(function () {
  var d = new Date(), a = d.getFullYear() - 1951;
  if (d.getMonth() < 4 || (d.getMonth() === 4 && d.getDate() < 4)) a--;
  document.querySelectorAll('.joe-age').forEach(function (el) { el.textContent = a; });
})();


// ---- Tap a gallery tile to view it large; tap again to close ----
(function () {
  var tiles = document.querySelectorAll('.act');
  if (!tiles.length) return;
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Larger view. Tap to close.');
  box.innerHTML = '<div class="lb-inner"></div><p class="lb-cap"></p><span class="lb-close" aria-hidden="true">&times;</span>';
  document.body.appendChild(box);
  var inner = box.querySelector('.lb-inner'), cap = box.querySelector('.lb-cap'), last = null;
  function open(t) {
    last = t;
    var img = t.querySelector('img'), vid = t.querySelector('video');
    inner.innerHTML = '';
    if (img) {
      var big = document.createElement('img');
      big.src = img.getAttribute('data-full') || img.src; big.alt = img.alt;
      inner.appendChild(big);
    } else if (vid) {
      var v = document.createElement('video');
      v.src = vid.querySelector('source').src; v.muted = true; v.loop = true; v.autoplay = true;
      v.setAttribute('playsinline', ''); v.poster = vid.poster;
      inner.appendChild(v); v.play && v.play().catch(function () {});
    }
    cap.textContent = t.querySelector('figcaption').textContent;
    box.classList.add('open'); document.documentElement.classList.add('lb-lock');
    box.focus && box.setAttribute('tabindex', '-1'), box.focus();
  }
  function close() {
    box.classList.remove('open'); document.documentElement.classList.remove('lb-lock');
    inner.innerHTML = '';
    if (last) last.focus();
  }
  tiles.forEach(function (t) {
    t.addEventListener('click', function () { open(t); });
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(t); } });
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('open')) close(); });
})();

// ---- Silent looping videos: play whenever on screen (robust for Safari) ----
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lazy = document.querySelectorAll('video[data-lazy]');
  var loops = document.querySelectorAll('.clip video, video[data-lazy], .act-video');
  if (reduce) { lazy.forEach(function (v) { v.setAttribute('controls', ''); }); return; }
  function start(v) {
    if (v.dataset.user === 'paused') return;
    v.muted = true; v.setAttribute('muted', ''); v.playsInline = true;
    if (v.readyState === 0) { v.preload = 'auto'; if (!v.__loaded) { v.__loaded = true; v.load(); } }
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      v.addEventListener('canplay', function () { if (v.__vis) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } }, { once: true });
    });
  }
  if (!('IntersectionObserver' in window)) { loops.forEach(start); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target; v.__vis = e.isIntersecting;
      if (e.isIntersecting) start(v); else if (!v.paused) v.pause();
    });
  }, { rootMargin: '150px 0px', threshold: 0.05 });
  loops.forEach(function (v) {
    io.observe(v);
    v.addEventListener('canplay', function () { if (v.__vis && v.paused) start(v); });
  });
  // Safari sometimes blocks the very first autoplay until the page is touched: retry on first scroll or tap
  function kick() { loops.forEach(function (v) { if (v.__vis && v.paused) start(v); }); }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('touchstart', kick, { passive: true, once: true });
})();
