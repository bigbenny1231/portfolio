(() => {
  const de = document.documentElement;
  de.classList.remove('no-js'); de.classList.add('js');
  // old one-page anchors now live on their own pages
  const moved = { capabilities: 'services/#capabilities', offers: 'services/#offers', process: 'services/#process', faq: 'services/#faq', contact: 'contact/', daylog: 'ship-log/#daylog' };
  if (document.querySelector('main.home')) {
    const h = location.hash.slice(1);
    const to = moved[h] || (/^log-\d{4}-\d{2}-\d{2}$/.test(h) && 'ship-log/#' + h) || (/^work-\w+$/.test(h) && 'work/#' + h) || (/^offer-[\w-]+$/.test(h) && 'services/#' + h);
    if (to) { location.replace(to); return; }
  }
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const fmtDay = (iso, o = { month: 'short', day: 'numeric' }) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  // menu
  const menu = $('details.menu');
  if (menu) {
    $$('a', menu).forEach(a => a.addEventListener('click', () => { menu.open = false; }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }
  // reveal
  const rvs = $$('.rv');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => io.observe(el));
  } else rvs.forEach(el => el.classList.add('in'));
  // bars / months grow when visible
  $$('.bars,.months').forEach(b => {
    const fills = $$('.fill', b);
    fills.forEach(f => { f.dataset.w = f.style.getPropertyValue('--w'); if (!reduce) f.style.setProperty('--w', 0); });
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { fills.forEach(f => f.style.setProperty('--w', f.dataset.w)); io.disconnect(); } });
    io.observe(b);
  });
  $$('.heat-scroll').forEach(s => s.scrollLeft = s.scrollWidth);
  $$('[data-ago]').forEach(el => {
    const days = Math.floor((Date.now() - Date.parse(el.dataset.ago)) / 864e5);
    if (days <= 0) el.textContent = 'shipped today'; else if (days === 1) el.textContent = 'shipped yesterday';
  });

  // ---- scroll engine: one rAF loop for every scroll-linked thing ----
  const tasks = [];
  let ticking = false;
  const run = () => { ticking = false; const vh = innerHeight; tasks.forEach(t => t(vh)); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  const bar = $('.progress i');
  if (bar && !CSS.supports('animation-timeline: scroll()')) tasks.push(() => bar.style.setProperty('--sp', (scrollY / Math.max(1, de.scrollHeight - innerHeight)).toFixed(4)));

  // decks: native scroll-snap carousels. The browser does the swiping (one item per swipe via
  // scroll-snap-stop: always); this only syncs the counter, progress and buttons, and steps on tap or arrow keys.
  $$('[data-deck]').forEach(dk => {
    const tr = $('.deck-track', dk), sl = $$('.slide', tr), dots = $$('[data-go]', dk), n = sl.length;
    const prev = $('[data-step="-1"]', dk), next = $('[data-step="1"]', dk), cur = $('[data-cur]', dk), nm = $('[data-name]', dk);
    const names = dots.map(d => d.getAttribute('aria-label'));
    let k = -1, raf = 0;
    const padL = () => parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0;
    const maxX = () => tr.scrollWidth - tr.clientWidth;
    const posOf = i => Math.min(maxX(), Math.max(0, sl[i].offsetLeft - padL()));
    const idx = () => {
      const x = tr.scrollLeft; if (x >= maxX() - 2) return n - 1;
      let best = 0, bd = Infinity; sl.forEach((s, i) => { const d = Math.abs(posOf(i) - x); if (d < bd) { bd = d; best = i; } }); return best;
    };
    const set = i => {
      if (i === k) return; k = i;
      cur.textContent = String(i + 1).padStart(2, '0'); if (nm) nm.textContent = names[i];
      dots.forEach((d, j) => { d.setAttribute('aria-current', j === i ? 'true' : 'false'); d.parentElement.classList.toggle('past', j < i); });
      prev.setAttribute('aria-disabled', String(i === 0)); next.setAttribute('aria-disabled', String(i === n - 1));
    };
    const go = i => { i = Math.max(0, Math.min(n - 1, i)); tr.scrollTo({ left: posOf(i), behavior: reduce ? 'auto' : 'smooth' }); };
    // Touch: one item per swipe, always. The track is pan-y for touch (vertical swipes scroll the page
    // natively); a horizontal drag follows the finger 1:1 and on release moves to the neighbour, never further.
    // Trackpad, keyboard, buttons and no-JS keep native scroll-snap.
    let drag = null, settle = 0, swallow = false;
    const release = () => { clearTimeout(settle); settle = setTimeout(() => tr.classList.remove('dragging'), 520); };
    tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, s: tr.scrollLeft, t: performance.now(), k: k < 0 ? idx() : k, on: false, lx: e.clientX, lt: performance.now(), v: 0 }; });
    tr.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { drag.on = true; clearTimeout(settle); tr.classList.add('dragging'); try { tr.setPointerCapture(e.pointerId); } catch {} } else return; }
      const now = performance.now(); if (now > drag.lt) { drag.v = (e.clientX - drag.lx) / (now - drag.lt); drag.lx = e.clientX; drag.lt = now; }
      const lo = posOf(Math.max(0, drag.k - 1)), hi = posOf(Math.min(n - 1, drag.k + 1));
      tr.scrollLeft = Math.min(hi, Math.max(lo, drag.s - dx));
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null; if (!d.on) return;
      swallow = true; setTimeout(() => { swallow = false; }, 60);
      const dx = e.clientX - d.x, w = sl[d.k].offsetWidth || tr.clientWidth;
      const step = e.type === 'pointercancel' ? 0 : (dx < -w * 0.18 || d.v < -0.35) ? 1 : (dx > w * 0.18 || d.v > 0.35) ? -1 : 0;
      go(d.k + step); release();
    };
    tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
    tr.addEventListener('click', e => { if (swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
    tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => set(idx())); }, { passive: true });
    prev.addEventListener('click', () => go(k - 1)); next.addEventListener('click', () => go(k + 1));
    dots.forEach((d, j) => d.addEventListener('click', () => go(j)));
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(k + (e.key === 'ArrowRight' ? 1 : -1)); } });
    addEventListener('resize', () => { const i = k; k = -1; set(i < 0 ? 0 : i); });
    set(0);
  });
  // the voice orb steps aside whenever anything clickable is under it: an IntersectionObserver whose
  // root is shrunk to the orb's own footprint (+8px) watches every link, button and field
  const fab = $('.agent-fab');
  if (fab && 'IntersectionObserver' in window) {
    const CL = 'a,button,input,textarea,select,summary,label,[role="button"]';
    const under = new Set(); let io = null;
    const arm = () => {
      if (io) io.disconnect(); under.clear(); fab.classList.remove('away');
      const f = fab.getBoundingClientRect(); if (!f.width) return;
      const m = 8, px = v => `${-Math.max(0, Math.round(v))}px`;
      io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? under.add(e.target) : under.delete(e.target)); fab.classList.toggle('away', under.size > 0); },
        { rootMargin: `${px(f.top - m)} ${px(innerWidth - f.right - m)} ${px(innerHeight - f.bottom - m)} ${px(f.left - m)}` });
      $$(CL).forEach(el => { if (el !== fab && !fab.contains(el) && !el.contains(fab)) io.observe(el); });
    };
    arm(); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(arm, 150); }); addEventListener('load', arm);
    $$('details').forEach(d => d.addEventListener('toggle', () => setTimeout(arm, 50)));
  }
  // content above a #target can still settle after the browser's first jump: re-land once on load
  if (location.hash.length > 1) {
    let moved = false; const mark = () => { moved = true; };
    addEventListener('touchstart', mark, { once: true, passive: true }); addEventListener('wheel', mark, { once: true, passive: true }); addEventListener('keydown', mark, { once: true });
    const fix = () => { if (moved) return; let t = null; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {} if (t && Math.abs(t.getBoundingClientRect().top - (parseFloat(getComputedStyle(t).scrollMarginTop) || 0)) > 4) t.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    requestAnimationFrame(fix); addEventListener('load', () => setTimeout(fix, 60), { once: true });
  }
  // cross-document view transition: the clicked phone becomes the case-study phone
  $$('[data-vt]').forEach(a => a.addEventListener('click', () => {
    const host = a.closest('.rs,.card'); const el = host && (host.querySelector('.dev') || host.querySelector('.wl-thumb img'));
    if (el) el.style.viewTransitionName = 'vt-dev';
  }));
  addEventListener('pageshow', () => $$('[style*="vt-dev"]').forEach(el => { if (!el.closest('.phone-demo')) el.style.viewTransitionName = ''; }));

  // manifesto: words light up as you read
  const mani = $('.mani-p');
  if (mani && !reduce) tasks.push(vh => { const r = mani.getBoundingClientRect(); mani.style.setProperty('--p', clamp((vh * 0.9 - r.top) / (r.height + vh * 0.35)).toFixed(3)); });
  // chapter rail + dark detection
  const rail = $$('.rail a');
  if (rail.length) {
    const secs = rail.map(a => document.getElementById(a.dataset.ch)).filter(Boolean);
    tasks.push(vh => {
      let on = secs[0];
      secs.forEach(s => { if (s.getBoundingClientRect().top < vh * 0.45) on = s; });
      rail.forEach(a => a.classList.toggle('on', a.dataset.ch === on.id));
      document.body.classList.toggle('on-dark', on.id === 'work' || on.id === 'start' || on.id === 'top');
    });
  }
  req();

  // ---- year data (wave + ring) ----
  const yd = (() => { try { return JSON.parse($('#yr-data').textContent); } catch { return null; } })();
  const dayInfo = i => {
    const v = yd.d[i], d = addDays(yd.from, i);
    if (!v) return { d, t: 0, parts: [] };
    const parts = []; for (let k = 1; k < v.length; k += 2) parts.push([yd.s[v[k]].n, v[k + 1]]);
    return { d, t: v[0], parts };
  };
  const partsText = (parts, max = 3) => parts.slice(0, max).map(([n, c]) => `${n} ${c}`).join(' · ');
  // ---- landing v13: the 2026 build history draws itself as a lit branch graph, then rests interactive ----
  const hx = $('.hx');
  if (hx) tasks.push(() => document.body.classList.toggle('past-hero', hx.getBoundingClientRect().bottom < 64));
  if (hx && yd) (() => {
    const band = $('.hx-band', hx), cv = $('.hx-c', hx), phones = $('.hx-phones', hx), read = $('#hx-read'), sky = $('.hx-sky', hx), tip = $('.hx-tip', hx), tail = $('.hx-tail', hx), spark = $('.hx-spark', hx), floor = $('.hx-floor', hx);
    const dateEl = $('[data-hx-date]', hx), nEl = $('[data-hx-n]', hx), mani = $('#about');
    const g = cv.getContext('2d'); if (!g) return;
    const N = yd.d.length, S = yd.s, OTHER = S.length - 1;
    const days = S.map(() => []), first = S.map(() => -1), cum = new Array(N); let run = 0;
    yd.d.forEach((v, i) => { if (v) { run += v[0]; for (let k = 1; k < v.length; k += 2) { days[v[k]].push([i, v[k + 1]]); if (first[v[k]] < 0) first[v[k]] = i; } } cum[i] = run; });
    const lanes = S.map((_, k) => k).filter(k => k !== OTHER && first[k] >= 0).sort((a, b) => first[a] - first[b]);
    const forkDay = new Set(lanes.map(k => first[k]));
    const phs = [...phones.children].filter(p => p.classList.contains('hx-ph')), phK = phs.map(p => S.findIndex(s => s.n === p.dataset.n));
    const fmtD = i => fmtDay(addDays(yd.from, i));
    let W = 0, H = 0, dpr = 1, x0 = 0, xE = 0, yT = 0, gap = 0, laneOff = {}, rIn = 30, labels = {}, m = true; const c0 = document.createElement('canvas').getContext('2d');
    // time axis: 35% calendar / 65% cumulative commits (18/82 on phones), so busy months get room (month ticks keep it honest)
    let lin = 0.35; const fc = cum.map(c => c / cum[N - 1]);
    const X = i => { i = Math.max(0, Math.min(N - 1, i)); return x0 + (xE - x0) * (lin * i / (N - 1) + (1 - lin) * fc[i]); };
    const months = []; for (let i = 0; i < N; i++) { const d = addDays(yd.from, i); if (d.endsWith('-01')) months.push([i, new Date(d + 'T12:00:00Z').toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })]); }
    const ss = t => t * t * (3 - 2 * t);
    const laneY = (k, x) => {
      const xs = X(first[k]), r2 = 22 + Math.abs(laneOff[k]) * 7, room = clamp((xE - xs) / (rIn + r2 + 40), .3, 1), yk = yT + laneOff[k] * gap * room;
      if (x < xs) return null;
      if (x < xs + rIn) return yT + (yk - yT) * ss((x - xs) / rIn);
      if (x > xE - r2) return yT + (yk - yT) * ss(Math.max(0, (xE - x) / r2));
      return yk;
    };
    let dust = [];
    const tailGeo = () => {
      if (!tail) return;
      const hr = hx.getBoundingClientRect(), br = band.getBoundingClientRect(), wr = $('.hx-in', hx), wl = wr.getBoundingClientRect().left - hr.left + parseFloat(getComputedStyle(wr).paddingLeft);
      const hw = hr.width, hh = hx.offsetHeight, ax = br.left - hr.left + xE + 8, ay = br.top - hr.top + yT, R = 16;
      const gx = wl + 6, rx = hw - Math.max(8, (wl - (hr.width - wr.getBoundingClientRect().width) / 2) * 0.45), by = hh - Math.min(16, parseFloat(getComputedStyle(wr).paddingBottom) * .45);
      const d = `M${ax.toFixed(1)} ${ay.toFixed(1)}L${(rx - R).toFixed(1)} ${ay.toFixed(1)}Q${rx.toFixed(1)} ${ay.toFixed(1)} ${rx.toFixed(1)} ${(ay + R).toFixed(1)}L${rx.toFixed(1)} ${(by - R).toFixed(1)}Q${rx.toFixed(1)} ${by.toFixed(1)} ${(rx - R).toFixed(1)} ${by.toFixed(1)}L${(gx + R).toFixed(1)} ${by.toFixed(1)}Q${gx.toFixed(1)} ${by.toFixed(1)} ${gx.toFixed(1)} ${(by + R).toFixed(1)}L${gx.toFixed(1)} ${hh + 1}`;
      tail.setAttribute('width', hw); tail.setAttribute('height', hh + 1); tail.setAttribute('viewBox', `0 0 ${hw} ${hh + 1}`);
      const p = tail.querySelector('path'); p.setAttribute('d', d); tail.style.setProperty('--len', Math.ceil(p.getTotalLength() + 2));
      if (spark) spark.style.offsetPath = `path('${d}')`;
      if (mani) { const dot = $('.ch-dot', mani); if (dot) { const mr = mani.getBoundingClientRect(), dr = dot.getBoundingClientRect(); mani.style.setProperty('--spx', `${(dr.left + dr.width / 2 - mr.left).toFixed(1)}px`); mani.style.setProperty('--spine', `${Math.max(0, dr.top - mr.top).toFixed(1)}px`); } }
    };
    const geo = () => {
      const r = band.getBoundingClientRect(); W = r.width; H = r.height; m = W < 700; dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pr = phones.getBoundingClientRect(); const pl = Math.min(pr.left, ...phs.map(p => pr.left + p.offsetLeft));
      lin = m ? 0.18 : 0.35; x0 = -6; xE = Math.max(W * 0.46, pl - r.left - (m ? 8 : 34));
      const above = Math.ceil(lanes.length / 2), below = lanes.length - above;
      gap = Math.min(m ? 24 : 30, (H - 26) / (lanes.length + 1));
      yT = 12 + gap * (above + 0.5);
      lanes.forEach((k, j) => { laneOff[k] = j % 2 === 0 ? -(j / 2 + 1) : (j + 1) / 2; });
      if (below > above) yT = H / 2;
      rIn = m ? 22 : 36;
      c0.font = `600 ${m ? 9.5 : 11}px JBMono, ui-monospace, monospace`; const boxes = [];
      labels = {}; lanes.forEach(k => { const lx = X(first[k]) + rIn + 3, ly = laneY(k, Math.min(lx + 2, xE)) - 7, w = c0.measureText(S[k].n).width, b = [lx - 2, ly - 10, lx + w + 2, ly + 2];
        if (lx + w > xE + (m ? 0 : 34) || boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; boxes.push(b); labels[k] = [lx, ly]; });
      hx.style.setProperty('--hx', `${r.left - hx.getBoundingClientRect().left + xE}px`); hx.style.setProperty('--hy', `${r.top - hx.getBoundingClientRect().top + yT}px`);
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      dust = Array.from({ length: m ? 22 : 40 }, () => ({ x: rnd() * W, y: rnd() * H, z: .25 + rnd() * .75, r: .5 + rnd() * 1.1, v: 3 + rnd() * 9 }));
      tailGeo();
    };
    const hex2 = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
    const lighten = (hex, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
    const col = S.map(x => x.c), colHi = S.map(x => lighten(x.c, 0.45)), colGlow = S.map(x => hex2(x.c, .16));
    const rad = c => Math.min(m ? 3.6 : 4.6, 1.05 + Math.sqrt(c) * (m ? 0.36 : 0.46));
    const lanePath = (c, k, xs, end) => { c.beginPath(); for (let x = xs; x <= end; x += 3) { const y = laneY(k, x); x === xs ? c.moveTo(x, y) : c.lineTo(x, y); } c.lineTo(end, laneY(k, end)); };
    const MONO = () => `600 ${m ? 9.5 : 11}px JBMono, ui-monospace, monospace`;
    // the graph up to headX (px); pop = nodes swell as the head passes
    const draw = (c, headX, pop) => {
      c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
      const end0 = Math.min(headX, xE), lw = m ? 2 : 2.4;
      // main: a soft glow under a line that brightens toward HEAD
      c.strokeStyle = 'rgba(58,75,255,.16)'; c.lineWidth = m ? 7 : 9; c.beginPath(); c.moveTo(x0, yT); c.lineTo(end0, yT); c.stroke();
      const mg = c.createLinearGradient(x0, 0, xE, 0); mg.addColorStop(0, 'rgba(154,165,255,.12)'); mg.addColorStop(1, 'rgba(198,204,255,.75)');
      c.strokeStyle = mg; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yT); c.lineTo(end0, yT); c.stroke();
      c.fillStyle = 'rgba(190,200,255,.42)';
      for (const [i, n] of days[OTHER]) { const x = X(i); if (x > headX) break; c.beginPath(); c.arc(x, yT, Math.min(2.2, .8 + Math.sqrt(n) * .25), 0, 7); c.fill(); }
      for (const k of lanes) {
        const xs = X(first[k]); if (xs > headX) continue;
        const end = Math.min(headX, xE);
        c.strokeStyle = colGlow[k]; c.lineWidth = m ? 7 : 9; lanePath(c, k, xs, end); c.stroke();
        c.strokeStyle = col[k]; c.lineWidth = lw; lanePath(c, k, xs, end); c.stroke();
        for (const [i, n] of days[k]) {
          const x = X(i); if (x > headX) break; const y = laneY(k, x); let r = rad(n);
          const age = headX - x;
          if (pop && age < 30) { const t = 1 - age / 30; c.fillStyle = colHi[k]; c.globalAlpha = .3 * t; c.beginPath(); c.arc(x, y, r * (2.6 + 2.2 * t), 0, 7); c.fill(); c.globalAlpha = 1; r *= 1 + t; }
          c.fillStyle = col[k]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
          if (r > 2.7) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x, y, r * .36, 0, 7); c.fill(); }
        }
        const L = labels[k];
        if (L && headX > L[0]) { c.globalAlpha = Math.min(1, (headX - L[0]) / 50); c.font = MONO(); c.textAlign = 'left'; c.fillStyle = colHi[k]; c.fillText(S[k].n, L[0], L[1]); c.globalAlpha = 1; }
      }
      c.font = `500 ${m ? 8.5 : 10}px JBMono, ui-monospace, monospace`; c.textAlign = 'center'; c.fillStyle = 'rgba(143,150,169,.6)';
      let lastX = -99; for (const [i, mn] of months) { const x = X(i); if (x > headX || x - lastX < (m ? 26 : 40)) continue; lastX = x; c.fillRect(x - .5, H - 18, 1, 4); c.fillText(mn, x, H - 4); }
      if (headX >= xE) {
        c.setLineDash([2, 6]); c.strokeStyle = 'rgba(154,165,255,.32)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xE + 9, yT); c.lineTo(W + 4, yT); c.stroke(); c.setLineDash([]);
        c.fillStyle = '#0a0b10'; c.strokeStyle = '#5fe3a8'; c.lineWidth = 2.5; c.beginPath(); c.arc(xE, yT, 6.5, 0, 7); c.fill(); c.stroke();
        c.fillStyle = '#5fe3a8'; c.beginPath(); c.arc(xE, yT, 2.2, 0, 7); c.fill();
        // HEAD label sits above-left of the ring, clear of the phones at every width
        c.font = MONO(); c.textAlign = 'right'; const lx = xE - 9, ly = yT - 12, tw = c.measureText('HEAD').width;
        c.fillStyle = 'rgba(10,11,16,.78)'; c.fillRect(lx - tw - 4, ly - 10, tw + 8, 14); c.fillStyle = '#9ff0c9'; c.fillText('HEAD', lx, ly);
      }
    };
    let stat = null; // cached static layer for the resting state
    const bake = () => { stat = document.createElement('canvas'); stat.width = cv.width; stat.height = cv.height; const c = stat.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); draw(c, W + 10, false); };
    const T = 1650; let t0 = 0, phase = 'wait', visible = true, raf = 0, last = 0;
    const pulses = [], sparks = []; let lastSpawn = 0, mergeAt = 0, scrubX = null, scrubI = -1, scrubA = 0, flash = 0, touched = false, demo = 0;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    const setRead = (i, live) => { dateEl.textContent = live ? fmtD(i) : '2026'; nEl.textContent = cum[i].toLocaleString('en-US'); };
    const drawDust = (dt, ox) => { for (const p of dust) { p.y -= p.v * p.z * dt; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; } g.globalAlpha = .12 + p.z * .38; g.fillStyle = '#c6ccff'; g.beginPath(); g.arc(p.x - ox * p.z * 14, p.y, p.r * p.z + .2, 0, 7); g.fill(); } g.globalAlpha = 1; };
    const drawSparks = dt => { for (let j = sparks.length - 1; j >= 0; j--) { const s = sparks[j]; s.l -= dt; if (s.l <= 0) { sparks.splice(j, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt; g.globalAlpha = Math.min(1, s.l / .5); g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); } g.globalAlpha = 1; };
    const burst = (x, y, c, n) => { for (let j = 0; j < n && sparks.length < 140; j++) { const a = Math.random() * 6.28, v = 30 + Math.random() * 110; sparks.push({ x, y, vx: Math.cos(a) * v - 40, vy: Math.sin(a) * v * .6, l: .35 + Math.random() * .5, r: .7 + Math.random() * 1.2, c }); } };
    let forked = new Set();
    const frame = now => {
      raf = 0; if (!visible) return;
      const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      if (phase === 'intro') {
        const t = reduce ? 1 : Math.min(1, (now - t0) / T), p = 1 - Math.pow(1 - t, 2.2);
        const headX = x0 + (xE - x0) * p;
        draw(g, headX, !reduce);
        if (!reduce) {
          drawDust(dt, cx);
          for (const k of lanes) if (!forked.has(k) && X(first[k]) <= headX) { forked.add(k); burst(X(first[k]), yT, colHi[k], m ? 10 : 16); }
          burst(headX, yT, '#c6ccff', 2); drawSparks(dt);
          const hg = g.createRadialGradient(headX, yT, 0, headX, yT, m ? 40 : 56); hg.addColorStop(0, 'rgba(230,234,255,.95)'); hg.addColorStop(.18, 'rgba(154,165,255,.55)'); hg.addColorStop(1, 'rgba(58,75,255,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(headX, yT, m ? 40 : 56, 0, 7); g.fill();
        }
        setRead(Math.min(N - 1, Math.max(0, Math.round(p * (N - 1)))), true);
        if (t > 0.66 && !phones.classList.contains('in')) phones.classList.add('in');
        if (t >= 1) {
          phase = 'rest'; mergeAt = now; bake(); hx.classList.add('merged'); flash = 1;
          if (!reduce) burst(xE, yT, '#9ff0c9', m ? 26 : 40);
          setTimeout(() => { hx.classList.add('rest'); setRead(N - 1, false); }, reduce ? 0 : 900);
          if (!reduce) setTimeout(() => { if (!touched) { demo = performance.now(); kick(); } }, 2300);
        }
      } else if (phase === 'rest') {
        g.clearRect(0, 0, W, H); g.drawImage(stat, 0, 0, W, H);
        const since = now - mergeAt;
        if (since < 1500) { const q = since / 1500; g.strokeStyle = `rgba(159,240,201,${(1 - q) * .9})`; g.lineWidth = 2; g.beginPath(); g.arc(xE, yT, 7 + q * (m ? 110 : 190), 0, 7); g.stroke(); }
        if (!reduce) {
          drawDust(dt, cx); drawSparks(dt);
          if (now - lastSpawn > (m ? 200 : 150) && pulses.length < (m ? 8 : 12)) { lastSpawn = now; const k = lanes[(Math.random() * lanes.length) | 0]; const xs = X(first[k]) + rIn; pulses.push({ k, x: Math.max(xs, xE - (m ? 170 : 360) * (0.45 + Math.random() * 0.55)), v: (m ? 80 : 140) * (0.8 + Math.random() * 0.5) }); }
          for (let j = pulses.length - 1; j >= 0; j--) {
            const q = pulses[j]; q.x += q.v * dt; if (q.x >= xE) { pulses.splice(j, 1); flash = Math.min(1, flash + .35); continue; }
            const xs = X(first[q.k]);
            for (let s = 5; s >= 0; s--) { const xx = q.x - s * 5; if (xx < xs) continue; const y = laneY(q.k, xx); g.globalAlpha = (1 - s / 6) * .9; g.fillStyle = s ? col[q.k] : '#fff'; g.beginPath(); g.arc(xx, y, Math.max(.6, 2.3 - s * .3), 0, 7); g.fill(); }
            g.globalAlpha = .22; g.fillStyle = colHi[q.k]; g.beginPath(); g.arc(q.x, laneY(q.k, q.x), 7, 0, 7); g.fill(); g.globalAlpha = 1;
          }
          flash *= .93; const br = 9 + Math.sin(now / 520) * 2.5 + flash * 5; g.strokeStyle = `rgba(95,227,168,${.45 + flash * .5})`; g.lineWidth = 1.5; g.beginPath(); g.arc(xE, yT, br, 0, 7); g.stroke();
          if (flash > .05) { const hg = g.createRadialGradient(xE, yT, 0, xE, yT, 30); hg.addColorStop(0, `rgba(159,240,201,${flash * .5})`); hg.addColorStop(1, 'rgba(95,227,168,0)'); g.fillStyle = hg; g.beginPath(); g.arc(xE, yT, 30, 0, 7); g.fill(); }
          // one short demo sweep so the drag is discoverable (cancelled by any touch)
          if (demo) { const q = (now - demo) / 2600; if (q >= 1 || touched) { demo = 0; if (!touched) unscrub(); } else { const xx = xE - (xE - x0) * .34 * Math.sin(Math.PI * ss(q)); scrubAtX(xx, false); } }
        }
        if (scrubI >= 0 || scrubA > 0) {
          scrubA = scrubX !== null ? Math.min(1, scrubA + .2) : Math.max(0, scrubA - .06);
          const i = scrubI >= 0 ? scrubI : 0, x = X(i);
          const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(198,204,255,0)'); lg.addColorStop(.5, 'rgba(198,204,255,.8)'); lg.addColorStop(1, 'rgba(198,204,255,0)');
          g.globalAlpha = scrubA; g.strokeStyle = lg; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
          const v = yd.d[i]; if (v) for (let k = 1; k < v.length; k += 2) { const kk = v[k], y = kk === OTHER ? yT : laneY(kk, x); if (y == null) continue; g.strokeStyle = colHi[kk]; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad(v[k + 1]) + 4, 0, 7); g.stroke(); g.fillStyle = colHi[kk]; g.beginPath(); g.arc(x, y, rad(v[k + 1]), 0, 7); g.fill(); }
          g.globalAlpha = 1; if (scrubA === 0 && scrubX === null) scrubI = -1;
        }
      }
      if (!reduce) {
        const dolly = phase === 'intro' ? 1 + .07 * Math.pow(1 - Math.min(1, (now - t0) / T), 2) : 1;
        phones.style.transform = `rotateY(${(cx * 11).toFixed(2)}deg) rotateX(${(-cy * 7).toFixed(2)}deg) translate3d(${(cx * 8).toFixed(1)}px,${(cy * 5).toFixed(1)}px,0)`;
        phones.style.setProperty('--cx', cx.toFixed(3));
        cv.style.transform = `translate3d(${(-cx * 6).toFixed(1)}px,${(-cy * 4).toFixed(1)}px,0) scale(${dolly.toFixed(4)})`;
        if (sky) sky.style.transform = `translate3d(${(-cx * 14).toFixed(1)}px,${(-cy * 9).toFixed(1)}px,0)`;
      }
      const busy = phase === 'intro' || !reduce || scrubA > 0 || (now - mergeAt < 1500);
      if (busy) raf = requestAnimationFrame(frame); else last = 0;
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    const idxAt = x => { const tx = Math.max(x0, Math.min(xE, x)); let lo = 0, hi = N - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (X(md) < tx) lo = md + 1; else hi = md; } return lo > 0 && tx - X(lo - 1) < X(lo) - tx ? lo - 1 : lo; };
    let shownI = -1, scrubT = 0;
    const scrubAtX = (x, user) => {
      const i = idxAt(x); scrubX = X(i); scrubI = i; clearTimeout(scrubT); hx.classList.add('scrubbing');
      tip.style.transform = `translate3d(${Math.max(m ? 6 : 12, Math.min(W - tip.offsetWidth - (m ? 6 : 12), scrubX - tip.offsetWidth / 2)).toFixed(1)}px,0,0)`;
      if (i === shownI) return; shownI = i;
      const v = yd.d[i], parts = []; if (v) for (let k = 1; k < v.length; k += 2) parts.push([v[k], v[k + 1]]);
      tip.innerHTML = `<b>${fmtD(i)}</b><span class="n">${v ? v[0] : 0} commit${v && v[0] === 1 ? '' : 's'}${forkDay.has(i) ? ' · new branch' : ''}</span>${parts.slice(0, 3).map(([k, n]) => `<div><i style="background:${col[k]}"></i>${S[k].n}<em>${n}</em></div>`).join('') || '<div>a rest day</div>'}`;
      read.innerHTML = `<b>${fmtD(i)}</b> · <b>${v ? v[0] : 0}</b> commit${v && v[0] === 1 ? '' : 's'}${parts.length ? ' · ' + parts.slice(0, 3).map(([k, n]) => `${S[k].n} ${n}`).join(' · ') : ' · a rest day'}`;
      phs.forEach((p, j) => p.classList.toggle('hot', !!v && parts.some(([k]) => k === phK[j])));
      if (user && forkDay.has(i) && navigator.vibrate) try { navigator.vibrate(8); } catch {}
      kick();
    };
    const unscrub = () => { scrubX = null; shownI = -1; hx.classList.remove('scrubbing'); phs.forEach(p => p.classList.remove('hot')); clearTimeout(scrubT); scrubT = setTimeout(() => { if (scrubX === null) read.innerHTML = `<b data-hx-date>2026</b> · <b data-hx-n>${cum[N - 1].toLocaleString('en-US')}</b> commits · ${read.dataset.days} build days<span class="hx-hint"><span class="dot"> · </span>drag the graph ↔</span>`; }, 1400); kick(); };
    read.dataset.days = (read.textContent.match(/(\d+) build days/) || [])[1] || '';
    const scrub = e => { touched = true; if (phase !== 'rest') return; const r = band.getBoundingClientRect(); scrubAtX(e.clientX - r.left, true); };
    band.addEventListener('pointerdown', scrub);
    band.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || e.buttons || e.pressure) scrub(e); });
    band.addEventListener('pointerleave', unscrub); band.addEventListener('pointerup', e => { if (e.pointerType === 'touch') unscrub(); }); band.addEventListener('pointercancel', unscrub);
    if (!reduce) {
      hx.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = hx.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; kick(); });
      hx.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = clamp(e.gamma / 25, -1, 1); ty = clamp(((e.beta || 45) - 45) / 30, -1, 1); kick(); }, { passive: true });
      band.addEventListener('touchmove', e => { const t = e.touches[0], r = band.getBoundingClientRect(); tx = clamp(((t.clientX - r.left) / r.width - .5) * 2, -1, 1); kick(); }, { passive: true });
      band.addEventListener('touchend', () => { tx = 0; kick(); }, { passive: true });
    }
    new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; last = 0; kick(); }).observe(hx);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = 0; kick(); });
    let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { const pw = W; geo(); if (phase === 'rest') bake(); if (pw) kick(); }, 120); }); ro.observe(band); ro.observe(hx);
    addEventListener('load', () => tailGeo());
    geo();
    if (reduce) { phones.classList.add('in'); phase = 'intro'; kick(); }
    else requestAnimationFrame(() => requestAnimationFrame(now => { t0 = now; phase = 'intro'; kick(); }));
  })();
  // waveform scrub
  const plot = $('#wave-plot');
  if (plot && yd) {
    const wave = $('#wave'), read = $('#wave-read'), N = yd.d.length; let idx = N - 1;
    const set = i => {
      idx = clamp(i, 0, N - 1); const x = dayInfo(idx);
      wave.classList.add('active'); plot.style.setProperty('--x', ((idx + .5) / N).toFixed(4));
      const txt = `${fmtDay(x.d)}: ${x.t.toLocaleString()} commit${x.t === 1 ? '' : 's'}`;
      read.textContent = x.t ? `${txt} · ${partsText(x.parts, 2)}` : txt;
      plot.setAttribute('aria-valuenow', idx + 1); plot.setAttribute('aria-valuetext', txt);
    };
    const at = e => { const r = plot.getBoundingClientRect(); set(Math.floor((e.clientX - r.left) / r.width * N)); };
    plot.addEventListener('pointerdown', e => { at(e); plot.setPointerCapture(e.pointerId); });
    plot.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || plot.hasPointerCapture(e.pointerId)) at(e); });
    plot.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 7, ArrowDown: -7 }[e.key]; if (k) { e.preventDefault(); set(idx + k); } if (e.key === 'Home') set(0); if (e.key === 'End') set(N - 1); });
  }
  // year ring
  const ring = $('#ring');
  if (ring && yd) {
    const N = 365, r0 = 90, L = 86, maxT = Math.max(...yd.d.map(v => v ? v[0] : 0));
    const hl = $('#ring-hl'), nEl = $('#ring-n'), lEl = $('#ring-l'), dEl = $('#ring-d');
    const init = [nEl.textContent, lEl.textContent, dEl.textContent];
    let idx = yd.d.length - 1;
    const set = i => {
      idx = clamp(i, 0, yd.d.length - 1); const x = dayInfo(idx);
      const a = idx / N * 2 * Math.PI - Math.PI / 2, len = x.t ? 7 + Math.sqrt(x.t / maxT) * L : 3;
      hl.setAttribute('d', `M${(r0 - 8) * Math.cos(a)} ${(r0 - 8) * Math.sin(a)}L${(r0 + len + 6) * Math.cos(a)} ${(r0 + len + 6) * Math.sin(a)}`);
      nEl.textContent = x.t.toLocaleString(); lEl.textContent = fmtDay(x.d, { weekday: 'short', month: 'short', day: 'numeric' });
      dEl.textContent = x.t ? partsText(x.parts, 2) : 'no commits';
      ring.setAttribute('aria-valuenow', idx + 1); ring.setAttribute('aria-valuetext', `${lEl.textContent}: ${x.t} commits`);
    };
    const at = e => {
      const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * 0.18) return;
      let a = Math.atan2(y, x) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
      const i = Math.floor(a / (2 * Math.PI) * N); if (i < yd.d.length) set(i);
    };
    ring.addEventListener('pointerdown', e => { at(e); });
    ring.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') at(e); });
    ring.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hl.setAttribute('d', ''); [nEl.textContent, lEl.textContent, dEl.textContent] = init; } });
    ring.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 7, ArrowDown: -7 }[e.key]; if (k) { e.preventDefault(); set(idx + k); } });
  }

  // work filters
  const chips = $$('#work .chip[data-filter]'), cards = $$('#work .card[data-cats]'), fstatus = $('#filter-status');
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.filter; let n = 0;
    chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)));
    cards.forEach(card => { const show = f === 'all' || card.dataset.cats.split(' ').includes(f); card.hidden = !show; if (show) n++; });
    if (fstatus) fstatus.textContent = `Showing ${n} project${n === 1 ? '' : 's'}`;
    if (history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname : '#work-' + f);
  }));
  const wm = location.hash.match(/^#work-(\w+)/);
  if (wm) { const c = $(`.chip[data-filter="${wm[1]}"]`); if (c) { c.click(); $('#work')?.scrollIntoView(); } }
  // tap-to-load live demo
  $$('[data-embed]').forEach(btn => btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = btn.dataset.embed; f.title = btn.dataset.title || 'Live demo'; f.loading = 'lazy'; f.setAttribute('allow', 'autoplay; clipboard-write');
    const img = btn.parentElement.querySelector('img'); if (img) img.replaceWith(f); else btn.parentElement.appendChild(f);
    btn.remove();
  }));
  // voice agent: the ElevenLabs widget loads only when someone asks for it
  const AGENT = document.body.dataset.agent; let agentP = null;
  const loadAgent = () => {
    if (agentP || !AGENT) return agentP;
    agentP = new Promise((res, rej) => {
      const w = document.createElement('elevenlabs-convai'); w.setAttribute('agent-id', AGENT); w.setAttribute('variant', 'compact'); document.body.appendChild(w);
      const sc = document.createElement('script'); sc.src = 'https://unpkg.com/@elevenlabs/convai-widget-embed'; sc.async = true; sc.onload = () => res(w); sc.onerror = rej; document.head.appendChild(sc);
    });
    return agentP;
  };
  const openAgent = async fab => {
    fab && fab.classList.add('is-loading');
    try {
      const w = await loadAgent(); de.classList.add('agent-loaded'); const t0 = Date.now();
      const tryOpen = () => { const root = w.shadowRoot; const btn = root && (root.querySelector('button[aria-label*="call" i], button[aria-label*="start" i], button[aria-label*="talk" i]') || root.querySelector('button')); if (btn) btn.click(); else if (Date.now() - t0 < 8000) setTimeout(tryOpen, 150); };
      tryOpen();
    } catch { location.href = (document.querySelector('.brand')?.getAttribute('href') || './') + 'contact/'; }
    finally { fab && fab.classList.remove('is-loading'); }
  };
  $$('[data-open-agent]').forEach(b => {
    b.addEventListener('click', e => { e.preventDefault(); openAgent($('.agent-fab')); });
    b.addEventListener('pointerenter', () => { if (!document.getElementById('el-pc')) { const l = document.createElement('link'); l.id = 'el-pc'; l.rel = 'preconnect'; l.href = 'https://unpkg.com'; document.head.appendChild(l); } }, { once: true });
  });
  const openUrl = url => { if (url.startsWith('mailto:')) location.href = url; else window.open(url, '_blank', 'noopener'); };
  const dmUrl = (form, text) => form.dataset.xid ? `https://x.com/messages/compose?recipient_id=${form.dataset.xid}&text=${encodeURIComponent(text)}` : form.dataset.xurl;

  // ---- quote flow (project brief) ----
  const brief = $('#brief');
  if (brief) {
    const fss = $$('.fs', brief), dots = $$('.flow-steps li', brief), back = $('[data-flow=back]', brief), next = $('[data-flow=next]', brief), review = $('#brief-review');
    let st = 0;
    const v = k => { const f = new FormData(brief); return (f.get(k) || '').toString().trim(); };
    const msg = () => {
      const lines = ['Hi Andrew, I found your portfolio.'];
      if (v('name')) lines.push(`I'm ${v('name')}.`);
      if (v('need')) lines.push(`Looking for: ${v('need')}`);
      if (v('when')) lines.push(`Timeline: ${v('when')}`);
      if (v('budget')) lines.push(`Budget: ${v('budget')}`);
      lines.push(v('idea') ? `The idea: ${v('idea')}` : 'The idea: ');
      return lines.join('\n');
    };
    const go = k => {
      st = clamp(k, 0, fss.length - 1);
      fss.forEach((f, j) => f.classList.toggle('on', j === st));
      dots.forEach((d, j) => d.classList.toggle('on', j <= st));
      back.hidden = st === 0; next.hidden = st === fss.length - 1;
      if (st === fss.length - 1) review.textContent = msg();
    };
    back.addEventListener('click', () => { go(st - 1); fss[st].querySelector('legend')?.scrollIntoView({ block: 'nearest' }); });
    next.addEventListener('click', () => { go(st + 1); const first = fss[st].querySelector('input,textarea'); if (first && matchMedia('(pointer:fine)').matches) first.focus({ preventScroll: true }); });
    brief.addEventListener('change', e => { if (e.target.type === 'radio' && st < 2 && !reduce) setTimeout(() => go(st + 1), 260); else if (e.target.type === 'radio' && st < 2) go(st + 1); });
    // prefill from links (?offer, ?need, ?when, ?idea)
    const qs = new URLSearchParams(location.search);
    const pick = (name, test) => { const r = $$(`input[name="${name}"]`, brief).find(test); if (r) r.checked = true; return !!r; };
    let pre = 0;
    if (qs.get('offer')) pre += pick('need', r => r.dataset.offer === qs.get('offer'));
    else if (qs.get('need')) pre += pick('need', r => r.value === qs.get('need'));
    if (qs.get('when')) pre += pick('when', r => r.value === qs.get('when'));
    const idea = $('textarea[name=idea]', brief); if (idea && qs.get('idea')) idea.value = qs.get('idea').slice(0, 300) + ' ';
    go(pre >= 2 ? 2 : pre === 1 && v('need') ? 1 : 0);
    if (pre && !location.hash) setTimeout(() => $('#quote')?.scrollIntoView({ block: 'start' }), 60);
    brief.addEventListener('submit', e => {
      e.preventDefault();
      const via = (e.submitter && e.submitter.dataset.via) || 'x', text = msg();
      const url = via === 'email' && brief.dataset.email ? `mailto:${brief.dataset.email}?subject=${encodeURIComponent('Project inquiry' + (v('need') ? ': ' + v('need') : ''))}&body=${encodeURIComponent(text)}` : dmUrl(brief, text);
      openUrl(url);
      const note = $('#brief-note'); if (note) note.textContent = 'Opened with your message filled in. Press send there to reach me.';
    });
  }
  // ---- scoping-call request ----
  const callF = $('#call-form');
  if (callF) callF.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(callF), days = f.getAll('day'), slot = (f.get('slot') || '').toString(), name = (f.get('name') || '').toString().trim(), topic = (f.get('topic') || '').toString().trim();
    const lines = ['Hi Andrew, I found your portfolio and would like to book a scoping call.'];
    if (name) lines.push(`I'm ${name}.`);
    if (topic) lines.push(`It's about: ${topic}`);
    lines.push(`Days that suit me: ${days.length ? days.join(', ') : 'flexible'}`);
    lines.push(`Time of day (ET): ${slot || 'flexible'}`);
    openUrl(dmUrl(callF, lines.join('\n')));
    const note = $('#call-note'); if (note) note.textContent = 'Opened with your request filled in. Press send there, and I’ll reply to confirm a time.';
  });
  // lazy videos play only in view
  const vids = $$('video[data-autoplay]');
  if (!reduce) { const vio = new IntersectionObserver(es => es.forEach(e => { const vv = e.target; if (e.isIntersecting) { if (!vv.src && vv.dataset.src) vv.src = vv.dataset.src; vv.play().catch(() => {}); } else vv.pause(); }), { threshold: .3 }); vids.forEach(vv => vio.observe(vv)); }
  else vids.forEach(vv => { vv.controls = true; if (vv.dataset.src) vv.src = vv.dataset.src; });
  // recorded walkthroughs: play in view (unless reduced motion), chapters seek, a toggle pauses
  $$('.run').forEach(run => {
    const v = $('video.rec', run), chs = $$('[data-t]', run), bar = $('.run-bar', run), media = $('.run-media', run);
    if (!v) return;
    v.controls = false;
    const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'rec-toggle';
    const ico = { play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };
    const sync = () => { const p = v.paused; tg.innerHTML = p ? ico.play : ico.pause; tg.setAttribute('aria-label', p ? 'Play the recording' : 'Pause the recording'); };
    let userPaused = false;
    tg.addEventListener('click', () => { if (v.paused) { userPaused = false; v.play().catch(() => {}); } else { userPaused = true; v.pause(); } });
    v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
    $('.dev-screen', media).appendChild(tg);
    chs.forEach(b => b.addEventListener('click', () => { userPaused = false; const t = +b.dataset.t; const seek = () => { v.currentTime = t; v.play().catch(() => {}); }; if (v.readyState >= 1) seek(); else { v.preload = 'auto'; v.addEventListener('loadedmetadata', seek, { once: true }); v.load(); } }));
    v.addEventListener('timeupdate', () => {
      if (bar && v.duration) bar.style.setProperty('--p', (v.currentTime / v.duration).toFixed(3));
      let on = 0; chs.forEach((b, i) => { if (v.currentTime + .05 >= +b.dataset.t) on = i; });
      chs.forEach((b, i) => b.setAttribute('aria-current', String(i === on)));
    });
    if (!reduce && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!userPaused) v.play().catch(() => {}); } else v.pause(); }), { threshold: .45 }).observe(v);
  });
  // copy buttons
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.classList.add('done'); const l = b.getAttribute('aria-label'); b.setAttribute('aria-label', 'Copied'); setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', l); }, 1600); } catch {}
  }));
  // "Check live now": read the same numbers straight from the chain, in this browser
  $$('[data-live]').forEach(sec => {
    let cfg; try { cfg = JSON.parse(sec.dataset.live); } catch { return; }
    const btn = $('[data-live-check]', sec), st = $('[data-live-status]', sec);
    const put = (key, val) => { const el = $(`[data-v="${key}"]`, sec); if (el && val != null) { el.textContent = val; el.classList.remove('upd'); void el.offsetWidth; el.classList.add('upd'); } };
    const rpc = async (method, params) => {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 9000);
      try { const r = await fetch(cfg.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: ac.signal }); const j = await r.json(); if (j.error) throw new Error(j.error.message || 'rpc error'); return j.result; } finally { clearTimeout(t); }
    };
    const ago = s => { const m = Math.round((Date.now() / 1000 - s) / 60); return m < 1 ? 'under a minute ago' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
    const checks = {
      evm: async () => {
        if (parseInt(await rpc('eth_chainId', []), 16) !== cfg.chain) throw new Error('wrong chain');
        const [b, c, ...codes] = await Promise.all([rpc('eth_blockNumber', []), rpc('eth_call', [{ to: cfg.call[0], data: cfg.call[1] }, 'latest']), ...cfg.addrs.map(a => rpc('eth_getCode', [a, 'latest']))]);
        put('block', parseInt(b, 16).toLocaleString('en-US')); put('coins', Number(BigInt(c)).toLocaleString('en-US')); put('code', `${codes.filter(x => x && x.length > 4).length}/${cfg.addrs.length}`);
        return `Read live from Monad mainnet just now, block ${parseInt(b, 16).toLocaleString('en-US')}.`;
      },
      sol: async () => {
        const accs = await rpc('getMultipleAccounts', [cfg.programs, { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }]);
        put('exec', `${accs.value.filter(a => a && a.executable).length}/${cfg.programs.length}`);
        const sigs = await Promise.all(cfg.programs.map(p => rpc('getSignaturesForAddress', [p, { limit: 1 }])));
        const last = Math.max(...sigs.map(s => (s[0] && s[0].blockTime) || 0));
        if (last) put('last', ago(last));
        return `Read live from Solana devnet just now.${last ? ` Latest program transaction ${ago(last)}.` : ''}`;
      },
      near: async () => {
        const acc = await rpc('query', { request_type: 'view_account', finality: 'final', account_id: cfg.account });
        const keys = await rpc('query', { request_type: 'view_access_key_list', finality: 'final', account_id: cfg.account });
        put('hash', acc.code_hash === cfg.hash ? 'Match' : 'Changed'); put('keys', keys.keys.filter(k => k.access_key.permission === 'FullAccess').length);
        const r = await rpc('query', { request_type: 'call_function', finality: 'final', account_id: cfg.account, method_name: 'get_vaults', args_base64: btoa(JSON.stringify({ from_index: 0, limit: 200 })) });
        const vs = JSON.parse(new TextDecoder().decode(new Uint8Array(r.result))); put('vaults', vs.length);
        return `Read live from NEAR testnet just now: code hash ${acc.code_hash.slice(0, 8)}…`;
      },
      evmh: async () => {
        if (parseInt(await rpc('eth_chainId', []), 16) !== cfg.chain) throw new Error('wrong chain');
        const [b, code] = await Promise.all([rpc('eth_blockNumber', []), rpc('eth_getCode', [cfg.addr, 'latest'])]);
        put('code', ((code.length - 2) / 2).toLocaleString('en-US'));
        return `Read live from QoreChain testnet just now, block ${parseInt(b, 16).toLocaleString('en-US')}. Vault and deposit counts are from the snapshot (they need a full log scan).`;
      },
    };
    btn && btn.addEventListener('click', async () => {
      btn.disabled = true; st.className = 'vf-status mono'; st.textContent = 'Asking the chain…';
      try { st.textContent = await checks[cfg.k](); st.classList.add('ok'); }
      catch (e) { st.textContent = 'The public RPC didn’t answer just now, so the numbers above are the last snapshot. Try again, or open the explorer links below.'; st.classList.add('err'); }
      finally { btn.disabled = false; }
    });
  });

  // ---- ship log: filter day list, jump from heatmap / months ----
  const logRoot = $('.daylog');
  if (logRoot) {
    const months = $$('.log-month', logRoot), status = $('#log-status'), lchips = $$('.chip[data-log]'), monthBtns = $$('.month[data-month]');
    let project = 'all', month = null;
    const countOf = el => { try { const c = JSON.parse(decodeURIComponent(el.dataset.counts)); return project === 'all' ? (c.t || 0) : (c[project] || 0); } catch { return 0; } };
    const mLabel = m => new Date(`${m}-01T12:00:00Z`).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    const apply = () => {
      let shown = 0, commits = 0;
      months.forEach(sec => {
        let n = 0, vis = 0;
        $$('.log-day', sec).forEach(day => { const show = (project === 'all' || (day.dataset.keys || '').split(' ').includes(project)) && (!month || day.dataset.month === month); day.hidden = !show; if (show) { const c = countOf(day); vis++; n += c; commits += c; } });
        sec.hidden = vis === 0; const tot = $('[data-month-total]', sec); if (tot) tot.textContent = n.toLocaleString() + ' commit' + (n === 1 ? '' : 's'); shown += vis;
      });
      lchips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.log === project)));
      monthBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.month === month)));
      if (status) { const who = lchips.find(c => c.dataset.log === project)?.childNodes[0]?.textContent.trim() || 'All'; status.textContent = `${shown} day${shown === 1 ? '' : 's'} · ${commits.toLocaleString()} commits · ${month ? mLabel(month) + ' · ' : ''}${who} · newest first`; }
    };
    lchips.forEach(c => c.addEventListener('click', () => { project = c.dataset.log; apply(); }));
    const det = $('#daylog'), lh = location.hash.slice(1);
    if (det && (lh === 'daylog' || /^log-/.test(lh))) { det.open = true; const t = document.getElementById(lh); if (t) { t.classList.add('is-on'); setTimeout(() => t.scrollIntoView({ block: 'center' }), 60); } }
    monthBtns.forEach(b => b.addEventListener('click', () => { month = month === b.dataset.month ? null : b.dataset.month; if (month && det) det.open = true; apply(); if (month) $(`.log-month[data-month="${month}"]`, logRoot)?.scrollIntoView({ block: 'nearest' }); }));
    $$('.heat i[data-day]').forEach(cell => cell.addEventListener('click', () => {
      if (det) det.open = true;
      const day = $(`#log-${cell.dataset.day}`, logRoot);
      if (!day || day.hidden) { project = 'all'; month = null; apply(); }
      $$('.heat i.is-on, .log-day.is-on').forEach(el => el.classList.remove('is-on'));
      cell.classList.add('is-on');
      const target = $(`#log-${cell.dataset.day}`, logRoot); if (target && !target.hidden) { target.classList.add('is-on'); target.scrollIntoView({ block: 'center' }); }
    }));
  }

  // ---- planner: the sentence checks out a branch ----
  const sbData = $('#sb-data');
  if (sbData) {
    const D = JSON.parse(sbData.textContent), graph = $('#sb-graph'), tray = $('#sb-tray'), live = $('#sb-live');
    const toks = $$('.tok'), st = { w: 'app', f: 'biz', t: 'month' }; let openSlot = null;
    const list = s => ({ w: D.what, f: D.for, t: D.when })[s];
    const labelOf = s => list(s).find(x => x[0] === st[s])[1];
    $$('.g-c', graph).forEach((c, i) => c.style.setProperty('--k', i));
    const close = (focus) => { if (!openSlot) return; const t = toks.find(x => x.dataset.slot === openSlot); t.setAttribute('aria-expanded', 'false'); tray.hidden = true; openSlot = null; if (focus) t.focus(); };
    const open = s => {
      if (openSlot === s) { close(true); return; }
      close(false); openSlot = s;
      const t = toks.find(x => x.dataset.slot === s); t.setAttribute('aria-expanded', 'true');
      tray.innerHTML = list(s).map(x => `<button type="button" data-v="${x[0]}" aria-pressed="${x[0] === st[s]}">${x[1]}</button>`).join('');
      tray.hidden = false; (tray.querySelector('[aria-pressed=true]') || tray.querySelector('button')).focus({ preventScroll: true });
    };
    const update = () => {
      const whatRow = D.what.find(x => x[0] === st.w), whenRow = D.when.find(x => x[0] === st.t);
      const slug = D.match[st.w][st.f], p = D.projects[slug], o = D.offers[whatRow[2] || 'mvp'];
      $('#sb-branch').textContent = 'your-' + whatRow[3];
      const nm = $('#sb-name'); nm.firstChild.textContent = p.name + ' '; nm.href = nm.getAttribute('href').replace(/work\/[^/]+\//, `work/${slug}/`);
      const pill = $('#sb-pill'); pill.className = 'pill ' + p.tone; pill.textContent = p.status;
      $('#sb-why').textContent = D.why[slug]; $('#sb-img').src = p.img;
      $('#sb-pace').textContent = D.pace[st.t] + ' The exact timeline comes in writing before we start.';
      const tick = $('#sb-out li svg')?.outerHTML || '';
      $('#sb-out').innerHTML = o.outcomes.map(x => `<li>${tick}<span>${x}</span></li>`).join('');
      const pk = $('#sb-pkg'); pk.textContent = o.name; pk.href = pk.getAttribute('href').replace(/#offer-.*/, '#offer-' + (whatRow[2] || 'mvp'));
      graph.style.setProperty('--acc', p.accent);
      const sentence = `I need ${whatRow[1]} for ${labelOf('f')}, ${whenRow[1]}.`;
      const q = new URLSearchParams(Object.assign(whatRow[2] ? { offer: whatRow[2] } : { need: 'Something else' }, { when: whenRow[2], idea: sentence }));
      const cta = $('#sb-cta'); cta.href = cta.getAttribute('href').replace(/contact\/.*$/, 'contact/?' + q.toString());
      live.textContent = `${sentence} Closest build: ${p.name}.`;
      if (!reduce) { graph.classList.remove('draw'); void graph.offsetWidth; graph.classList.add('draw'); }
    };
    toks.forEach(t => t.addEventListener('click', e => { e.stopPropagation(); open(t.dataset.slot); }));
    tray.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('button[data-v]'); if (!b || !openSlot) return;
      const slot = openSlot; st[slot] = b.dataset.v;
      const t = toks.find(x => x.dataset.slot === slot), tt = $('.tok-t', t);
      tt.textContent = labelOf(slot); tt.classList.remove('roll'); void tt.offsetWidth; if (!reduce) tt.classList.add('roll');
      t.setAttribute('aria-label', `${{ w: 'What', f: 'For', t: 'When' }[slot]}: ${labelOf(slot)}. Change`);
      close(true); update();
    });
    tray.addEventListener('keydown', e => {
      const bs = $$('button', tray), k = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && k > -1) { e.preventDefault(); bs[(k + 1) % bs.length].focus(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && k > -1) { e.preventDefault(); bs[(k - 1 + bs.length) % bs.length].focus(); }
    });
    document.addEventListener('click', () => close(false));
    if (!reduce) { const gio = new IntersectionObserver(es => { if (es[0].isIntersecting) { graph.classList.add('draw'); gio.disconnect(); } }, { threshold: .25 }); gio.observe(graph); }
  }

  // ---- case-study interactive illustrations ----
  const tryEl = $('[data-try]');
  if (tryEl) {
    const kind = tryEl.dataset.try, li = $$('.try-steps li', tryEl), q = s => $(s, tryEl);
    const timers = []; const later = (fn, ms) => timers.push(setTimeout(fn, reduce ? 0 : ms));
    const clear = () => { timers.forEach(clearTimeout); timers.length = 0; };
    const step = k => li.forEach((l, j) => { l.classList.toggle('done', j < k); l.classList.toggle('now', j === k); });
    const allDone = () => li.forEach(l => { l.classList.add('done'); l.classList.remove('now'); });
    const reset0 = () => { clear(); li.forEach(l => l.classList.remove('done', 'now')); };
    const act = (name, fn) => q(`[data-act="${name}"]`)?.addEventListener('click', fn);
    const hold = (btn, ms, done) => {
      let t0 = 0, raf = 0;
      const tickH = () => { const p = clamp((performance.now() - t0) / ms); btn.style.setProperty('--h', p); if (p >= 1) { stop(); done(); } else raf = requestAnimationFrame(tickH); };
      const start = e => { if (btn.disabled) return; e.preventDefault(); t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tickH); };
      const stop = () => { cancelAnimationFrame(raf); if (btn.style.getPropertyValue('--h') < 1) btn.style.setProperty('--h', 0); };
      btn.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
      btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !btn.disabled) { e.preventDefault(); btn.style.setProperty('--h', 1); done(); } });
    };
    if (kind === 'sntry') {
      const A = q('[data-w=a]'), B = q('[data-w=b]'), coin = q('.tv-coin');
      const setW = (w, cls, txt) => { w.classList.remove('ok', 'no'); if (cls) w.classList.add(cls); w.querySelector('b').textContent = txt; };
      const reset = () => { reset0(); setW(A, '', 'Not verified'); setW(B, '', 'Not verified'); coin.className = 'tv-coin'; };
      act('run', () => {
        reset(); step(0); setW(A, '', 'Connected');
        later(() => { step(1); setW(A, '', 'Verifying…'); }, 900);
        later(() => { step(2); setW(A, 'ok', 'Verified · badge'); }, 1900);
        later(() => { step(3); coin.classList.add('bounce'); setW(B, 'no', 'No badge · refused'); }, 3000);
        later(() => { step(4); coin.className = 'tv-coin go'; setW(B, 'ok', 'Verified · coins in'); }, 4300);
        later(allDone, 5200);
      });
      act('reset', reset);
    }
    if (kind === 'onair') {
      const yn = $$('[data-pick]', tryEl), hb = q('[data-hold]'), clock = q('.tv-clock'), frames = $$('.tv-frames i', tryEl), qEl = q('.tv-q');
      let pickV = null, iv = 0;
      const reset = () => { reset0(); clearInterval(iv); pickV = null; yn.forEach(b => { b.disabled = false; b.setAttribute('aria-pressed', 'false'); }); hb.disabled = true; hb.style.setProperty('--h', 0); q('.tv-hold-t').textContent = 'Hold to confirm'; clock.textContent = '0:30'; frames.forEach(f => f.classList.remove('on')); qEl.textContent = 'Will the next attempt land?'; step(0); };
      yn.forEach(b => b.addEventListener('click', () => { pickV = b.dataset.pick; yn.forEach(x => x.setAttribute('aria-pressed', String(x === b))); hb.disabled = false; step(1); }));
      hold(hb, 700, () => {
        step(2); hb.disabled = true; yn.forEach(b => b.disabled = true); q('.tv-hold-t').textContent = `Placed: ${pickV} · fee-free`;
        let s = 30; later(() => step(3), 500);
        iv = setInterval(() => {
          s--; clock.textContent = `0:${String(s).padStart(2, '0')}`;
          if (s % 2 === 0) frames[14 - s / 2]?.classList.add('on');
          if (s <= 0) { clearInterval(iv); const out = Math.random() < .5 ? 'Yes' : 'No'; step(4); later(allDone, 600); qEl.textContent = `Verdict: ${out}. ${out === pickV ? 'You called it.' : 'Not this time.'} Replay the 12-second clip.`; clock.textContent = 'Merkle root posted ✓'; }
        }, reduce ? 20 : 166);
      });
      act('reset', reset); reset();
    }
    if (kind === 'oath-table') {
      const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
      const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
      let seed = '', seedB = null, rolls = [];
      const cEl = q('[data-commit]'), die = q('.tv-die'), dEl = q('[data-die]'), rEl = q('[data-rolls]'), vEl = q('[data-verify]');
      const shaB = async b => hex(await crypto.subtle.digest('SHA-256', b));
      const fresh = async () => { reset0(); seedB = crypto.getRandomValues(new Uint8Array(32)); seed = hex(seedB); rolls = []; cEl.textContent = (await shaB(seedB)).slice(0, 32) + '…'; dEl.textContent = 'd20'; rEl.textContent = 'No rolls yet'; vEl.textContent = ''; vEl.className = 'mono tv-verify'; step(0); };
      // same algorithm as Oath Table's lib/dice-core.ts: HMAC-SHA256(seed, "seq:index:attempt"), rejection sampling
      const rollOf = async (k, sides = 20) => {
        const key = await crypto.subtle.importKey('raw', seedB, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const limit = 2 ** 32 - (2 ** 32 % sides);
        for (let a = 0; ; a++) { const d = new DataView(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${k}:0:${a}`))); const x = d.getUint32(0); if (x < limit) return 1 + (x % sides); }
      };
      act('roll', async () => { if (!seed || !crypto.subtle) return; const r = await rollOf(rolls.length); rolls.push(r); dEl.textContent = r; die.classList.remove('spin'); void die.offsetWidth; if (!reduce) die.classList.add('spin'); rEl.textContent = 'Rolls: ' + rolls.join(', '); step(1); });
      act('verify', async () => { if (!seed) return; const c = await shaB(seedB); const re = []; for (let k = 0; k < rolls.length; k++) re.push(await rollOf(k)); const ok = c.startsWith(cEl.textContent.slice(0, 32)) && re.join() === rolls.join(); vEl.textContent = `Seed ${seed.slice(0, 16)}… revealed. Fingerprint matches, ${rolls.length} roll${rolls.length === 1 ? '' : 's'} recomputed: ${ok ? '✓ verified' : '✗ mismatch'}`; vEl.className = 'mono tv-verify' + (ok ? ' ok' : ''); step(2); later(allDone, 400); });
      act('reset', fresh);
      if (crypto.subtle) fresh(); else cEl.textContent = 'needs a secure (https) page';
    }
    if (kind === 'heirloom') {
      const log = q('[data-log]'), vault = q('[data-vault]');
      const line = (t, cls = '') => { const l = document.createElement('li'); l.textContent = t; if (cls) l.className = cls; log.appendChild(l); };
      const reset = () => { reset0(); log.innerHTML = ''; vault.textContent = 'Locked to a lattice'; };
      act('qday', () => { reset(); step(0); line('Owner key: ML-DSA-87, on the phone');
        later(() => { step(1); line('Attacker signs a withdrawal with the owner’s classical key', 'bad'); }, 900);
        later(() => { step(2); line('pqcVerify: no valid ML-DSA-87 signature → rejected', 'good'); vault.textContent = 'Nothing moved'; }, 2000);
        later(() => { li[3].classList.remove('done', 'now'); li.slice(0, 3).forEach(l => { l.classList.add('done'); l.classList.remove('now'); }); }, 2700); });
      act('control', () => { reset(); step(3); line('Control run: checking that the drill catches failures');
        later(() => { line('Failure caught: the drill works', 'good'); line('So a pass on the real vault means something'); later(allDone, 300); }, 1200); });
      act('reset', reset);
    }
    if (kind === 'lastword') {
      const ecg = q('.tv-ecg'), pulse = q('.tv-pulse'), pays = $$('[data-pay]', tryEl), hb = q('[data-hold]');
      const reset = () => { reset0(); ecg.classList.remove('stopped'); pulse.textContent = 'Pulse · heartbeat received'; pays.forEach(p => p.classList.remove('paid')); hb.disabled = false; hb.style.setProperty('--h', 0); step(0); };
      hold(hb, 1000, () => {
        hb.disabled = true; ecg.classList.add('stopped'); step(1); pulse.textContent = 'No heartbeat · deadline passing…';
        later(() => { step(2); pulse.textContent = 'Deadline passed · keeper settling the vault'; }, 1400);
        later(() => { step(3); pays[0].classList.add('paid'); }, 2400);
        later(() => { step(4); pays[1].classList.add('paid'); }, 3100);
        later(() => pays[2].classList.add('paid'), 3500);
        later(() => pays[3].classList.add('paid'), 3900);
        later(() => { step(5); pays[4].classList.add('paid'); pulse.textContent = 'Estate settled · agent spending key deleted'; }, 4700);
        later(allDone, 5400);
      });
      act('reset', reset); reset();
    }
    if (kind === 'driven-grow') {
      const sig = q('[data-signal]'), out = q('[data-out]'), sent = q('[data-sent]');
      const empty = (ul, t) => { if (!ul.querySelector('li:not(.empty)')) ul.innerHTML = `<li class="empty">${t}</li>`; };
      const add = (ul, t) => { ul.querySelector('.empty')?.remove(); const l = document.createElement('li'); l.textContent = t; ul.appendChild(l); };
      const flush = () => { const items = $$('li:not(.empty)', out); if (!items.length) return; step(2); items.forEach((l, k) => later(() => { add(sent, '✓ ' + l.textContent); l.remove(); empty(out, 'Empty'); if (k === items.length - 1) later(allDone, 300); }, 350 * (k + 1))); };
      $$('[data-task]', tryEl).forEach(b => b.addEventListener('click', () => { if (sig.checked) { step(0); add(sent, '✓ ' + b.dataset.task); } else { step(1); add(out, b.dataset.task + ' · waiting'); } }));
      sig.addEventListener('change', () => { if (sig.checked) flush(); else step(1); });
      act('reset', () => { reset0(); sig.checked = true; out.innerHTML = '<li class="empty">Empty</li>'; sent.innerHTML = '<li class="empty">Nothing yet</li>'; });
    }
    if (kind === 'civicard') {
      const rc = q('[data-receipt]'), badges = $$('.tv-badge', tryEl);
      badges.forEach(b => b.addEventListener('click', () => {
        badges.forEach(x => x.setAttribute('aria-pressed', String(x === b))); rc.classList.remove('bad'); step(0);
        rc.innerHTML = `Source: ${b.dataset.src} (official, allow-listed)<br>Fetched: when the pipeline ran<br>Archived copy: saved on fetch<br>Source ID: made from the exact bytes fetched`;
        later(() => step(1), 500);
      }));
      act('bad', () => { badges.forEach(x => x.setAttribute('aria-pressed', 'false')); rc.classList.add('bad'); rc.innerHTML = 'Source: a random blog<br>✗ Rejected by the database: not on the allow-list of official domains'; step(2); later(() => { step(3); later(allDone, 600); }, 1400); });
      act('reset', () => { reset0(); badges.forEach(x => x.setAttribute('aria-pressed', 'false')); rc.classList.remove('bad'); rc.textContent = 'Tap a badge'; });
    }
  }
})();

;
/* v14 hero: exploded-view product assembly + WebGL light field. No libraries. */
(() => {
  const hz = document.querySelector('.hz'); if (!hz) return;
  const stage = hz.querySelector('[data-hz]'), view = hz.querySelector('.hz-view');
  const data = JSON.parse(document.getElementById('hz-data').textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => hz.querySelector(s);
  const shot = $('[data-shot]'), code = $('[data-code]'), chip = $('[data-tag2]'), cap = $('[data-cap]');
  const picks = [...hz.querySelectorAll('.hz-pick')];
  // the caption's 'Live' badge only for products that are actually live (not e.g. 'Launching Dec 21')
  const liveTag = cap.querySelector('.hz-live'), setLive = (d) => { if (liveTag) liveTag.hidden = !/^live\b/i.test(d.status); };
  setLive(data[0]);
  let idx = 0, timers = [], inView = true, visible = true, running = false, glDraw = null;
  // nav state the rest of the site uses
  const navTick = () => document.body.classList.toggle('past-hero', hz.getBoundingClientRect().bottom < 64);
  addEventListener('scroll', navTick, { passive: true }); navTick();
  // preload screens
  const pre = data.map(d => { const im = new Image(); im.decoding = 'async'; return () => { if (!im.src) im.src = d.img; }; });
  setTimeout(() => pre.forEach(f => f()), 1800);

  const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  let accTarget = hexRgb(data[0].brand), acc = accTarget.slice();

  function apply(i) {
    const d = data[i]; idx = i;
    hz.style.setProperty('--acc', d.brand); accTarget = hexRgb(d.brand); if (glDraw) glDraw();
    shot.src = d.img; shot.alt = `${d.name} on a phone`;
    code.innerHTML = d.code; chip.textContent = d.tags[2];
    hz.querySelectorAll('[data-tag]').forEach(el => { el.textContent = d.tags[+el.dataset.tag]; });
    cap.href = d.href; cap.querySelector('[data-name]').textContent = d.name; cap.querySelector('[data-status]').textContent = d.status; setLive(d);
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
  }
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const redraw = () => { stage.classList.remove('drawing'); void stage.offsetWidth; stage.classList.add('drawing'); };

  // one cycle: exploded drawing -> assemble -> live -> explode + swap -> next
  function cycle(first, drawn) {
    clear(); running = true;
    stage.classList.remove('swap'); // a cycle cut off mid-swap (scrolled away) must not leave the screen blank
    stage.classList.add('is-ex'); if (!drawn) redraw();
    at(first ? 2600 : 2300, () => stage.classList.remove('is-ex'));
    at(first ? 6800 : 6500, () => {
      stage.classList.add('is-ex');
      at(500, () => stage.classList.add('swap'));
      at(850, () => { apply((idx + 1) % data.length); redraw(); });
      at(1150, () => stage.classList.remove('swap'));
      at(1200, () => { if (visible) cycle(false, true); else running = false; });
    });
  }
  let goTok = 0, held = false;
  function go(i) {
    clear(); stage.classList.add('is-ex', 'swap');
    // kept out of timers so scrolling away mid-pick can't cancel it (and leave .swap on); the newest pick wins
    const tok = ++goTok; setTimeout(() => { if (tok !== goTok) return; apply(i); redraw(); stage.classList.remove('swap'); }, 300);
    // a pick hands control to the visitor: show that product built and stop auto-rotating (WCAG 2.2.2)
    held = true; running = false;
    if (!reduce) at(1700, () => stage.classList.remove('is-ex'));
  }
  picks.forEach((b, k) => b.addEventListener('click', () => go(k)));

  if (reduce) { stage.classList.add('is-ex'); }
  else {
    stage.classList.add('enter', 'is-ex');
    setTimeout(() => stage.classList.remove('enter'), 1700);
    cycle(true);
    new IntersectionObserver(es => {
      inView = es[es.length - 1].isIntersecting; visible = inView && !document.hidden;
      if (visible && !running && !held) cycle(false);
      if (!visible) { clear(); running = false; }
    }, { threshold: .15 }).observe(stage);
    document.addEventListener('visibilitychange', () => { visible = inView && !document.hidden; if (!visible) { clear(); running = false; } else if (!running && !held) cycle(false); });
  }

  // pointer tilt (mouse/pen) + gentle scroll tilt on touch
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => { cx += (tx - cx) * .08; cy += (ty - cy) * .08; stage.style.setProperty('--tx', cx.toFixed(3)); stage.style.setProperty('--ty', cy.toFixed(3)); raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) ? requestAnimationFrame(step) : 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
  if (!reduce) {
    hz.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = view.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * .7))); ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * .7))); kick(); });
    hz.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
    if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => { const r = hz.getBoundingClientRect(); ty = Math.max(-1, Math.min(1, -r.top / r.height * 1.6)); kick(); }, { passive: true });
  }

  // WebGL light field: accent-tinted nebula, blueprint floor grid, light pool under the device
  const cv = hz.querySelector('.hz-gl');
  const gl = cv && cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;uniform float T;uniform vec3 A;uniform vec2 C;uniform vec2 M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 q=(uv-C);q.x*=asp;
float t=T*.045;vec2 w=q*1.6+vec2(fb(q*1.3+t),fb(q*1.3-t+4.));float neb=fb(w+M*.15);
float d=length(q*vec2(1.,1.25));float pool=exp(-d*d*3.2);
vec3 col=vec3(.02,.024,.04);col+=A*pow(neb,2.2)*.55*(.35+pool);col+=A*pool*.32;col+=vec3(.6,.65,1.)*pow(neb,6.)*.18;
float hz=C.y-.30;if(uv.y<hz){float y=(hz-uv.y);float z=.06/max(y,.002);vec2 g=vec2((uv.x-C.x)*asp*z*1.4+M.x*.2,z+T*.06);vec2 gf=abs(fract(g)-.5);float line=smoothstep(.47,.5,max(gf.x,gf.y));float fade=smoothstep(0.,.25,y)*exp(-y*2.2)*exp(-abs(uv.x-C.x)*1.4);col+=mix(vec3(.35,.42,1.),A,.4)*line*fade*.5;}
col*=1.-.55*pow(length((uv-.5)*vec2(1.1,1.3)),2.);
float a=clamp(max(col.r,max(col.g,col.b))*1.6,0.,1.);gl_FragColor=vec4(col,a);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return;
  const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(pr, k); const uR = U('R'), uT = U('T'), uA = U('A'), uC = U('C'), uM = U('M');
  const small = matchMedia('(max-width: 959px)').matches;
  const scale = Math.min(devicePixelRatio || 1, 2) * (small ? .45 : .5); // soft nebula: ~1 buffer px per CSS px at 2x is plenty
  let W = 0, H = 0, ctr = [.7, .5];
  const size = () => {
    const r = hz.getBoundingClientRect(), nw = Math.max(1, Math.round(r.width * scale)), nh = Math.max(1, Math.round(r.height * scale));
    if (nw !== W || nh !== H) { W = nw; H = nh; cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); } // resizing clears the buffer
    const s = view.getBoundingClientRect(); ctr = [(s.left - r.left + s.width / 2) / r.width, 1 - (s.top - r.top + s.height * .55) / r.height];
  };
  size(); new ResizeObserver(() => { size(); if (glDraw) glDraw(); }).observe(hz);
  let last = 0, t0 = performance.now(), on = true, glRaf = 0, shown = false;
  const frame = (now) => {
    glRaf = 0; if (!on) return;
    if (now - last > (small ? 40 : 22)) {
      last = now; for (let k = 0; k < 3; k++) acc[k] = reduce ? accTarget[k] : acc[k] + (accTarget[k] - acc[k]) * .05;
      gl.uniform2f(uR, W, H); gl.uniform1f(uT, reduce ? 12 : ((now - t0) / 1000) % 900); gl.uniform3f(uA, acc[0], acc[1], acc[2]); gl.uniform2f(uC, ctr[0], ctr[1]); gl.uniform2f(uM, cx, cy);
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (!shown) { shown = true; hz.classList.add('gl-on'); }
    }
    if (!reduce) glRaf = requestAnimationFrame(frame);
  };
  glRaf = requestAnimationFrame(frame);
  if (reduce) glDraw = () => { last = 0; requestAnimationFrame(frame); };
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !glRaf) { last = 0; glRaf = requestAnimationFrame(frame); } }).observe(hz);
})();

;
// motion: scroll entrances, scroll-lit rails, count-ups, marquee pause, reel fallback.
// Progressive: nothing is hidden unless this runs and adds .mo to <html>; elements already on screen
// at start are never hidden; reduced motion and automated browsers get the static, final page.
(() => {
  const de = document.documentElement, $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.webdriver && !/[?&]motion=1/.test(location.search)) || !('IntersectionObserver' in window)) {
    $$('.rv').forEach(e => e.classList.add('in'));
    return;
  }
  const tl = CSS.supports('animation-timeline: view()');
  de.classList.add('mo'); if (!tl) de.classList.add('mo-fb');
  const hero = document.querySelector('main.home > :not(script)');
  const ok = el => !(hero && hero.contains(el));
  const H = '.h2,.reel-h,.think-h,.deep-t,.mani-h,.merge-t,.sub-cta-t,.more-h,.panel-t';
  const R = '.ch,.lede,.reel-sub,.plan-sub,.story-p,.wl>li,.so,.decision,.outcome li,.offer-out li,.pricing li,.deep-sol>li,.rules>li,.rule-ev>li,.stats>div,.spec-nums>div,.vf-nums>div,.evidence>li,.about-facts>div,.mani-facts>div,.arch>li,.faq>.qa,.paths>.path,.chapters>li,.engine-gallery>figure,.spec-list>div,.next,.code,.addrs>li,.marq,.socials,.legend-row,.ring-legend';
  const L = '.g-static>li,.built>li,.timeline>li';
  const vh = innerHeight;
  // read pass first (one layout), then write; anything already on screen stays as it is
  const pick = s => $$(s).filter(ok).map(el => [el, el.getBoundingClientRect()]).filter(([, r]) => !(r.height && r.bottom > 0 && r.top < vh)).map(([el]) => el);
  const heads = pick(H).filter(h => !h.querySelector('a,button,svg,img,input'));
  const revs = pick(R), lits = pick(L);
  const done = (el, ms) => setTimeout(() => { el.classList.remove('mr', 'mrh'); el.style.removeProperty('--d'); }, ms);

  // headings: words rise out of a mask (the heading keeps its full text as its accessible name)
  heads.forEach(h => {
    const label = h.textContent.replace(/\s+/g, ' ').trim(); let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 1) return walk(c);
      if (c.nodeType !== 3 || !c.data.trim()) return;
      const f = document.createDocumentFragment();
      c.data.split(/([ \t\n\r]+)/).forEach(p => {
        if (!p) return;
        if (!p.trim()) return f.append(p);
        const o = document.createElement('span'), s = document.createElement('span');
        o.className = 'mw'; s.textContent = p; s.style.setProperty('--w', i++); o.append(s); f.append(o);
      });
      c.replaceWith(f);
    });
    walk(h); h.setAttribute('aria-label', label); h.dataset.n = i; h.classList.add('mrh');
  });
  revs.forEach(el => el.classList.add('mr'));
  lits.forEach(el => el.classList.add('mr', 'mrl'));
  $$('.g-static,.built').forEach(el => el.classList.add('mrf'));

  // count-ups: animate the leading number of a stat, then restore the exact rendered text
  const count = el => {
    const t = el.firstChild; if (!t || t.nodeType !== 3) return;
    const m = t.data.match(/^(\s*)(\d[\d,]*)([\s\S]*)$/); if (!m) return;
    const orig = t.data, n = +m[2].replace(/,/g, ''), comma = m[2].includes(','); if (n < 3) return;
    const t0 = performance.now(), D = Math.min(1600, 700 + n / 2);
    const step = now => {
      const p = Math.min(1, (now - t0) / D), v = Math.round(n * (1 - Math.pow(1 - p, 3)));
      t.data = p < 1 ? m[1] + (comma ? v.toLocaleString('en-US') : v) + m[3] : orig;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const show = (es, io) => {
    let k = 0;
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; io.unobserve(el);
      if (el.classList.contains('foot')) { $$('.mrl.mr:not(.in)').forEach(x => { x.classList.add('in'); done(x, 900); }); return; }
      const d = Math.min(k++, 6) * 80;
      el.style.setProperty('--d', d + 'ms'); el.classList.add('in');
      if (el.classList.contains('mrf')) return;
      $$('.stats dd:not(.st-d),.spec-nums dd', el).forEach(count);
      done(el, el.classList.contains('mrh') ? 1000 + el.dataset.n * 45 : 1300 + d);
    });
  };
  const io = new IntersectionObserver(es => show(es, io), { rootMargin: '0px 0px -8% 0px' });
  heads.concat(revs).forEach(el => io.observe(el));
  if (!tl) $$('.mrf').forEach(el => io.observe(el));
  // scroll-lit rails: items light as they cross 60% of the screen; the footer lights whatever is left
  const lio = new IntersectionObserver(es => show(es, lio), { rootMargin: '0px 0px -40% 0px' });
  lits.forEach(el => lio.observe(el));
  const ft = document.querySelector('.foot'); if (ft && lits.length) lio.observe(ft);
  // safety net: once the footer is on screen, nothing above it may stay hidden (e.g. an item that sits in the
  // bottom 8% of the viewport even at full scroll would otherwise never cross the reveal line)
  if (ft) { const fio = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; fio.disconnect();
    $$('.mr:not(.mrl):not(.in),.mrh:not(.in)').forEach(x => { x.classList.add('in'); done(x, x.classList.contains('mrh') ? 1000 + x.dataset.n * 45 : 1300); }); }); fio.observe(ft); }

  // marquee runs only while on screen
  const mio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('run', e.isIntersecting)));
  $$('.marq').forEach(m => mio.observe(m));

  // reel: without scroll-driven animations, mark the snapped card so CSS can ease the others back
  if (!tl) $$('.deck-reel .deck-track').forEach(tr => {
    const sio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { root: tr, threshold: .6 });
    $$('.slide', tr).forEach(s => sio.observe(s));
  });
})();
