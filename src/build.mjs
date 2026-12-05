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
const mixInk = (hex, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 18 * t).toString(16).padStart(2, '0')).join('');
const phoneSrc = (slug, rel = '') => `${rel}assets/img/${man[slug].phone['560'][0]}`;
const small320 = JSON.parse(fs.readFileSync('src/static/img320/map.json', 'utf8'));
const phoneSet = (slug, rel = '') => `${rel}assets/img/${small320[slug]} 320w, ${phoneSrc(slug, rel)} 560w`;
const pad2 = n => String(n).padStart(2, '0');
const catShort = p => p.cats.map(c => categories.find(x => x.id === c).short).join(' · ');

// ---- per-day series (Jan 1 → snapshot day), with each day's projects ----
const SLUGS = [...projects.map(p => p.slug), 'other'];
const allDays = []; for (let d = year.from; d <= year.to; d = addDays(d, 1)) allDays.push(d);
const dayRec = allDays.map(d => {
  const r = byDay[d]; if (!r || !r.t) return { d, t: 0, top: -1, parts: [] };
  const parts = SLUGS.map((s, k) => [k, dayCount(r, s)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return { d, t: r.t, top: parts.length ? parts[0][0] : SLUGS.length - 1, parts };
});
const maxT = Math.max(...dayRec.map(r => r.t));
const slugInfo = SLUGS.map(s => ({ n: slugMeta[s].name, c: slugMeta[s].accent }));
const yearData = () => JSON.stringify({ from: year.from, s: slugInfo, d: dayRec.map(r => r.t ? [r.t, ...r.parts.flat()] : 0) }).replace(/</g, '\\u003c');
const monthStarts = monthNames.map((m, i) => [m, allDays.indexOf(`2026-${pad2(i + 1)}-01`)]).filter(x => x[1] >= 0);

function waveSvg() {
  const W = 2, n = allDays.length, H = 120, mid = 60, cut = addDays(year.to, -29);
  let a = '', b = '';
  dayRec.forEach((r, i) => {
    const h = r.t ? 2.5 + Math.sqrt(r.t / maxT) * 55 : 0.7;
    const seg = `M${i * W} ${(mid - h).toFixed(1)}h1.25v${(2 * h).toFixed(1)}h-1.25z`;
    if (r.d >= cut) b += seg; else a += seg;
  });
  return `<svg class="wave-svg" viewBox="0 0 ${n * W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="wv-a" d="${a}"/><path class="wv-b" d="${b}"/></svg>`;
}
function waveFig() {
  const n = allDays.length;
  return `<figure class="wave" id="wave">
<figcaption class="wave-cap"><span class="mono">2026 · one bar per day<span class="et"> · Eastern Time</span></span><span class="mono wave-read" id="wave-read">${total.toLocaleString()} commits · ${activeDays} build days</span></figcaption>
<div class="wave-plot" id="wave-plot" tabindex="0" role="slider" aria-label="Scrub through 2026, day by day" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${n}" aria-valuetext="${esc(fmt(year.to, { month: 'short', day: 'numeric' }))}: ${byDay[year.to]?.t || 0} commits">${waveSvg()}<i class="wave-head" aria-hidden="true"></i></div>
<div class="wave-months mono" aria-hidden="true">${monthStarts.map(([m, i]) => `<span style="left:${(i / n * 100).toFixed(2)}%">${m}</span>`).join('')}</div>
<p class="wave-key mono"><span class="k-a"></span>commits per day <span class="k-b"></span>the last 30 days <span class="wave-hint">· drag across the year</span></p>
</figure>`;
}
function ringSvg() {
  const N = 365, r0 = 90, L = 86, paths = {};
  for (let i = 0; i < N; i++) {
    const rec = dayRec[i], ang = (i / N) * 2 * Math.PI - Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang);
    let key, len;
    if (!rec) { key = 'fut'; len = 1.5; } else if (!rec.t) { key = 'zero'; len = 3; } else { key = SLUGS[rec.top]; len = 7 + Math.sqrt(rec.t / maxT) * L; }
    paths[key] = (paths[key] || '') + `M${(r0 * c).toFixed(1)} ${(r0 * s).toFixed(1)}L${((r0 + len) * c).toFixed(1)} ${((r0 + len) * s).toFixed(1)}`;
  }
  const col = k => k === 'fut' ? 'rgba(18,16,20,.16)' : k === 'zero' ? 'rgba(18,16,20,.28)' : mixInk(slugMeta[k].accent, 0.16);
  const order = ['fut', 'zero', ...SLUGS.filter(s => paths[s]).sort((a, b) => (perSlug[a] || 0) - (perSlug[b] || 0))];
  const labels = monthNames.map((m, i) => { const ang = ((new Date(Date.UTC(2026, i, 15)) - new Date(Date.UTC(2026, 0, 1))) / 864e5 / N) * 2 * Math.PI - Math.PI / 2; return `<text x="${(194 * Math.cos(ang)).toFixed(1)}" y="${(194 * Math.sin(ang) + 3).toFixed(1)}">${m}</text>`; }).join('');
  return `<svg class="ring-svg" viewBox="-208 -208 416 416" aria-hidden="true" focusable="false"><g class="ring-spokes"><circle r="205" fill="none" stroke="none"/>${order.filter(k => paths[k]).map(k => `<path d="${paths[k]}" stroke="${col(k)}"/>`).join('')}</g><circle class="ring-guide" r="${r0 - 6}"/><g class="ring-months">${labels}</g><path id="ring-hl" class="ring-hl" d=""/></svg>`;
}
function ringFig(rel, big = false) {
  return `<div class="ring-wrap${big ? ' big' : ''}">
<div class="ring" id="ring" tabindex="0" role="slider" aria-label="The year in commits: pick a day" aria-valuemin="1" aria-valuemax="${allDays.length}" aria-valuenow="${allDays.length}" aria-valuetext="${total.toLocaleString()} commits in 2026">${ringSvg()}
<div class="ring-c" aria-live="polite"><b id="ring-n">${total.toLocaleString()}</b><span id="ring-l">commits in 2026</span><small id="ring-d" class="mono">tap any day</small></div></div>
<ul class="ring-legend" aria-label="Commits by project">${barItems.map(({ slug, n, name, accent, href }) => `<li style="--c:${mixInk(accent, .16)}">${href ? `<a href="${rel}${href}">` : '<span>'}<i aria-hidden="true"></i>${esc(name)} <span class="mono">${n.toLocaleString()}</span>${href ? '</a>' : '</span>'}</li>`).join('')}</ul>
</div>`;
}
const statRow = () => `<dl class="stats">
<div><dt class="mono">build days</dt><dd>${activeDays}</dd><dd class="st-d">days with commits in 2026</dd></div>
<div><dt class="mono">longest streak</dt><dd>${year.longestStreak}</dd><dd class="st-d">days in a row, ${fmt(streakStart, { month: 'short', day: 'numeric' })} – ${fmt(year.longestStreakEnded, { month: 'short', day: 'numeric' })}</dd></div>
<div><dt class="mono">last 30 days</dt><dd>${last30Days}<small>/30</small></dd><dd class="st-d">days active</dd></div>
<div><dt class="mono">weeks</dt><dd>${weeksActive}<small>/${totalWeeks}</small></dd><dd class="st-d">weeks with commits</dd></div>
<div class="st-wide"><dt class="mono">new products</dt><dd>6</dd><dd class="st-d">new products built in 7 weeks, Oct 15 – Dec 4, 2026</dd></div></dl>`;

// ---- chrome ----
const ch = (n, word, label) => `<p class="ch"><span class="ch-dot" aria-hidden="true"></span><span class="ch-n mono">${n}</span><span class="ch-w mono">${word}</span>${label ? `<span class="ch-l">${label}</span>` : ''}</p>`;
const navHtml = (rel, active) => {
  const links = NAV.map(([s, l]) => `<a href="${rel}${s}/"${active === s ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  return `<nav class="nav-links" aria-label="Primary">${links}</nav>
<a class="btn btn-sm btn-primary nav-cta" href="${rel}contact/"${active === 'contact' ? ' aria-current="page"' : ''}>Start a project</a>
<details class="menu"><summary aria-label="Menu"><span class="burger" aria-hidden="true"><i></i><i></i></span></summary><nav class="menu-sheet" aria-label="Menu"><a href="${rel || './'}"${active === 'home' ? ' aria-current="page"' : ''}>Home</a>${links}<a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a></nav></details>`;
};
function head({ title, desc, rel, url, og, accent = '#2b3bff', extraHead = '', active = '', theme = 'paper' }) {
  return `<!doctype html><html lang="en" class="no-js"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#eeeae2">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site.baseUrl}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${site.baseUrl}/og/${og}.png">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${rel}assets/apple-touch-icon.png">
<link rel="preload" href="${rel}assets/fonts/bricolage-sub.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${rel}assets/fonts/jbmono-sub.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rel}assets/style.css?v=${V}">
<style>:root{--acc:${accent}}</style>${extraHead}
</head><body class="t-${theme}"${site.elevenAgentId ? ` data-agent="${site.elevenAgentId}"` : ''}><a class="skip" href="#main">Skip to content</a><div class="grain" aria-hidden="true"></div><div class="progress" aria-hidden="true"><i></i></div>
<header class="nav"><div class="wrap"><a class="brand" href="${rel || './'}"><span class="mark" aria-hidden="true"><i></i>AG</span><span class="brand-t">Andrew Garretson</span></a>
${navHtml(rel, active)}</div></header>`;
}
const foot = (rel) => `<footer class="foot"><div class="wrap">
<p class="foot-big" aria-hidden="true"><span class="foot-line"></span>main</p>
<div class="foot-row"><div><span class="mark sm" aria-hidden="true"><i></i>AG</span> © 2026 Andrew Garretson · Michigan, USA</div>
<nav class="foot-links" aria-label="Footer"><a href="${rel}work/">Work</a><a href="${rel}services/">Services</a><a href="${rel}services/#faq">FAQ</a><a href="${rel}ship-log/">Ship log</a><a href="${rel}about/">About</a><a href="${rel}contact/">Contact</a><a href="${site.github}" target="_blank" rel="noopener">GitHub</a></nav></div>
<p class="foot-note mono">GitHub activity snapshot taken ${fmt(nyDate(BUILD.toISOString()))}. Every number on this site comes from a repo, a README or a live page.</p></div></footer>
${site.elevenAgentId ? `<button type="button" class="agent-fab" data-open-agent aria-label="Ask my portfolio, a voice AI">${icon.mic}</button>` : ''}
<script src="${rel}assets/app.js?v=${V}" defer></script></body></html>`;

function recogPills(p, linked = false) {
  const rec = p.recognition;
  const status = `<span class="pill ${p.status.tone}">${esc(p.status.label)}</span>`;
  let pick = '';
  if (rec) pick = linked ? `<a class="pill rec" href="${esc(rec.href)}" target="_blank" rel="noopener">${esc(rec.badge)}</a>` : `<span class="pill rec">${esc(rec.badge)}</span>`;
  return `<div class="pills">${status}${pick}</div>`;
}
function recogBlock(p) {
  const r = p.recognition; if (!r) return '';
  return `<aside class="recog">
<p class="recog-lead">${esc(r.lead).replace(esc('NEAR Hunt'), `<a href="${esc(r.href)}" target="_blank" rel="noopener">NEAR Hunt</a>`)}</p>
<blockquote cite="${esc(r.href)}"><p>${esc(r.quote)}</p><footer>— <cite>${esc(r.attr)}</cite>, shared by <a href="${esc(r.sharedHref)}" target="_blank" rel="noopener">${esc(r.shared)}</a></footer></blockquote>
<p class="fine">${esc(r.note)}</p></aside>`;
}
const legend = [['live', 'Live', 'Running on mainnet or in production'], ['test', 'Live on testnet', 'Real contracts on a public test network'], ['soon', 'Launching soon', 'Doors open Dec 11'], ['beta', 'Beta or pilot', 'In testing or being refined with staff and early users']];
const H = (h, id, cls, inner) => `<${h} id="${id}" class="${cls}">${inner}</${h}>`;
const TECH = ['TypeScript', 'React', 'Next.js', 'Supabase', 'Python', 'LiveKit', 'ElevenLabs', 'Claude', 'Solidity', 'Rust', 'Anchor', 'NEAR', 'three.js', 'Playwright'];
const askPrompts = ['“Have you built a staff app?”', '“Have you built voice AI?”', '“What does testnet mean?”', '“I need an MVP in two weeks.”'];
const askFine = 'Loads on tap to keep this page fast. Voice or text, powered by ElevenLabs Agents; conversations may be recorded by ElevenLabs.';
const devPhone = (slug, rel, alt, { eager = false, lazyData = false, sizes = '(min-width:960px) 300px, 46vw', vt = '' } = {}) => `<div class="dev"${vt ? ` style="view-transition-name:${vt}"` : ''}><div class="dev-screen"><img ${lazyData ? 'data-src' : 'src'}="${phoneSrc(slug, rel)}" ${lazyData ? 'data-srcset' : 'srcset'}="${phoneSet(slug, rel)}" sizes="${sizes}" alt="${esc(alt)}" width="560" height="1212" decoding="async"${eager ? ' fetchpriority="high"' : lazyData ? '' : ' loading="lazy"'}></div><span class="dev-island" aria-hidden="true"></span></div>`;
// ---- home ----
function hero(rel) {
  const ln = (parts, cls = '') => `<span class="ln${cls}">${parts.map(x => `<span>${x}</span>`).join(' ')}</span>`;
  return `<section class="hero" id="top" aria-labelledby="h"><div class="wrap">
<p class="hero-meta"><span class="live-dot" aria-hidden="true"></span><span>${esc(site.availability)}</span><span class="mono">Michigan, USA · ET</span></p>
<h1 id="h" class="hero-title"><span class="ln"><span>I design</span> <span>and build</span></span> <span class="ln"><span>complete apps,</span> <span>AI agents</span></span> <span class="ln"><span>and games.</span> <span class="fast">Fast.</span></span></h1>
<div class="hero-row">
<p class="lede">Installable web apps that work like native on any phone, AI and voice assistants, games and blockchain products, designed, built and launched end to end. One owner from the first sketch to the live link.</p>
<div class="cta-row"><a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a><a class="btn btn-ghost" href="#work">See the proof</a></div>
</div>
${waveFig()}
</div></section>`;
}
function manifesto(rel) {
  const names = ['Sntry.Fun', 'Onair', 'Oath Table', 'Heirloom', 'LastWord', 'Civicard'];
  let i = 0;
  const words = about.body[0].split(/\s+/).map(w => { const hl = names.some(n => n.split(' ').some(part => w.replace(/[,.;]/g, '') === part)); return `<span class="w${hl ? ' hl' : ''}" style="--i:${i++}">${esc(w)}</span>`; }).join(' ');
  return `<section class="mani" id="about" aria-labelledby="mh"><div class="wrap">
${ch('01', 'init', 'Who I am')}
<h2 id="mh" class="mani-h">${esc(about.heading)}</h2>
<p class="mani-p" style="--n:${i}">${words}</p>
<div class="mani-foot"><p class="mani-p2">${esc(about.body[1])}</p>
<dl class="mani-facts"><div><dt class="mono">Based</dt><dd>Michigan, USA · Eastern Time</dd></div><div><dt class="mono">Works</dt><dd>Remotely, hands-on, with weekly demos (live or recorded)</dd></div><div><dt class="mono">Builds</dt><dd>Apps · AI &amp; voice · Games · Web3</dd></div></dl>
<a class="link-arrow" href="${rel}about/">My story and how I work ${icon.right}</a></div>
</div></section>`;
}
function reel(rel) {
  const n = projects.length;
  const steps = projects.map((p, i) => {
    const facts = p.facts.slice(0, 3);
    return `<article class="rs${i ? '' : ' on'}" data-i="${i}" style="--acc:${p.accent}" aria-labelledby="rs-${p.slug}">
<div class="rs-media">${devPhone(p.slug, rel, `${p.name} on a phone`, { lazyData: i > 0, sizes: '(min-width:960px) 300px, 40vw' })}<span class="rs-glow" aria-hidden="true"></span></div>
<div class="rs-copy">
<p class="rs-n mono">${pad2(i + 1)} / ${pad2(n)} · ${esc(catShort(p))}</p>
<h3 class="rs-name" id="rs-${p.slug}"><a href="${rel}work/${p.slug}/" data-vt="${p.slug}">${esc(p.name)}</a></h3>
${recogPills(p)}
<p class="rs-line">${esc(p.card)}</p>
${p.slug === 'sntry' ? `<p class="rs-extra mono">Engine: apex.fun · 55 contracts on Monad mainnet · 92 test files · 9 AI security agents</p>` : ''}
<dl class="rs-facts">${facts.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<a class="rs-go" href="${rel}work/${p.slug}/" data-vt="${p.slug}">Walk through ${esc(p.name)} ${icon.right}</a>
</div></article>`;
  }).join('');
  return `<section class="reel" id="work" style="--n:${n}" aria-labelledby="wk">
<div class="reel-stage">
<div class="wrap reel-head">${ch('02', 'proof', 'Seven products, live links')}<h2 id="wk" class="sr">Selected work</h2>
<ol class="reel-ticks" aria-label="Jump to a product">${projects.map((p, i) => `<li><button type="button" data-go="${i}" style="--acc:${p.accent}" aria-label="${esc(p.name)}"><i></i><span>${esc(p.name)}</span></button></li>`).join('')}</ol></div>
<div class="wrap reel-steps">${steps}</div>
</div>
<div class="wrap reel-all"><a class="link-arrow" href="${rel}work/">All ${n} products, each with a live link ${icon.right}</a></div>
</section>`;
}
function logSec(rel) {
  return `<section class="logsec" id="shiplog" aria-labelledby="lg"><div class="wrap">
${ch('03', 'log', 'The year in commits')}
<div class="log-grid2"><div class="log-copy"><h2 id="lg" class="h2">Consistency you can check.</h2>
<p class="lede">Every spoke is a day of 2026, straight from my GitHub, coloured by the project that got the most work that day. Automated bot commits are left out; private repos show as counts and dates only.</p>
</div>
${ringFig(rel)}
<div class="log-stats">${statRow()}
<a class="link-arrow" href="${rel}ship-log/">Heatmap, monthly totals and the day-by-day log ${icon.right}</a></div></div>
</div></section>`;
}
const SB = {
  what: [
    ['app', 'a business app or website', 'business-app', 'business-app'],
    ['ai', 'an AI agent or voice assistant', 'ai-agent', 'ai-agent'],
    ['game', 'a game', null, 'game'],
    ['token', 'a token or dapp', 'web3-launch', 'onchain-launch'],
    ['pwa', 'an installable web app', 'mvp', 'web-app'],
    ['hack', 'a hackathon build', 'hackathon', 'hackathon-build'],
  ],
  for: [['biz', 'my shop or business'], ['startup', 'my startup'], ['community', 'my community'], ['idea', 'my idea']],
  when: [['asap', 'as soon as possible', 'As soon as possible'], ['month', 'within the next month', 'In the next month'], ['quarter', 'in 1–3 months', 'In 1–3 months'], ['explore', 'no rush, just exploring', 'Just exploring']],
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
  return { slug, name: p.name, tone: p.status.tone, status: p.status.label, accent: p.accent, why: SB.why[slug], img: `assets/img/${small320[slug]}`, offerId: o.id, offerName: o.name, outcomes: o.outcomes.slice(0, 3), pace: SB.pace[t], branch: `your-${whatL[3]}`, cta: `contact/?${q.toString()}` };
}
function planner(rel) {
  const d = { w: 'app', f: 'biz', t: 'month' };
  const s = sbState(d.w, d.f, d.t);
  const tok = (slot, list, cur, lab) => `<button type="button" class="tok" data-slot="${slot}" aria-expanded="false" aria-controls="sb-tray" aria-label="${lab}: ${esc(list.find(x => x[0] === cur)[1])}. Change"><span class="tok-t">${esc(list.find(x => x[0] === cur)[1])}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const data = { what: SB.what, for: SB.for, when: SB.when, match: SB.match, why: SB.why, pace: SB.pace,
    projects: Object.fromEntries(projects.map(p => [p.slug, { name: p.name, tone: p.status.tone, status: p.status.label, accent: p.accent, img: `assets/img/${small320[p.slug]}` }])),
    offers: Object.fromEntries(offers.map(o => [o.id, { name: o.name, outcomes: o.outcomes.slice(0, 3) }])) };
  return `<section id="services" class="plan" aria-labelledby="sbh"><div class="wrap">
${ch('04', 'branch', 'Plan your build')}
<div class="plan-grid">
<div class="plan-left">
<h2 id="sbh" class="h2">What I can build for you.</h2>
<p class="plan-sub">Tap the words to make it yours. Your plan draws itself as a branch, based on the closest thing I’ve already built.</p>
<p class="sentence" id="sb-sentence">I need ${tok('w', SB.what, d.w, 'What')} for ${tok('f', SB.for, d.f, 'For')}, ${tok('t', SB.when, d.t, 'When')}.</p>
<div class="tray" id="sb-tray" role="group" aria-label="Choose an option" hidden></div>
<p class="sr" id="sb-live" aria-live="polite"></p>
<ul class="sb-links"><li id="capabilities"><a href="${rel}services/#capabilities">Capabilities</a></li><li id="offers"><a href="${rel}services/#offers">Packages</a></li><li id="process"><a href="${rel}services/#process">Process</a></li><li id="faq"><a href="${rel}services/#faq">FAQ</a></li></ul>
</div>
<div class="graph" id="sb-graph" style="--acc:${s.accent}">
<p class="g-cmd mono"><span aria-hidden="true">$</span> git checkout -b <b id="sb-branch">${s.branch}</b></p>
<ol class="g-list">
<li class="g-c g-base"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">Based on</p>
<div class="g-match"><img id="sb-img" src="${s.img}" alt="" width="560" height="1212" loading="lazy" decoding="async"><div><a class="g-name" id="sb-name" href="${rel}work/${s.slug}/">${esc(s.name)} ${icon.arrow}</a> <span class="pill ${s.tone}" id="sb-pill">${esc(s.status)}</span><p class="g-why" id="sb-why">${esc(s.why)}</p></div></div></div></li>
${steps.map(([t, desc], i) => `<li class="g-c"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">${pad2(i + 1)}</p><h3>${esc(t)}</h3><p>${esc(desc)}</p>${i === 2 ? `<p class="g-pace" id="sb-pace">${esc(s.pace)} The exact timeline comes in writing before we start.</p>` : ''}</div></li>`).join('')}
<li class="g-c g-ship"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">What ships</p><ul id="sb-out">${s.outcomes.map(x => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul>
<p class="g-pkg">Package: <a id="sb-pkg" href="${rel}services/#offer-${s.offerId}">${esc(s.offerName)}</a> · ${esc(priceFor(s.offerId))}</p></div></li>
<li class="g-c g-merge"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">merge → main</p><a class="btn btn-primary" id="sb-cta" href="${rel}${s.cta}">Start this project ${icon.right}</a></div></li>
</ol>
</div>
</div>
<script type="application/json" id="sb-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div></section>`;
}
function merge(rel) {
  return `<section class="merge" id="start" aria-labelledby="mg"><div class="wrap">
${ch('05', 'merge', 'Your project')}
<svg class="merge-art" viewBox="0 0 400 520" aria-hidden="true" focusable="false"><path class="ma-main" d="M120 0V520"/><path class="ma-br" d="M120 70C120 150 280 150 280 230V330C280 410 120 410 120 480"/><circle cx="120" cy="70" r="11"/><circle class="o" cx="280" cy="230" r="9"/><circle class="o" cx="280" cy="280" r="9"/><circle class="o" cx="280" cy="330" r="9"/><circle class="m" cx="120" cy="480" r="17"/><text x="300" y="234">scope</text><text x="300" y="284">build</text><text x="300" y="334">demo</text><text x="146" y="486">live</text></svg>
<h2 id="mg" class="merge-t">Let’s build <span>it.</span></h2>
<p class="avail"><span class="live-dot" aria-hidden="true"></span>${esc(site.availability)}</p>
<div class="paths">
<a class="path" href="${rel}contact/#quote"><span class="path-k mono">A</span><span class="path-t">Send a project brief</span><span class="path-d">Four quick steps: what, when, budget, idea. You get a plan, the closest thing I’ve built, and a fixed quote after a scoping call.</span><span class="path-go">${icon.right}</span></a>
<a class="path" href="${rel}contact/#call"><span class="path-k mono">B</span><span class="path-t">Request a scoping call</span><span class="path-d">Pick the days and the time of day that suit you (Eastern Time). It opens as a ready-to-send DM.</span><span class="path-go">${icon.right}</span></a>
</div>
<div class="merge-direct">${site.email ? `<a class="btn btn-ghost-inv" href="mailto:${esc(site.email)}?subject=Project%20inquiry">${icon.mail} Email me</a>` : ''}<a class="btn btn-ghost-inv" href="${esc(dmHref())}" target="_blank" rel="noopener">${icon.x} ${esc(xLabel)}</a>${site.elevenAgentId ? `<button type="button" class="btn btn-ghost-inv" id="ask" data-open-agent>${icon.mic} Ask my portfolio</button>` : ''}</div>
${site.elevenAgentId ? `<p class="fine inv">Ask my portfolio is a voice guide that knows every project here. ${askFine}</p>` : ''}
</div></section>`;
}
const chapters = [['top', '00', 'start'], ['about', '01', 'init'], ['work', '02', 'proof'], ['shiplog', '03', 'log'], ['services', '04', 'branch'], ['start', '05', 'merge']];
function index() {
  const rel = '';
  return head({ title: site.title, desc: site.description, rel, url: site.baseUrl + '/', og: 'home', active: 'home', extraHead: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: site.name, url: site.baseUrl + '/', homeLocation: { '@type': 'Place', name: site.location }, sameAs: [site.github, xUrl] })}</script>` }) + `
<nav class="rail" aria-label="Page chapters"><ol>${chapters.map(([id, n, w]) => `<li><a href="#${id}" data-ch="${id}"><i aria-hidden="true"></i><span class="mono">${n} ${w}</span></a></li>`).join('')}</ol></nav>
<main id="main" class="home">
${hero(rel)}
${manifesto(rel)}
${reel(rel)}
${logSec(rel)}
${planner(rel)}
${merge(rel)}
<script type="application/json" id="yr-data">${yearData()}</script>
</main>` + foot(rel);
}
// ---- sub-page sections ----
function secWork(rel, h = 'h2') {
  const counts = Object.fromEntries(categories.map(c => [c.id, projects.filter(p => p.cats.includes(c.id)).length]));
  return `<section id="work" class="windex" aria-labelledby="wk"><div class="wrap">
<div class="page-head">${ch('02', 'proof', 'Selected work')}${H(h, 'wk', 'page-t', 'Seven products. Ready to explore.')}
<p class="lede">Filter by what you need built. Each case study walks through the product itself: the screens, the core flow, the architecture, the key decisions and the results.</p></div>
<div class="work-bar"><div class="filters" role="group" aria-label="Filter projects"><button class="chip" data-filter="all" aria-pressed="true">All <span class="c">${projects.length}</span></button>${categories.map(c => `<button class="chip" data-filter="${c.id}" aria-pressed="false">${esc(c.short)} <span class="c">${counts[c.id]}</span></button>`).join('')}</div>
<ul class="legend-row" aria-label="What the status labels mean">${legend.map(([t, l, d]) => `<li><span class="pill ${t}">${l}</span><span>${d}</span></li>`).join('')}</ul></div>
<p id="filter-status" class="sr" aria-live="polite"></p>${h === 'h1' ? '<h2 class="sr">All projects</h2>' : ''}
<ol class="wl">${projects.map((p, i) => `<li class="card" data-cats="${p.cats.join(' ')}" style="--acc:${p.accent}"><a href="${rel}work/${p.slug}/" data-vt="${p.slug}">
<span class="wl-n mono">${pad2(i + 1)}</span>
<span class="wl-main"><span class="wl-name">${esc(p.name)}</span><span class="wl-meta">${recogPills(p).replace(/<\/?div[^>]*>/g, '')}<span class="mono wl-cat">${esc(catShort(p))}</span></span>
<span class="wl-line">${esc(p.card)}</span>${i === 0 ? `<span class="wl-extra">Powered by its own engine: 55 contracts on Monad mainnet, 92 test files and a team of 9 AI security agents.</span>` : ''}
<span class="wl-tags">${p.stack.slice(0, 4).map(s => `<span class="tag">${esc(s)}</span>`).join('')}</span></span>
<span class="wl-thumb"><img src="${rel}assets/img/${small320[p.slug]}" alt="${esc(p.name)} on a phone" width="560" height="1212" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></span>
<span class="wl-go mono">Case study ${icon.right}<span class="wl-cta">${esc(p.cardCta || 'Explore')} ↗</span></span>
</a></li>`).join('')}</ol>
</div></section>`;
}
function secCaps(rel, h = 'h2') {
  return `<section id="capabilities" class="caps" aria-labelledby="cp"><div class="wrap">
<div class="page-head">${ch('04', 'branch', 'Capabilities')}${H(h, 'cp', h === 'h1' ? 'page-t' : 'h2', 'What I can build for you.')}
<p class="lede">Real outcomes, each one backed by a project you can open today.</p></div>
${h === 'h1' ? '<h2 class="sr">Outcomes I build</h2>' : ''}<ol class="caps-list">${capabilities.map((c, i) => `<li class="cap rv"><span class="cap-n mono">${pad2(i + 1)}</span><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p><p class="cap-proof"><span class="mono">proof</span>${c.proof.map(sl => { const pp = projects.find(p => p.slug === sl); return `<a href="${rel}work/${sl}/" style="--acc:${pp.accent}"><i aria-hidden="true"></i>${esc(pp.name)}</a>`; }).join('')}</p></li>`).join('')}</ol>
</div></section>`;
}
function processList() {
  return `<ol class="g-list g-static">${steps.map(([t, d], i) => `<li class="g-c"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">${pad2(i + 1)}</p><h3>${esc(t)}</h3><p>${esc(d)}</p></div></li>`).join('')}<li class="g-c g-merge"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">merge → main</p><p>Your live link, on your domain, with code you own.</p></div></li></ol>`;
}
function secProcess() {
  return `<section id="process" class="process" aria-labelledby="pr"><div class="wrap two">
<div><p class="kicker mono">How working with me works</p><h2 id="pr" class="h2">Four steps. No surprises.</h2>
<p class="lede">You always know what’s being built, what it costs and when you’ll see it next.</p>
<div class="pricing"><p class="mono kicker">How pricing works</p><ul><li>${icon.check}<span>Fixed quote after a scoping call</span></li><li>${icon.check}<span>Billed by milestone</span></li><li>${icon.check}<span>Weekly demos, live or recorded</span></li><li>${icon.check}<span>Retainer or hourly for ongoing or open-ended work</span></li></ul></div></div>
${processList()}
</div></section>`;
}
function secOffers(rel) {
  return `<section id="offers" class="offers-sec" aria-labelledby="of"><div class="wrap">
<div class="sec-head"><p class="kicker mono">Work with me</p><h2 id="of" class="h2">Pick a starting point. Or bring your own.</h2>
<p class="lede">Every package ends with a live link and code you own. Have something different in mind? Tell me the idea and the deadline.</p></div>
<ol class="offers">${offers.map((o, i) => `<li class="offer rv" id="offer-${o.id}"><span class="offer-n mono">${pad2(i + 1)}</span><div class="offer-main"><h3>${esc(o.name)}</h3><p class="pitch">${esc(o.pitch)}</p><p class="proof">${o.proofLinks.reduce((h, sl) => { const n = projects.find(p => p.slug === sl).name; return h.replace(esc(n), `<a href="${rel}work/${sl}/">${esc(n)}</a>`); }, esc(o.proof))}</p></div><ul class="offer-out">${o.outcomes.map(x => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul><div class="offer-foot"><span class="price mono">${esc(priceFor(o.id))}</span><a class="btn btn-sm btn-ghost" href="${rel}contact/?offer=${o.id}" data-offer="${o.id}">Start this ${icon.right}</a></div></li>`).join('')}</ol>
</div></section>`;
}
function secFaq() {
  return `<section id="faq" class="faq-sec" aria-labelledby="fq"><div class="wrap two">
<div><p class="kicker mono">FAQ</p><h2 id="fq" class="h2">Straight answers.</h2><p class="lede">Anything else? Ask in your message and I’ll answer it.</p></div>
<div class="faq">${faq.map(([q, a]) => `<details class="qa"><summary>${esc(q)}<span class="plus" aria-hidden="true"></span></summary><p>${esc(a)}</p></details>`).join('')}</div>
</div></section>`;
}
function secAbout(rel, h = 'h2') {
  return `<section id="about" class="about" aria-labelledby="ab"><div class="wrap">
<div class="page-head">${ch('01', 'init', 'About')}${H(h, 'ab', 'page-t', esc(about.heading))}</div>
<div class="about-grid">
<div class="about-mark">${site.photo ? `<img src="${esc(site.photo)}" alt="Andrew Garretson" width="560" height="560" loading="lazy" decoding="async">` : `<div class="monogram" role="img" aria-label="Andrew Garretson monogram"><span>AG</span><i aria-hidden="true"></i></div>`}</div>
<div>${about.body.map((b, i) => `<p class="${i ? 'about-p' : 'about-lead'}">${esc(b)}</p>`).join('')}
<dl class="about-facts"><div><dt class="mono">Based</dt><dd>Michigan, USA · Eastern Time</dd></div><div><dt class="mono">Works</dt><dd>Remotely, hands-on, with weekly demos (live or recorded)</dd></div><div><dt class="mono">Builds</dt><dd>Apps · AI &amp; voice · Games · Web3</dd></div></dl>
<div class="socials">${projects.filter(p => p.x).map(p => `<a class="btn btn-sm btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>`).join('')}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a></div>
</div></div>
<div class="stack-strip"><p class="kicker mono">Built with</p><ul class="stack-list">${TECH.map(t => `<li>${t}</li>`).join('')}</ul></div>
<div class="about-how"><p class="kicker mono">How I work</p>${processList()}</div>
</div></section>`;
}
function secAsk() {
  if (!site.elevenAgentId) return '';
  return `<section id="ask" aria-labelledby="ak" class="ask-sec"><div class="wrap"><div class="ask">
<div><p class="kicker mono">Ask my portfolio</p><h2 id="ak" class="h2">Talk to my work.</h2>
<p class="lede">A voice guide that knows every project here. Describe what you want built and it points you to the closest thing I’ve built.</p>
<ul class="prompts" aria-label="Things to ask">${askPrompts.map(x => `<li>${x}</li>`).join('')}</ul>
<button type="button" class="btn btn-primary" data-open-agent>${icon.mic} Start a voice chat</button><p class="fine">${askFine}</p>
</div><div class="orb" aria-hidden="true"><i></i><i></i><i></i></div></div></div></section>`;
}
function secShiplog(rel, h = 'h2') {
  const tl = milestones.map(([d, n, t]) => `<li class="${d > nyDate(BUILD.toISOString()) ? 'future' : ''}"><span class="tl-node" aria-hidden="true"></span><time class="mono" datetime="${d}">${fmt(d)}</time><strong>${esc(n)}</strong> <span>${esc(t)}</span></li>`).join('');
  return `<section id="shiplog" class="shiplog" aria-labelledby="sl"><div class="wrap">
<div class="page-head">${ch('03', 'log', 'Ship log · 2026')}${H(h, 'sl', 'page-t', 'Consistency you can check.')}
<p class="lede">Every square is a day with commits in 2026, straight from my GitHub, in Eastern Time (Jan 1 to ${fmt(year.to, { month: 'short', day: 'numeric' })}). Automated bot commits are left out, and private repos show as counts and dates only.</p></div>
<div class="log-grid2">${ringFig(rel, true)}<div>${statRow()}<p class="heat-note mono">${total.toLocaleString()} commits in total · ${portfolioTotal.toLocaleString()} in these projects · ${otherN.toLocaleString()} other work</p></div></div>
<div class="log">
<div class="heat-board">
  <div class="heat-dows mono" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
  <div class="heat-scroll" tabindex="0" role="region" aria-label="Commit heatmap for 2026, scrollable">
    <div class="heat-months mono" aria-hidden="true" style="grid-template-columns:repeat(${weeks}, var(--heat))">${monthRow}</div>
    <div class="heat" role="img" aria-label="Commits on ${activeDays} days from January 1 to ${fmt(year.to, { month: 'long', day: 'numeric', year: 'numeric' })}">${heatCells}</div>
  </div>
</div>
<div class="heat-foot"><div class="legend mono" aria-hidden="true">Less <i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i> More</div><p class="mono heat-tip">Tap a day to open it in the log</p></div>
<div class="log-grid"><div><p class="kicker mono">By month</p><div class="months" role="group" aria-label="Commits by month, 2026">${monthBars}</div>
<p class="kicker mono" style="margin-top:32px">By project</p><div class="bars">${bars(rel)}</div></div>
<div><p class="kicker mono">Milestones</p><ol class="timeline">${tl}</ol></div></div>
<details class="daylog-wrap" id="daylog"><summary><span>Show the day-by-day log</span><span class="m mono">${year.days.length} days · newest first</span></summary>
<p class="m mono" id="log-status" aria-live="polite">${year.days.length} days with commits · newest first</p>
<div class="filters log-filters" role="group" aria-label="Filter the day log by project">${logFilters}</div>
<div class="daylog" tabindex="0" role="region" aria-label="Day-by-day commit log">${dayLog}</div>
</details>
</div></div>
<script type="application/json" id="yr-data">${yearData()}</script></section>`;
}
// ---- contact: quote flow + scoping-call request ----
function briefForm() {
  const radio = (name, val, label, extra = '') => `<label class="opt"><input type="radio" name="${name}" value="${esc(val)}"${extra}><span>${esc(label)}</span></label>`;
  return `<form class="brief flow" id="brief" novalidate data-xid="${esc(xUserId || '')}" data-xurl="${esc(xUrl)}" data-email="${esc(site.email || '')}">
<ol class="flow-steps mono" aria-hidden="true"><li class="on"><i></i>What</li><li><i></i>When</li><li><i></i>Idea</li><li><i></i>Review</li></ol>
<fieldset class="fs on" data-step="0"><legend>What are we building?</legend>
<div class="opts">${offers.map(o => radio('need', o.name, o.name, ` data-offer="${o.id}"`)).join('')}${radio('need', 'Something else', 'Something else')}</div></fieldset>
<fieldset class="fs" data-step="1"><legend>When do you need it?</legend>
<div class="opts">${['As soon as possible', 'In the next month', 'In 1–3 months', 'Just exploring'].map(x => radio('when', x, x)).join('')}</div>
<label class="field">Budget <span class="optl">(optional)</span><input name="budget" placeholder="e.g. a rough range"></label></fieldset>
<fieldset class="fs" data-step="2"><legend>Tell me about it</legend>
<label class="field">Your name<input name="name" autocomplete="name" placeholder="Jane from Acme"></label>
<label class="field">The idea, in a few lines<textarea name="idea" rows="4" placeholder="What it should do, who it’s for, and any links."></textarea></label></fieldset>
<fieldset class="fs" data-step="3"><legend>Review and send</legend>
<pre class="review mono" id="brief-review" aria-live="polite">Hi Andrew, I found your portfolio.</pre>
<div class="brief-actions">${site.email ? `<button type="submit" class="btn btn-primary" data-via="email">${icon.mail} Send by email</button>` : ''}<button type="submit" class="btn ${site.email ? 'btn-ghost' : 'btn-primary'}" data-via="x">${icon.x} Send as a DM on X</button></div>
<p class="fine" id="brief-note">Opens ${site.email ? 'your email app or ' : ''}X with your message ready to go. You stay in control: press send when it looks right.</p></fieldset>
<div class="flow-nav"><button type="button" class="btn btn-ghost btn-sm" data-flow="back">Back</button><button type="button" class="btn btn-ink btn-sm" data-flow="next">Next ${icon.right}</button></div>
</form>`;
}
function callForm() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  return `<form class="callf" id="call-form" novalidate data-xid="${esc(xUserId || '')}" data-xurl="${esc(xUrl)}">
<fieldset><legend>Days that suit you</legend><div class="opts days">${days.map(d => `<label class="opt"><input type="checkbox" name="day" value="${d}"><span>${d}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>Time of day <span class="optl">(Eastern Time)</span></legend><div class="opts">${['Morning', 'Afternoon', 'Evening'].map(t => `<label class="opt"><input type="radio" name="slot" value="${t}"><span>${t}</span></label>`).join('')}</div></fieldset>
<label class="field">Your name<input name="name" autocomplete="name" placeholder="Jane from Acme"></label>
<label class="field">What’s it about? <span class="optl">(one line)</span><input name="topic" placeholder="e.g. a booking app for my studio"></label>
<button type="submit" class="btn btn-primary">${icon.x} Request the call by DM</button>
<p class="fine" id="call-note">Opens a DM on X with your request filled in. I’ll reply to confirm a time.</p>
</form>`;
}
function secContact(rel, h = 'h2') {
  return `<section id="contact" class="contact" aria-labelledby="ct"><div class="wrap">
<div class="contact-head">${ch('05', 'merge', 'Start a project')}${H(h, 'ct', 'page-t merge-t', 'Let’s build <span>it.</span>')}
<p class="lede">Tell me what you want to build, when you need it and a rough budget. I’ll come back with a plan and the closest thing I’ve already built.</p>
<p class="avail"><span class="live-dot" aria-hidden="true"></span>${esc(site.availability)}</p></div>
<div class="contact-grid">
<div class="panel" id="quote"><p class="panel-k mono">A · Project brief</p><h2 class="panel-t">Get a plan and a fixed quote</h2>${briefForm()}</div>
<div class="panel alt" id="call"><p class="panel-k mono">B · Scoping call</p><h2 class="panel-t">Request a scoping call</h2><p class="panel-d">We talk through your idea, your users and your deadline. You leave with a clear next step.</p>${callForm()}</div>
</div>
<div class="direct"><p class="kicker mono">Or reach me directly</p><div class="cta-row">${contactButtons(rel, { ghost: true })}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a>${site.elevenAgentId ? `<button type="button" class="btn btn-sm btn-ghost" data-open-agent>${icon.mic} Ask my portfolio</button>` : ''}</div></div>
</div></section>`;
}
function subPage({ slug, title, desc, og, crumb, body, active }) {
  const rel = '../';
  return head({ title, desc, rel, url: `${site.baseUrl}/${slug}/`, og, active }) + `
<main id="main" class="sub sub-${slug}">
<div class="wrap sub-crumbs"><p class="crumbs mono"><a href="${rel}">← Home</a> <span aria-hidden="true">/</span> ${esc(crumb)}</p></div>
${body}
</main>` + foot(rel);
}
const subCta = (rel) => `<section class="sub-cta"><div class="wrap"><p class="sub-cta-t">Ready when you are.</p><div class="cta-row"><a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a><a class="btn btn-ghost" href="${rel}work/">See the work</a></div></div></section>`;
const subPages = () => {
  const rel = '../';
  return [
    { slug: 'work', title: 'Work · Andrew Garretson', desc: 'Seven products with live links: installable web apps, AI and voice assistants, games and blockchain products. Filter by what you need built and open any case study.', og: 'work', crumb: 'Work', active: 'work', body: secWork(rel, 'h1') },
    { slug: 'services', title: 'Services, packages and process · Andrew Garretson', desc: 'What I can build for you, the packages, how pricing works (fixed quote after a scoping call, milestone billing, weekly demos), the four-step process and straight answers.', og: 'services', crumb: 'Services', active: 'services', body: secCaps(rel, 'h1') + secOffers(rel) + secProcess() + secFaq() + subCta(rel) },
    { slug: 'ship-log', title: 'Ship log 2026 · Andrew Garretson', desc: `Every day with commits in 2026, straight from GitHub: ${activeDays} build days, a ${year.longestStreak}-day streak, monthly totals and the full day-by-day log.`, og: 'ship-log', crumb: 'Ship log', active: 'ship-log', body: secShiplog(rel, 'h1') },
    { slug: 'about', title: 'About · Andrew Garretson', desc: 'Michigan-based product builder. One owner from the first sketch to the live link: design, code, contracts and launch.', og: 'about', crumb: 'About', active: 'about', body: secAbout(rel, 'h1') + secAsk() + subCta(rel) },
    { slug: 'contact', title: 'Start a project · Andrew Garretson', desc: 'Tell me what you want to build, when you need it and a rough budget. I’ll come back with a plan and the closest thing I’ve already built.', og: 'contact', crumb: 'Start a project', active: 'contact', body: secContact(rel, 'h1') },
  ];
};
// ---- case study: interactive illustrations (grounded in each project's documented flow) ----
const TRY = {
  sntry: { t: 'One person, one wallet, one badge.', intro: 'Every holder on Sntry.Fun is a verified person. Walk the rule the contracts enforce:',
    steps: ['Connect a wallet', 'Verify you’re a person: it costs nothing beyond gas', 'Badge issued: buying, creating and receiving unlocked', 'Send coins to a wallet with no badge: the transfer is refused', 'That wallet verifies, and the coins arrive. Every holder is a verified person'],
    vis: `<div class="tv-wallets"><div class="tv-w" data-w="a"><span class="mono">Wallet A</span><b>Not verified</b></div><div class="tv-coin" aria-hidden="true">●</div><div class="tv-w" data-w="b"><span class="mono">Wallet B</span><b>Not verified</b></div></div>`,
    acts: [['run', 'Run the flow'], ['reset', 'Reset']] },
  onair: { t: 'See the call. Yes or No. Hold to confirm.', intro: 'The core loop of Onair, from the stream to a verdict anyone can replay:',
    steps: ['A 30-second call opens on what happens next in the stream', 'Pick Yes or No', 'Hold to confirm: the call is placed fee-free in a MagicBlock ephemeral rollup', 'Every 2 seconds a stream frame is hashed into a Merkle root posted on chain', 'Verdict, with the 12-second clip behind it that anyone can replay'],
    vis: `<div class="tv-air"><p class="tv-bug mono"><i></i>ON AIR</p><p class="tv-q">Will the next attempt land?</p><div class="tv-yn"><button type="button" class="tv-btn" data-pick="Yes">Yes</button><button type="button" class="tv-btn" data-pick="No">No</button></div><button type="button" class="tv-hold" data-hold disabled><span class="tv-ring" aria-hidden="true"></span><span class="tv-hold-t">Hold to confirm</span></button><p class="tv-clock mono" aria-live="polite">0:30</p><div class="tv-frames" aria-hidden="true">${'<i></i>'.repeat(15)}</div></div>`,
    acts: [['reset', 'Reset']], note: 'The countdown runs 6× faster here, and the outcome is random.' },
  'oath-table': { t: 'Dice you can check.', intro: 'Oath Table rolls every die on the server from a committed seed, and anyone can verify the rolls afterwards at /verify. Here is the same commit-then-reveal idea, running in your browser with SHA-256:',
    steps: ['The table commits to a secret seed and shows its fingerprint first', 'Every die is rolled from that seed', 'Afterwards the seed is revealed, and anyone can recompute every roll'],
    vis: `<div class="tv-dice"><p class="mono tv-commit">Commitment <span data-commit>…</span></p><div class="tv-die" aria-live="polite"><b data-die>d20</b></div><p class="mono tv-rolls" data-rolls>No rolls yet</p><p class="mono tv-verify" data-verify></p></div>`,
    acts: [['roll', 'Roll a d20'], ['verify', 'Reveal and verify'], ['reset', 'New seed']] },
  heirloom: { t: 'Run Q-Day on the vault.', intro: 'Heirloom’s built-in drill attacks the vault with the owner’s own classical key. Try it:',
    steps: ['The owner’s ML-DSA-87 key stays on the phone and signs every action', 'Q-Day: an attacker holds the owner’s classical key', 'The vault asks QoreChain’s pqcVerify precompile for a post-quantum signature: rejected, nothing moves', 'Control run: the drill proves it catches a real failure'],
    vis: `<div class="tv-vault"><p class="mono">QDMVault</p><b data-vault>Locked to a lattice</b><span class="mono tv-sig">ML-DSA-87 · 4,627-byte signatures</span><ol class="tv-log mono" data-log aria-live="polite"></ol></div>`,
    acts: [['qday', 'Run Q-Day'], ['control', 'Control run'], ['reset', 'Reset']] },
  lastword: { t: 'Stop the heartbeat.', intro: 'LastWord waits for your phone’s heartbeat. When it stops, the estate settles itself:',
    steps: ['Your phone’s pulse key sends heartbeats, and nothing more', 'The heartbeats stop and the deadline passes', 'The keeper runs (every 20 minutes) and settles the vault', 'Heirs paid on NEAR; they sign nothing', 'Payouts on Base, Monad and Solana test networks, signed by NEAR’s MPC network', 'Your AI agent’s spending key is deleted'],
    vis: `<div class="tv-ecg"><svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><path class="ecg-base" d="M0 40h40l8-22 10 44 8-30 6 8h50l8-22 10 44 8-30 6 8h50l8-22 10 44 8-30 6 8h22"/><path class="ecg-line" pathLength="100" d="M0 40h40l8-22 10 44 8-30 6 8h50l8-22 10 44 8-30 6 8h50l8-22 10 44 8-30 6 8h22"/><path class="ecg-flat" d="M0 40h300"/></svg><p class="mono tv-pulse" aria-live="polite">Pulse · heartbeat received</p></div><ul class="tv-pay"><li data-pay="0">NEAR</li><li data-pay="1">Base</li><li data-pay="2">Monad</li><li data-pay="3">Solana</li><li data-pay="4" class="key">Agent key</li></ul><button type="button" class="tv-hold" data-hold><span class="tv-ring" aria-hidden="true"></span><span class="tv-hold-t">Hold to stop your heartbeat</span></button>`,
    acts: [['reset', 'Restart the heartbeat']], note: 'Time is compressed: the deadline and the 20-minute keeper run take seconds here.' },
  'driven-grow': { t: 'No signal? Keep working.', intro: 'Staff submit work anywhere in the building. The offline outbox makes sure nothing is lost:',
    steps: ['Submit work anywhere in the building', 'No signal: it waits in the offline outbox on the phone', 'Signal returns: the outbox sends it, nothing lost'],
    vis: `<div class="tv-phone"><label class="tv-sig"><input type="checkbox" data-signal checked> <span class="mono">Signal</span></label><div class="tv-tasks"><button type="button" class="tv-btn" data-task="Physical count, bin A-12">Log a count</button><button type="button" class="tv-btn" data-task="End-of-shift report">Shift report</button><button type="button" class="tv-btn" data-task="Delivery received">Receive delivery</button></div><p class="mono tv-k">Outbox</p><ul class="tv-q" data-out aria-live="polite"><li class="empty">Empty</li></ul><p class="mono tv-k">Sent</p><ul class="tv-q" data-sent><li class="empty">Nothing yet</li></ul></div>`,
    acts: [['reset', 'Reset']], note: 'Turn the signal off, submit a few things, then turn it back on.' },
  civicard: { t: 'A receipt on every line.', intro: 'Every fact on Civicard carries its source. Tap a badge on this example profile:',
    steps: ['Tap any badge to see its source', 'See when it was fetched, and the archived copy', 'A source outside the allow-list of official domains is rejected by the database itself', 'AI drafts the explanations; a human editor approves every one before it publishes'],
    vis: `<div class="tv-prof"><p class="mono">Example profile</p><ul><li>Roll-call vote <button type="button" class="tv-badge" data-src="clerk.house.gov">source</button></li><li>Sponsored bill <button type="button" class="tv-badge" data-src="congress.gov">source</button></li><li>Campaign money <button type="button" class="tv-badge" data-src="fec.gov">source</button></li></ul><div class="tv-receipt mono" data-receipt aria-live="polite">Tap a badge</div></div>`,
    acts: [['bad', 'Try an off-list source'], ['reset', 'Reset']], note: 'Example receipt: the layout of a real one, not a specific record.' },
};
function tryIt(p) {
  const c = TRY[p.slug]; if (!c) return '';
  return `<section class="try" id="try" data-try="${p.slug}" aria-labelledby="try-h"><div class="wrap">
${ch('03', 'try', 'The core flow')}
<div class="try-grid"><div><h2 id="try-h" class="h2">${esc(c.t)}</h2><p class="lede">${esc(c.intro)}</p>
<ol class="try-steps">${c.steps.map((s, i) => `<li data-s="${i}"><span class="mono">${pad2(i + 1)}</span>${esc(s)}</li>`).join('')}</ol></div>
<div class="try-box"><div class="try-vis">${c.vis}</div><div class="try-ctl">${c.acts.map(([a, l], i) => `<button type="button" class="btn btn-sm ${i ? 'btn-ghost-inv' : 'btn-acc'}" data-act="${a}">${esc(l)}</button>`).join('')}</div>
<p class="try-fine mono">Interactive illustration of how ${esc(p.name)} works. It runs entirely in your browser and touches no live contract or data.${c.note ? ' ' + esc(c.note) : ''}</p></div></div>
</div></section>`;
}
function archDiagram(p) {
  const n = p.arch.length;
  return `<ol class="arch" style="--n:${n}" aria-label="${esc(p.name)} architecture: ${esc(p.arch.map(([t, items]) => `${t} (${items.join(', ')})`).join(', then '))}">${p.arch.map(([t, items], i) => `<li class="arch-node"><span class="arch-dot" aria-hidden="true"></span><span class="arch-i mono">${pad2(i + 1)}</span><b>${esc(t)}</b>${items.map(x => `<span>${esc(x)}</span>`).join('')}</li>`).join('')}</ol>`;
}
function caseStudy(p, i) {
  const rel = '../../'; const m = man[p.slug];
  const prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length];
  const heroImg = pic(m.hero, '(min-width:1200px) 760px, (min-width:960px) 60vw, 92vw', `${p.name} on desktop`, '', true).html(rel);
  const phoneImg = `<img src="${phoneSrc(p.slug, rel)}" srcset="${phoneSet(p.slug, rel)}" sizes="(min-width:960px) 240px, 34vw" alt="${esc(p.name)} on a phone" width="560" height="1212" decoding="async">`;
  const tap = m.embed
    ? `<button type="button" class="tap" data-embed="${esc(m.embed)}" data-title="${esc(p.name)} live demo"><span class="play">${icon.play}</span>Tap to try it live<small>loads the real app in this phone</small></button>`
    : `<a class="tap" href="${esc(p.live)}" target="_blank" rel="noopener"><span class="play">${icon.arrow}</span>Open it live<small>${esc(p.liveLabel)}</small></a>`;
  const g = m.gallery;
  const frame = (x) => x.kind === 'd'
    ? `<div class="browser"><div class="bar3"><i></i><i></i><i></i></div>${pic(x.img, '(min-width:960px) 760px, 92vw', x.cap).html(rel)}</div>`
    : `<div class="dev"><div class="dev-screen">${pic(x.img, '(min-width:960px) 280px, 52vw', x.cap).html(rel)}</div><span class="dev-island" aria-hidden="true"></span></div>`;
  const walk = `<section class="walk" id="walk" style="--n:${g.length}" aria-labelledby="wt">
<div class="walk-stage"><div class="wrap walk-head">${ch('02', 'walk', 'Screen by screen')}<h2 id="wt" class="h2">Walk through ${esc(p.name)}.</h2>
<ol class="walk-ticks" aria-label="Jump to a screen">${g.map((x, k) => `<li><button type="button" data-go="${k}" aria-label="Screen ${k + 1}: ${esc(x.cap)}"><i></i></button></li>`).join('')}</ol></div>
<div class="wrap walk-steps">${g.map((x, k) => `<figure class="ws ws-${x.kind}${k ? '' : ' on'}" data-i="${k}"><div class="ws-frame"><div class="ws-box">${frame(x)}<span class="ws-pin mono" aria-hidden="true">${k + 1}</span></div></div><figcaption class="ws-call"><span class="ws-n mono">${pad2(k + 1)} / ${pad2(g.length)}</span><span class="ws-t">${esc(x.cap)}</span></figcaption></figure>`).join('')}</div></div>
<div class="wrap"><p class="fine walk-fine">Captured from the live product on Dec 4–5, 2026. Launch graphics come from the project’s X account.</p></div></section>`;
  const video = fs.existsSync(`site/assets/video/${p.video}.mp4`) && p.video ? `<section class="cs-sec"><div class="wrap"><p class="kicker mono">In motion</p><h2 class="h2">The launch clip.</h2><div class="vid"><video muted loop playsinline preload="none" data-autoplay data-src="${rel}assets/video/${p.video}.mp4" poster="${rel}assets/video/${p.video}.jpg" width="960" height="540" aria-label="${esc(p.name)} launch clip"></video></div><p class="fine">10-second launch clip made for ${p.x ? '@' + p.x : 'the project'} on X.</p></div></section>` : '';
  const links = [[p.ctaLabel || 'Try it live', p.live], ...(p.extraLinks || []), ...(p.x ? [[`@${p.x} on X`, `https://x.com/${p.x}`]] : []), ...(p.repo ? [['Source code', p.repo]] : [])];
  const r = perRepo[p.slug];
  let engine = '';
  if (p.slug === 'sntry') {
    const ae = man['apex-fun'];
    const eg = ae.gallery.slice(0, 2).map(x => `<figure>${pic(x.img, '(min-width:820px) 600px, 100vw', x.cap).html(rel)}<figcaption>${esc(x.cap)}</figcaption></figure>`).join('');
    engine = `<section class="cs-sec engine" id="engine"><div class="wrap"><p class="kicker mono">Under the hood</p><h2 class="h2">The engine: apex.fun</h2><p class="lede">${esc(sntryEngine.intro)}</p>
<dl class="spec-nums">${sntryEngine.facts.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<ol class="built">${sntryEngine.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol>
<div class="tags">${sntryEngine.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="engine-gallery">${eg}</div><p class="fine">Figures counted from the engine’s repo on Dec 5, 2026. The engine (apex.fun) ships as Sntry.Fun.</p></div></section>`;
  }
  return head({ active: 'work', title: `${p.name} — case study · Andrew Garretson`, desc: `${p.card} A case study by Andrew Garretson.`, rel, url: `${site.baseUrl}/work/${p.slug}/`, og: p.slug, accent: p.accent }) + `
<main id="main" class="cs" style="--acc:${p.accent};--acc-t:${mixWhite(p.accent, 0.3)}">
<section class="stage" aria-labelledby="cs-h"><div class="stage-glow" aria-hidden="true"></div><div class="wrap">
<p class="crumbs mono"><a href="${rel}work/">← All work</a> <span aria-hidden="true">/</span> ${pad2(i + 1)} of ${pad2(projects.length)} · ${esc(catShort(p))}</p>
<div class="stage-grid"><div class="stage-copy">
${recogPills(p, true)}
<h1 class="cs-title" id="cs-h">${esc(p.name)}</h1>
<p class="lede">${esc(p.tagline)}</p>
${recogBlock(p)}
<div class="cta-row"><a class="btn btn-acc" href="${esc(p.live)}" target="_blank" rel="noopener">${esc(p.ctaLabel || 'Try it live')} ${icon.arrow}</a>${p.x ? `<a class="btn btn-ghost-inv" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>` : ''}${p.repo ? `<a class="btn btn-ghost-inv" href="${p.repo}" target="_blank" rel="noopener">${icon.gh} Code</a>` : ''}</div>
</div>
<div class="showcase"><div class="browser browser-lg"><div class="bar3"><i></i><i></i><i></i><span>${esc(p.liveLabel)}</span></div>${heroImg}</div><div class="phone-demo"><div class="dev" style="view-transition-name:vt-dev"><div class="dev-screen">${phoneImg}${tap}</div><span class="dev-island" aria-hidden="true"></span></div></div></div>
</div>
<dl class="facts">${p.facts.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
</div></section>
<section class="spec" aria-labelledby="sp-h"><div class="wrap">
${ch('01', 'spec', 'At a glance')}<h2 id="sp-h" class="sr">Project details</h2>
<div class="spec-grid">
<div class="spec-big"><div><p class="k mono">What it is</p><p>${esc(p.what)}</p></div><div><p class="k mono">Who it’s for</p><p>${esc(p.who)}</p></div></div>
<dl class="spec-list">
<div><dt class="mono">My role</dt><dd>${esc(p.role)}</dd></div>
<div><dt class="mono">Timeline</dt><dd>${esc(p.when)}${r && r.last ? `<span class="fine" data-ago="${r.last}">latest commit ${fmt(nyDate(r.last))}</span>` : ''}</dd></div>
<div><dt class="mono">Stack</dt><dd><span class="tags">${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</span></dd></div>
<div><dt class="mono">Links</dt><dd class="links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(l)}</span><span aria-hidden="true">↗</span></a>`).join('')}</dd></div>
<div><dt class="mono">Code</dt><dd>${esc(p.repoNote)}</dd></div>
</dl></div></div></section>
${walk}
${tryIt(p)}
<section class="cs-sec story"><div class="wrap">${ch('04', 'why', 'Challenge and approach')}<div class="story-grid"><div><p class="kicker mono">The challenge</p><p class="story-p">${esc(p.problem)}</p></div><div><p class="kicker mono">The approach</p><p class="story-p">${esc(p.approach)}</p></div></div></div></section>
<section class="cs-sec"><div class="wrap">${ch('05', 'arch', 'Architecture')}<h2 class="h2">How it fits together</h2>${archDiagram(p)}</div></section>
<section class="cs-sec"><div class="wrap two">${'<div>' + ch('06', 'build', 'Standout features')}<h2 class="h2">What’s built</h2></div><ol class="built">${p.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol></div></section>
<section class="cs-sec edge"><div class="wrap"><p class="kicker mono">Why it’s impressive</p><h2 class="h2">The technical edge</h2><div class="standout">${p.standout.map(([t, d], k) => `<div class="so"><span class="mono">${pad2(k + 1)}</span><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div></div></section>
${engine}
<section class="cs-sec"><div class="wrap">${ch('07', 'calls', 'Key decisions')}<h2 class="h2">Smart calls</h2><div class="decisions">${p.decisions.map(([t, d]) => `<div class="decision"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div></div></section>
<section class="cs-sec"><div class="wrap two"><div>${ch('08', 'status', 'Results')}<h2 class="h2">Where it stands</h2><span class="pill ${p.status.tone}">${esc(p.status.label)}</span></div><div class="outcome"><ul>${p.outcome.map(o => `<li>${icon.check}<span>${esc(o)}</span></li>`).join('')}</ul><div class="next"><span class="next-k mono">What’s next ${icon.right}</span><p>${esc(p.next)}</p></div></div></div></section>
${video}
<section class="merge cs-cta"><div class="wrap"><p class="kicker mono inv">Your turn</p><h2 class="merge-t">Let’s build <span>yours.</span></h2><p class="lede inv">Love what ${esc(p.name)} does? I can design, build and launch something like it for you, with a fixed quote, milestone billing and weekly demos (live or recorded) all the way. ${esc(priceFor('default'))}.</p><div class="cta-row">${contactButtons(rel, { primaryToForm: true, label: 'Start a project' }).replace(/btn-ghost/g, 'btn-ghost-inv').replace('btn-primary', 'btn-paper')}</div></div></section>
<nav class="nextprev wrap" aria-label="More projects"><a href="${rel}work/${prev.slug}/" style="--acc:${prev.accent}"><small class="mono">← Previous</small><b>${esc(prev.name)}</b></a><a href="${rel}work/${next.slug}/" style="--acc:${next.accent}"><small class="mono">Next →</small><b>${esc(next.name)}</b></a></nav>
</main>` + foot(rel);
}

// ---- write ----
fs.rmSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'assets', 'fonts'), { recursive: true });
const minCss = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
fs.writeFileSync(path.join(ROOT, 'assets', 'style.css'), minCss(fs.readFileSync('src/static/fonts.css', 'utf8') + '\n' + fs.readFileSync('src/static/style.css', 'utf8')));
fs.copyFileSync('src/static/app.js', path.join(ROOT, 'assets', 'app.js'));
for (const f of fs.readdirSync(path.join(ROOT, 'assets', 'fonts'))) fs.rmSync(path.join(ROOT, 'assets', 'fonts', f));
for (const f of ['bricolage-sub.woff2', 'jbmono-sub.woff2']) fs.copyFileSync(`src/static/fonts/${f}`, path.join(ROOT, 'assets', 'fonts', f));
for (const f of fs.readdirSync('src/static').filter(f => /^photo\./.test(f))) fs.copyFileSync(`src/static/${f}`, path.join(ROOT, 'assets', f));
for (const f of fs.readdirSync('src/static/img320').filter(f => f.endsWith('.webp'))) fs.copyFileSync(`src/static/img320/${f}`, path.join(ROOT, 'assets', 'img', f));
fs.writeFileSync(path.join(ROOT, 'assets', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#121014"/><circle cx="14" cy="32" r="5" fill="#2b3bff"/><text x="38" y="41" font-family="monospace" font-weight="700" font-size="22" text-anchor="middle" fill="#eeeae2">AG</text></svg>`);
fs.writeFileSync(path.join(ROOT, 'index.html'), index());
for (const sp of subPages()) { const d = path.join(ROOT, sp.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), subPage(sp)); }
projects.forEach((p, i) => { const d = path.join(ROOT, 'work', p.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), caseStudy(p, i)); });
fs.mkdirSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'work', 'apex-fun', 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>apex.fun is now part of the Sntry.Fun case study</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.baseUrl}/work/sntry/"><meta http-equiv="refresh" content="0; url=../sntry/#engine"><script>location.replace('../sntry/#engine')</script></head><body style="background:#eeeae2;color:#121014;font-family:system-ui;padding:40px"><p>apex.fun is the engine behind Sntry.Fun. <a style="color:#2b3bff" href="../sntry/#engine">Read it in the Sntry.Fun case study →</a></p></body></html>`);
fs.writeFileSync(path.join(ROOT, '404.html'), head({ title: 'Not found · Andrew Garretson', desc: site.description, rel: '/portfolio/', url: site.baseUrl + '/', og: 'home' }) + `<main id="main" class="sub"><section class="nf"><div class="wrap">${ch('404', 'detached HEAD', '')}<h1 class="page-t">Wrong turn. Great work ahead.</h1><div class="cta-row"><a class="btn btn-primary" href="/portfolio/">Explore the work ${icon.right}</a></div></div></section></main>` + foot('/portfolio/'));
fs.writeFileSync(path.join(ROOT, '.nojekyll'), '');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/work/', '/services/', '/ship-log/', '/about/', '/contact/', ...projects.map(p => `/work/${p.slug}/`)].map(u => `<url><loc>${site.baseUrl}${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('research/build-stats.json', JSON.stringify({ total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks, longestStreak: year.longestStreak, from: year.from, to: year.to, perRepo, perSlug, monthly: year.monthly }, null, 1));
console.log('built', { total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks });
