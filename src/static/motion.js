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
