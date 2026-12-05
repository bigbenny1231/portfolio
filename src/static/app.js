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
    el.textContent = Math.abs(days) < 1 ? 'shipped today' : 'last commit ' + rtf.format(days, 'day');
  });
  // filters
  const chips = document.querySelectorAll('.chip[data-filter]');
  const cards = document.querySelectorAll('.card[data-cats]');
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
})();
