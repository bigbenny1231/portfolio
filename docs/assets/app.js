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
  const pre = new URLSearchParams(location.search).get('offer');
  if (need && pre) { const opt = need.querySelector(`option[data-offer="${CSS.escape(pre)}"]`); if (opt) need.value = opt.value; }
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

})();
