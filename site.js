{
  const REPO = 'u0rhs/burnout3-native';
  const LATEST = 'https://github.com/' + REPO + '/releases/latest';
  const $$ = s => [...document.querySelectorAll(s)];
  // simple drawn marks of our own for each kind of computer (not the systems' logos)
  const ICON = {
    win: '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><rect x="5" y="7" width="34" height="23" rx="2"/><path d="M17 37h10M22 30v7"/></svg>',
    linux: '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="36" height="30" rx="3"/><path d="M11 17l6 5-6 5M21 28h11"/></svg>',
    mac: '<svg viewBox="0 0 44 44" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><rect x="9" y="9" width="26" height="18" rx="2"/><path d="M4 32h36l-3 4H7z"/></svg>',
  };
  // the systems, each with what it needs (README: Requirements and tested platforms) and its file's name ending
  const SYSTEMS = [
    { id: 'win', name: 'Windows', end: '-win64.zip',
      needs: 'Windows 10 or 11, 64-bit, and a graphics card with Vulkan 1.0 or Direct3D 12. Unzip it and start Burnout3Launcher.exe.' },
    { id: 'linux', name: 'Linux', end: '-linux-x86_64.tar.gz',
      needs: 'A 64-bit x86 PC with glibc 2.35 or newer (Ubuntu 22.04, Debian 12, Fedora 36, SteamOS 3 and later), a Vulkan driver, X11 or Wayland.' },
    { id: 'mac', name: 'macOS (Apple Silicon)', short: 'macOS', end: '-macos-arm64.dmg',
      needs: 'A Mac with Apple Silicon (M1 or later). Intel Macs are not supported. The first start needs Open Anyway in System Settings.' },
  ];
  // the visitor's own system, as far as the browser says: only a suggestion, every system stays offered
  const guess = (() => {
    const ua = (navigator.userAgent || '').toLowerCase();
    const p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ua).toLowerCase();
    if (/android|iphone|ipad|mobile/.test(ua) || (/mac/.test(p) && navigator.maxTouchPoints > 1)) return '';   // a phone or tablet: nothing to suggest
    if (/win/.test(p)) return 'win';
    if (/mac/.test(p)) return 'mac';
    if (/linux|x11|cros/.test(p)) return 'linux';
    return '';
  })();
  const me = SYSTEMS.find(s => s.id === guess);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (iso, opt) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(undefined, opt); };
  const FILE = location.protocol === 'file:';
  // the site's own folder (a sub-path on GitHub Pages: /name/), from where the stylesheet lives
  const SITE = new URL('.', document.querySelector('link[rel=stylesheet]').href);
  // once a visit: what GitHub's API and the games list answered (null: no answer, or not yet)
  let release = null, releases = null, stats = null;

  // ---------------------------------------------------------------------------------------------- per page
  function card(s, assets) {
    const a = assets.find(x => x.name.endsWith(s.end));
    const href = a ? a.browser_download_url : LATEST;
    const size = a ? ' (' + Math.round(a.size / 1e6) + ' MB)' : '';
    const mine = s.id === guess;
    return '<div class="sys' + (mine ? ' yours' : '') + '">' + ICON[s.id] +
      '<b>' + esc(s.name) + (mine ? '<span class="tag">your system</span>' : '') + '</b>' +
      '<p class="needs">' + esc(s.needs) + '</p>' +
      '<a class="go" href="' + esc(href) + '">Download for ' + esc(s.short || s.name) + esc(size) + '</a></div>';
  }
  function render() {
    const box = document.getElementById('systems');
    const assets = release ? release.assets || [] : [];
    const mine = SYSTEMS.filter(s => s.id === guess), rest = SYSTEMS.filter(s => s.id !== guess);
    if (box) box.innerHTML = mine.map(s => card(s, assets)).join('') +
      (mine.length ? '<p class="others">Other systems</p>' : '') + rest.map(s => card(s, assets)).join('');
    const v = document.getElementById('dl-ver');
    if (!release) { if (v) v.textContent = 'Each button opens the newest release on GitHub, where its files are listed.'; return; }
    const ver = release.tag_name.replace(/^v/, '');
    const when = day(release.published_at, { year: 'numeric', month: 'long', day: 'numeric' });
    const txt = 'Version ' + ver + (when ? ', released ' + when : '');
    if (v) v.textContent = txt + (guess ? '' : '. It runs on a computer, not on a phone or tablet.');
    $$('[data-rel-line]').forEach(e => e.textContent = txt + '.');
    $$('[data-ver="star"]').forEach(e => e.textContent = 'Version ' + ver);
    $$('[data-ver="finder"]').forEach(e => e.textContent = 'Newest release ' + ver + (when ? ' \u00b7 ' + day(release.published_at, { day: 'numeric', month: 'short', year: 'numeric' }) : ''));
    $$('[data-rel-link]').forEach(e => e.href = release.html_url);
    const sums = assets.find(x => x.name === 'SHA256SUMS');
    if (sums) document.getElementById('sums').href = sums.browser_download_url;
    // the DOWNLOAD box: the visitor's own file, straight
    const a = me && assets.find(x => x.name.endsWith(me.end));
    if (a) {
      $$('[data-sys-line]').forEach(e => e.textContent = 'For ' + me.name + ', ' + Math.round(a.size / 1e6) + ' MB');
      $$('[data-dl-direct]').forEach(e => e.href = a.browser_download_url);
    }
  }
  // NEWS: the newest releases as GitHub lists them (their dates and names only; nothing written by hand)
  function news() {
    if (!releases) return;
    const items = releases.filter(r => !r.draft && !r.prerelease).slice(0, 4).map(r =>
      '<li><time datetime="' + esc(r.published_at) + '">' + esc(day(r.published_at, { year: 'numeric', month: 'short', day: 'numeric' })) +
      '</time><a href="' + esc(r.html_url) + '">' + esc((r.name || r.tag_name).replace(/^Burnout 3 Native /, 'Version ')) + ' is out</a></li>');
    if (items.length) $$('[data-news]').forEach(ul => ul.innerHTML = items.join('') +
      '<li><a href="https://github.com/' + REPO + '/releases">Every release and its notes</a></li>');
  }
  // Online: the live numbers only when the games list's counts answer; never a zero
  function live() {
    if (!stats) return;
    $$('[data-live-players]').forEach(e => e.textContent = stats.players);
    $$('[data-live-games]').forEach(e => e.textContent = stats.games);
    $$('[data-live]').forEach(e => e.hidden = false);
  }

  // The intro: once a visit, as soon as its pictures are decoded; Replay intro plays it again; with the 2005 original,
  // timed to its music. The stage is the current page's (none on inner pages).
  let stage = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const T = {};
  const play = synced => {
    if (still.matches || !stage) return;
    clearTimeout(T.w);
    stage.classList.remove('play', 'synced'); void stage.offsetWidth;
    stage.classList.add('pre', 'play'); if (synced === true) stage.classList.add('synced');
    clearTimeout(T.t); T.t = setTimeout(() => stage && stage.classList.remove('pre', 'play', 'synced'), synced === true ? 1900 : 1500);
  };
  // with the 2005 music: the pale ghost while the music swells, the crash at 3.40 s of it (the old Flash's cue), the
  // logo on the hit at 4.60 s; reduced motion: the sound alone, the picture stands
  const CRASH_AT = 3.40;
  const syncIntro = t => {
    if (still.matches || !stage) return;
    clearTimeout(T.t); clearTimeout(T.w);
    stage.classList.remove('play', 'synced'); stage.classList.add('pre');
    T.w = setTimeout(() => play(true), Math.max(0, (CRASH_AT - t) * 1000));
  };
  const endIntro = () => { clearTimeout(T.w); if (stage && !stage.classList.contains('play')) stage.classList.remove('pre'); };
  const leaveIntro = () => { clearTimeout(T.w); clearTimeout(T.t); stage = null; };

  function initPage(first) {
    stage = document.getElementById('stage');
    $$('[data-sys]').forEach(e => { if (me) { e.textContent = 'Your system: ' + me.name; e.hidden = false; } });
    render(); news(); live();
    $$('[data-music],[data-snippet]').forEach(b => { if (!FILE) b.setAttribute('role', 'button'); });
    // the first visit's silent intro (only on a real load: its start line is not run after a swap)
    if (first && stage && stage.classList.contains('pre')) {
      let gone = false;
      const wait = setTimeout(() => { gone = true; stage && stage.classList.remove('pre'); }, 2500);   // slow pictures: no intro
      Promise.all([...stage.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : 0)).then(() => {
        if (gone) return;
        clearTimeout(wait);
        try { sessionStorage.setItem('b3intro', '1'); } catch (e) {}
        play();
      });
    }
    const rb = document.getElementById('replay');
    if (rb && !still.matches) rb.hidden = false;
    labels();
    // the left column: this page's own link in the thin red box
    const here = location.pathname.split('/').pop() || 'index.html';
    $$('.groups-nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === here));
    $$('.sheet a[href]').forEach(a => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // ---------------------------------------------------------------------------------------------- once a visit
  // GitHub's API: the releases, newest first (no key; without an answer every button goes to the releases page)
  fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=6', { headers: { Accept: 'application/vnd.github+json' } })
    .then(r => r.ok ? r.json() : null).then(j => {
      if (!Array.isArray(j)) return;
      releases = j; release = j.find(x => !x.draft && !x.prerelease && x.tag_name) || null;
      render(); news();
    }).catch(() => {});
  // the games list's counts (GET /v1/stats: updated, compat, games, players; counts only, cached 30 s)
  fetch('https://b3-lobby.b3native.workers.dev/v1/stats').then(r => r.ok ? r.json() : null).then(j => {
    const ok = n => Number.isInteger(n) && n >= 0;
    if (!j || !ok(j.games) || !ok(j.players) || j.games === 0) return;
    stats = j; live();
  }).catch(() => {});

  // DOWNLOAD buttons open the choice (the dialog lives outside the swapped part); without it they are plain links
  const dlg = document.getElementById('dl-choice');
  const canDialog = dlg && typeof dlg.showModal === 'function';

  // MUSIC: songs.json, in order: the bands' own videos on YouTube through its embedded player (youtube-nocookie.com);
  // an entry with "file" would be played by a plain <audio>. Nothing is asked of YouTube before Play music is pressed,
  // nothing plays by itself. The panel lives outside the swapped part of the page, so it plays on across our pages;
  // after a real reload the next page offers Resume.
  const M = { songs: null, i: 0, player: null, audio: null, panel: null, on: false, errs: 0, vol: 70, aT: null };
  const KEY = 'b3music';
  let saved = (() => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } })();
  const now = () => M.audio ? Math.floor(M.audio.currentTime || 0) : M.player && M.player.getCurrentTime ? Math.floor(M.player.getCurrentTime()) : 0;
  const remember = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ on: M.on, i: M.i, t: now() })); } catch (e) {} };
  const show = () => {
    const s = M.songs[M.i], p = M.panel;
    p.querySelector('.np-band').textContent = s.band;
    p.querySelector('.np-song').textContent = s.song;
    p.querySelector('.np-album').textContent = s.album || '';
    const np = p.querySelector('.np'); np.classList.remove('in'); void np.offsetWidth; np.classList.add('in');
    const yt = p.querySelector('.np-yt');
    yt.hidden = !s.id; if (s.id) yt.href = 'https://www.youtube.com/watch?v=' + s.id;
    p.querySelector('.np-art').hidden = !s.file;
    p.querySelector('.np-video').hidden = !!s.file;
  };
  const quietAudio = () => { clearTimeout(M.aT); if (M.audio) { M.audio.pause(); M.audio.removeAttribute('src'); M.audio.load(); M.audio = null; } };
  const playFile = (s, t0) => {
    if (M.player) { try { M.player.stopVideo(); } catch (e) {} }
    const au = M.audio = new Audio(); au.preload = 'none'; au.volume = M.vol / 100;
    let started = false;
    const skip = () => { if (M.audio === au && !started) { quietAudio(); next(); } };   // no answer or an error: the next song
    au.addEventListener('playing', () => { started = true; clearTimeout(M.aT); });
    au.addEventListener('ended', () => { if (M.audio === au) { quietAudio(); next(); } });
    au.addEventListener('error', skip);
    au.src = s.file;
    if (t0) au.currentTime = t0;
    M.aT = setTimeout(skip, 3000);
    au.play().catch(skip);
  };
  const playVideo = (s, t0) => {
    quietAudio();
    if (M.player) { M.player.loadVideoById({ videoId: s.id, startSeconds: t0 || 0 }); return; }
    const make = () => {
      M.player = new YT.Player('np-yt', {
        host: 'https://www.youtube-nocookie.com', videoId: s.id, width: 356, height: 200,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: t0 || 0 },
        events: {
          onReady: e => { e.target.setVolume(M.vol); e.target.playVideo(); },
          onStateChange: e => { if (e.data === 1) M.errs = 0; if (e.data === 0) next(); },
          onError: () => {   // a video that is gone or can't be embedded: the next song; three in a row: YouTube won't play here
            if (++M.errs < 3) return next();
            try { M.player.destroy(); } catch (x) {} M.player = null;
            const p = M.panel;
            p.querySelector('.np-video').hidden = true; p.querySelector('.np-msg').hidden = false;
            p.querySelector('.np-skip').hidden = true; p.querySelector('.np-vol').hidden = true;
          },
        },
      });
    };
    if (window.YT && YT.Player) make();
    else {
      window.onYouTubeIframeAPIReady = make;
      const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc);
    }
  };
  const playSong = t0 => { if (!M.panel) return; show(); const s = M.songs[M.i]; if (s.file) playFile(s, t0); else playVideo(s, t0); remember(); };
  const next = () => { if (!M.panel) return; M.i = (M.i + 1) % M.songs.length; playSong(0); };
  const stopMusic = () => {
    M.on = false; saved = null; remember();
    quietAudio();
    if (M.player) { try { M.player.destroy(); } catch (e) {} M.player = null; }
    if (M.panel) { M.panel.remove(); M.panel = null; }
    labels();
  };
  const buildPanel = () => {
    const p = M.panel = document.createElement('section');
    p.className = 'np-panel'; p.setAttribute('aria-label', 'Music');
    p.innerHTML = '<div class="np-video"><div id="np-yt"></div></div>' +
      '<img class="np-art" hidden src="' + SITE.href + 'img/hero-art-1192.webp" width="1192" height="670" alt="">' +
      '<div class="np"><span class="np-bar"></span><p class="np-band"></p><p class="np-song"></p><p class="np-album"></p></div>' +
      '<div class="np-ctl"><button type="button" class="np-skip">Skip &#9654;&#9654;</button>' +
      '<label class="np-vol">Volume <input type="range" min="0" max="100" value="70"></label>' +
      '<button type="button" class="np-close" aria-label="Stop the music and close">&#10005;</button></div>' +
      '<p class="np-msg" hidden>YouTube won&rsquo;t play here.</p><a class="np-yt" href="#">On YouTube</a>';
    document.body.appendChild(p);
    p.querySelector('.np-skip').addEventListener('click', () => { quietAudio(); next(); });
    p.querySelector('.np-close').addEventListener('click', stopMusic);
    p.querySelector('.np-vol input').addEventListener('input', e => {
      M.vol = +e.target.value;
      if (M.audio) M.audio.volume = M.vol / 100;
      if (M.player && M.player.setVolume) M.player.setVolume(M.vol);
    });
  };
  const startMusic = () => {
    stopSnippet();
    M.on = true; M.errs = 0; buildPanel(); labels();
    playSong(saved && saved.on && saved.i === M.i ? saved.t || 0 : 0);
  };
  const pressMusic = () => {
    if (S.au) return stopSnippet();   // the inner pages' button is "Stop" for the 2005 original too
    if (M.on) return stopMusic();
    const begin = () => { if (saved && saved.on && typeof saved.i === 'number' && saved.i < M.songs.length) M.i = saved.i; startMusic(); };
    if (M.songs) return begin();
    fetch(SITE.href + 'songs.json').then(r => r.json()).then(j => { M.songs = j.filter(s => s.id || s.file); begin(); })
      .catch(() => { location.href = document.querySelector('[data-music]').href; });
  };
  addEventListener('pagehide', () => { if (M.on) remember(); });

  // THE 2005 ORIGINAL: the old website's minute of "Just Tonight..." (from our own server) with our intro timed to it.
  // Nothing is asked of that server before the press; no panel; at its end, silence. It and the radio stop each other.
  const S = { au: null, waitT: null, msg: '', msgT: null, loading: false };
  const stopSnippet = () => {
    clearTimeout(S.waitT); S.loading = false;
    if (S.au) { S.au.pause(); S.au.removeAttribute('src'); S.au.load(); S.au = null; }
    endIntro(); labels();
  };
  const pressSnippet = href => {
    if (S.au) return stopSnippet();
    if (M.on) stopMusic();
    clearTimeout(S.msgT); S.msg = '';
    const au = S.au = new Audio(); au.preload = 'none';
    let started = false;
    const fail = () => {   // no answer in 10 s, or an error: a word on the button for a moment
      if (started || S.au !== au) return;
      stopSnippet(); S.msg = 'Not available right now'; labels();
      S.msgT = setTimeout(() => { S.msg = ''; labels(); }, 3000);
    };
    au.addEventListener('playing', () => { if (!started) { started = true; S.loading = false; clearTimeout(S.waitT); labels(); syncIntro(au.currentTime); } });
    au.addEventListener('ended', () => { if (S.au === au) stopSnippet(); });
    au.addEventListener('error', fail);
    au.src = href;
    S.loading = true;   // "Loading..." on the button until it really plays (a slow line: up to 10 s)
    S.waitT = setTimeout(fail, 10000);
    au.play().catch(fail);
    labels();
  };

  // the music buttons' words, on whichever page is shown
  function labels() {
    $$('[data-music]').forEach(b => {
      b.querySelector('.mb-label').textContent = S.au ? 'Stop' : M.on ? 'Stop music' : saved && saved.on ? 'Resume music' : 'Play music';
      b.setAttribute('aria-pressed', S.au || M.on ? 'true' : 'false');
    });
    $$('[data-snippet]').forEach(b => {
      b.querySelector('.sn-label').textContent = S.msg || (S.au ? (S.loading ? 'Loading...' : 'Stop') : '2005 original');
      b.setAttribute('aria-pressed', S.au ? 'true' : 'false');
    });
  }

  // one listener for the whole document: the buttons work on whatever page has been swapped in
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target.closest('[data-music],[data-snippet],[data-dl],#replay');
    if (!t) return;
    if (t.matches('#replay')) { play(); return; }
    if (t.matches('[data-dl]')) { if (canDialog) { e.preventDefault(); render(); dlg.showModal(); } return; }
    if (FILE) return;   // a page opened as a file: the music buttons stay plain links
    e.preventDefault();
    if (t.matches('[data-music]')) pressMusic(); else pressSnippet(t.href);
  });

  // the music buttons are links acting as buttons: Space presses them too (once a press, and the page does not scroll)
  document.addEventListener('keydown', e => {
    if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target.closest && e.target.closest('[data-music],[data-snippet]');
    if (!t || FILE) return;
    e.preventDefault();
    if (!e.repeat) t.click();
  });

  // ---------------------------------------------------------------------------------------------- our pages, swapped
  // A link to another page of ours: fetch it and swap the sheet (the music panel and the 2005 audio live outside it, so
  // they play on). Outside links, downloads, a modifier key or middle click, a file opened from disk, a failed fetch:
  // the browser loads the page as usual.
  const ours = u => u.origin === location.origin && u.pathname.startsWith(SITE.pathname) && /(\.html|\/)$/.test(u.pathname);
  const say = document.createElement('p');
  say.className = 'sr'; say.setAttribute('aria-live', 'polite'); document.body.appendChild(say);
  let navN = 0, shown = location.pathname;
  const swap = (url, push, scroll) => {
    const n = ++navN;
    try { history.replaceState(Object.assign({}, history.state, { scroll: scrollY }), ''); } catch (x) {}
    return fetch(url.href, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw 0; return r.text(); }).then(html => {
      if (n !== navN) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const sheet = doc.querySelector('.sheet');
      if (!sheet) throw 0;
      leaveIntro();
      document.querySelector('.sheet').replaceWith(document.adoptNode(sheet));
      document.title = doc.title;
      const d = doc.querySelector('meta[name=description]'), md = document.querySelector('meta[name=description]');
      if (d && md) md.setAttribute('content', d.getAttribute('content'));
      document.body.className = doc.body.className;
      if (push) history.pushState({ scroll: 0 }, '', url.href);
      shown = url.pathname;
      initPage(false);
      const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView(); else scrollTo(0, scroll || 0);
      if (canDialog && url.hash === '#choose') dlg.showModal();
      const h = document.querySelector('main h1');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      say.textContent = doc.title;
    }).catch(() => { location.href = url.href; });
  };
  if (!FILE && history.pushState) {
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (!ours(u)) return;
      if (u.pathname === location.pathname && u.search === location.search) {
        if (!u.hash) { e.preventDefault(); scrollTo(0, 0); }   // this page itself: no reload (it would stop the music)
        return;   // an anchor on this page: the browser's own jump
      }
      e.preventDefault();
      swap(u, true, 0);
    });
    addEventListener('popstate', e => {
      const u = new URL(location.href);
      if (u.pathname === shown) return;   // between anchors of the page shown: the browser's own
      swap(u, false, e.state && e.state.scroll || 0);
    });
    history.scrollRestoration = 'manual';
    addEventListener('pagehide', () => { try { history.replaceState(Object.assign({}, history.state, { scroll: scrollY }), ''); } catch (x) {} });
  }

  initPage(true);
  {   // a real reload or a return to this address: the place it was left at
    const back = history.state && history.state.scroll;
    if (back && !location.hash) addEventListener('load', () => scrollTo(0, back), { once: true });
  }
  if (canDialog && location.hash === '#choose') dlg.showModal();   // a link straight to the choice
}
