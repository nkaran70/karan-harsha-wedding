(() => {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reducedQuery.matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const root = document.documentElement;
  const invite = $('#invite');
  const hero = $('#hero');
  const doors = $('#doors');
  const live = $('#live');

  /* ── Tiers (see index.html): a slow-frame check steps a phone down one tier if it was over-rated ── */
  const tier = () => (root.className.match(/\bt-(top|mid|base)\b/) || [])[1];
  const lite = () => tier() === 'base';
  const light = () => tier() !== 'top';
  if (!/[?&]tier=/.test(location.search)) {
    let n = 0, t0 = 0;
    requestAnimationFrame(function probe(t) {
      if (!t0) t0 = t;
      if (++n < 40) return requestAnimationFrame(probe);
      if ((t - t0) / (n - 1) > 26 && tier() !== 'base') root.className = root.className.replace(/\bt-(top|mid)\b/, (m, x) => x === 'top' ? 't-mid' : 't-base');
    });
  }

  const seededEarly = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  /* ── Embroidery ── */
  $('#art-defs').innerHTML = Art.defs();
  $$('[data-art]').forEach(el => {
    const make = Art[el.dataset.art];
    const draw = () => { if (make) el.innerHTML = make(el.dataset.seed ? Number(el.dataset.seed) : undefined); };
    if (!el.dataset.img) {
      draw();
      // Zari frames: the gold line stays a live drawing (it stitches itself on); the flowers over it are a picture.
      if (el.dataset.top) {
        const [t, r, , l, w] = el.dataset.pad.split(',').map(Number);
        const top = new Image();
        top.className = 'art-top';
        top.alt = '';
        top.decoding = 'async';
        top.setAttribute('aria-hidden', 'true');
        top.style.cssText = `max-width:none;height:auto;width:${(100 + (l + r) / w * 100).toFixed(3)}%;margin:-${(t / w * 100).toFixed(3)}% 0 0 -${(l / w * 100).toFixed(3)}%`;
        top.onload = () => { const live = el.querySelector('svg.art-top'); if (live) live.replaceWith(top); };
        top.src = el.dataset.top;
        if (top.decode) top.decode().catch(() => {});   // decode while the curtains are still closed
      }
      return;
    }
    // The big lit-embroidery pieces are shipped as images of that same drawing: revealing a picture is cheap,
    // re-lighting a filtered SVG on every frame of a reveal is not. The live drawing is the fallback.
    // pad = [top, right, bottom, left, width] in the pixels the picture was drawn at; used as % so it scales with the box
    const [t, r, b, l, w] = el.dataset.pad.split(',').map(Number), pc = v => `${(v / w * 100).toFixed(3)}%`;
    el.style.display = 'flow-root';
    const img = new Image();
    img.className = 'raw' in el.dataset ? 'art-img' : 'art art-img';
    img.alt = '';
    img.decoding = 'async';
    img.setAttribute('aria-hidden', 'true');
    const box = document.createElement('div');
    box.className = 'wipe';
    box.style.cssText = `overflow:hidden;margin:-${pc(t)} -${pc(r)} -${pc(b)} -${pc(l)}`;
    img.style.cssText = 'display:block;width:100%;height:auto';
    img.onerror = () => { el.classList.remove('wiped'); draw(); };
    img.src = el.dataset.img;
    box.appendChild(img);
    el.appendChild(box);
    el.classList.add('wiped');
    if (img.decode) img.decode().catch(() => {});   // decode now, not mid-reveal
  });

  // Sparkles: small gold stars that glint on the velvet panels and on the hanging strings of the opening page.
  $$('.twinkles').forEach((box, b) => {
    const R = seededEarly(311 + b * 17), sides = box.dataset.sides;
    let html = '';
    for (let i = 0; i < Number(box.dataset.n || 10); i++) {
      const x = sides ? (i % 2 ? 5 + R() * 16 : 79 + R() * 16) : 4 + R() * 92;
      const y = sides ? 6 + R() * 52 : 3 + R() * 94;
      html += `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${(7 + R() * 9).toFixed(1)}px;--t:${(2.6 + R() * 3).toFixed(2)}s;--dl:${(-R() * 6).toFixed(2)}s"></i>`;
    }
    box.innerHTML = html;
  });

  // Strings of gold, pearl and jasmine hang from the thoranam either side of the names.
  function hangLadis() {
    const H = hero.clientHeight;
    const specs = [[7, .56], [13, .44], [19, .32], [93, .56], [87, .44], [81, .32]];
    $('#ladis').innerHTML = specs.map(([x, f], i) => {
      const sway = (4.6 + (i * 1.37 % 2)).toFixed(2);
      return `<div class="ladi-wrap" style="left:${x}%;--i:${i % 3};--sway:${sway}s;--sway-delay:${(-i * .9).toFixed(2)}s">${Art.haar(Math.round(H * f), 100 + i)}</div>`;
    }).join('');
  }
  hangLadis();

  /* ── The entrance: a carved arch and a rose-draped pavilion (art.js), drawn as stacked layers ── */
  const gateBox = $('#gate');
  gateBox.innerHTML = Art.gate().join('');
  const G = sel => gateBox.querySelector(sel);
  const L = {bg: G('.g-bg'), glow: G('.g-glow'), seal: G('.g-seal'), mono: G('.g-mono')};
  const OPEN_MS = 2800, LIFT_MS = 280;
  const lift = () => reduced() ? 0 : LIFT_MS;
  const GW = 926, GH = 1617, SX = 464, SY = 437;   // the entrance picture, and the seal's centre on it
  const white = gateBox.appendChild(document.createElement('div'));
  white.className = 'gate-white';
  // Every layer is cropped alike ("slice"); this maps a point of the picture to a layer's pixels.
  function gatePoint(x, y) {
    const W = gateBox.clientWidth, H = gateBox.clientHeight, k = Math.max(W / GW, H / GH);
    return `${((W - GW * k) / 2 + x * k).toFixed(1)}px ${((H - GH * k) / 2 + y * k).toFixed(1)}px`;
  }
  function placeOrigins() {
    const seal = gatePoint(SX, SY);
    [L.seal, L.glow, L.mono, L.bg].forEach(el => { el.style.transformOrigin = seal; });
  }
  placeOrigins();
  let anims = [];

  // Tap: the seal gives a little pop, then the scene pushes in towards it while a soft white light rises;
  // the HK artwork fades as we pass through, and the light melts away into the invitation, where the toran
  // and strings drop in as before. The zoom stays modest (about 3x): phones handle it without tearing.
  function curtainAnims() {
    const dur = reduced() ? 1 : OPEN_MS;
    const pop = 'cubic-bezier(.2,.9,.3,1.25)', dive = 'cubic-bezier(.5,0,.75,.45)';
    const o = {duration: dur, fill: 'both'};
    const hold = (k, at) => [{transform: `scale(${k})`, offset: at}, {transform: `scale(${k})`}];
    return [
      L.mono.animate([
        {transform: 'none', opacity: 1, easing: pop}, {transform: 'scale(1.05)', opacity: 1, offset: .12, easing: dive},
        {transform: 'scale(2.2)', opacity: 0, offset: .5}, {transform: 'scale(2.2)', opacity: 0}
      ], o),
      L.seal.animate([{transform: 'none', easing: pop}, {transform: 'scale(1.05)', offset: .12, easing: dive}, ...hold(3.1, .64)], o),
      L.bg.animate([{transform: 'none', easing: pop}, {transform: 'scale(1.02)', offset: .12, easing: dive}, ...hold(2.5, .64)], o),
      L.glow.animate([
        {opacity: .45, transform: 'scale(.85)'}, {opacity: 1, transform: 'scale(1.1)', offset: .12},
        {opacity: 0, transform: 'scale(2.2)', offset: .55}, {opacity: 0, transform: 'scale(2.2)'}
      ], o),
      white.animate([{opacity: 0}, {opacity: 0, offset: .26}, {opacity: 1, offset: .58, easing: 'ease-in'}, {opacity: 1}], o),
      doors.animate([{opacity: 1}, {opacity: 1, offset: .64}, {opacity: 0, offset: .93, easing: 'ease-out'}, {opacity: 0}], o)
    ];
  }
  // Return: the entrance fades back in over the page from soft light, settling from a slight zoom.
  const CLOSE_MS = 1500;
  function returnAnims() {
    const dur = reduced() ? 1 : CLOSE_MS, ease = 'cubic-bezier(.25,.6,.3,1)';
    const o = {duration: dur, fill: 'both'};
    return [
      doors.animate([{opacity: 0}, {opacity: 1, offset: .38}, {opacity: 1}], o),
      white.animate([{opacity: 1}, {opacity: 1, offset: .38}, {opacity: 0, offset: .9, easing: 'ease-out'}, {opacity: 0}], o),
      L.bg.animate([{transform: 'scale(1.1)', easing: ease}, {transform: 'none'}], o),
      L.seal.animate([{transform: 'scale(1.12)', easing: ease}, {transform: 'none'}], o),
      L.mono.animate([{transform: 'scale(1.12)', opacity: 0, easing: ease}, {transform: 'scale(1.12)', opacity: 0, offset: .3}, {transform: 'none', opacity: 1}], o),
      L.glow.animate([{opacity: 0}, {opacity: 0, offset: .5}, {opacity: .45}], o)
    ];
  }
  const stopCurtains = () => { anims.forEach(a => a.cancel()); anims = []; };

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!busy) placeOrigins(); }, 150);
  });

  /* ── Music: a bansuri cover of "Perfect". It tries to play as the page loads; where the browser holds sound
        back (phones, Safari, most first visits), it starts on the guest's first touch, click or key press.
        The icon follows what the audio is really doing; the speaker mutes it for the rest of the visit. ── */
  const music = (() => {
    const btn = $('#music');
    const audio = new Audio();
    audio.src = 'assets/music.m4a?v=1';
    audio.loop = true;
    audio.preload = 'none';   // fetched once the page has loaded (or at the first touch), never ahead of the entrance
    let userMuted = false, rolling = false, lastT = -1, fadeRaf = 0, hiddenPause = false;
    const show = v => {
      btn.classList.toggle('on', v);
      btn.setAttribute('aria-pressed', String(v));
      btn.setAttribute('aria-label', v ? 'Mute music' : 'Play music');
    };
    // Volume fades (iPhones ignore volume and simply play or pause).
    function fade(to, ms, done) {
      cancelAnimationFrame(fadeRaf);
      const from = audio.volume, t0 = performance.now();
      const step = t => {
        const k = Math.min(1, (t - t0) / ms);
        audio.volume = from + (to - from) * k * k * (3 - 2 * k);
        if (k < 1) fadeRaf = requestAnimationFrame(step); else if (done) done();
      };
      fadeRaf = requestAnimationFrame(step);
    }
    // A browser may report play() as started and still hold the sound back, so "playing" means the time is moving.
    audio.addEventListener('timeupdate', () => {
      if (!audio.paused && audio.currentTime > lastT && lastT >= 0 && !rolling) { rolling = true; show(true); unlisten(); }
      lastT = audio.currentTime;
    });
    audio.addEventListener('pause', () => { rolling = false; lastT = -1; if (!hiddenPause) show(false); if (!userMuted && !hiddenPause) listen(); });
    function tryPlay() {
      if (userMuted || (rolling && !audio.paused)) return;
      if (audio.paused) { audio.volume = 0; fade(.75, 2400); }
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    }
    // Every touch, click or key press tries again until the music is really playing.
    const gestures = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown'];
    const onGesture = e => { if (!(e.target.closest && e.target.closest('#music'))) tryPlay(); };
    let listening = false;
    function listen() { if (listening) return; listening = true; gestures.forEach(g => document.addEventListener(g, onGesture, true)); }
    function unlisten() { if (!listening) return; listening = false; gestures.forEach(g => document.removeEventListener(g, onGesture, true)); }
    listen();
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (!audio.paused && rolling) { userMuted = true; unlisten(); fade(0, 450, () => audio.pause()); show(false); }
      else { userMuted = false; tryPlay(); }
    });
    // Try as soon as the page (and its entrance picture) has loaded, where the browser permits sound without a touch.
    if (document.readyState === 'complete') tryPlay(); else addEventListener('load', tryPlay, {once: true});
    // Rest while the page is in the background; carry on when the guest returns.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (!audio.paused) { hiddenPause = true; audio.pause(); } }
      else if (hiddenPause) { hiddenPause = false; if (!userMuted) tryPlay(); }
    });
    return {start: tryPlay};
  })();

  /* ── Scroll hint: a gold arrow at the bottom left, after the opening, until the guest starts to scroll ── */
  const scrollHint = (() => {
    const el = $('#scroll-hint');
    let timer = 0;
    const onScroll = () => { if (scrollY > 40) hide(); };
    function show() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (scrollY > 40) return;
        el.classList.add('on');
        addEventListener('scroll', onScroll, {passive: true});
      }, reduced() ? 0 : 1600);
    }
    function hide() {
      clearTimeout(timer);
      el.classList.remove('on');
      removeEventListener('scroll', onScroll);
    }
    return {show, hide};
  })();

  /* ── Opening and closing ── */
  let opened = false;
  let busy = false;
  const showered = new Set();   // celebrations that have already had their shower of petals this opening
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, reduced() ? 0 : ms));

  function openDoors() {
    if (opened || busy) return;
    music.start();   // inside the tap itself: browsers only let sound begin from a guest's gesture
    opened = true;
    busy = true;
    stopCurtains();
    doors.classList.add('pressing');
    if (navigator.vibrate && !reduced()) try { navigator.vibrate(12); } catch (e) { /* unsupported */ }
    later(() => {
      doors.classList.remove('pressing');
      doors.classList.add('open');
      anims = curtainAnims();
      // the invitation starts its own opening just as the seal's white begins to melt away
      later(() => { invite.classList.add('opened'); setBars(false); }, Math.round(OPEN_MS * .58));
      later(() => petals.burst(162, 2400), Math.round(OPEN_MS * .66));
      later(() => {
        doors.hidden = true;
        root.classList.remove('locked');
        busy = false;
        scrollPacing.start();
        live.textContent = 'The invitation is open. Scroll to read.';
        scrollHint.show();
        hero.focus({preventScroll: true});
      }, OPEN_MS + 200);
    }, 220);
  }

  function closeDoors() {
    if (!opened || busy) return;
    busy = true;
    showered.clear();
    scrollHint.hide();
    scrollPacing.stop();
    stopCurtains();
    doors.hidden = false;
    doors.classList.remove('open');
    placeOrigins();
    anims = returnAnims();
    setBars(true);
    // once the entrance covers the page, go back to the top unseen and reset the invitation for its next opening
    later(() => {
      root.classList.add('locked');
      const sb = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      root.style.scrollBehavior = sb;
      invite.classList.remove('opened');
      $$('.in').forEach(el => el.classList.remove('in'));
      observeAll();
    }, Math.round(CLOSE_MS * .4));
    later(() => {
      stopCurtains();
      opened = false;
      busy = false;
      $('#open-doors').focus({preventScroll: true});
      live.textContent = 'The invitation is closed. Tap to open it again.';
    }, CLOSE_MS + 120);
  }

  $('#open-doors').addEventListener('click', openDoors);
  $('#replay').addEventListener('click', closeDoors);
  document.addEventListener('keydown', e => {
    if (!opened && (e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) { e.preventDefault(); openDoors(); }
  });
  /* ── Reveals as each piece of embroidery scrolls into view ── */
  const revealables = () => $$('.reveal, .unroll, .bloom, .bloom-arch, .stitch-in, .walk-in, .drop-in');
  // An element fully hidden by its own clip-path never intersects, so clip reveals watch their parent.
  const watchers = new Map();
  let camelsDone = 0;
  // Browser bars take the entrance's gold while it is closed, and the page's cream once it is open.
  const themeMeta = document.querySelector('meta[name=theme-color]');
  function setBars(closed) {
    root.classList.toggle('curtained', closed);
    if (themeMeta) themeMeta.content = closed ? '#d9c09a' : '#efe2d6';
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      (watchers.get(entry.target) || []).forEach(el => {
        if (el.matches('.walk-in') && !camelsDone) camelsDone = performance.now() + 3200;
        // the Celebrations hold back until the camels have finished walking in
        const wait = el.closest('.celebrations') && camelsDone ? camelsDone - performance.now() : 0;
        if (wait > 0) setTimeout(() => el.classList.add('in'), wait); else el.classList.add('in');
        if (el.matches('.signature') && opened && !showered.has('close')) { showered.add('close'); setTimeout(() => petals.burst(80, 2200), 500); }
      });
      watchers.delete(entry.target);
      io.unobserve(entry.target);
    });
  }, {rootMargin: '0px 0px -12% 0px', threshold: .12}) : null;
  function observeAll() {
    camelsDone = 0;
    if (!io) { revealables().forEach(el => el.classList.add('in')); return; }
    revealables().forEach(el => {
      const target = el.matches('.unroll, .bloom-arch') ? el.parentElement : el.matches('.walk-in') ? el.parentElement : el;   // the camels set off as soon as the arch appears, well before the Celebrations
      if (!watchers.has(target)) watchers.set(target, []);
      watchers.get(target).push(el);
      io.observe(target);
    });
  }
  // Stagger siblings so lines of type arrive one after another.
  $$('.sec, .arch-text, .frame-text, .medals, .tl-item').forEach(group => {
    Array.from(group.children).filter(c => c.matches('.reveal, .bloom')).forEach((c, i) => c.style.setProperty('--rd', `${Math.min(i, 6) * .12}s`));
  });
  observeAll();

  /* ── Weighted scrolling on touch: slower than the phone's own, so guests take in each scene as it arrives,
        yet smooth. The page follows the finger, a little slower than the finger moves; after a flick it glides,
        a hard flick is reined in smoothly to a calm pace, and it slows to a stop with no sudden halt. ── */
  const scrollPacing = (() => {
    const WEIGHT = .82;      // page travel for each pixel of finger travel: the weighted feel
    const GLIDE = 280;       // ms: how long a flick coasts on (the time constant of its slowing down)
    const CRUISE = 1.3;      // px per ms: above this pace a flick is braked back, smoothly...
    const BRAKE = 110;       // ms: ...this quickly, so even a hard flick carries on less than a screen
    const TOP_SPEED = 5;     // px per ms: ignores the odd wild reading from the touchscreen
    const SLOP = 4;          // px a finger may wobble during a tap before the page starts to follow
    let active = false, frame = 0, mode = '', last = 0;   // mode: '' at rest, 'drag' under the finger, 'glide' after a flick
    let pos = 0, speed = 0;
    let startY = null, startPos = 0, fingerY = 0, dragging = false, trail = [], stoppedAt = -1e4;
    const maximum = () => Math.max(0, root.scrollHeight - innerHeight);
    const enabled = event => active && !busy && !reduced() &&
      !(window.visualViewport && visualViewport.scale > 1.01) &&   // zoomed in: let the guest pan freely
      !document.querySelector('dialog[open]') &&
      !event.target?.closest?.('input, textarea, select, [contenteditable="true"]');
    // the position is kept unrounded here, so slow movement stays even rather than stepping pixel by pixel
    function write(y) {
      pos = clamp(y, 0, maximum());
      window.scrollTo({top: pos, behavior: 'instant'});
    }
    function follow() {
      const want = startPos + (startY - fingerY) * WEIGHT;
      if (Math.abs(want - pos) > .01) write(want);
      if (pos !== want) startPos += pos - want;   // held at the top or bottom: turning back moves the page at once
    }
    // One loop paints both the drag and the glide, once a frame, so the hand-over as the finger lifts is seamless.
    function tick(now) {
      const dt = last ? clamp(now - last, 1, 50) : 16.7;
      last = now;
      if (mode === 'drag') { follow(); frame = requestAnimationFrame(tick); return; }
      const before = pos, dir = Math.sign(speed);
      let pace = Math.abs(speed);
      const room = dir > 0 ? maximum() - pos : pos;
      if (pace > CRUISE ? CRUISE * GLIDE + (pace - CRUISE) * BRAKE > room : pace * GLIDE > room) {
        // near the top or bottom of the page the glide slows sooner, so it comes to rest at the edge instead of hitting it
        const tau = Math.max(30, room / pace), fade = Math.exp(-dt / tau);
        write(pos + speed * tau * (1 - fade));
        speed *= fade;
      } else {
        // coasting friction, plus a firmer brake on any pace above the cruise; small steps keep it exact at any frame rate
        let y = pos;
        for (let left = dt; left > 0; left -= 4) {
          const h = Math.min(4, left);
          const next = Math.max(0, pace - (pace / GLIDE + Math.max(0, pace - CRUISE) / BRAKE) * h);
          y += dir * (pace + next) / 2 * h;
          pace = next;
        }
        write(y);
        speed = dir * pace;
      }
      // stops once it is moving less than a fifth of a pixel a frame
      if (Math.abs(speed) > .012 && pos !== before) frame = requestAnimationFrame(tick);
      else settle();
    }
    function settle() {
      cancelAnimationFrame(frame);
      frame = 0;
      mode = '';
      speed = 0;
      last = 0;
    }
    // Wheel and trackpad are left to the browser: it scrolls them off the main thread, frame-locked.
    addEventListener('wheel', () => { if (mode) settle(); }, {passive: true});
    addEventListener('touchstart', event => {
      startY = null;
      if (!enabled(event) || event.touches.length !== 1) { settle(); return; }
      // a touch during a glide catches the page where it is
      if (mode === 'glide' && Math.abs(speed) > .08) stoppedAt = performance.now();
      settle();
      startY = fingerY = event.touches[0].clientY;
      startPos = Math.abs(scrollY - pos) < 2 ? pos : scrollY;
      dragging = false;
      trail = [[performance.now(), startY]];
    }, {passive: true});
    addEventListener('touchmove', event => {
      if (startY === null || event.touches.length !== 1 || !enabled(event)) { startY = null; settle(); return; }
      event.preventDefault();
      const y = event.touches[0].clientY, now = performance.now();
      if (!dragging && Math.abs(y - startY) < SLOP) return;
      dragging = true;
      fingerY = y;
      trail.push([now, y]);
      while (trail.length > 2 && now - trail[0][0] > 60) trail.shift();
      mode = 'drag';
      if (!frame) frame = requestAnimationFrame(tick);
    }, {passive: false});
    addEventListener('touchend', event => {
      if (startY === null || !dragging || !enabled(event)) { startY = null; if (mode === 'drag') settle(); return; }
      if (mode === 'drag') follow();   // the finger's last position, in case it has not been painted yet
      startY = null;
      const now = performance.now(), [t0, y0] = trail[0], [t1, y1] = trail[trail.length - 1];
      // a finger that paused before lifting places the page; one still moving flicks it
      const v = now - t1 > 80 || t1 - t0 < 8 ? 0 : (y0 - y1) / (t1 - t0) * WEIGHT;
      speed = clamp(v, -TOP_SPEED, TOP_SPEED);
      if (Math.abs(speed) < .05) { settle(); return; }
      mode = 'glide';   // the loop carries straight on from the drag's last frame
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    }, {passive: true});
    addEventListener('touchcancel', () => { startY = null; settle(); }, {passive: true});
    // A tap that only catches a gliding page should not also press whatever happens to be under the finger.
    addEventListener('click', event => {
      if (performance.now() - stoppedAt < 450 && !dragging) { event.preventDefault(); event.stopPropagation(); }
      stoppedAt = -1e4;
    }, true);
    // Scrollbar dragging and keyboard navigation stay directly under guest control.
    addEventListener('pointerdown', event => { if (event.pointerType !== 'touch') settle(); }, {passive: true});
    addEventListener('keydown', event => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) settle();
    });
    reducedQuery.addEventListener('change', settle);
    return {
      start() { settle(); active = true; },
      stop() { active = false; startY = null; settle(); }
    };
  })();

  /* ── Timeline: a pearl slides down the thread with the scroll ── */
  const timeline = $('#timeline');
  const tlItems = $$('.tl-item');
  let scrollFrame = 0, tlTop = 0, tlH = 1, tlMarks = [];
  // Layout is measured once (and on resize/reveal), so scrolling only does arithmetic.
  function measureTimeline() {
    const y = scrollY, r = timeline.getBoundingClientRect();
    tlTop = r.top + y; tlH = r.height || 1;
    tlMarks = tlItems.map(item => { const ir = item.getBoundingClientRect(); return ir.top + y + ir.height * .45 - tlTop; });
  }
  // Layout is cached, so a scroll frame is arithmetic plus one transform on the pearl: no layout, no style recalculation.
  const pearlEl = $('.tl-pearl');
  let lastPy = -1;
  function onScroll() {
    scrollFrame = 0;
    const top = tlTop - scrollY;
    if (top + tlH < -100 || top > innerHeight + 100) return;
    const p = clamp((innerHeight * .55 - top) / tlH, 0, 1);
    const py = Math.round(p * (tlH - 24) * 2) / 2;
    if (py !== lastPy) { lastPy = py; pearlEl.style.transform = `translateY(${py}px)`; }
    const reach = p * tlH;
    tlItems.forEach((item, i) => { const on = tlMarks[i] < reach; if (item._lit !== on) { item._lit = on; item.classList.toggle('lit', on); } });
    muhuratShower();
  }
  // As the pearl reaches the muhurat, a shower of akshata: turmeric-gold rice and a few petals.
  const muhuratItem = $('.tl-item.muhurat');
  function muhuratShower() {
    if (!opened || busy || showered.has('muhurat') || !muhuratItem.classList.contains('lit')) return;
    showered.add('muhurat');
    petals.burst(70, 1500, .8);
  }
  measureTimeline();
  addEventListener('load', measureTimeline);
  addEventListener('resize', () => { measureTimeline(); onScroll(); });
  // reveals shift transforms, not layout, but fonts/art can change heights: re-measure when the timeline nears
  if ('ResizeObserver' in window) new ResizeObserver(measureTimeline).observe(timeline);
  addEventListener('scroll', () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(onScroll); }, {passive: true});

  /* ── Countdown to the muhurat ── */
  const target = new Date('2027-02-25T11:42:00+05:30').getTime();
  const cdEls = ['cd-days', 'cd-hours', 'cd-mins', 'cd-secs'].map(id => $('#' + id));
  const medals = $('#countdown');
  let medalsVisible = false;
  if (io) new IntersectionObserver(es => { medalsVisible = es[0].isIntersecting; }).observe(medals);
  let cdTimer = 0;
  function tick() {
    const ms = target - Date.now();
    if (ms <= 0) {
      medals.removeAttribute('role');
      medals.innerHTML = '<p class="countdown-done">Together, at last.</p>';
      clearInterval(cdTimer);
      return;
    }
    [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60].forEach((v, i) => {
      const text = String(v).padStart(i === 0 ? 3 : 2, '0');
      const el = cdEls[i];
      if (el.textContent === text) return;
      el.textContent = text;
      if (medalsVisible && !reduced()) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
    });
  }
  const startCountdown = () => { clearInterval(cdTimer); tick(); cdTimer = setInterval(tick, 1000); };
  startCountdown();

  /* ── Petals: marigold, rose and jasmine ── */
  const petals = (() => {
    const canvas = $('#petals');
    const ctx = canvas.getContext('2d');
    // Rose petals in maroon and blush, jasmine, and gold leaf: the opening page's palette.
    const palette = [
      ['#c2546a', '#6d1a2e', 'rose', 5], ['#e9b8c0', '#b4606f', 'rose', 3],
      ['#f4dad5', '#c99590', 'rose', 2], ['#fffaf0', '#e2d6c0', 'jasmine', 3],
      ['#ffc54d', '#e2791a', 'jasmine', 3], ['#ffe07a', '#e9a21c', 'jasmine', 2]
    ];
    const sprites = [];
    palette.forEach(([light, dark, kind, weight]) => {
      const s = 64, c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d');
      x.translate(s / 2, s / 2);
      x.beginPath();
      if (kind === 'rose') {
        const g = x.createRadialGradient(0, s * .42, 2, 0, 0, s * .55);
        g.addColorStop(0, dark); g.addColorStop(1, light);
        x.fillStyle = g;
        x.moveTo(0, s * .42);
        x.bezierCurveTo(-s * .2, s * .3, -s * .42, s * .02, -s * .36, -s * .22);
        x.bezierCurveTo(-s * .3, -s * .42, -s * .08, -s * .46, 0, -s * .34);
        x.bezierCurveTo(s * .08, -s * .46, s * .3, -s * .42, s * .36, -s * .22);
        x.bezierCurveTo(s * .42, s * .02, s * .2, s * .3, 0, s * .42);
      } else {
        const g = x.createLinearGradient(-s * .3, -s * .4, s * .3, s * .4);
        g.addColorStop(0, light); g.addColorStop(1, dark);
        x.fillStyle = g;
        x.moveTo(0, -s * .44);
        x.bezierCurveTo(s * .26, -s * .3, s * .22, s * .24, 0, s * .44);
        x.bezierCurveTo(-s * .22, s * .24, -s * .26, -s * .3, 0, -s * .44);
      }
      x.fill();
      for (let i = 0; i < weight; i++) sprites.push(c);
    });
    let list = [], raf = 0, last = 0, W = 0, H = 0, dpr = 1;
    function fit() {
      let d = lite() ? 1 : Math.min(tier() === 'mid' ? 1.5 : 2, devicePixelRatio || 1);
      d = Math.min(d, Math.max(1, Math.sqrt(2.4e6 / (innerWidth * innerHeight))));
      if (d === dpr && W === innerWidth && H === innerHeight && canvas.width) return;
      dpr = d; W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    // A small handful thrown up from a point, which then drifts down like the rest.
    function puff(x, y, count) {
      if (reduced() || list.length > 240) return;
      fit();
      for (let i = 0; i < count; i++) {
        const gold = Math.random() < .35, a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 90 + Math.random() * 170;
        list.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: 70 + Math.random() * 60,
          sway: 6 + Math.random() * 14, phase: Math.random() * 6.3, swayRate: .9 + Math.random() * 1.2,
          rot: Math.random() * 6.3, spin: (Math.random() - .5) * 5, flip: Math.random() * 6.3, flipRate: 2 + Math.random() * 3.5,
          size: gold ? 3 + Math.random() * 3 : 9 + Math.random() * 8,
          sprite: sprites[(Math.random() * sprites.length) | 0], gold, delay: 0
        });
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function burst(count, spread, goldShare = .3) {
      if (reduced()) return;
      if (light()) count = Math.ceil(count * (lite() ? .5 : .75));
      fit();
      for (let i = 0; i < count; i++) {
        const gold = Math.random() < goldShare;
        list.push({
          x: Math.random() * W, y: -30 - Math.random() * 80,
          vx: (Math.random() - .5) * 40, vy: 60 + Math.random() * 60, fall: 80 + Math.random() * 70,
          sway: 14 + Math.random() * 30, phase: Math.random() * 6.3, swayRate: .9 + Math.random() * 1.2,
          rot: Math.random() * 6.3, spin: (Math.random() - .5) * 3, flip: Math.random() * 6.3, flipRate: 2 + Math.random() * 3.5,
          size: gold ? 3 + Math.random() * 3.5 : 11 + Math.random() * 10,
          sprite: sprites[(Math.random() * sprites.length) | 0], gold, delay: Math.random() * spread
        });
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      list = list.filter(p => p.y < H + 40);
      for (const p of list) {
        if (p.delay > 0) { p.delay -= dt * 1000; continue; }
        p.vx *= 1 - 1.4 * dt;
        p.vy += (p.fall - p.vy) * 1.3 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.phase += p.swayRate * dt; p.rot += p.spin * dt; p.flip += p.flipRate * dt;
        ctx.setTransform(dpr, 0, 0, dpr, (p.x + Math.sin(p.phase) * p.sway) * dpr, p.y * dpr);
        ctx.rotate(p.rot);
        ctx.scale(Math.cos(p.flip), 1);
        if (p.gold) {
          ctx.globalAlpha = .55 + .45 * Math.abs(Math.sin(p.flip * 1.3));
          ctx.fillStyle = Math.sin(p.flip) > 0 ? '#f5dc9a' : '#b48a3e';
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .7);
        } else {
          ctx.globalAlpha = .94;
          ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
      raf = list.length ? requestAnimationFrame(frame) : 0;
      if (!raf) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    }
    return {burst, puff, stop() { list = []; }};
  })();

  // Tap anywhere on the card (not on a button or link) and a few petals fly up from your finger.
  invite.addEventListener('click', e => {
    if (!opened || busy || e.target.closest('a, button, input, label, dialog')) return;
    petals.puff(e.clientX, e.clientY, lite() ? 6 : 11);
  });
  // rsvp.js calls this when a guest confirms.
  window.KH = {celebrate: () => petals.burst(110, 1600, .4)};

  // Sparkles and lamps rest while their section is off screen.
  if ('IntersectionObserver' in window) {
    const rest = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)));
    $$('.panel, .hero').forEach(el => rest.observe(el));
  }

  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('page-hidden', document.hidden);
    if (document.hidden) { clearInterval(cdTimer); petals.stop(); } else startCountdown();
  });
  hero.tabIndex = -1;

  // The hanging strings sway forever; stop spending frames on them once the hero has scrolled away.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => root.classList.toggle('hero-off', !e.isIntersecting)).observe(hero);
  }
})();
