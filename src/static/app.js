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

  // pinned sequences (home reel, case-study walkthrough)
  const loadImg = im => { if (im && !im.getAttribute('src') && im.dataset.src) { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; } };
  $$('.reel,.walk').forEach(sec => {
    const steps = $$('.rs,.ws', sec), ticks = $$('[data-go]', sec), n = steps.length;
    let cur = -1;
    const pinned = !reduce && n > 1 && CSS.supports('position', 'sticky');
    const show = k => {
      if (k === cur) return; cur = k;
      steps.forEach((s, j) => { const on = j === k; s.classList.toggle('on', on); if (pinned) { s.inert = !on; on ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true'); } });
      ticks.forEach((t, j) => { t.parentElement.classList.toggle('on', j === k); t.setAttribute('aria-current', j === k ? 'true' : 'false'); });
      [k, k + 1].forEach(j => steps[j] && $$('img[data-src]', steps[j]).forEach(loadImg));
    };
    if (!pinned) { $$('img[data-src]', sec).forEach(im => { im.loading = 'lazy'; loadImg(im); }); ticks.forEach(t => t.closest('ol').hidden = true); steps.forEach(s => s.classList.add('on')); return; }
    sec.classList.add('pinned');
    show(0);
    tasks.push(vh => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      const f = p * n, k = Math.min(n - 1, Math.floor(f));
      show(k);
      steps[k].style.setProperty('--lp', clamp(f - k).toFixed(3));
    });
    ticks.forEach((t, j) => t.addEventListener('click', () => {
      const top = sec.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (j + 0.5) / n * (sec.offsetHeight - innerHeight), behavior: reduce ? 'auto' : 'smooth' });
    }));
  });
  // pinned stages change page height after the browser's initial hash jump: re-land on the target
  if (location.hash.length > 1 && $('.pinned')) {
    const fix = () => { let t = null; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {} if (t && Math.abs(t.getBoundingClientRect().top) > 4) t.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    requestAnimationFrame(fix); addEventListener('load', () => setTimeout(fix, 50), { once: true });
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
      document.body.classList.toggle('on-dark', on.id === 'work' || on.id === 'start');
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
      let seed = '', rolls = [];
      const cEl = q('[data-commit]'), die = q('.tv-die'), dEl = q('[data-die]'), rEl = q('[data-rolls]'), vEl = q('[data-verify]');
      const fresh = async () => { reset0(); seed = hex(crypto.getRandomValues(new Uint8Array(16))); rolls = []; cEl.textContent = (await sha(seed)).slice(0, 32) + '…'; dEl.textContent = 'd20'; rEl.textContent = 'No rolls yet'; vEl.textContent = ''; vEl.className = 'mono tv-verify'; step(0); };
      const rollOf = async k => parseInt((await sha(seed + ':' + k)).slice(0, 8), 16) % 20 + 1;
      act('roll', async () => { if (!seed || !crypto.subtle) return; const r = await rollOf(rolls.length); rolls.push(r); dEl.textContent = r; die.classList.remove('spin'); void die.offsetWidth; if (!reduce) die.classList.add('spin'); rEl.textContent = 'Rolls: ' + rolls.join(', '); step(1); });
      act('verify', async () => { if (!seed) return; const c = await sha(seed); const re = []; for (let k = 0; k < rolls.length; k++) re.push(await rollOf(k)); const ok = c.startsWith(cEl.textContent.slice(0, 32)) && re.join() === rolls.join(); vEl.textContent = `Seed ${seed.slice(0, 16)}… revealed. Fingerprint matches, ${rolls.length} roll${rolls.length === 1 ? '' : 's'} recomputed: ${ok ? '✓ verified' : '✗ mismatch'}`; vEl.className = 'mono tv-verify' + (ok ? ' ok' : ''); step(2); later(allDone, 400); });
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
