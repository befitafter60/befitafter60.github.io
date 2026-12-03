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
  var pauseBtn = hero.querySelector('.pause');
  var ccBtn = hero.querySelector('.cc');
  var ccOn = window.innerWidth >= 768, ccLang = null; // phones crop the sides, which cuts off caption lines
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
  var params = 'muted=1&loop=1&controls=0&title=0&byline=0&portrait=0&autopause=0&playsinline=1&dnt=1';
  frame.src = base + (base.indexOf('?') > -1 ? '&' : '?') + params + (reduce ? '&autoplay=0' : '&autoplay=1');
  // Fallback: reveal the video even if the Vimeo controls script can't load
  if (!reduce) frame.addEventListener('load', function () { setTimeout(function () { hero.classList.add('playing'); }, 1500); });

  var icons = {
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
    on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>'
  };
  var muted = true, paused = reduce;
  function render() {
    muteBtn.innerHTML = muted ? icons.off + '<span>Turn sound on</span>' : icons.on + '<span>Mute</span>';
    muteBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    pauseBtn.innerHTML = paused ? icons.play : icons.pause;
    pauseBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    if (ccBtn) { ccBtn.innerHTML = '<span>CC</span><span class="cc-label">' + (ccOn ? 'Captions on' : 'Captions off') + '</span>'; ccBtn.setAttribute('aria-pressed', ccOn ? 'true' : 'false'); }
  }
  render();

  function start() {
    if (!window.Vimeo || !window.Vimeo.Player) return;
    var player = new Vimeo.Player(frame);
    player.on('play', function () { hero.classList.add('playing'); paused = false; render(); });
    player.on('pause', function () { paused = true; render(); });
    muteBtn.addEventListener('click', function () {
      muted = !muted;
      player.setMuted(muted).catch(function () {});
      if (!muted) {
        player.setVolume(1).catch(function () {});
        player.play().catch(function () {});
      }
      render();
    });
    player.getTextTracks().then(function (tr) {
      if (!tr.length) { if (ccBtn) ccBtn.style.display = 'none'; return; }
      var pick = tr.filter(function (x) { return x.language.indexOf('en') === 0 && x.language.indexOf('autogen') === -1; })[0] || tr[0];
      ccLang = pick.language;
      if (ccOn) player.enableTextTrack(ccLang, pick.kind).catch(function () {});
      if (ccBtn) ccBtn.addEventListener('click', function () {
        ccOn = !ccOn;
        (ccOn ? player.enableTextTrack(ccLang, pick.kind) : player.disableTextTrack()).catch(function () {});
        render();
      });
    }).catch(function () { if (ccBtn) ccBtn.style.display = 'none'; });
    pauseBtn.addEventListener('click', function () {
      if (paused) { player.play().catch(function () {}); } else { player.pause().catch(function () {}); }
    });
    // When a testimonial starts playing, quiet the header video
    window.__heroMute = function () { if (!muted) { muted = true; player.setMuted(true).catch(function () {}); render(); } };
  }
  var s = document.createElement('script');
  s.src = 'https://player.vimeo.com/api/player.js';
  s.onload = start;
  s.onerror = function () { hero.querySelector('.hero-controls').style.display = 'none'; };
  document.head.appendChild(s);
})();
