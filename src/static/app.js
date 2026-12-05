(() => {
  document.documentElement.classList.remove('no-js');
  // old one-page anchors now live on their own pages
  const moved = { capabilities: 'services/#capabilities', offers: 'services/#offers', process: 'services/#process', faq: 'services/#faq', contact: 'contact/', daylog: 'ship-log/#daylog' };
  if (document.querySelector('main.home')) {
    const h = location.hash.slice(1);
    const to = moved[h] || (/^log-\d{4}-\d{2}-\d{2}$/.test(h) && 'ship-log/#' + h) || (/^work-\w+$/.test(h) && 'work/#' + h) || (/^offer-[\w-]+$/.test(h) && 'services/#' + h);
    if (to) { location.replace(to); return; }
  }
  // mobile menu: close on pick, on Escape, or on a tap outside
  const menu = document.querySelector('details.menu');
  if (menu) {
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.open = false; }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
    document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // reveal on scroll
  const els = document.querySelectorAll('.rv');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add('in'));
  // bars grow when visible
  document.querySelectorAll('.bars').forEach(b => {
    const fills = b.querySelectorAll('.fill');
    fills.forEach(f => { f.dataset.w = f.style.getPropertyValue('--w'); if (!reduce) f.style.setProperty('--w', 0); });
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { fills.forEach(f => f.style.setProperty('--w', f.dataset.w)); io.disconnect(); } });
    io.observe(b);
  });
  // heatmap: scroll to most recent
  document.querySelectorAll('.heat-scroll').forEach(s => s.scrollLeft = s.scrollWidth);
  // "today"/"yesterday" for very recent commits; otherwise keep the date
  document.querySelectorAll('[data-ago]').forEach(el => {
    const days = Math.floor((Date.now() - Date.parse(el.dataset.ago)) / 864e5);
    if (days <= 0) el.textContent = 'shipped today'; else if (days === 1) el.textContent = 'shipped yesterday';
  });
  // stagger reveals inside grids
  document.querySelectorAll('.cards,.steps,.offers,.caps2,.standout,.decisions,.built,.arch,.bento').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--d', i)));
  // count-up stats when the hero loads
  if (!reduce) document.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count; if (!(to > 9)) return;
    const t0 = performance.now(), dur = 1100;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  // spotlight follows the pointer on cards (fine pointers only)
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches) document.querySelectorAll('.card,.offer,.cap2,.so,.tile').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }));
  // project rail dots (phones)
  const rail = document.querySelector('.tp-rail'), dots = document.querySelectorAll('.rail-dots i');
  if (rail && dots.length) rail.addEventListener('scroll', () => {
    const kids = rail.children; if (!kids.length) return;
    const step = kids[1] ? kids[1].offsetLeft - kids[0].offsetLeft : rail.clientWidth;
    let i = Math.round(rail.scrollLeft / step); if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4) i = kids.length - 1;
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
  }, { passive: true });
  // filters
  const chips = document.querySelectorAll('#work .chip[data-filter]');
  const cards = document.querySelectorAll('#work .card[data-cats]');
  const status = document.getElementById('filter-status');
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.filter;
    chips.forEach(x => x.setAttribute('aria-pressed', String(x === c)));
    let n = 0;
    cards.forEach(card => { const show = f === 'all' || card.dataset.cats.split(' ').includes(f); card.hidden = !show; if (show) n++; });
    if (status) status.textContent = `Showing ${n} project${n === 1 ? '' : 's'}`;
    if (history.replaceState) history.replaceState(null, '', f === 'all' ? location.pathname : '#work-' + f);
  }));
  const m = location.hash.match(/^#work-(\w+)/);
  if (m) { const c = document.querySelector(`.chip[data-filter="${m[1]}"]`); if (c) { c.click(); document.getElementById('work')?.scrollIntoView(); } }
  // tap-to-load live demo
  document.querySelectorAll('[data-embed]').forEach(btn => btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = btn.dataset.embed; f.title = btn.dataset.title || 'Live demo'; f.loading = 'lazy';
    f.setAttribute('allow', 'autoplay; clipboard-write');
    const img = btn.parentElement.querySelector('img'); if (img) img.replaceWith(f); else btn.parentElement.appendChild(f);
    btn.remove();
  }));
  // voice agent: the ElevenLabs widget (~330 KB) loads only when someone asks for it
  const AGENT = document.body.dataset.agent;
  let agentP = null;
  const loadAgent = () => {
    if (agentP || !AGENT) return agentP;
    agentP = new Promise((res, rej) => {
      const w = document.createElement('elevenlabs-convai');
      w.setAttribute('agent-id', AGENT);
      w.setAttribute('variant', 'compact');
      document.body.appendChild(w);
      const sc = document.createElement('script');
      sc.src = 'https://unpkg.com/@elevenlabs/convai-widget-embed'; sc.async = true;
      sc.onload = () => res(w); sc.onerror = rej;
      document.head.appendChild(sc);
    });
    return agentP;
  };
  const openAgent = async (fab) => {
    fab && fab.classList.add('is-loading');
    try {
      const w = await loadAgent();
      document.documentElement.classList.add('agent-loaded');
      const t0 = Date.now();
      const tryOpen = () => {
        const root = w.shadowRoot;
        const btn = root && (root.querySelector('button[aria-label*="call" i], button[aria-label*="start" i], button[aria-label*="talk" i]') || root.querySelector('button'));
        if (btn) btn.click(); else if (Date.now() - t0 < 8000) setTimeout(tryOpen, 150);
      };
      tryOpen();
    } catch { location.hash = 'contact'; }
    finally { fab && fab.classList.remove('is-loading'); }
  };
  document.querySelectorAll('[data-open-agent]').forEach(b => {
    b.addEventListener('click', (e) => { e.preventDefault(); openAgent(document.querySelector('.agent-fab')); });
    b.addEventListener('pointerenter', () => { /* warm the connection only */ if (!document.getElementById('el-pc')) { const l = document.createElement('link'); l.id = 'el-pc'; l.rel = 'preconnect'; l.href = 'https://unpkg.com'; document.head.appendChild(l); } }, { once: true });
  });
  // offer buttons preselect the brief
  const need = document.querySelector('#brief select[name="need"]');
  const qs = new URLSearchParams(location.search);
  const pre = qs.get('offer');
  if (need && pre) { const opt = need.querySelector(`option[data-offer="${CSS.escape(pre)}"]`); if (opt) need.value = opt.value; }
  if (need && !pre && qs.get('need')) { const opt = [...need.options].find(o => o.value === qs.get('need')); if (opt) need.value = opt.value; }
  const whenSel = document.querySelector('#brief select[name="when"]');
  if (whenSel && qs.get('when')) { const opt = [...whenSel.options].find(o => o.value === qs.get('when')); if (opt) whenSel.value = opt.value; }
  const ideaBox = document.querySelector('#brief textarea[name="idea"]');
  if (ideaBox && qs.get('idea') && !ideaBox.value) ideaBox.value = qs.get('idea').slice(0, 300) + ' ';
  document.querySelectorAll('a[data-offer]').forEach(a => a.addEventListener('click', () => {
    if (!need) return;
    const opt = need.querySelector(`option[data-offer="${a.dataset.offer}"]`); if (opt) need.value = opt.value;
  }));
  // project brief: opens a prefilled X DM (or email) — never a dead end
  const brief = document.getElementById('brief');
  if (brief) brief.addEventListener('submit', (e) => {
    e.preventDefault();
    const via = (e.submitter && e.submitter.dataset.via) || 'x';
    const f = new FormData(brief);
    const v = k => (f.get(k) || '').toString().trim();
    const lines = [`Hi Andrew, I found your portfolio.`];
    if (v('name')) lines.push(`I'm ${v('name')}.`);
    if (v('need')) lines.push(`Looking for: ${v('need')}`);
    if (v('when')) lines.push(`Timeline: ${v('when')}`);
    if (v('budget')) lines.push(`Budget: ${v('budget')}`);
    lines.push(v('idea') ? `The idea: ${v('idea')}` : 'The idea: ');
    const text = lines.join('\n');
    const d = document.documentElement.dataset;
    let url;
    if (via === 'email' && brief.dataset.email) url = `mailto:${brief.dataset.email}?subject=${encodeURIComponent('Project inquiry' + (v('need') ? ': ' + v('need') : ''))}&body=${encodeURIComponent(text)}`;
    else url = brief.dataset.xid ? `https://x.com/messages/compose?recipient_id=${brief.dataset.xid}&text=${encodeURIComponent(text)}` : brief.dataset.xurl;
    if (url.startsWith('mailto:')) location.href = url; else window.open(url, '_blank', 'noopener');
    const note = document.getElementById('brief-note'); if (note) note.textContent = 'Opened with your message filled in. Press send there to reach me.';
  });
  // lazy videos play only in view
  const vids = document.querySelectorAll('video[data-autoplay]');
  if (!reduce) {
    const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: .3 });
    vids.forEach(v => vio.observe(v));
  } else vids.forEach(v => { v.controls = true; if (v.dataset.src) v.src = v.dataset.src; });

  // ship log: filter day list, jump from heatmap / months
  const logRoot = document.querySelector('.daylog');
  if (logRoot) {
    const days = [...logRoot.querySelectorAll('.log-day')];
    const months = [...logRoot.querySelectorAll('.log-month')];
    const status = document.getElementById('log-status');
    const chips = [...document.querySelectorAll('.chip[data-log]')];
    const monthBtns = [...document.querySelectorAll('.month[data-month]')];
    let project = 'all';
    let month = null;
    const countOf = (el) => {
      try { const c = JSON.parse(decodeURIComponent(el.dataset.counts)); return project === 'all' ? (c.t || 0) : (c[project] || 0); }
      catch { return 0; }
    };
    const apply = () => {
      let shown = 0, commits = 0;
      months.forEach(sec => {
        let n = 0, vis = 0;
        sec.querySelectorAll('.log-day').forEach(day => {
          const okP = project === 'all' || (day.dataset.keys || '').split(' ').includes(project);
          const okM = !month || day.dataset.month === month;
          const show = okP && okM;
          day.hidden = !show;
          if (show) { const c = countOf(day); vis++; n += c; commits += c; }
        });
        sec.hidden = vis === 0;
        const tot = sec.querySelector('[data-month-total]');
        if (tot) tot.textContent = n.toLocaleString() + ' commit' + (n === 1 ? '' : 's');
        shown += vis;
      });
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.log === project)));
      monthBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.month === month)));
      if (status) {
        const who = chips.find(c => c.dataset.log === project)?.childNodes[0]?.textContent.trim() || 'All';
        const when = month ? (monthBtnLabel(month) + ' · ') : '';
        status.textContent = `${shown} day${shown === 1 ? '' : 's'} · ${commits.toLocaleString()} commits · ${when}${who} · newest first`;
      }
    };
    const monthBtnLabel = (m) => {
      const [y, mo] = m.split('-');
      return new Date(`${m}-01T12:00:00Z`).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    };
    chips.forEach(c => c.addEventListener('click', () => { project = c.dataset.log; apply(); }));
    const det = document.getElementById('daylog');
    const lh = location.hash.slice(1);
    if (det && (lh === 'daylog' || /^log-/.test(lh))) { det.open = true; const t = document.getElementById(lh); if (t) { t.classList.add('is-on'); setTimeout(() => t.scrollIntoView({ block: 'center' }), 60); } }
    monthBtns.forEach(b => b.addEventListener('click', () => {
      month = month === b.dataset.month ? null : b.dataset.month;
      if (month && det) det.open = true;
      apply();
      if (month) logRoot.querySelector(`.log-month[data-month="${month}"]`)?.scrollIntoView({ block: 'nearest' });
    }));
    document.querySelectorAll('.heat i[data-day]').forEach(cell => cell.addEventListener('click', () => {
      if (det) det.open = true;
      const day = logRoot.querySelector(`#log-${cell.dataset.day}`);
      if (!day || day.hidden) { project = 'all'; month = null; apply(); }
      document.querySelectorAll('.heat i.is-on, .log-day.is-on').forEach(el => el.classList.remove('is-on'));
      cell.classList.add('is-on');
      const target = logRoot.querySelector(`#log-${cell.dataset.day}`);
      if (target && !target.hidden) { target.classList.add('is-on'); target.scrollIntoView({ block: 'center' }); }
    }));
  }


  // ---- live tour (hero phone) ----
  const tourEl = document.querySelector('.tour');
  if (tourEl) {
    const scrs = [...tourEl.querySelectorAll('.scr')], capsE = [...tourEl.querySelectorAll('.tcap')], segs = [...tourEl.querySelectorAll('.seg')];
    const dev = tourEl.querySelector('.dev'), pp = tourEl.querySelector('.tour-pp'), n = scrs.length;
    let i = 0, userPaused = false, hover = false, visible = true, started = false;
    const load = k => { const im = scrs[(k + n) % n]; if (im && !im.getAttribute('src') && im.dataset.src) { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; } };
    const sync = () => tourEl.classList.toggle('paused', userPaused || hover || !visible || document.hidden);
    const show = (k) => {
      k = (k + n) % n; if (k === i) return; const prev = i; i = k; load(i); load(i + 1);
      scrs.forEach((s, j) => { s.classList.toggle('on', j === i); s.classList.toggle('out', j === prev); });
      capsE.forEach((c, j) => { const on = j === i; c.classList.toggle('on', on); c.inert = !on; if (on) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); });
      segs.forEach((s, j) => { s.classList.toggle('on', j === i); s.classList.toggle('done', j < i); s.setAttribute('aria-pressed', String(j === i)); });
      const acc = segs[i].style.getPropertyValue('--acc'); dev.style.setProperty('--acc', acc); tourEl.style.setProperty('--glow', acc);
      if (!reduce) { dev.classList.remove('flip'); void dev.offsetWidth; dev.classList.add('flip'); }
    };
    tourEl.style.setProperty('--glow', segs[0].style.getPropertyValue('--acc'));
    segs.forEach((s, j) => {
      s.addEventListener('click', () => show(j));
      s.addEventListener('animationend', () => { if (s.classList.contains('on') && tourEl.classList.contains('playing')) show(i + 1); });
      s.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(i + (e.key === 'ArrowRight' ? 1 : -1)); segs[i].focus(); } });
    });
    pp.addEventListener('click', () => { userPaused = !userPaused; pp.setAttribute('aria-pressed', String(userPaused)); pp.setAttribute('aria-label', userPaused ? 'Play the tour' : 'Pause the tour'); if (!tourEl.classList.contains('playing')) { tourEl.classList.add('playing'); } sync(); });
    if (reduce) { userPaused = true; pp.setAttribute('aria-pressed', 'true'); pp.setAttribute('aria-label', 'Play the tour'); }
    let x0 = null;
    tourEl.querySelector('.dev-wrap').addEventListener('pointerdown', e => { x0 = e.clientX; });
    tourEl.querySelector('.dev-wrap').addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 36) show(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) { tourEl.addEventListener('pointerenter', () => { hover = true; sync(); }); tourEl.addEventListener('pointerleave', () => { hover = false; sync(); }); }
    tourEl.addEventListener('focusin', () => { hover = true; sync(); }); tourEl.addEventListener('focusout', () => { hover = false; sync(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; sync(); }).observe(tourEl);
    document.addEventListener('visibilitychange', sync);
    const start = () => { if (started) return; started = true; load(1); if (!reduce) tourEl.classList.add('playing'); sync(); };
    if (document.readyState === 'complete') setTimeout(start, 700); else addEventListener('load', () => setTimeout(start, 700), { once: true });
  }

  // ---- sentence builder ----
  const sb = document.querySelector('.sb'), sbData = document.getElementById('sb-data');
  if (sb && sbData) {
    const D = JSON.parse(sbData.textContent);
    const slots = { w: D.what, f: D.for, t: D.when };
    const st = { w: 'app', f: 'biz', t: 'month' };
    const tray = document.getElementById('sb-tray'), live = document.getElementById('sb-live');
    const toks = [...sb.querySelectorAll('.tok')];
    const $ = id => document.getElementById(id);
    let openSlot = null;
    const labelOf = (slot) => slots[slot].find(x => x[0] === st[slot])[1];
    const close = (focusTok) => { if (!openSlot) return; const t = toks.find(x => x.dataset.slot === openSlot); t.setAttribute('aria-expanded', 'false'); tray.hidden = true; tray.innerHTML = ''; openSlot = null; if (focusTok) t.focus(); };
    const open = (slot) => {
      if (openSlot === slot) return close(true);
      close(false); openSlot = slot;
      const t = toks.find(x => x.dataset.slot === slot); t.setAttribute('aria-expanded', 'true');
      tray.setAttribute('aria-label', { w: 'What do you need?', f: 'Who is it for?', t: 'When?' }[slot]);
      tray.innerHTML = slots[slot].map(([id, label]) => `<button type="button" data-v="${id}" aria-pressed="${id === st[slot]}">${label}</button>`).join('');
      tray.hidden = false;
      (tray.querySelector('[aria-pressed="true"]') || tray.firstElementChild).focus();
    };
    const update = () => {
      const slug = D.match[st.w][st.f], p = D.projects[slug];
      const whatRow = D.what.find(x => x[0] === st.w), whenRow = D.when.find(x => x[0] === st.t);
      const offerId = whatRow[2] || 'mvp', o = D.offers[offerId];
      sb.style.setProperty('--acc', p.accent);
      const img = $('sb-img');
      if (!img.src.endsWith(p.img)) { img.classList.add('swap'); setTimeout(() => { img.src = p.img; img.onload = () => img.classList.remove('swap'); setTimeout(() => img.classList.remove('swap'), 400); }, reduce ? 0 : 180); }
      const nm = $('sb-name'); nm.href = 'work/' + slug + '/'; nm.firstChild.textContent = p.name + ' ';
      const pill = $('sb-pill'); pill.className = 'pill ' + p.tone; pill.textContent = p.status;
      $('sb-why').textContent = D.why[slug];
      $('sb-out').innerHTML = o.outcomes.map(x => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg><span>${x.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></li>`).join('');
      $('sb-pace').textContent = D.pace[st.t] + ' The exact timeline comes in writing before we start.';
      const pkg = $('sb-pkg'); pkg.href = 'services/#offer-' + offerId; pkg.textContent = o.name;
      const sentence = `I need ${whatRow[1]} for ${labelOf('f')}, ${whenRow[1]}.`;
      const q = new URLSearchParams(Object.assign(whatRow[2] ? { offer: whatRow[2] } : { need: 'Something else' }, { when: whenRow[2], idea: sentence }));
      $('sb-cta').href = 'contact/?' + q.toString();
      live.textContent = `${sentence} Closest build: ${p.name}.`;
      const out = sb.querySelector('.sb-out'); if (!reduce) { out.classList.remove('pulse'); void out.offsetWidth; out.classList.add('pulse'); }
    };
    toks.forEach(t => t.addEventListener('click', e => { e.stopPropagation(); open(t.dataset.slot); }));
    tray.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('button[data-v]'); if (!b || !openSlot) return;
      const slot = openSlot; st[slot] = b.dataset.v;
      const t = toks.find(x => x.dataset.slot === slot), tt = t.querySelector('.tok-t');
      tt.textContent = labelOf(slot); tt.classList.remove('roll'); void tt.offsetWidth; if (!reduce) tt.classList.add('roll');
      t.setAttribute('aria-label', `${{ w: 'What', f: 'For', t: 'When' }[slot]}: ${labelOf(slot)}. Change`);
      close(true); update();
    });
    tray.addEventListener('keydown', e => {
      const bs = [...tray.querySelectorAll('button')], k = bs.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if ((e.key === 'ArrowRight' || e.key === 'ArrowDown') && k > -1) { e.preventDefault(); bs[(k + 1) % bs.length].focus(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && k > -1) { e.preventDefault(); bs[(k - 1 + bs.length) % bs.length].focus(); }
    });
    document.addEventListener('click', () => close(false));
  }
})();
