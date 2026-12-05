(() => {
  document.documentElement.classList.remove('no-js');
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
  // relative "last shipped" times computed live
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  document.querySelectorAll('[data-ago]').forEach(el => {
    const d = (Date.parse(el.dataset.ago) - Date.now()) / 864e5;
    const days = Math.round(d);
    el.textContent = Math.abs(days) < 1 ? 'last commit today' : 'last commit ' + rtf.format(days, 'day');
  });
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
  // open voice agent
  document.querySelectorAll('[data-open-agent]').forEach(b => b.addEventListener('click', (e) => {
    const w = document.querySelector('elevenlabs-convai');
    if (!w) return;
    e.preventDefault();
    const root = w.shadowRoot; const btn = root && (root.querySelector('button[aria-label*="call" i], button[aria-label*="start" i]') || root.querySelector('button'));
    if (btn) btn.click(); else w.scrollIntoView({ behavior: 'smooth' });
  }));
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
    monthBtns.forEach(b => b.addEventListener('click', () => {
      month = month === b.dataset.month ? null : b.dataset.month;
      apply();
      if (month) logRoot.querySelector(`.log-month[data-month="${month}"]`)?.scrollIntoView({ block: 'nearest' });
    }));
    document.querySelectorAll('.heat i[data-day]').forEach(cell => cell.addEventListener('click', () => {
      const day = logRoot.querySelector(`#log-${cell.dataset.day}`);
      if (!day || day.hidden) { project = 'all'; month = null; apply(); }
      document.querySelectorAll('.heat i.is-on, .log-day.is-on').forEach(el => el.classList.remove('is-on'));
      cell.classList.add('is-on');
      const target = logRoot.querySelector(`#log-${cell.dataset.day}`);
      if (target && !target.hidden) { target.classList.add('is-on'); target.scrollIntoView({ block: 'center' }); }
    }));
  }

})();
