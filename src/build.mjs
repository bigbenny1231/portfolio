import fs from 'fs'; import path from 'path';
import { site, categories, projects, milestones, offers, sntryEngine, process as steps, faq, about, capabilities } from './data.mjs';
const mixWhite = (hex, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');
const ROOT = path.resolve('site');
const man = JSON.parse(fs.readFileSync('src/manifest.json', 'utf8'));
const year = JSON.parse(fs.readFileSync('research/commits-2026.json', 'utf8'));
try { site.elevenAgentId = JSON.parse(fs.readFileSync('research/agent.json', 'utf8')).agentId; } catch {}
const BUILD = new Date();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nyDate = iso => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso));
const fmt = (d, o = { month: 'short', day: 'numeric', year: 'numeric' }) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));

// ---- ship log data (all of 2026, America/New_York) ----
const byDay = Object.fromEntries(year.days.map(d => [d.d, d]));
// Sntry.Fun absorbs the apex.fun engine repo (same product), so merge their counts.
const groups = Object.fromEntries(projects.map(p => [p.slug, p.commitSlugs || [p.slug]]));
const perSlug = { other: year.perSlug.other || 0 };
const lastIso = { other: year.lastIso.other };
for (const [slug, src] of Object.entries(groups)) {
  perSlug[slug] = src.reduce((a, s) => a + (year.perSlug[s] || 0), 0);
  lastIso[slug] = src.map(s => year.lastIso[s]).filter(Boolean).sort().pop();
}
const dayCount = (d, slug) => (groups[slug] || [slug]).reduce((a, s) => a + (d[s] || 0), 0);
const perRepo = {};
for (const p of projects) perRepo[p.slug] = { n: perSlug[p.slug], last: lastIso[p.slug] };
const otherN = perSlug.other;
const total = year.total;           // all GitHub commits in 2026
const portfolioTotal = year.portfolio;
const activeDays = year.activeDays;
const last30 = year.last30;
const maxN = Math.max(...Object.values(perSlug));
const lvl = n => n === 0 ? 0 : n < 4 ? 1 : n < 12 ? 2 : n < 30 ? 3 : 4;
// Heatmap: pad from Sunday so Jan 1 (Thursday) lines up; pad the last week to Saturday.
const ymd = (dt) => dt.toISOString().slice(0, 10);
const utcNoon = (iso) => new Date(iso + 'T12:00:00Z');
const addDays = (iso, n) => { const d = utcNoon(iso); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const startPad = (utcNoon(year.from).getUTCDay() + 7) % 7; // Sunday = 0
const heatStart = addDays(year.from, -startPad);
const endDow = utcNoon(year.to).getUTCDay();
const endPad = (6 - endDow + 7) % 7;
const heatDays = [];
for (let d = heatStart, i = 0; ; d = addDays(d, 1), i++) {
  heatDays.push(d);
  if (d === year.to && endPad === 0) break;
  if (d > year.to) { if (heatDays.length % 7 === 0) break; }
}
const weeks = heatDays.length / 7;
const heatCells = heatDays.map(d => {
  const inYear = d >= year.from && d <= year.to;
  const n = inYear ? (byDay[d]?.t || 0) : 0;
  if (!inYear) return `<i class="pad" title=""></i>`;
  const label = `${fmt(d, { month: 'short', day: 'numeric' })}: ${n} commit${n === 1 ? '' : 's'}`;
  return `<i data-l="${lvl(n)}" data-day="${d}" title="${esc(label)}"></i>`;
}).join('');
let monthRow = '';
for (let w = 0; w < weeks; w++) {
  const d = heatDays[w * 7];
  const mid = heatDays[w * 7 + 3] || d; // mid-week is more likely inside the month
  const prev = heatDays[(w - 1) * 7 + 3] || heatDays[(w - 1) * 7];
  const show = w === 0 || (mid >= year.from && mid.slice(5, 7) !== (prev || '').slice(5, 7));
  const label = mid < year.from ? '' : fmt(mid, { month: 'short' });
  monthRow += `<span>${show ? label : ''}</span>`;
}
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monthMax = Math.max(...Object.values(year.monthly));
const monthBars = monthNames.map((name, i) => {
  const key = `2026-${String(i + 1).padStart(2, '0')}`;
  const n = year.monthly[key] || 0;
  const h = monthMax ? (n / monthMax) : 0;
  return `<button type="button" class="month" data-month="${key}" aria-pressed="false" title="${name} 2026: ${n.toLocaleString()} commits">
    <span class="mh">${n.toLocaleString()}</span>
    <span class="col" aria-hidden="true"><span class="fill" style="--w:${h.toFixed(3)}"></span></span>
    <span class="ml">${name}<span class="sr"> 2026, ${n.toLocaleString()} commits</span></span>
  </button>`;
}).join('');
const slugMeta = Object.fromEntries(projects.map(p => [p.slug, { name: p.name, accent: p.accent, href: `work/${p.slug}/` }]));
slugMeta.other = { name: 'Other work', accent: '#6b7280', href: null };
const barItems = [...projects.map(p => p.slug), 'other']
  .map(slug => ({ slug, n: perSlug[slug] || 0, last: lastIso[slug], ...slugMeta[slug] }))
  .sort((a, b) => b.n - a.n);
const bars = (rel = '') => barItems.map(({ slug, n, last, name, accent, href }) => {
  const tag = href ? 'a' : 'div';
  const extra = href ? `href="${rel}${href}"` : '';
  return `<${tag} class="bar" ${extra}><span>${esc(name)}</span><span class="track"><span class="fill" style="--w:${(n / maxN).toFixed(3)};background:${accent}"></span></span><span class="n">${n.toLocaleString()}</span>${last ? `<span class="last" data-ago="${last}">latest commit ${fmt(nyDate(last))}</span>` : ''}</${tag}>`;
}).join('');
const logFilters = [
  ['all', 'All', total],
  ...projects.map(p => [p.slug, p.name, perSlug[p.slug] || 0]),
  ['other', 'Other work', otherN],
].map(([id, name, n]) => `<button type="button" class="chip" data-log="${id}" aria-pressed="${id === 'all'}">${esc(name)} <span class="c">${n.toLocaleString()}</span></button>`).join('');
const dayPills = (d) => projects.map(p => p.slug).concat('other').filter(s => dayCount(d, s)).map(s => `<span class="lp" style="--c:${slugMeta[s].accent}">${esc(slugMeta[s].name)} ${dayCount(d, s).toLocaleString()}</span>`).join('');
const daysByMonth = {};
for (const d of [...year.days].reverse()) {
  const m = d.d.slice(0, 7);
  (daysByMonth[m] ||= []).push(d);
}
const dayLog = Object.keys(daysByMonth).sort().reverse().map(m => {
  const [yy, mm] = m.split('-');
  const label = fmt(m + '-01', { month: 'long', year: 'numeric' });
  const n = year.monthly[m] || 0;
  const rows = daysByMonth[m].map(d => {
    const keys = ['all', ...projects.map(p => p.slug), 'other'].filter(s => s === 'all' || dayCount(d, s)).join(' ');
    const data = encodeURIComponent(JSON.stringify(Object.fromEntries(['t', ...projects.map(p => p.slug), 'other'].map(k => [k, k === 't' ? d.t : dayCount(d, k)]).filter(([, v]) => v))));
    return `<div class="log-day" id="log-${d.d}" data-day="${d.d}" data-month="${m}" data-keys="${keys}" data-counts="${data}">
      <time datetime="${d.d}">${fmt(d.d, { weekday: 'short', month: 'short', day: 'numeric' })}</time>
      <span class="n" data-count>${d.t.toLocaleString()}</span>
      <span class="pills">${dayPills(d)}</span>
    </div>`;
  }).join('');
  return `<section class="log-month" data-month="${m}"><header class="log-mh"><span>${label}</span><span class="mn" data-month-total="${n}">${n.toLocaleString()} commits</span></header>${rows}</section>`;
}).join('');


// ---- consistency facts (derived from the same daily data) ----
const dayIdx = new Set(year.days.filter(d => d.t > 0).map(d => d.d));
const weekKeys = new Set(); let totalWeeks = 0;
for (let d = year.from, i = 0; d <= year.to; d = addDays(d, 1), i++) { if (dayIdx.has(d)) weekKeys.add(Math.floor(i / 7)); totalWeeks = Math.floor(i / 7) + 1; }
const weeksActive = weekKeys.size;
let last30Days = 0; for (let i = 0; i < 30; i++) if (dayIdx.has(addDays(year.to, -i))) last30Days++;
const streakStart = addDays(year.longestStreakEnded, 1 - year.longestStreak);
const streakIsCurrent = year.longestStreakEnded === year.to;

// ---- shared bits ----
const icon = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L1.6 2h6.8l4.7 6.2L18.9 2Zm-1.2 18h1.7L7.4 3.9H5.6L17.7 20Z"/></svg>',
  gh: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>',
};
const xHandle = site.personalX ? site.personalX.replace(/\/+$/, '').split('/').pop() : site.fallbackXHandle;
const xUrl = site.personalX || site.fallbackX;
const xUserId = site.personalX ? site.personalXUserId : site.fallbackXUserId;
const xLabel = `DM on X (@${xHandle})`;
const dmHref = (text = 'Hi Andrew, I saw your portfolio and have a project in mind.') => xUserId ? `https://x.com/messages/compose?recipient_id=${xUserId}&text=${encodeURIComponent(text)}` : xUrl;
const priceFor = id => (site.prices && site.prices[id]) || (site.prices && site.prices.default) || 'Fixed quote after a scoping call';
function contactButtons(rel, { big = false, primaryToForm = false, label = 'Start a project', ghost = false } = {}) {
  const cls = big ? 'btn' : 'btn btn-sm';
  const out = [];
  if (ghost) out.push(null);
  if (primaryToForm) out.push(`<a class="${cls} btn-primary" href="${rel}contact/">${label} ${icon.right}</a>`);
  if (site.bookingUrl) out.push(`<a class="${cls} ${out.length ? 'btn-ghost' : 'btn-primary'}" href="${esc(site.bookingUrl)}" target="_blank" rel="noopener">${icon.cal} Book a scoping call</a>`);
  if (site.email) out.push(`<a class="${cls} ${out.length ? 'btn-ghost' : 'btn-primary'}" href="mailto:${esc(site.email)}?subject=Project%20inquiry">${icon.mail} Email me</a>`);
  out.push(`<a class="${cls} ${out.length ? 'btn-ghost' : 'btn-primary'}" href="${esc(dmHref())}" target="_blank" rel="noopener">${icon.x} ${esc(xLabel)}</a>`);
  return out.filter(Boolean).join('');
}
const pic = (e, sizes, alt, cls = '', eager = false) => {
  const ws = Object.keys(e).map(Number).sort((a, b) => b - a); const big = e[ws[0]];
  return { html: (rel) => `<img ${cls ? `class="${cls}"` : ''} src="${rel}assets/img/${big[0]}" srcset="${ws.map(w => `${rel}assets/img/${e[w][0]} ${e[w][1]}w`).join(', ')}" sizes="${sizes}" width="${big[1]}" height="${big[2]}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` };
};
const V = BUILD.getTime();
const NAV = [['work', 'Work'], ['services', 'Services'], ['ship-log', 'Ship log'], ['about', 'About']];
const navHtml = (rel, active) => {
  const links = NAV.map(([s, l]) => `<a href="${rel}${s}/"${active === s ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  return `<nav class="nav-links" aria-label="Primary">${links}</nav>
<a class="btn btn-sm btn-primary nav-cta" href="${rel}contact/"${active === 'contact' ? ' aria-current="page"' : ''}>Start a project</a>
<details class="menu"><summary aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i></span></summary><nav class="menu-sheet" aria-label="Menu"><a href="${rel || './'}"${active === 'home' ? ' aria-current="page"' : ''}>Home</a>${links}<a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a></nav></details>`;
};
function head({ title, desc, rel, url, og, accent = '#ff6a3d', extraHead = '', active = '', italic = false }) {
  return `<!doctype html><html lang="en" class="no-js"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#0b0b10">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site.baseUrl}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${site.baseUrl}/og/${og}.png">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${rel}assets/apple-touch-icon.png">
<link rel="preload" href="${rel}assets/fonts/instrumentserif-normal-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${rel}assets/fonts/inter-normal-400.woff2" as="font" type="font/woff2" crossorigin>${italic ? `<link rel="preload" href="${rel}assets/fonts/instrumentserif-italic-400.woff2" as="font" type="font/woff2" crossorigin>` : ''}
<link rel="stylesheet" href="${rel}assets/style.css?v=${V}">
<style>:root{--accent:${accent}}</style>${extraHead}
</head><body${site.elevenAgentId ? ` data-agent="${site.elevenAgentId}"` : ''}><a class="skip" href="#main">Skip to content</a><div class="grain" aria-hidden="true"></div>
<header class="nav"><div class="wrap"><a class="brand" href="${rel || './'}"><span class="mono-mark" aria-hidden="true">AG</span><span>Andrew Garretson</span></a>
${navHtml(rel, active)}</div></header>`;
}
const foot = (rel) => `<footer><div class="wrap"><div><span class="mono-mark sm" aria-hidden="true">AG</span> © 2026 Andrew Garretson · Michigan, USA</div>
<nav class="foot-links" aria-label="Footer"><a href="${rel}work/">Work</a><a href="${rel}services/">Services</a><a href="${rel}services/#faq">FAQ</a><a href="${rel}ship-log/">Ship log</a><a href="${rel}about/">About</a><a href="${rel}contact/">Contact</a><a href="${site.github}" target="_blank" rel="noopener">GitHub</a></nav>
<p class="foot-note">GitHub activity snapshot taken ${fmt(nyDate(BUILD.toISOString()))}. Every number on this site comes from a repo, a README or a live page.</p></div></footer>
${site.elevenAgentId ? `<button type="button" class="agent-fab" data-open-agent aria-label="Ask my portfolio, a voice AI">${icon.mic}</button>` : ''}
<script src="${rel}assets/app.js?v=${V}" defer></script></body></html>`;

// ---- architecture diagram ----
function archDiagram(p) {
  const n = p.arch.length;
  return `<div class="arch" style="--n:${n}" role="img" aria-label="${esc(p.name)} architecture: ${esc(p.arch.map(([t, items]) => `${t} (${items.join(', ')})`).join(', then '))}">${p.arch.map(([t, items], i) => `<div class="arch-node" style="--i:${i}"><span class="arch-i">${String(i + 1).padStart(2, '0')}</span><b>${esc(t)}</b>${items.map(x => `<span>${esc(x)}</span>`).join('')}</div>${i < n - 1 ? '<div class="arch-link" aria-hidden="true"><i></i></div>' : ''}`).join('')}</div>`;
}


function recogPills(p, linked = false) {
  const rec = p.recognition;
  const status = `<span class="pill ${p.status.tone}">${esc(p.status.label)}</span>`;
  let pick = '';
  if (rec) {
    const badge = esc(rec.badge);
    pick = linked
      ? `<a class="pill rec" href="${esc(rec.href)}" target="_blank" rel="noopener">${badge}</a>`
      : `<span class="pill rec">${badge}</span>`;
  }
  return `<div class="pills">${status}${pick}</div>`;
}
function recogBlock(p) {
  const r = p.recognition;
  if (!r) return '';
  return `<aside class="recog" cite="${esc(r.href)}">
<p class="recog-lead">${esc(r.lead).replace(esc('NEAR Hunt'), `<a href="${esc(r.href)}" target="_blank" rel="noopener">NEAR Hunt</a>`)}</p>
<blockquote><p>${esc(r.quote)}</p><footer>— <cite>${esc(r.attr)}</cite>, shared by <a href="${esc(r.sharedHref)}" target="_blank" rel="noopener">${esc(r.shared)}</a></footer></blockquote>
<p class="fine">${esc(r.note)}</p>
</aside>`;
}

// ---- card ----
function card(p, rel, feature = false) {
  const m = man[p.slug];
  const d = pic(m.card, feature ? '(min-width:820px) 720px, 80vw' : '(min-width:820px) 480px, 80vw', p.cardAlt || `${p.name} on desktop`, '', feature).html(rel);
  const ph = pic(m.phone, '140px', `${p.name} on a phone`).html(rel);
  return `<a class="card${feature ? ' card-feature' : ' rv'}" href="${rel}work/${p.slug}/" data-cats="${p.cats.join(' ')}" style="--accent:${p.accent}">
<div class="card-media"><div class="browser"><div class="bar3"><i></i><i></i><i></i></div>${d}</div><div class="phone">${ph}</div>${recogPills(p)}</div>
<div class="card-body"><h3>${esc(p.name)}</h3><p class="plain">${esc(p.card)}</p>
${feature ? `<p class="card-extra">Powered by its own engine: 55 contracts on Monad mainnet, 92 test files and a team of 9 AI security agents.</p>` : ''}
<div class="tags">${p.stack.slice(0, feature ? 6 : 4).map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="card-foot"><span>Case study ${icon.right}</span><span>${esc(p.cardCta || 'Explore')} ↗</span></div></div></a>`;
}

// ---- shared section builders (home tiles + full pages) ----
const legend = [['live', 'Live', 'Running on mainnet or in production'], ['test', 'Live on testnet', 'Real contracts on a public test network'], ['soon', 'Launching soon', 'Doors open Dec 11'], ['beta', 'Beta or pilot', 'In testing or being refined with staff and early users']];
const H = (h, id, cls, inner) => `<${h} id="${id}" class="${cls}">${inner}</${h}>`;
function briefForm() {
  return `<form class="brief" id="brief" novalidate data-xid="${esc(xUserId || '')}" data-xurl="${esc(xUrl)}" data-email="${esc(site.email || '')}">
<div class="f2"><label>Your name<input name="name" autocomplete="name" placeholder="Jane from Acme"></label>
<label>What do you need?<select name="need"><option value="">Pick one</option>${offers.map(o => `<option value="${esc(o.name)}" data-offer="${o.id}">${esc(o.name)}</option>`).join('')}<option>Something else</option></select></label></div>
<div class="f2"><label>Timeline<select name="when"><option value="">Pick one</option><option>As soon as possible</option><option>In the next month</option><option>In 1–3 months</option><option>Just exploring</option></select></label>
<label><span>Budget <span class="opt">(optional)</span></span><input name="budget" placeholder="e.g. a rough range"></label></div>
<label>The idea, in a few lines<textarea name="idea" rows="4" placeholder="What it should do, who it’s for, and any links."></textarea></label>
<div class="brief-actions">${site.email ? `<button type="submit" class="btn btn-primary" data-via="email">${icon.mail} Send by email</button>` : ''}<button type="submit" class="btn ${site.email ? 'btn-ghost' : 'btn-primary'}" data-via="x">${icon.x} Send as a DM on X</button></div>
<p class="fine" id="brief-note">Opens ${site.email ? 'your email app or ' : ''}X with your message ready to go. You stay in control: press send when it looks right.</p>
</form>`;
}
function secWork(rel, h = 'h2') {
  const counts = Object.fromEntries(categories.map(c => [c.id, projects.filter(p => p.cats.includes(c.id)).length]));
  return `<section id="work" aria-labelledby="wk"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Selected work</p>${H(h, 'wk', 'h2', 'Seven products. <em>Ready to explore.</em>')}</div>
<p class="sec-sub">Filter by what you need built. Each case study walks through the challenge, the architecture, the key decisions and the results.</p></div>
<div class="work-bar"><div class="filters" role="group" aria-label="Filter projects"><button class="chip" data-filter="all" aria-pressed="true">All <span class="c">${projects.length}</span></button>${categories.map(c => `<button class="chip" data-filter="${c.id}" aria-pressed="false">${esc(c.short)} <span class="c">${counts[c.id]}</span></button>`).join('')}</div>
<ul class="legend-row" aria-label="What the status labels mean">${legend.map(([t, l, d]) => `<li><span class="pill ${t}">${l}</span><span>${d}</span></li>`).join('')}</ul></div>
<p id="filter-status" class="sr" aria-live="polite"></p>${h === 'h1' ? '<h2 class="sr">All projects</h2>' : ''}
<div class="cards">${projects.map((p, i) => card(p, rel, i === 0)).join('')}</div>
</div></section>`;
}
function secCaps(rel, h = 'h2') {
  return `<section id="capabilities" aria-labelledby="cp"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Capabilities</p>${H(h, 'cp', 'h2', 'What I can <em>build for you.</em>')}</div>
<p class="sec-sub">Real outcomes, each one backed by a project you can open today.</p></div>
${h === 'h1' ? '<h2 class="sr">Outcomes I build</h2>' : ''}<div class="caps2">${capabilities.map((c, i) => `<article class="cap2 rv" style="--d:${i}"><span class="cap-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p><div class="cap-proof">${c.proof.map(sl => { const pp = projects.find(p => p.slug === sl); return `<a href="${rel}work/${sl}/" style="--accent:${pp.accent}"><i aria-hidden="true"></i>${esc(pp.name)}</a>`; }).join('')}</div></article>`).join('')}</div>
</div></section>`;
}
function secProcess() {
  return `<section id="process" class="process-sec" aria-labelledby="pr"><div class="wrap">
<div class="sec-head"><div><p class="kicker">How working with me works</p><h2 id="pr" class="h2">Four steps. <em>No surprises.</em></h2></div>
<p class="sec-sub">You always know what’s being built, what it costs and when you’ll see it next.</p></div>
<ol class="steps">${steps.map(([t, d], i) => `<li class="step rv"><span class="step-n">0${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
</div></section>`;
}
function secOffers(rel) {
  return `<section id="offers" aria-labelledby="of"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Work with me</p><h2 id="of" class="h2">Pick a starting point. <em>Or bring your own.</em></h2></div>
<p class="sec-sub">Every package ends with a live link and code you own. Have something different in mind? Tell me the idea and the deadline.</p></div>
<div class="offers">${offers.map((o, i) => `<article class="offer rv${i < 2 ? ' offer-lead' : ''}" id="offer-${o.id}"><h3>${esc(o.name)}</h3><p class="pitch">${esc(o.pitch)}</p><ul>${o.outcomes.map(x => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul><p class="proof">${o.proofLinks.reduce((h, sl) => { const n = projects.find(p => p.slug === sl).name; return h.replace(esc(n), `<a href="${rel}work/${sl}/">${esc(n)}</a>`); }, esc(o.proof))}</p><div class="offer-foot"><span class="price">${esc(priceFor(o.id))}</span><a class="btn btn-sm btn-ghost" href="${rel}contact/?offer=${o.id}" data-offer="${o.id}">Start this ${icon.right}</a></div></article>`).join('')}</div>
</div></section>`;
}
function secFaq() {
  return `<section id="faq" aria-labelledby="fq"><div class="wrap faq-wrap">
<div><p class="kicker">FAQ</p><h2 id="fq" class="h2" style="margin-top:12px">Straight <em>answers.</em></h2><p class="sec-sub" style="margin-top:16px">Anything else? Ask in your message and I’ll answer it.</p></div>
<div class="faq">${faq.map(([q, a]) => `<details class="qa"><summary>${esc(q)}<span class="plus" aria-hidden="true"></span></summary><p>${esc(a)}</p></details>`).join('')}</div>
</div></section>`;
}
function secAbout(rel, h = 'h2') {
  return `<section id="about" class="about-sec" aria-labelledby="ab"><div class="wrap"><div class="about rv">
<div class="about-photo">${site.photo ? `<img src="${esc(site.photo)}" alt="Andrew Garretson" width="560" height="560" loading="lazy" decoding="async">` : `<div class="monogram" role="img" aria-label="Andrew Garretson monogram"><span>AG</span></div>`}</div>
<div><p class="kicker">About</p>${H(h, 'ab', 'h2 about-h', esc(about.heading).replace('start to finish.', '<em>start to finish.</em>'))}
${about.body.map(b => `<p class="about-p">${esc(b)}</p>`).join('')}
<dl class="about-facts"><div><dt>Based</dt><dd>Michigan, USA · Eastern Time</dd></div><div><dt>Works</dt><dd>Remotely, hands-on, with weekly demos (live or recorded)</dd></div><div><dt>Builds</dt><dd>Apps · AI &amp; voice · Games · Web3</dd></div></dl>
<div class="socials">${projects.filter(p => p.x).map(p => `<a class="btn btn-sm btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>`).join('')}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a></div>
</div></div>
<div class="stack-strip"><p class="kicker">Built with</p><ul class="stack-list">${TECH.map(t => `<li>${t}</li>`).join('')}</ul></div>
</div></section>`;
}
const TECH = ['TypeScript', 'React', 'Next.js', 'Supabase', 'Python', 'LiveKit', 'ElevenLabs', 'Claude', 'Solidity', 'Rust', 'Anchor', 'NEAR', 'three.js', 'Playwright'];
function secShiplog(rel, h = 'h2') {
  const tl = milestones.map(([d, n, t]) => `<li class="${d > nyDate(BUILD.toISOString()) ? 'future' : ''}"><time datetime="${d}">${fmt(d)}</time><strong>${esc(n)}</strong> <span>${esc(t)}</span></li>`).join('');
  return `<section id="shiplog" aria-labelledby="sl"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Ship log · 2026</p>${H(h, 'sl', 'h2', 'Consistency <em>you can check.</em>')}</div>
<p class="sec-sub">Every square is a day with commits in 2026, straight from my GitHub, in Eastern Time (Jan 1 to ${fmt(year.to, { month: 'short', day: 'numeric' })}). Automated bot commits are left out, and private repos show as counts and dates only.</p></div>
<div class="log rv">
<div class="log-facts" role="list">
  <div role="listitem"><b>${activeDays}</b><span>active days in 2026</span></div>
  <div role="listitem"><b>${year.longestStreak}</b><span>day streak · ${fmt(streakStart, { month: 'short', day: 'numeric' })}–${fmt(year.longestStreakEnded, { month: 'short', day: 'numeric' })}</span></div>
  <div role="listitem"><b>${last30Days}<small>/30</small></b><span>of the last 30 days active</span></div>
  <div role="listitem"><b>${weeksActive}<small>/${totalWeeks}</small></b><span>weeks with commits</span></div>
</div>
<div class="heat-board">
  <div class="heat-dows" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
  <div class="heat-scroll" tabindex="0" role="region" aria-label="Commit heatmap for 2026, scrollable">
    <div class="heat-months" aria-hidden="true" style="grid-template-columns:repeat(${weeks}, var(--heat))">${monthRow}</div>
    <div class="heat" role="img" aria-label="Commits on ${activeDays} days from January 1 to ${fmt(year.to, { month: 'long', day: 'numeric', year: 'numeric' })}">${heatCells}</div>
  </div>
</div>
<div class="heat-foot"><div class="legend" aria-hidden="true">Less <i style="background:#1d1d28"></i><i style="background:#5a2a1c"></i><i style="background:#9a3f22"></i><i style="background:#e1582f"></i><i style="background:#ffb08f"></i> More</div>
<p class="heat-note">${total.toLocaleString()} commits in total · ${portfolioTotal.toLocaleString()} in these projects · ${otherN.toLocaleString()} other work</p></div>
<div class="log-grid"><div><p class="kicker" style="margin-bottom:14px">By month</p><div class="months" role="group" aria-label="Commits by month, 2026">${monthBars}</div>
<p class="kicker" style="margin:28px 0 14px">By project</p><div class="bars">${bars(rel)}</div></div>
<div><p class="kicker" style="margin-bottom:14px">Milestones</p><ol class="timeline">${tl}</ol></div></div>
<details class="daylog-wrap" id="daylog"><summary><span>Show the day-by-day log</span><span class="m">${year.days.length} days · newest first</span></summary>
<p class="m" id="log-status" aria-live="polite">${year.days.length} days with commits · newest first</p>
<div class="filters log-filters" role="group" aria-label="Filter the day log by project">${logFilters}</div>
<div class="daylog" tabindex="0" role="region" aria-label="Day-by-day commit log">${dayLog}</div>
</details>
</div></div></section>`;
}
const askPrompts = ['“Have you built a staff app?”', '“Have you built voice AI?”', '“What does testnet mean?”', '“I need an MVP in two weeks.”'];
const askFine = 'Loads on tap to keep this page fast. Voice or text, powered by ElevenLabs Agents; conversations may be recorded by ElevenLabs.';
function secAsk() {
  if (!site.elevenAgentId) return '';
  return `<section id="ask" aria-labelledby="ak" class="ask-sec"><div class="wrap"><div class="ask rv">
<div><p class="kicker">Ask my portfolio</p><h2 id="ak" class="h2" style="margin:12px 0 16px">Talk to my work.</h2>
<p class="lede" style="margin-bottom:8px">A voice guide that knows every project here. Describe what you want built and it points you to the closest thing I’ve built.</p>
<ul class="prompts" aria-label="Things to ask">${askPrompts.map(x => `<li>${x}</li>`).join('')}</ul>
<button type="button" class="btn btn-primary" data-open-agent>${icon.mic} Start a voice chat</button><p class="fine">${askFine}</p>
</div><div class="orb" aria-hidden="true"></div></div></div></section>`;
}
function secContact(rel, h = 'h2') {
  return `<section id="contact" class="contact" aria-labelledby="ct"><div class="wrap"><div class="contact-card rv">
<div class="contact-copy"><p class="kicker">Start a project</p>${H(h, 'ct', 'display contact-title', 'Let’s build <em>it.</em>')}
<p class="lede">Tell me what you want to build, when you need it and a rough budget. I’ll come back with a plan and the closest thing I’ve already built.</p>
<p class="avail"><span class="dot" aria-hidden="true"></span>${esc(site.availability)}</p>
<div class="direct"><p class="kicker" style="margin-bottom:12px">Or reach me directly</p><div class="cta-row">${contactButtons(rel, { ghost: true })}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a></div></div></div>
${briefForm()}
</div></div></section>`;
}

// ---- home: live tour hero + sentence builder ----
const phoneSrc = (slug, rel = '') => `${rel}assets/img/${man[slug].phone['560'][0]}`;
const small320 = JSON.parse(fs.readFileSync('src/static/img320/map.json', 'utf8'));
const phoneSet = (slug, rel = '') => `${rel}assets/img/${small320[slug]} 320w, ${phoneSrc(slug, rel)} 560w`;
const SB = {
  what: [
    ['app', 'a business app or website', 'business-app'],
    ['ai', 'an AI agent or voice assistant', 'ai-agent'],
    ['game', 'a game', null],
    ['token', 'a token or dapp', 'web3-launch'],
    ['pwa', 'an installable web app', 'mvp'],
    ['hack', 'a hackathon build', 'hackathon'],
  ],
  for: [['biz', 'my shop or business'], ['startup', 'my startup'], ['community', 'my community'], ['idea', 'my idea']],
  when: [['asap', 'as soon as possible', 'As soon as possible'], ['month', 'within the next month', 'In the next month'], ['quarter', 'in 1–3 months', 'In 1–3 months'], ['explore', 'no rush, just exploring', 'Just exploring']],
  // closest real build for each pick (what → for)
  match: {
    app: { biz: 'driven-grow', startup: 'civicard', community: 'civicard', idea: 'driven-grow' },
    ai: { biz: 'civicard', startup: 'lastword', community: 'oath-table', idea: 'oath-table' },
    game: { biz: 'oath-table', startup: 'onair', community: 'onair', idea: 'oath-table' },
    token: { biz: 'sntry', startup: 'sntry', community: 'sntry', idea: 'heirloom' },
    pwa: { biz: 'driven-grow', startup: 'onair', community: 'onair', idea: 'lastword' },
    hack: { biz: 'heirloom', startup: 'lastword', community: 'lastword', idea: 'heirloom' },
  },
  why: {
    'driven-grow': 'Staff and inventory apps for a working lab, on the phones the team already carries, with security in the database.',
    'civicard': 'A public-records site with a source behind every fact; AI drafts, and a human editor approves every published explanation.',
    'oath-table': 'A talk-to-play fantasy game with an AI game master and provably fair dice, in the browser.',
    'onair': 'A phone-first app on a static link: tap it and you are watching a live room in seconds, with on-chain proof.',
    'sntry': 'A meme token platform live on Monad mainnet, with its protections written into the contracts.',
    'heirloom': 'A hackathon dapp judges can try on a phone, wallet-free, running the real contract bytecode.',
    'lastword': 'A guardrailed AI agent wallet and an installable web app, built during the two-week NEAR Hackathon.',
  },
  pace: {
    asap: 'Typical pace: a live preview link from week one. The fastest starting point is the Two-week MVP package.',
    month: 'Typical pace: a live preview link from week one, then a demo every week.',
    quarter: 'Typical pace: a live preview link from week one, then a demo every week until launch.',
    explore: 'No rush: start with a scoping call and leave with a clear next step.',
  },
};
const sbOffer = (w) => offers.find(o => o.id === (SB.what.find(x => x[0] === w)[2] || 'mvp'));
function sbState(w, f, t) {
  const slug = SB.match[w][f], p = projects.find(x => x.slug === slug), o = sbOffer(w);
  const whatL = SB.what.find(x => x[0] === w), forL = SB.for.find(x => x[0] === f), whenL = SB.when.find(x => x[0] === t);
  const sentence = `I need ${whatL[1]} for ${forL[1]}, ${whenL[1]}.`;
  const q = new URLSearchParams({ ...(whatL[2] ? { offer: whatL[2] } : { need: 'Something else' }), when: whenL[2], idea: sentence });
  return { slug, name: p.name, tone: p.status.tone, status: p.status.label, accent: p.accent, why: SB.why[slug], img: `assets/img/${small320[slug]}`, offerId: o.id, offerName: o.name, outcomes: o.outcomes.slice(0, 3), pace: SB.pace[t], cta: `contact/?${q.toString()}` };
}
function builder(rel) {
  const d = { w: 'app', f: 'biz', t: 'month' };
  const s = sbState(d.w, d.f, d.t);
  const tok = (slot, list, cur, lab) => `<button type="button" class="tok" data-slot="${slot}" aria-expanded="false" aria-controls="sb-tray" aria-label="${lab}: ${esc(list.find(x => x[0] === cur)[1])}. Change"><span class="tok-t">${esc(list.find(x => x[0] === cur)[1])}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const data = { what: SB.what, for: SB.for, when: SB.when, match: SB.match, why: SB.why, pace: SB.pace,
    projects: Object.fromEntries(projects.map(p => [p.slug, { name: p.name, tone: p.status.tone, status: p.status.label, accent: p.accent, img: `assets/img/${small320[p.slug]}` }])),
    offers: Object.fromEntries(offers.map(o => [o.id, { name: o.name, outcomes: o.outcomes.slice(0, 3) }])) };
  return `<section id="services" class="sb-sec" aria-labelledby="sbh"><div class="wrap"><div class="sb" style="--acc:${s.accent}">
<div class="sb-head"><p class="kicker">Work with me</p><h2 id="sbh" class="h3x">What I can <em>build for you.</em></h2><p class="sb-sub">Tap the words to make it yours. See the closest thing I’ve built, and how I’d build yours.</p></div>
<div class="sb-grid">
<div class="sb-left">
<p class="sentence" id="sb-sentence">I need ${tok('w', SB.what, d.w, 'What')} for ${tok('f', SB.for, d.f, 'For')}, ${tok('t', SB.when, d.t, 'When')}.</p>
<div class="tray" id="sb-tray" role="group" aria-label="Choose an option" hidden></div>
<p class="sr" id="sb-live" aria-live="polite"></p>
<ol class="sb-steps" aria-label="How it works"><li>Scoping call</li><li>Fixed quote</li><li>Weekly demos</li><li>Launch &amp; handoff</li></ol>
</div>
<div class="sb-out" aria-labelledby="sb-close">
<div class="sb-match">
<div class="mini-dev" aria-hidden="true"><img id="sb-img" src="${s.img}" alt="" width="560" height="1212" loading="lazy" decoding="async"></div>
<div class="sb-mi"><p class="tk" id="sb-close">Closest thing I’ve built</p>
<a class="sb-name" id="sb-name" href="${rel}work/${s.slug}/">${esc(s.name)} ${icon.arrow}</a>
<span class="pill ${s.tone}" id="sb-pill">${esc(s.status)}</span>
<p class="sb-why" id="sb-why">${esc(s.why)}</p></div>
</div>
<div class="sb-plan"><p class="tk">How I’d build yours</p>
<ul id="sb-out">${s.outcomes.map(x => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul>
<p class="sb-pace" id="sb-pace">${esc(s.pace)} The exact timeline comes in writing before we start.</p>
<p class="sb-pkg">Package: <a id="sb-pkg" href="${rel}services/#offer-${s.offerId}">${esc(s.offerName)}</a> · ${esc(priceFor(s.offerId))}</p></div>
<div class="sb-cta"><a class="btn btn-primary" id="sb-cta" href="${rel}${s.cta}">Start this project ${icon.right}</a></div>
</div>
</div>
<ul class="sb-links"><li id="capabilities"><a href="${rel}services/#capabilities">Capabilities</a></li><li id="offers"><a href="${rel}services/#offers">Packages</a></li><li id="process"><a href="${rel}services/#process">Process</a></li><li id="faq"><a href="${rel}services/#faq">FAQ</a></li></ul>
<script type="application/json" id="sb-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div></div></section>`;
}
function tour(rel) {
  const n = projects.length;
  return `<div class="tour" id="work" aria-roledescription="carousel" aria-label="A live tour of my ${n} products">
<div class="dev-wrap"><div class="dev-glow" aria-hidden="true"></div><div class="dev" style="--acc:${projects[0].accent}">
<div class="dev-screen">${projects.map((p, i) => `<img class="scr${i ? '' : ' on'}" ${i ? 'data-src' : 'src'}="${phoneSrc(p.slug, rel)}" ${i ? 'data-srcset' : 'srcset'}="${phoneSet(p.slug, rel)}" sizes="(min-width:960px) 250px, 40vw" alt="${esc(p.name)} on a phone" width="560" height="1212" decoding="async"${i ? '' : ' fetchpriority="high"'}>`).join('')}<span class="dev-sheen" aria-hidden="true"></span></div>
<span class="dev-island" aria-hidden="true"></span></div></div>
<div class="tcaps">${projects.map((p, i) => `<div class="tcap${i ? '' : ' on'}" style="--acc:${p.accent}" data-i="${i}"${i ? ' aria-hidden="true" inert' : ''}>
<span class="tcap-n">${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>
<a class="tcap-name" href="${rel}work/${p.slug}/">${esc(p.name)}</a>${recogPills(p)}
<p class="tcap-pitch">${esc(p.card)}</p>
<a class="tcap-go" href="${rel}work/${p.slug}/">Open the case study ${icon.right}</a></div>`).join('')}</div>
<div class="tour-ctl"><div class="segs" role="group" aria-label="Choose a product">${projects.map((p, i) => `<button type="button" class="seg${i ? '' : ' on'}" data-i="${i}" style="--acc:${p.accent}" aria-label="Show ${esc(p.name)}" aria-pressed="${!i}" title="${esc(p.name)}"><i></i></button>`).join('')}</div>
<button type="button" class="tour-pp" aria-pressed="false" aria-label="Pause the tour"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-pause" d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path class="i-play" d="M8 5v14l11-7z" fill="currentColor"/></svg></button></div>
<a class="tour-all" href="${rel}work/">All ${n} products, each with a live link ${icon.right}</a>
</div>`;
}
function heatBand() {
  // every week of 2026 as a column; older weeks hide on narrow screens
  const cells = heatDays.map((d, i) => { const inYear = d >= year.from && d <= year.to; const k = inYear ? (byDay[d]?.t || 0) : 0; const wk = Math.floor(i / 7); const old = weeks - wk > 26 ? ' data-old' : ''; return `<i data-l="${inYear ? lvl(k) : 0}"${inYear ? '' : ' class="pad"'}${old}></i>`; }).join('');
  return `<span class="band-heat" style="--wk:${weeks}" aria-hidden="true">${cells}</span>`;
}
function index() {
  const rel = '';
  return head({ title: site.title, desc: site.description, rel, url: site.baseUrl + '/', og: 'home', active: 'home', extraHead: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: site.name, url: site.baseUrl + '/', homeLocation: { '@type': 'Place', name: site.location }, sameAs: [site.github, xUrl] })}</script>` }) + `
<main id="main" class="home">
<section class="hero hero-w" aria-labelledby="h"><div class="hero-glow" aria-hidden="true"></div><div class="wrap hero-grid">
<div class="hero-copy"><p class="eyebrow"><span class="dot" aria-hidden="true"></span>${esc(site.availability)} · Michigan, USA</p>
<h1 id="h" class="display hero-title">I design and build complete apps, AI agents and games. <em>Fast.</em></h1>
<p class="lede">Installable web apps that work like native on any phone, AI and voice assistants, games and blockchain products, designed, built and launched end to end. One owner from the first sketch to the live link.</p>
<div class="cta-row"><a class="btn btn-primary" href="contact/">Start a project ${icon.right}</a><a class="btn btn-ghost" href="#services">What can you build?</a></div>
</div>
${tour(rel)}
</div></section>

${builder(rel)}

<section class="tail" aria-label="Ship log, about and contact"><div class="wrap tail-grid">
<a class="band" id="shiplog" href="ship-log/">
<span class="band-top"><span class="tk">Ship log · 2026</span><span class="band-live"><span class="dot" aria-hidden="true"></span>${last30Days}/30 of the last 30 days active</span></span>
${heatBand()}
<span class="band-stats"><span><b>${activeDays}</b> build days in 2026<small>Days with commits, in ${weeksActive} of ${totalWeeks} weeks</small></span><span><b>${year.longestStreak}</b> day build streak<small>${fmt(streakStart, { month: 'short', day: 'numeric' })} – ${fmt(year.longestStreakEnded, { month: 'short', day: 'numeric' })}, 2026</small></span><span><b>6</b> new products built in 7 weeks<small>Oct 15 – Dec 4, 2026</small></span></span>
<span class="tgo">${total.toLocaleString()} commits · heatmap, monthly totals and the day-by-day log ${icon.right}</span></a>
<a class="sig" id="about" href="about/"><span class="mono-mark lg" aria-hidden="true">AG</span><span class="sig-t"><span class="tk">About</span><span class="tt">${esc(about.heading).replace('start to finish.', '<em>start to finish.</em>')}</span><span class="tsub">Michigan, USA · Eastern Time · Remotely, hands-on, with weekly demos (live or recorded)</span></span><span class="sig-go">${icon.arrow}<span class="sr">My story and how I work</span></span></a>
<div class="closer" id="contact"><div class="closer-glow" aria-hidden="true"></div>
<div class="closer-copy"><p class="tk">Start a project</p><p class="closer-t">Let’s build <em>it.</em></p>
<p class="avail"><span class="dot" aria-hidden="true"></span>${esc(site.availability)}</p></div>
<div class="closer-act"><div class="cta-row"><a class="btn btn-primary" href="contact/">Write a short brief ${icon.right}</a>${site.email ? `<a class="btn btn-ghost" href="mailto:${esc(site.email)}?subject=Project%20inquiry">${icon.mail} Email me</a>` : ''}<a class="btn btn-ghost" href="${esc(dmHref())}" target="_blank" rel="noopener" aria-label="${esc(xLabel)}">${icon.x} DM on X</a></div>
${site.elevenAgentId ? `<div class="task" id="ask"><button type="button" class="ask-chip" data-open-agent>${icon.mic}<span><b>Ask my portfolio</b> Talk to my work: a voice guide that knows every project here.</span></button><p class="fine">${askFine}</p></div>` : ''}</div>
</div>
</div></section>
</main>` + foot(rel);
}

// ---- sub-pages ----
function subPage({ slug, title, desc, og, crumb, body, active }) {
  const rel = '../';
  return head({ title, desc, rel, url: `${site.baseUrl}/${slug}/`, og, active, italic: true }) + `
<main id="main" class="sub">
<div class="wrap sub-crumbs"><p class="crumbs"><a href="${rel}">← Home</a> <span aria-hidden="true">/</span> ${esc(crumb)}</p></div>
${body}
</main>` + foot(rel);
}
const subPages = () => {
  const rel = '../';
  return [
    { slug: 'work', title: 'Work · Andrew Garretson', desc: 'Seven products with live links: installable web apps, AI and voice assistants, games and blockchain products. Filter by what you need built and open any case study.', og: 'work', crumb: 'Work', active: 'work', body: secWork(rel, 'h1') },
    { slug: 'services', title: 'Services, packages and process · Andrew Garretson', desc: 'What I can build for you, the packages, how pricing works (fixed quote after a scoping call, milestone billing, weekly demos), the four-step process and straight answers.', og: 'services', crumb: 'Services', active: 'services', body: secCaps(rel, 'h1') + secOffers(rel) + secProcess() + secFaq() + `<section class="sub-cta"><div class="wrap"><div class="cta-row"><a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a><a class="btn btn-ghost" href="${rel}work/">See the work</a></div></div></section>` },
    { slug: 'ship-log', title: 'Ship log 2026 · Andrew Garretson', desc: `Every day with commits in 2026, straight from GitHub: ${activeDays} build days, a ${year.longestStreak}-day streak, monthly totals and the full day-by-day log.`, og: 'ship-log', crumb: 'Ship log', active: 'ship-log', body: secShiplog(rel, 'h1') },
    { slug: 'about', title: 'About · Andrew Garretson', desc: 'Michigan-based product builder. One owner from the first sketch to the live link: design, code, contracts and launch.', og: 'about', crumb: 'About', active: 'about', body: secAbout(rel, 'h1') + secAsk() },
    { slug: 'contact', title: 'Start a project · Andrew Garretson', desc: 'Tell me what you want to build, when you need it and a rough budget. I’ll come back with a plan and the closest thing I’ve already built.', og: 'contact', crumb: 'Start a project', active: 'contact', body: secContact(rel, 'h1') },
  ];
};

// ---- case study ----
function caseStudy(p, i) {
  const rel = '../../'; const m = man[p.slug];
  const prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length];
  const heroImg = pic(m.hero, '(min-width:1200px) 860px, (min-width:960px) 70vw, 100vw', `${p.name} on desktop`, '', true).html(rel);
  const phoneImg = pic(m.phone, '300px', `${p.name} on a phone`).html(rel);
  const phone = m.embed
    ? `<div class="phone-demo"><div class="phone">${phoneImg}<button type="button" class="tap" data-embed="${esc(m.embed)}" data-title="${esc(p.name)} live demo"><span class="play">${icon.play}</span>Tap to try it live<small>loads the real app in this phone</small></button></div></div>`
    : `<div class="phone-demo"><div class="phone">${phoneImg}<a class="tap" href="${esc(p.live)}" target="_blank" rel="noopener"><span class="play">${icon.arrow}</span>Open it on your phone<small>${esc(p.liveLabel)}</small></a></div></div>`;
  const fig = (g, sizes) => `<figure>${pic(g.img, sizes, g.cap).html(rel)}<figcaption>${esc(g.cap)}</figcaption></figure>`;
  const gd = m.gallery.filter(g => g.kind === 'd'), gm = m.gallery.filter(g => g.kind !== 'd');
  const gallery = (gd.length ? `<div class="gal-d${gd.length % 2 ? ' odd' : ''}">${gd.map(g => fig(g, '(min-width:820px) 440px, 100vw')).join('')}</div>` : '') + (gm.length ? `<div class="gal-m">${gm.map(g => fig(g, '(min-width:820px) 220px, 45vw')).join('')}</div>` : '');
  const video = fs.existsSync(`site/assets/video/${p.video}.mp4`) && p.video ? `<div class="block"><h2>In motion</h2><div class="vid"><video muted loop playsinline preload="none" data-autoplay data-src="${rel}assets/video/${p.video}.mp4" poster="${rel}assets/video/${p.video}.jpg" width="960" height="540" aria-label="${esc(p.name)} launch clip"></video></div><p class="fine">10-second launch clip made for ${p.x ? '@' + p.x : 'the project'} on X.</p></div>` : '';
  const links = [[p.ctaLabel || 'Try it live', p.live], ...(p.extraLinks || []), ...(p.x ? [[`@${p.x} on X`, `https://x.com/${p.x}`]] : []), ...(p.repo ? [['Source code', p.repo]] : [])];
  const r = perRepo[p.slug];
  let engine = '';
  if (p.slug === 'sntry') {
    const ae = man['apex-fun'];
    const eg = ae.gallery.slice(0, 2).map(g => `<figure class="wide">${pic(g.img, '(min-width:820px) 600px, 100vw', g.cap).html(rel)}<figcaption>${esc(g.cap)}</figcaption></figure>`).join('');
    engine = `<div class="block engine" id="engine"><p class="kicker">Under the hood</p><h2>The engine: apex.fun</h2><p>${esc(sntryEngine.intro)}</p>
<dl class="facts mini">${sntryEngine.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<ol class="built">${sntryEngine.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol>
<div class="tags" style="margin-top:16px">${sntryEngine.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="gallery engine-gallery">${eg}</div><p class="fine">Figures counted from the engine’s repo on Dec 5, 2026. The engine (apex.fun) ships as Sntry.Fun.</p></div>`;
  }
  return head({ active: 'work', title: `${p.name} — case study · Andrew Garretson`, desc: `${p.card} A case study by Andrew Garretson.`, rel, url: `${site.baseUrl}/work/${p.slug}/`, og: p.slug, accent: p.accent }) + `
<main id="main" style="--accent:${p.accent};--accent-t:${mixWhite(p.accent, 0.3)}">
<section class="cs-hero"><div class="hero-glow" aria-hidden="true" style="background:radial-gradient(600px 360px at 75% 20%,color-mix(in srgb,${p.accent} 30%,transparent),transparent 70%)"></div><div class="wrap">
<p class="crumbs"><a href="${rel}work/">← All work</a> <span aria-hidden="true">/</span> ${esc(p.cats.map(c => categories.find(x => x.id === c).short).join(' · '))}</p>
${recogPills(p, true)}
<h1 class="cs-title">${esc(p.name)}</h1>
<p class="lede">${esc(p.tagline)}</p>
${recogBlock(p)}
<div class="wwho"><div><span class="k">What it is</span><p>${esc(p.what)}</p></div><div><span class="k">Who it’s for</span><p>${esc(p.who)}</p></div></div>
<div class="cta-row"><a class="btn btn-primary" href="${esc(p.live)}" target="_blank" rel="noopener">${esc(p.ctaLabel || 'Try it live')} ${icon.arrow}</a>${p.x ? `<a class="btn btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>` : ''}${p.repo ? `<a class="btn btn-ghost" href="${p.repo}" target="_blank" rel="noopener">${icon.gh} Code</a>` : ''}</div>
<dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="showcase"><div class="browser-lg"><div class="bar3"><i></i><i></i><i></i><span>${esc(p.liveLabel)}</span></div>${heroImg}</div>${phone}</div>
</div></section>
<div class="wrap"><div class="cs-body">
<aside class="cs-side" aria-label="Project details">
<div><h2 class="side-h">My role</h2><div>${esc(p.role)}</div></div>
<div><h2 class="side-h">Timeline</h2><div>${esc(p.when)}</div>${r && r.last ? `<div class="fine" data-ago="${r.last}" style="margin-top:4px">latest commit ${fmt(nyDate(r.last))}</div>` : ''}</div>
<div><h2 class="side-h">Stack</h2><div class="tags">${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div></div>
<div><h2 class="side-h">Links</h2><div class="links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(l)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div></div>
<div><h2 class="side-h">Code</h2><div class="fine" style="margin:0">${esc(p.repoNote)}</div></div>
</aside>
<div class="cs-main">
<div class="block rv cs-story"><div><p class="kicker">01 · The challenge</p><p class="story-p">${esc(p.problem)}</p></div><div><p class="kicker">02 · The approach</p><p class="story-p">${esc(p.approach)}</p></div></div>
<div class="block rv"><p class="kicker">03 · Architecture</p><h2>How it fits together</h2>${archDiagram(p)}</div>
<div class="block rv"><p class="kicker">04 · Standout features</p><h2>What’s built</h2><ol class="built">${p.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol></div>
<div class="block rv"><p class="kicker">05 · Why it’s impressive</p><h2>The technical edge</h2><div class="standout">${p.standout.map(([t, d]) => `<div class="so"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div></div>
${engine}
<div class="block rv"><p class="kicker">06 · Key decisions</p><h2>Smart calls</h2><div class="decisions">${p.decisions.map(([t, d]) => `<div class="decision"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div></div>
<div class="block rv"><p class="kicker">07 · Results</p><h2>Where it stands</h2><div class="outcome"><span class="pill ${p.status.tone}">${esc(p.status.label)}</span><ul>${p.outcome.map(o => `<li>${icon.check}<span>${esc(o)}</span></li>`).join('')}</ul><div class="next"><span class="next-k">What’s next ${icon.right}</span><p>${esc(p.next)}</p></div></div></div>
${video}
<div class="block"><p class="kicker">Gallery</p><h2>Screens</h2><div class="gallery2">${gallery}</div><p class="fine">Captured from the live product on Dec 4–5, 2026. Launch graphics come from the project’s X account.</p></div>
<div class="block cs-cta rv"><p class="kicker">Your turn</p><h2>Let’s build yours.</h2><p>Love what ${esc(p.name)} does? I can design, build and launch something like it for you, with a fixed quote, milestone billing and weekly demos (live or recorded) all the way. ${esc(priceFor('default'))}.</p><div class="cta-row">${contactButtons(rel, { primaryToForm: true, label: 'Start a project' })}</div></div>
<nav class="nextprev" aria-label="More projects"><a href="${rel}work/${prev.slug}/"><small>← Previous</small><b>${esc(prev.name)}</b></a><a href="${rel}work/${next.slug}/"><small>Next →</small><b>${esc(next.name)}</b></a></nav>
</div></div></div>
</main>` + foot(rel);
}

// ---- write ----
fs.rmSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'assets', 'fonts'), { recursive: true });
const minCss = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
fs.writeFileSync(path.join(ROOT, 'assets', 'style.css'), minCss(fs.readFileSync('src/static/fonts.css', 'utf8') + '\n' + fs.readFileSync('src/static/style.css', 'utf8')));
fs.copyFileSync('src/static/app.js', path.join(ROOT, 'assets', 'app.js'));
for (const f of fs.readdirSync('src/static/fonts')) fs.copyFileSync(`src/static/fonts/${f}`, path.join(ROOT, 'assets', 'fonts', f));
for (const f of fs.readdirSync('src/static').filter(f => /^photo\./.test(f))) fs.copyFileSync(`src/static/${f}`, path.join(ROOT, 'assets', f));
for (const f of fs.readdirSync('src/static/img320').filter(f => f.endsWith('.webp'))) fs.copyFileSync(`src/static/img320/${f}`, path.join(ROOT, 'assets', 'img', f));
fs.writeFileSync(path.join(ROOT, 'assets', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6a3d"/><stop offset="1" stop-color="#ffd166"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="41" font-family="monospace" font-weight="700" font-size="24" text-anchor="middle" fill="#0b0b10">AG</text></svg>`);
fs.writeFileSync(path.join(ROOT, 'index.html'), index());
for (const sp of subPages()) { const d = path.join(ROOT, sp.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), subPage(sp)); }
projects.forEach((p, i) => { const d = path.join(ROOT, 'work', p.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), caseStudy(p, i)); });
// apex.fun now lives inside the Sntry case study
fs.mkdirSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'work', 'apex-fun', 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>apex.fun is now part of the Sntry.Fun case study</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.baseUrl}/work/sntry/"><meta http-equiv="refresh" content="0; url=../sntry/#engine"><script>location.replace('../sntry/#engine')</script></head><body style="background:#0b0b10;color:#f4f1ea;font-family:system-ui;padding:40px"><p>apex.fun is the engine behind Sntry.Fun. <a style="color:#ffd166" href="../sntry/#engine">Read it in the Sntry.Fun case study →</a></p></body></html>`);
fs.writeFileSync(path.join(ROOT, '404.html'), head({ title: 'Not found · Andrew Garretson', desc: site.description, rel: '/portfolio/', url: site.baseUrl + '/', og: 'home' }) + `<main id="main"><section class="contact"><div class="wrap" style="text-align:center"><p class="kicker">404</p><h1 class="display">Wrong turn. <em>Great work ahead.</em></h1><div class="cta-row" style="justify-content:center"><a class="btn btn-primary" href="/portfolio/">Explore the work</a></div></div></section></main>` + foot('/portfolio/'));
fs.writeFileSync(path.join(ROOT, '.nojekyll'), '');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/work/', '/services/', '/ship-log/', '/about/', '/contact/', ...projects.map(p => `/work/${p.slug}/`)].map(u => `<url><loc>${site.baseUrl}${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('research/build-stats.json', JSON.stringify({ total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks, longestStreak: year.longestStreak, from: year.from, to: year.to, perRepo, perSlug, monthly: year.monthly }, null, 1));
console.log('built', { total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks });
