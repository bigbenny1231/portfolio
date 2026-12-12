import fs from 'fs'; import path from 'path';
import { depth, principles } from './depth.mjs';
import { SNTRY, ONAIR, LASTWORD, HEIRLOOM } from './chains.mjs';
import { codeToHtml } from 'shiki';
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
    <span class="mh" aria-hidden="true"><span class="mh-f">${n.toLocaleString()}</span><span class="mh-s">${n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n}</span></span>
    <span class="col" aria-hidden="true"><span class="fill" style="--w:${h.toFixed(3)}"></span></span>
    <span class="ml">${name}<span class="sr"> 2026, ${n.toLocaleString()} commits</span></span>
  </button>`;
}).join('');
// v13 colour discipline: each product's brand colour (p.brand) appears only inside its product showcase (home reel, case-study stage + walkthrough).
// Everywhere else products use one harmonized data ramp derived from Merge Blue (cyan-blue -> violet), ordered by first 2026 commit.
const RAMP = { sntry: '#1F5FA0', 'driven-grow': '#2D54B8', 'oath-table': '#4A45C2', lastword: '#6640B8', civicard: '#8233A8', onair: '#9C2D8E', heirloom: '#B02A6E' };
for (const p of projects) { p.brand = p.brand || p.accent; p.accent = RAMP[p.slug] || '#4A45C2'; }
const slugMeta = Object.fromEntries(projects.map(p => [p.slug, { name: p.name, accent: p.accent, href: `work/${p.slug}/` }]));
slugMeta.other = { name: 'Other work', accent: '#8A8270', href: null };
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
  const col = k => k === 'fut' ? 'rgba(22,20,15,.10)' : k === 'zero' ? 'rgba(22,20,15,.22)' : slugMeta[k].accent;
  const order = ['fut', 'zero', ...SLUGS.filter(s => paths[s]).sort((a, b) => (perSlug[a] || 0) - (perSlug[b] || 0))];
  const labels = monthNames.map((m, i) => { const ang = ((new Date(Date.UTC(2026, i, 15)) - new Date(Date.UTC(2026, 0, 1))) / 864e5 / N) * 2 * Math.PI - Math.PI / 2; return `<text x="${(194 * Math.cos(ang)).toFixed(1)}" y="${(194 * Math.sin(ang) + 3).toFixed(1)}">${m}</text>`; }).join('');
  return `<svg class="ring-svg" viewBox="-208 -208 416 416" aria-hidden="true" focusable="false"><g class="ring-spokes"><circle r="205" fill="none" stroke="none"/>${order.filter(k => paths[k]).map(k => `<path d="${paths[k]}" stroke="${col(k)}"/>`).join('')}</g><circle class="ring-guide" r="${r0 - 6}"/><g class="ring-months">${labels}</g><path id="ring-hl" class="ring-hl" d=""/></svg>`;
}
function ringFig(rel, big = false) {
  return `<div class="ring-wrap${big ? ' big' : ''}">
<div class="ring" id="ring" tabindex="0" role="slider" aria-label="The year in commits: pick a day" aria-valuemin="1" aria-valuemax="${allDays.length}" aria-valuenow="${allDays.length}" aria-valuetext="${total.toLocaleString()} commits in 2026">${ringSvg()}
<div class="ring-c" aria-live="polite"><b id="ring-n">${total.toLocaleString()}</b><span id="ring-l">commits in 2026</span><small id="ring-d" class="mono">tap any day</small></div></div>
<ul class="ring-legend" aria-label="Commits by project">${barItems.map(({ slug, n, name, accent, href }) => `<li style="--c:${accent}">${href ? `<a href="${rel}${href}">` : '<span>'}<i aria-hidden="true"></i>${esc(name)} <span class="mono">${n.toLocaleString()}</span>${href ? '</a>' : '</span>'}</li>`).join('')}</ul>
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
function head({ title, desc, rel, url, og, accent = '#D23A16', extraHead = '', active = '', theme = 'paper' }) {
  return `<!doctype html><html lang="en" class="no-js"><head><meta charset="utf-8"><script>document.documentElement.className="js"</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#F3EFE6"><meta name="color-scheme" content="light">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site.baseUrl}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${site.baseUrl}/og/${og}.png">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${rel}assets/apple-touch-icon.png">
<link rel="preload" href="${rel}assets/fonts/bricolage-sub.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${rel}assets/fonts/jbmono-sub.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${rel}assets/fonts/instrumentserif-normal-400.woff2" as="font" type="font/woff2" crossorigin>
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
const legend = [['live', 'Live', 'Running on mainnet or in production'], ['test', 'Live on testnet', 'Real contracts on a public test network'], ['soon', 'Launching soon', 'Doors open Dec 21'], ['beta', 'Beta or pilot', 'In testing or being refined with staff and early users']];
const H = (h, id, cls, inner) => `<${h} id="${id}" class="${cls}">${inner}</${h}>`;
const TECH = ['TypeScript', 'React', 'Next.js', 'Supabase', 'Python', 'LiveKit', 'ElevenLabs', 'Claude', 'Solidity', 'Rust', 'Anchor', 'NEAR', 'three.js', 'Playwright'];
const askPrompts = ['“Have you built a staff app?”', '“Have you built voice AI?”', '“What does testnet mean?”', '“I need an MVP in two weeks.”'];
const askFine = 'Loads on tap to keep this page fast. Voice or text, powered by ElevenLabs Agents; conversations may be recorded by ElevenLabs.';
const devPhone = (slug, rel, alt, { eager = false, lazyData = false, sizes = '(min-width:960px) 300px, 46vw', vt = '' } = {}) => `<div class="dev"${vt ? ` style="view-transition-name:${vt}"` : ''}><div class="dev-screen"><img ${lazyData ? 'data-src' : 'src'}="${phoneSrc(slug, rel)}" ${lazyData ? 'data-srcset' : 'srcset'}="${phoneSet(slug, rel)}" sizes="${sizes}" alt="${esc(alt)}" width="560" height="1212" decoding="async"${eager ? ' fetchpriority="high"' : lazyData ? '' : ' loading="lazy"'}></div><span class="dev-island" aria-hidden="true"></span></div>`;
// ---- home ----
function hero(rel) {
  // v14 hero: an exploded view of a real product. Four layers (blueprint, code, data, live screen) separate like a
  // technical drawing, then snap together into the shipped app, cycling through six products. CSS 3D + one small
  // WebGL backdrop; static exploded drawing for reduced motion.
  const HZ = [
    ['oath-table', 'Voice-first game table', 'Next.js · Python voice agent', 'Committed-seed dice'],
    ['onair', 'Broadcast design system', 'Rust · 7 Anchor programs', 'Proof of Moment on chain'],
    ['heirloom', 'Wallet-free phone demo', 'Solidity · 342 tests', 'Post-quantum signatures'],
    ['sntry', 'Sntry 2.0 redesign', 'Next.js · 275 API routes', '55 contracts on Monad'],
    ['civicard', 'Same sections for everyone', 'Next.js · Supabase Postgres', 'A source on every line'],
    ['lastword', 'Phone app, paired by QR', 'Rust · locked contract', 'Heirs paid on four networks'],
  ];
  const KW = /\b(pub|fn|let|mut|if|else|return|require|function|internal|view|virtual|override|const|async|await|export|import|from|select|where|create|table|policy|using|insert|into|values|uint256|address|bool|struct|match|Ok|Err|Result|self|new|for|in|of|and|or|not|null|true|false)\b/g;
  const codeLines = (slug) => {
    const src = fs.readFileSync(`src/code/${depth[slug].hard.code.src}`, 'utf8').split('\n').filter(l => l.trim()).slice(0, 18);
    const ind = Math.min(...src.map(l => l.match(/^ */)[0].length));
    return src.map(l => esc(l.slice(ind)).replace(KW, '<b>$1</b>').replace(/(\/\/.*)$/, '<i>$1</i>')).join('\n');
  };
  const items = HZ.map(([slug, bp, code, data]) => { const p = projects.find(x => x.slug === slug); return { slug, name: p.name, status: p.status.label, brand: p.brand, img: `${rel}assets/img/${man[slug].phone['560'][0]}`, href: `${rel}work/${slug}/`, code: codeLines(slug), tags: [bp, code, data, p.status.label] }; });
  const f = items[0];
  const L = ['Blueprint', 'Code', 'Data', 'Live'];
  const tag = (i) => `<span class="hz-tag" style="--i:${i}"><i aria-hidden="true"></i><span class="hz-tag-in"><b class="mono">${pad2(i + 1)} ${L[i]}</b><span data-tag="${i}">${esc(f.tags[i])}</span></span></span>`;
  const bp = `<svg class="hz-bp" viewBox="0 0 200 433" aria-hidden="true" focusable="false"><defs><pattern id="hzg" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="currentColor" stroke-width=".35" opacity=".35"/></pattern></defs><rect x="1" y="1" width="198" height="431" rx="26" fill="url(#hzg)"/>
<g class="hz-draw" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">
<rect pathLength="1" x="1" y="1" width="198" height="431" rx="26"/><rect pathLength="1" x="74" y="12" width="52" height="13" rx="6.5"/>
<path pathLength="1" d="M16 44H120M162 44H184"/><rect pathLength="1" x="16" y="62" width="168" height="118" rx="10"/><path pathLength="1" d="M16 62L184 180M184 62L16 180"/>
<path pathLength="1" d="M16 202H150M16 216H178M16 230H118"/><rect pathLength="1" x="16" y="252" width="80" height="70" rx="8"/><rect pathLength="1" x="104" y="252" width="80" height="70" rx="8"/>
<rect pathLength="1" x="16" y="340" width="168" height="34" rx="17"/><path pathLength="1" d="M28 404H52M88 404H112M148 404H172"/></g>
<g class="hz-dim" fill="none" stroke="currentColor" stroke-width=".7"><path d="M-14 1V432M-18 1H-10M-18 432H-10"/><path d="M1 446H199M1 442V450M199 442V450"/></g>
<text class="hz-dimt" x="100" y="460" text-anchor="middle">390</text><text class="hz-dimt" x="-22" y="220" text-anchor="middle" transform="rotate(-90 -22 220)">844</text></svg>`;
  const net = `<svg class="hz-net" viewBox="0 0 200 433" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1">
${[[40, 80, 150, 70], [150, 70, 100, 170], [40, 80, 100, 170], [100, 170, 50, 270], [100, 170, 160, 260], [50, 270, 160, 260], [50, 270, 90, 360], [160, 260, 90, 360], [90, 360, 150, 395]].map(([a, b, c, d], k) => `<path class="hz-edge" style="--k:${k}" pathLength="1" d="M${a} ${b}L${c} ${d}"/>`).join('')}</g>
${[[40, 80, 7], [150, 70, 9], [100, 170, 14], [50, 270, 8], [160, 260, 10], [90, 360, 11], [150, 395, 6]].map(([x, y, r], k) => `<circle class="hz-node" style="--k:${k}" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;
  return `<section class="hz" id="top" aria-labelledby="h" style="--acc:${f.brand}">
<canvas class="hz-gl" aria-hidden="true"></canvas><div class="hz-sky" aria-hidden="true"></div>
<div class="wrap hz-in">
<div class="hz-head">
<p class="hx-meta"><span class="live-dot" aria-hidden="true"></span><span>${esc(site.availability)}</span><span class="mono">Michigan, USA · ET</span></p>
<p class="hz-eye mono">Apps <i>·</i> AI agents <i>·</i> Games <i>·</i> Blockchain</p>
<h1 id="h" class="hz-title"><span class="hz-ln"><span>Every layer.</span></span> <span class="hz-ln"><span>One <em>builder.</em></span></span></h1>
</div>
<div class="hz-stage" data-hz>
<div class="hz-view"><div class="hz-rig">
<div class="hz-shadow" aria-hidden="true"></div>
<div class="hz-layer hz-l0" style="--i:0" aria-hidden="true">${bp}</div>
<div class="hz-layer hz-l1" style="--i:1" aria-hidden="true"><pre class="hz-code mono" data-code>${f.code}</pre></div>
<div class="hz-layer hz-l2" style="--i:2" aria-hidden="true">${net}<span class="hz-chip mono" data-tag2>${esc(f.tags[2])}</span></div>
<div class="hz-layer hz-l3" style="--i:3"><img data-shot src="${f.img}" alt="${esc(f.name)} on a phone" width="560" height="1212" decoding="async" fetchpriority="high"><span class="hz-glare" aria-hidden="true"></span></div>
</div>
<div class="hz-rig hz-rig-tags" aria-hidden="true">${L.map((_, i) => tag(i)).join('')}</div></div>
<a class="hz-cap" data-cap href="${f.href}"><span class="hz-live mono" aria-hidden="true"${/^live\b/i.test(f.status) ? '' : ' hidden'}>Live</span><b data-name>${esc(f.name)}</b><span class="mono" data-status>${esc(f.status)}</span><span class="hz-go" aria-hidden="true">${icon.arrow}</span></a>
<div class="hz-picks" role="group" aria-label="Show another product">${items.map((it, i) => `<button type="button" class="hz-pick" data-i="${i}" aria-pressed="${i ? 'false' : 'true'}" style="--c:${it.brand}"><span class="sr">${esc(it.name)}</span><i aria-hidden="true"></i></button>`).join('')}</div>
</div>
<div class="hz-body">
<p class="hz-sub">I design, build and launch your app, AI assistant, game or blockchain product, from the first sketch to a live link you can tap. In weeks, not months.</p>
<div class="cta-row"><a class="btn btn-primary" href="${rel}contact/">Start a project ${icon.right}</a><a class="btn btn-ghost-inv" href="#work">See the live work</a></div>
<ul class="hz-proof mono" aria-label="Proof"><li><b>7</b> products, each with a live link</li><li>Sntry.Fun live on <b>Monad mainnet</b></li><li>Onair’s devnet stack built in <b>13 days</b></li></ul>
</div>
</div>
<script type="application/json" id="hz-data">${JSON.stringify(items).replace(/</g, '\\u003c')}</script>
</section>`;
}
function manifesto(rel) {
  const names = ['Sntry.Fun', 'Onair', 'Oath Table', 'Heirloom', 'LastWord', 'Civicard'];
  let i = 0;
  const words = about.body[0].split(/\s+/).map(w => { const hl = names.some(n => n.split(' ').some(part => w.replace(/[,.;]/g, '') === part)); return `<span class="w${hl ? ' hl' : ''}" style="--i:${i++}">${esc(w)}</span>`; }).join(' ');
  return `<section class="mani" id="about" aria-labelledby="mh"><div class="wrap">
${ch('03', 'about', 'Who I am')}
<h2 id="mh" class="mani-h">${esc(about.heading)}</h2>
<p class="mani-p" style="--n:${i}">${words}</p>
<div class="mani-foot"><p class="mani-p2">${esc(about.body[1])}</p>
<dl class="mani-facts"><div><dt class="mono">Based</dt><dd>Michigan, USA · Eastern Time</dd></div><div><dt class="mono">Works</dt><dd>Remotely, hands-on, with a demo every week</dd></div><div><dt class="mono">Builds</dt><dd>Apps · AI &amp; voice · Games · Web3</dd></div></dl>
<a class="link-arrow" href="${rel}about/">My story and how I work ${icon.right}</a></div>
</div></section>`;
}
function logSec(rel) {
  return `<section class="logsec" id="shiplog" aria-labelledby="lg"><div class="wrap">
${ch('04', 'record', 'The year in commits')}
<div class="log-grid2"><div class="log-copy"><h2 id="lg" class="h2">Consistency you can check.</h2>
<p class="lede">Every spoke is a day of 2026 I shipped code, straight from my GitHub and coloured by project. Bot commits are left out, and private repos show counts and dates only.</p>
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
    'lastword': 'An AI agent wallet with hard spending limits, plus a phone app, built during the two-week NEAR Hackathon.',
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
${ch('02', 'services', 'Plan your build')}
<div class="plan-grid">
<div class="plan-left">
<h2 id="sbh" class="h2">What I can build for you.</h2>
<p class="plan-sub">Tap the words to describe your project. You’ll see the closest thing I’ve already built and every step to get yours live.</p>
<p class="sentence" id="sb-sentence">I need ${tok('w', SB.what, d.w, 'What')} for ${tok('f', SB.for, d.f, 'For')}, ${tok('t', SB.when, d.t, 'When')}.</p>
<div class="tray" id="sb-tray" role="group" aria-label="Choose an option" hidden></div>
<p class="sr" id="sb-live" aria-live="polite"></p>
<ul class="sb-links"><li id="capabilities"><a href="${rel}services/#capabilities">Capabilities</a></li><li id="offers"><a href="${rel}services/#offers">Packages</a></li><li id="process"><a href="${rel}services/#process">Process</a></li><li id="faq"><a href="${rel}services/#faq">FAQ</a></li></ul>
</div>
<div class="graph" id="sb-graph" style="--acc:${s.accent}">
<p class="g-cmd mono"><span aria-hidden="true">Your plan ·</span> <b id="sb-branch">${s.branch}</b></p>
<ol class="g-list">
<li class="g-c g-base"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">Based on</p>
<div class="g-match"><img id="sb-img" src="${s.img}" alt="" width="560" height="1212" loading="lazy" decoding="async"><div><a class="g-name" id="sb-name" href="${rel}work/${s.slug}/">${esc(s.name)} ${icon.arrow}</a> <span class="pill ${s.tone}" id="sb-pill">${esc(s.status)}</span><p class="g-why" id="sb-why">${esc(s.why)}</p></div></div></div></li>
${steps.map(([t, desc], i) => `<li class="g-c"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">${pad2(i + 1)}</p><h3>${esc(t)}</h3><p>${esc(desc)}</p>${i === 2 ? `<p class="g-pace" id="sb-pace">${esc(s.pace)} The exact timeline comes in writing before we start.</p>` : ''}</div></li>`).join('')}
<li class="g-c g-ship"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">What ships</p><ul id="sb-out">${s.outcomes.map(x => `<li>${icon.check}<span>${esc(x)}</span></li>`).join('')}</ul>
<p class="g-pkg">Package: <a id="sb-pkg" href="${rel}services/#offer-${s.offerId}">${esc(s.offerName)}</a> · ${esc(priceFor(s.offerId))}</p></div></li>
<li class="g-c g-merge"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">Live</p><a class="btn btn-primary" id="sb-cta" href="${rel}${s.cta}">Start this project ${icon.right}</a></div></li>
</ol>
</div>
</div>
<script type="application/json" id="sb-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</div></section>`;
}
function merge(rel) {
  return `<section class="merge" id="start" aria-labelledby="mg"><div class="wrap">
${ch('05', 'contact', 'Your project')}
<svg class="merge-art" viewBox="0 0 400 520" aria-hidden="true" focusable="false"><path class="ma-main" d="M120 0V520"/><path class="ma-br" d="M120 70C120 150 280 150 280 230V330C280 410 120 410 120 480"/><circle cx="120" cy="70" r="11"/><circle class="o" cx="280" cy="230" r="9"/><circle class="o" cx="280" cy="280" r="9"/><circle class="o" cx="280" cy="330" r="9"/><circle class="m" cx="120" cy="480" r="17"/><text x="300" y="234">scope</text><text x="300" y="284">build</text><text x="300" y="334">demo</text><text x="146" y="486">live</text></svg>
<h2 id="mg" class="merge-t">Let’s build <span class="mt-a">it.</span></h2>
<p class="avail"><span class="live-dot" aria-hidden="true"></span>${esc(site.availability)}</p>
<div class="paths">
<a class="path" href="${rel}contact/#quote"><span class="path-k mono">A</span><span class="path-t">Send a project brief</span><span class="path-d">Four quick steps: what, when, budget, idea. You get a plan, the closest thing I’ve built, and a fixed quote after a short call.</span><span class="path-go">${icon.right}</span></a>
<a class="path" href="${rel}contact/#call"><span class="path-k mono">B</span><span class="path-t">Request a scoping call</span><span class="path-d">Pick the days and the time of day that suit you (Eastern Time). It opens as a ready-to-send DM.</span><span class="path-go">${icon.right}</span></a>
</div>
<div class="merge-direct">${site.email ? `<a class="btn btn-ghost-inv" href="mailto:${esc(site.email)}?subject=Project%20inquiry">${icon.mail} Email me</a>` : ''}<a class="btn btn-ghost-inv" href="${esc(dmHref())}" target="_blank" rel="noopener">${icon.x} ${esc(xLabel)}</a>${site.elevenAgentId ? `<button type="button" class="btn btn-ghost-inv" id="ask" data-open-agent>${icon.mic} Ask my portfolio</button>` : ''}</div>
${site.elevenAgentId ? `<p class="fine inv">Ask my portfolio is a voice guide that knows every project here. ${askFine}</p>` : ''}
</div></section>`;
}
const chapters = [['top', '00', 'start'], ['work', '01', 'work'], ['services', '02', 'services'], ['about', '03', 'about'], ['shiplog', '04', 'record'], ['start', '05', 'contact']];
function index() {
  const rel = '';
  return head({ title: site.title, desc: site.description, rel, url: site.baseUrl + '/', og: 'home', active: 'home', extraHead: `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: site.name, url: site.baseUrl + '/', homeLocation: { '@type': 'Place', name: site.location }, sameAs: [site.github, xUrl] })}</script>` }) + `
<nav class="rail" aria-label="Page chapters"><ol>${chapters.map(([id, n, w]) => `<li><a href="#${id}" data-ch="${id}"><i aria-hidden="true"></i><span class="mono">${n} ${w}</span></a></li>`).join('')}</ol></nav>
<main id="main" class="home">
${hero(rel)}
${reel(rel)}
${planner(rel)}
${manifesto(rel)}
${logSec(rel)}
${merge(rel)}
<script type="application/json" id="yr-data">${yearData()}</script>
</main>` + foot(rel);
}
// ---- sub-page sections ----
function secWork(rel, h = 'h2') {
  const counts = Object.fromEntries(categories.map(c => [c.id, projects.filter(p => p.cats.includes(c.id)).length]));
  return `<section id="work" class="windex" aria-labelledby="wk"><div class="wrap">
<div class="page-head">${ch('01', 'work', 'Selected work')}${H(h, 'wk', 'page-t', 'Seven products. Ready to explore.')}
<p class="lede">Filter by what you need built. Each case study shows the screens, the core flow, how it’s built, the key decisions and where it stands.</p></div>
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
<div class="page-head">${ch('02', 'services', 'Capabilities')}${H(h, 'cp', h === 'h1' ? 'page-t' : 'h2', 'What I can build for you.')}
<p class="lede">Real outcomes, each backed by a project you can open today.</p></div>
${h === 'h1' ? '<h2 class="sr">Outcomes I build</h2>' : ''}<ol class="caps-list">${capabilities.map((c, i) => `<li class="cap rv"><span class="cap-n mono">${pad2(i + 1)}</span><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p><p class="cap-proof"><span class="mono">proof</span>${c.proof.map(sl => { const pp = projects.find(p => p.slug === sl); return `<a href="${rel}work/${sl}/" style="--acc:${pp.accent}"><i aria-hidden="true"></i>${esc(pp.name)}</a>`; }).join('')}</p></li>`).join('')}</ol>
</div></section>`;
}
function processList() {
  return `<ol class="g-list g-static">${steps.map(([t, d], i) => `<li class="g-c"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">${pad2(i + 1)}</p><h3>${esc(t)}</h3><p>${esc(d)}</p></div></li>`).join('')}<li class="g-c g-merge"><span class="g-node" aria-hidden="true"></span><div class="g-body"><p class="g-k mono">Live</p><p>Your live link, on your domain, with code you own.</p></div></li></ol>`;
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
<div class="page-head">${ch('03', 'about', 'About')}${H(h, 'ab', 'page-t', esc(about.heading))}</div>
<div class="about-grid">
<div class="about-mark">${site.photo ? `<img src="${esc(site.photo)}" alt="Andrew Garretson" width="560" height="560" loading="lazy" decoding="async">` : `<div class="monogram" role="img" aria-label="Andrew Garretson monogram"><span>AG</span><i aria-hidden="true"></i></div>`}</div>
<div>${about.body.map((b, i) => `<p class="${i ? 'about-p' : 'about-lead'}">${esc(b)}</p>`).join('')}
<dl class="about-facts"><div><dt class="mono">Based</dt><dd>Michigan, USA · Eastern Time</dd></div><div><dt class="mono">Works</dt><dd>Remotely, hands-on, with a demo every week</dd></div><div><dt class="mono">Builds</dt><dd>Apps · AI &amp; voice · Games · Web3</dd></div></dl>
<div class="socials">${projects.filter(p => p.x).map(p => `<a class="btn btn-sm btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>`).join('')}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a></div>
</div></div>
<div class="stack-strip"><p class="kicker mono">Built with</p><div class="marq"><ul class="stack-list">${TECH.map(t => `<li>${t}</li>`).join('')}</ul><ul class="stack-list marq-dup" aria-hidden="true">${TECH.map(t => `<li>${t}</li>`).join('')}</ul></div></div>
<div class="about-how"><h2 class="kicker mono" style="font-weight:400;letter-spacing:.02em;line-height:1.55">How I work</h2>${processList()}</div>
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
<div class="page-head">${ch('04', 'record', 'Ship log · 2026')}${H(h, 'sl', 'page-t', 'Consistency you can check.')}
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
<div class="contact-head">${ch('05', 'contact', 'Start a project')}${H(h, 'ct', 'page-t merge-t', 'Let’s build <span class="mt-a">it.</span>')}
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
    { slug: 'work', title: 'Work · Andrew Garretson', desc: 'Seven products with live links: phone apps, AI and voice assistants, games and blockchain products. Filter by what you need built and open any case study.', og: 'work', crumb: 'Work', active: 'work', body: secWork(rel, 'h1') },
    { slug: 'services', title: 'Services, packages and process · Andrew Garretson', desc: 'What I can build for you, the packages, how pricing works (fixed quote after a scoping call, milestone billing, weekly demos), the four-step process and straight answers.', og: 'services', crumb: 'Services', active: 'services', body: secCaps(rel, 'h1') + secOffers(rel) + secProcess() + secFaq() + subCta(rel) },
    { slug: 'ship-log', title: 'Ship log 2026 · Andrew Garretson', desc: `Every day with commits in 2026, straight from GitHub: ${activeDays} build days, a ${year.longestStreak}-day streak, monthly totals and the full day-by-day log.`, og: 'ship-log', crumb: 'Ship log', active: 'ship-log', body: secShiplog(rel, 'h1') },
    { slug: 'about', title: 'About · Andrew Garretson', desc: 'Michigan-based product builder. One owner from the first sketch to the live link: design, code, contracts and launch.', og: 'about', crumb: 'About', active: 'about', body: secAbout(rel, 'h1') + thinkSec(rel, '02', true) + secAsk() + subCta(rel) },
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
  'oath-table': { t: 'Dice you can check.', intro: 'Oath Table rolls every die on the server from a committed seed, and anyone can verify the rolls afterwards at /verify. This demo runs the same algorithm in your browser: the fingerprint is SHA-256 of the seed, and each die is HMAC-SHA256 of the seed with rejection sampling, so a d20 is exactly fair:',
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
function tryIt(p, n = '03') {
  const c = TRY[p.slug]; if (!c) return '';
  return `<section class="try" id="try" data-try="${p.slug}" aria-labelledby="try-h"><div class="wrap">
${ch(n, 'try', 'The core flow')}
<div class="try-grid"><div><h2 id="try-h" class="h2">${esc(c.t)}</h2><p class="lede">${esc(c.intro)}</p>
<ol class="try-steps">${c.steps.map((s, i) => `<li data-s="${i}"><span class="mono">${pad2(i + 1)}</span>${esc(s)}</li>`).join('')}</ol></div>
<div class="try-box"><div class="try-vis">${c.vis}</div><div class="try-ctl">${c.acts.map(([a, l], i) => `<button type="button" class="btn btn-sm ${i ? 'btn-ghost-inv' : 'btn-acc'}" data-act="${a}">${esc(l)}</button>`).join('')}</div>
<p class="try-fine mono">Interactive illustration of how ${esc(p.name)} works. It runs entirely in your browser and touches no live contract or data.${c.note ? ' ' + esc(c.note) : ''}</p></div></div>
</div></section>`;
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
  let cn = 1; const nx = () => pad2(++cn);
  const walkSlides = g.map((x, k) => `<figure class="ws ws-${x.kind}"><div class="ws-box">${frame(x)}</div><figcaption class="ws-call"><span class="ws-n mono">${pad2(k + 1)}</span><span class="ws-t">${esc(x.cap)}</span></figcaption></figure>`);
  const runHtml = recSec(p, rel, REC[p.slug] ? nx() : '');
  const walkN = nx();
  const walk = `<section class="walk" id="walk" aria-labelledby="wt" style="--acc:${p.brand};--acc-t:${mixWhite(p.brand, 0.3)}"><div class="wrap walk-head">${ch(walkN, 'walk', 'Screen by screen')}<h2 id="wt" class="h2">Walk through ${esc(p.name)}.</h2></div>
${deck({ label: `${p.name} screens`, names: g.map(x => x.cap), slides: walkSlides, kind: 'walk' })}
<div class="wrap"><p class="fine walk-fine">Captured from the live product on Dec 4–5, 2026. Launch graphics come from the project’s X account.</p></div></section>`;
  const video = fs.existsSync(`site/assets/video/${p.video}.mp4`) && p.video ? `<section class="cs-sec"><div class="wrap"><p class="kicker mono">In motion</p><h2 class="h2">The launch clip.</h2><div class="vid"><video muted loop playsinline preload="none" data-autoplay data-src="${rel}assets/video/${p.video}.mp4" poster="${rel}assets/video/${p.video}.jpg" width="960" height="540" aria-label="${esc(p.name)} launch clip"></video></div><p class="fine">10-second launch clip made for ${p.x ? '@' + p.x : 'the project'} on X.</p></div></section>` : '';
  const links = [[p.ctaLabel || 'Try it live', p.live], ...(p.extraLinks || []), ...(p.x ? [[`@${p.x} on X`, `https://x.com/${p.x}`]] : []), ...(p.repo ? [['Source code', p.repo]] : [])];
  const r = perRepo[p.slug];
  let engine = '';
  if (p.slug === 'sntry') {
    const ae = man['apex-fun'];
    const eg = ae.gallery.slice(0, 2).map(x => `<figure>${pic(x.img, '(min-width:820px) 600px, 100vw', x.cap).html(rel)}<figcaption>${esc(x.cap)}</figcaption></figure>`).join('');
    engine = `<div class="engine" id="engine"><h3 class="more-h">The engine: apex.fun</h3><p class="lede">${esc(sntryEngine.intro)}</p>
<dl class="spec-nums">${sntryEngine.facts.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<ol class="built">${sntryEngine.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol>
<div class="tags">${sntryEngine.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="engine-gallery">${eg}</div><p class="fine">Figures counted from the engine’s repo on Dec 5, 2026. The engine (apex.fun) ships as Sntry.Fun.</p></div>`;
  }
  return head({ active: 'work', title: `${p.name} — case study · Andrew Garretson`, desc: `${p.card} A case study by Andrew Garretson.`, rel, url: `${site.baseUrl}/work/${p.slug}/`, og: p.slug }) + `
<main id="main" class="cs">
<section class="stage" aria-labelledby="cs-h" style="--acc:${p.brand};--acc-t:${mixWhite(p.brand, 0.3)}"><div class="stage-glow" aria-hidden="true"></div><div class="wrap">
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
<div class="spec-big">${depth[p.slug] ? `<div class="plain"><p class="k mono">In plain words</p><p>${esc(depth[p.slug].plain)}</p></div>` : ''}<div><p class="k mono">What it is</p><p>${esc(p.what)}</p></div><div><p class="k mono">Who it’s for</p><p>${esc(p.who)}</p></div></div>
<dl class="spec-list">
<div><dt class="mono">My role</dt><dd>${esc(p.role)}</dd></div>
<div><dt class="mono">Timeline</dt><dd>${esc(p.when)}${r && r.last ? `<span class="fine" data-ago="${r.last}">latest commit ${fmt(nyDate(r.last))}</span>` : ''}</dd></div>
<div><dt class="mono">Stack</dt><dd><span class="tags">${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</span></dd></div>
<div><dt class="mono">Links</dt><dd class="links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(l)}</span><span aria-hidden="true">↗</span></a>`).join('')}</dd></div>
<div><dt class="mono">Code</dt><dd>${esc(p.repoNote)}</dd></div>
</dl></div></div></section>
${runHtml}
${walk}
${tryIt(p, TRY[p.slug] ? nx() : '')}
${verifySec(p, nx())}
<section class="cs-sec story"><div class="wrap">${ch(nx(), 'why', 'Challenge and approach')}<div class="story-grid"><div><p class="kicker mono">The challenge</p><p class="story-p">${esc(p.problem)}</p></div><div><p class="kicker mono">The approach</p><p class="story-p">${esc(p.approach)}</p></div></div>
<div class="standout">${p.standout.map(([t, d], k) => `<div class="so"><span class="mono">${pad2(k + 1)}</span><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div></div></section>
${deepSec(p, nx(), engine)}
<section class="cs-sec"><div class="wrap two"><div>${ch(nx(), 'status', 'Results')}<h2 class="h2">Where it stands</h2><span class="pill ${p.status.tone}">${esc(p.status.label)}</span></div><div class="outcome"><ul>${p.outcome.map(o => `<li>${icon.check}<span>${esc(o)}</span></li>`).join('')}</ul><div class="next"><span class="next-k mono">What’s next ${icon.right}</span><p>${esc(p.next)}</p></div></div></div></section>
${video}
<section class="merge cs-cta"><div class="wrap"><p class="kicker mono inv">Your turn</p><h2 class="merge-t">Let’s build <span class="mt-a">yours.</span></h2><p class="lede inv">Like what ${esc(p.name)} does? I can design, build and launch something like it for you, billed by milestone with a demo every week. ${esc(priceFor('default'))}.</p><div class="cta-row">${contactButtons(rel, { primaryToForm: true, label: 'Start a project' }).replace(/btn-ghost/g, 'btn-ghost-inv').replace('btn-primary', 'btn-paper')}</div></div></section>
<nav class="nextprev wrap" aria-label="More projects"><a href="${rel}work/${prev.slug}/" style="--acc:${prev.accent}"><small class="mono">← Previous</small><b>${esc(prev.name)}</b></a><a href="${rel}work/${next.slug}/" style="--acc:${next.accent}"><small class="mono">Next →</small><b>${esc(next.name)}</b></a></nav>
</main>` + foot(rel);
}

// ---- Task 11: depth layer ----
const LIVE = JSON.parse(fs.readFileSync('research/live-data.json', 'utf8'));
const etTime = (iso, withDate = true) => new Intl.DateTimeFormat('en-US', { ...(withDate ? { month: 'short', day: 'numeric', year: 'numeric' } : {}), hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(new Date(iso)) + ' ET';
const short = a => a.length > 16 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
const icoL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const icoCopy = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
// Highlight code excerpts at build time (no runtime JS).
const dedent = s => { const ls = s.replace(/\s+$/, '').split('\n'); const m = Math.min(...ls.filter(l => l.trim()).map(l => l.match(/^ */)[0].length)); return ls.map(l => l.slice(m)).join('\n'); };
const CODE = {};
for (const [slug, d] of Object.entries(depth)) CODE[slug] = await codeToHtml(dedent(fs.readFileSync(`src/code/${d.hard.code.src}`, 'utf8')), { lang: d.hard.code.lang, theme: 'github-dark-dimmed' }).then(h => h.replace(/#768390/gi, '#9aa7b5'));
// Recorded walkthroughs: chapter times picked from the clips' frames.
const REC = {
  sntry: [[0, 'First visit: what protects every coin, in plain words'], [2, 'Burned liquidity, explained'], [6, 'Coins can only move to wallets with a badge'], [8, 'Get Started opens the wallet step']],
  onair: [[0, 'Every live stream is a market'], [3, 'Call the next 30 seconds'], [4, 'Paid the second it’s proven']],
  'oath-table': [[0, 'Meet the Herald'], [2, 'Try one attack, no sign-up'], [6, 'Pick a target on the battle map'], [9, 'Attack roll against defence'], [12, 'The game rolls the d20, never the AI']],
  heirloom: [[0, 'Ready: the vault answers only to a post-quantum key'], [2, 'Q-Day: an attacker derives the classical key'], [4, 'Forging a withdrawal'], [6, 'Refused on chain'], [7, 'Sealed: value kept 100%']],
  lastword: [[0, 'The heartbeat'], [5, 'Vault 4, replayed from real NEAR testnet transactions'], [9, 'The agent pays within limits; an over-limit payment is refused'], [14, 'II. Silence: the beats stop']],
  civicard: [[0, 'Search any federal officeholder'], [2, 'A real profile: Sen. Elissa Slotkin'], [4, 'Votes, bills and money, each with its source'], [8, 'Career in public office']],
};
const recSec = (p, rel, n) => {
  const c = REC[p.slug]; if (!c) return '';
  const src = `${rel}assets/walk/${p.slug}`;
  return `<section class="cs-sec run" id="run" aria-labelledby="run-h"><div class="wrap run-grid">
<div class="run-head">${ch(n, 'run', 'Watch it run')}<h2 id="run-h" class="h2">The real thing, recorded.</h2>
<p class="lede">A screen recording of the live ${esc(p.name)} site in a phone-sized browser. Tap a step to jump to it.</p></div>
<div class="run-chs"><ol class="chapters" data-chapters>${c.map(([t, l], k) => `<li><button type="button" data-t="${t}"${k ? '' : ' aria-current="true"'}><span class="mono">0:${String(t).padStart(2, '0')}</span>${esc(l)}</button></li>`).join('')}</ol>
<p class="fine">Recorded from ${esc(p.liveLabel)} on Dec 5, 2026. No sound.</p></div>
<div class="run-media"><div class="dev"><div class="dev-screen"><video class="rec" muted playsinline loop preload="none" controls poster="${src}-poster.webp" width="360" height="780" aria-label="Screen recording of ${esc(p.name)}"><source src="${src}.webm" type="video/webm"><source src="${src}.mp4" type="video/mp4"></video></div><span class="dev-island" aria-hidden="true"></span></div><span class="run-bar" aria-hidden="true"><i></i></span></div>
</div></section>`;
};
// Live, verifiable data. Snapshot at build time; the page can re-check it in the browser.
const ciLine = (slug) => {
  const c = LIVE.ci?.[slug]; if (!c) return null;
  const what = slug === 'lastword' ? 'scheduled keeper runs' : `${c.workflow} runs`;
  const txt = `${c.recentOk} of the last ${c.recentN} ${what} on main passed${c.lastOk ? `; the latest passed ${fmt(nyDate(c.last))}` : `; latest ${fmt(nyDate(c.last))}`}`;
  const url = c.repo ? `https://github.com/bigbenny1231/${c.repo}/actions/workflows/${c.file}` : '';
  return { n: `${c.recentOk}/${c.recentN}`, txt, url, priv: !c.repo };
};
function verifyData(p) {
  const L = LIVE[p.slug];
  if (p.slug === 'sntry' && L) return { net: 'Monad mainnet · chain 143', items: SNTRY.contracts.map(([n, a]) => [n, a, SNTRY.explorer + a]),
    nums: [[L.coins, 'coins launched through the factory contract', 'coins'], [`${Object.keys(L.code).length}/${SNTRY.contracts.length}`, 'core contracts deployed, with code on chain', 'code'], [L.block.toLocaleString('en-US'), 'Monad block at the snapshot', 'block']],
    live: { k: 'evm', rpc: SNTRY.rpc, chain: SNTRY.chainId, call: [SNTRY.factory, SNTRY.countSel], addrs: SNTRY.contracts.map(c => c[1]) }, at: L.at };
  if (p.slug === 'onair' && L) { const ex = Object.values(L.programs).filter(x => x.executable).length; return { net: 'Solana devnet', items: ONAIR.programs.map(([n, a]) => [n, a, ONAIR.explorer(a)]),
    nums: [[`${ex}/${ONAIR.programs.length}`, 'Anchor programs deployed and executable', 'exec'], [L.proof24.capped ? '1,000+' : L.proof24.n.toLocaleString('en-US'), 'proof-program transactions in the 24 hours before the snapshot', 'p24'], [etTime(L.last, false), `latest transaction across the programs (${fmt(nyDate(L.last))})`, 'last']],
    live: { k: 'sol', rpc: ONAIR.rpc, programs: ONAIR.programs.map(c => c[1]) }, at: L.at }; }
  if (p.slug === 'lastword' && L) return { net: 'NEAR testnet', items: [['DMW contract', LASTWORD.account, LASTWORD.explorer]],
    nums: [[L.hashMatches ? 'Match' : '—', 'the deployed code hash equals the published reproducible build', 'hash'], [L.fullAccessKeys, 'full-access keys: the contract is locked', 'keys'], [L.vaults, `vaults on the contract: ${Object.entries(L.states).map(([s, v]) => `${v} ${s.toLowerCase()}`).join(', ')}`, 'vaults']],
    live: { k: 'near', rpc: LASTWORD.rpc, account: LASTWORD.account, hash: LASTWORD.publishedHash }, at: L.at };
  if (p.slug === 'heirloom' && L) return { net: 'QoreChain testnet · chain 9800', items: [['QDMVault', HEIRLOOM.vault, HEIRLOOM.explorer]], exNote: 'On the explorer, switch the network to Testnet.',
    nums: [[L.code.toLocaleString('en-US'), 'bytes of contract code at the vault address', 'code'], [L.vaults, 'vaults created (VaultCreated events)', 'vaults'], [L.deposits, 'deposits (Deposited events)', 'deposits']],
    live: { k: 'evmh', rpc: HEIRLOOM.rpc, chain: HEIRLOOM.chainId, addr: HEIRLOOM.vault }, at: L.at };
  return null;
}
function verifySec(p, n) {
  const v = verifyData(p), ci = ciLine(p.slug), d = depth[p.slug];
  if (!v && !ci) return '';
  const nums = v ? v.nums.map(([val, lab, key]) => `<div><dt class="mono" data-v="${key}">${esc(String(val))}</dt><dd>${esc(lab)}</dd></div>`).join('') : '';
  const addr = v ? `<ul class="addrs">${v.items.map(([n, a, u]) => `<li><span class="addr-n">${esc(n)}</span><a class="mono" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(a)}">${esc(short(a))} <span aria-hidden="true">↗</span></a><button type="button" class="copy" data-copy="${esc(a)}" aria-label="Copy ${esc(n)} address">${icoCopy}</button></li>`).join('')}</ul>${v.exNote ? `<p class="fine">${esc(v.exNote)}</p>` : ''}` : '';
  const ev = [ci && `<li><b class="mono">${esc(ci.n)}</b><span>${esc(ci.txt)}.${ci.url ? ` <a href="${ci.url}" target="_blank" rel="noopener">See the runs ↗</a>` : ' Private repo: counts and dates only.'}</span></li>`, `<li><b class="mono">Tests</b><span>${esc(d.tests)}</span></li>`].filter(Boolean).join('');
  return `<section class="cs-sec verify" id="verify" aria-labelledby="vf-h"${v ? ` data-live='${JSON.stringify(v.live).replace(/'/g, '&#39;')}'` : ''}><div class="wrap">
${ch(n, 'verify', 'Check it yourself')}<h2 id="vf-h" class="h2">${v ? 'Don’t take my word for it.' : 'Evidence, not adjectives.'}</h2>
<div class="vf-grid">${v ? `<div class="vf-chain"><p class="vf-net mono"><span class="live-dot" aria-hidden="true"></span>${esc(v.net)}</p><dl class="vf-nums">${nums}</dl>
<div class="vf-act"><button type="button" class="btn btn-sm btn-ghost-inv" data-live-check>Check live now</button><p class="vf-status mono" data-live-status aria-live="polite">Snapshot read from the chain ${esc(etTime(v.at))}.</p></div>${addr}</div>` : ''}
<div class="vf-ev"><p class="kicker mono">${v ? 'And in the code' : 'In the code'}</p><ul class="evidence">${ev}</ul>${!v ? `<p class="fine">${esc(p.name)} has no public chain address to check, so the evidence is its test suite and CI history. Try it live: <a href="${esc(p.live)}" target="_blank" rel="noopener">${esc(p.liveLabel)} ↗</a></p>` : ''}</div></div>
</div></section>`;
}
function archDiagram(p) {
  const n = p.arch.length, e = depth[p.slug]?.edges || [];
  return `<ol class="arch" style="--n:${n}" aria-label="${esc(p.name)} architecture, in order">${p.arch.map(([t, items], i) => `<li class="arch-node"><span class="arch-dot" aria-hidden="true"></span><span class="arch-i mono">${pad2(i + 1)}</span><b>${esc(t)}</b>${items.map(x => `<span>${esc(x)}</span>`).join('')}${e[i] && i < n - 1 ? `<em class="arch-edge mono"><span aria-hidden="true">→ </span>${esc(e[i])}</em>` : ''}</li>`).join('')}</ol>`;
}
function deepSec(p, n, extra) {
  const d = depth[p.slug]; if (!d) return '';
  const c = d.hard.code;
  return `<section class="cs-sec deep" id="deep" aria-labelledby="dp-h"><div class="wrap">
${ch(n, 'deep', 'Under the hood')}<p class="kicker mono">The hardest problem</p><h2 id="dp-h" class="deep-t">${esc(d.hard.title)}</h2>
<div class="deep-grid"><div class="deep-text"><p class="deep-k mono">Why it’s hard</p><p>${esc(d.hard.problem)}</p><p class="deep-k mono">How I solved it</p><ol class="deep-sol">${d.hard.solution.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
<figure class="code"><figcaption class="mono"><span>${esc(c.file)}</span>${c.public ? `<a href="${c.url}" target="_blank" rel="noopener">View on GitHub ↗</a>` : '<span class="code-priv">Private repo · excerpt</span>'}</figcaption><div class="code-body">${CODE[p.slug]}</div></figure></div>
<details class="more"><summary><span>Architecture, what’s built and the key decisions</span><i aria-hidden="true"></i></summary><div class="more-body">
<h3 class="more-h">How it fits together</h3>${archDiagram(p)}
<h3 class="more-h">What’s built</h3><ol class="built">${p.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol>
${extra}
<h3 class="more-h">Key decisions</h3><div class="decisions">${p.decisions.map(([t, dd]) => `<div class="decision"><h4>${esc(t)}</h4><p>${esc(dd)}</p></div>`).join('')}</div>
</div></details>
</div></section>`;
}
// One deck component for the home reel and the case-study walkthroughs: native horizontal scroll-snap,
// one item per swipe (scroll-snap-stop: always), prev/next, a counter and segmented progress.
const deck = ({ label, names, slides, kind, accents = [] }) => {
  const n = slides.length;
  return `<div class="deck deck-${kind}" data-deck>
<div class="wrap deck-bar"><p class="deck-count mono" aria-hidden="true"><b data-cur>01</b> / ${pad2(n)} <span class="deck-name" data-name>${esc(names[0])}</span></p>
<div class="deck-nav"><button type="button" class="deck-btn" data-step="-1" aria-label="Previous" aria-disabled="true">${icoL}</button><button type="button" class="deck-btn" data-step="1" aria-label="Next">${icon.right}</button></div></div>
<div class="deck-track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(label)}">${slides.map((h, k) => `<div class="slide" role="group" aria-roledescription="slide" aria-label="${k + 1} of ${n}: ${esc(names[k])}"${accents[k] ? ` style="--acc:${accents[k]}"` : ''}>${h}</div>`).join('')}</div>
<ol class="wrap deck-dots" aria-label="Jump to">${names.map((nm, k) => `<li><button type="button" data-go="${k}" aria-label="${esc(nm)}"${k ? '' : ' aria-current="true"'}${accents[k] ? ` style="--acc:${accents[k]}"` : ''}><i></i></button></li>`).join('')}</ol>
</div>`;
};
const chip = (p) => {
  const L = LIVE[p.slug]; if (!L) return '';
  const t = { sntry: () => `${L.coins} coins launched on Monad mainnet`, onair: () => `${Object.values(L.programs).filter(x => x.executable).length} of 7 programs live on Solana devnet`, lastword: () => L.hashMatches && !L.fullAccessKeys ? 'Locked contract, matches its published build' : '', heirloom: () => `${L.vaults} vaults, ${L.deposits} deposits on QoreChain testnet` }[p.slug];
  const s = t && t(); return s ? `<p class="rs-chip mono"><span class="live-dot" aria-hidden="true"></span>${esc(s)} <span class="rs-chip-d">· read ${fmt(nyDate(L.at))}</span></p>` : '';
};
function reel(rel) {
  const n = projects.length;
  const slides = projects.map((p, i) => `<article class="rs" aria-labelledby="rs-${p.slug}">
<div class="rs-media">${devPhone(p.slug, rel, `${p.name} on a phone`, { sizes: '(min-width:960px) 280px, 36vw' })}</div>
<div class="rs-top"><p class="rs-n mono">${esc(catShort(p))}</p><h3 class="rs-name" id="rs-${p.slug}"><a href="${rel}work/${p.slug}/" data-vt="${p.slug}">${esc(p.name)}</a></h3>${recogPills(p)}</div>
<div class="rs-body"><p class="rs-line">${esc(p.card)}</p>${chip(p)}
<dl class="rs-facts">${p.facts.slice(0, 2).map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<a class="rs-go" href="${rel}work/${p.slug}/" data-vt="${p.slug}">Go deeper on ${esc(p.name)} ${icon.right}</a></div></article>`);
  return `<section class="reel" id="work" aria-labelledby="wk">
<div class="wrap reel-head">${ch('01', 'work', 'Selected work')}<h2 id="wk" class="reel-h">Seven products, each with a live link.</h2><p class="reel-sub">Swipe or use the arrows. Each case study goes deeper: a screen recording, the hardest problem and its code, and live numbers you can check.</p></div>
${deck({ label: 'Seven products', names: projects.map(p => p.name), slides, kind: 'reel', accents: projects.map(p => p.brand) })}
<div class="wrap reel-all"><a class="link-arrow" href="${rel}work/">Compare all ${n} side by side ${icon.right}</a></div>
</section>`;
}
function thinkSec(rel, n = '03', big = false) {
  return `<section class="think${big ? ' think-big' : ''}" id="think" aria-labelledby="th-h"><div class="wrap">
${ch(n, 'principles', 'How I think')}<h2 id="th-h" class="think-h">Four rules behind every build.</h2>
<ol class="rules">${principles.map((r, i) => `<li class="rule"><span class="rule-dot" aria-hidden="true"></span><p class="rule-k mono">${pad2(i + 1)} · ${esc(r.k)}</p><h3 class="rule-t">${esc(r.t)}</h3><p class="rule-d">${esc(r.d)}</p><ul class="rule-ev">${r.ev.map(([nm, slug, txt]) => `<li><a href="${rel}work/${slug}/#deep">${esc(nm)}</a> ${esc(txt)}.</li>`).join('')}</ul></li>`).join('')}</ol>
</div></section>`;
}

// ---- write ----
fs.rmSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'assets', 'fonts'), { recursive: true });
const minCss = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
fs.writeFileSync(path.join(ROOT, 'assets', 'style.css'), minCss(fs.readFileSync('src/static/fonts.css', 'utf8') + '\n' + fs.readFileSync('src/static/style.css', 'utf8') + '\n' + fs.readFileSync('src/static/hero.css', 'utf8') + '\n' + fs.readFileSync('src/static/motion.css', 'utf8')));
fs.writeFileSync(path.join(ROOT, 'assets', 'app.js'), ['app.js', 'hero.js', 'motion.js'].map(f => fs.readFileSync(`src/static/${f}`, 'utf8')).join('\n;\n'));
for (const f of fs.readdirSync(path.join(ROOT, 'assets', 'fonts'))) fs.rmSync(path.join(ROOT, 'assets', 'fonts', f));
for (const f of ['bricolage-sub.woff2', 'jbmono-sub.woff2', 'instrumentserif-normal-400.woff2', 'instrumentserif-italic-400.woff2']) fs.copyFileSync(`src/static/fonts/${f}`, path.join(ROOT, 'assets', 'fonts', f));
for (const f of fs.readdirSync('src/static').filter(f => /^photo\./.test(f))) fs.copyFileSync(`src/static/${f}`, path.join(ROOT, 'assets', f));
fs.mkdirSync(path.join(ROOT, 'assets', 'walk'), { recursive: true });
for (const f of fs.readdirSync('src/static/walk')) fs.copyFileSync(`src/static/walk/${f}`, path.join(ROOT, 'assets', 'walk', f));
for (const f of fs.readdirSync('src/static/img320').filter(f => f.endsWith('.webp'))) fs.copyFileSync(`src/static/img320/${f}`, path.join(ROOT, 'assets', 'img', f));
fs.writeFileSync(path.join(ROOT, 'assets', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#F3EFE6"/><circle cx="14" cy="32" r="5" fill="#D23A16"/><text x="38" y="41" font-family="monospace" font-weight="700" font-size="22" text-anchor="middle" fill="#16140F">AG</text></svg>`);
fs.writeFileSync(path.join(ROOT, 'index.html'), index());
for (const sp of subPages()) { const d = path.join(ROOT, sp.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), subPage(sp)); }
projects.forEach((p, i) => { const d = path.join(ROOT, 'work', p.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), caseStudy(p, i)); });
fs.mkdirSync(path.join(ROOT, 'work', 'apex-fun'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'work', 'apex-fun', 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>apex.fun is now part of the Sntry.Fun case study</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.baseUrl}/work/sntry/"><meta http-equiv="refresh" content="0; url=../sntry/#engine"><script>location.replace('../sntry/#engine')</script></head><body style="background:#0a0b10;color:#eef0f7;font-family:system-ui;padding:40px"><p>apex.fun is the engine behind Sntry.Fun. <a style="color:#9aa5ff" href="../sntry/#engine">Read it in the Sntry.Fun case study →</a></p></body></html>`);
fs.writeFileSync(path.join(ROOT, '404.html'), head({ title: 'Not found · Andrew Garretson', desc: site.description, rel: '/portfolio/', url: site.baseUrl + '/', og: 'home' }) + `<main id="main" class="sub"><section class="nf"><div class="wrap">${ch('404', 'detached HEAD', '')}<h1 class="page-t">Wrong turn. Great work ahead.</h1><div class="cta-row"><a class="btn btn-primary" href="/portfolio/">Explore the work ${icon.right}</a></div></div></section></main>` + foot('/portfolio/'));
fs.writeFileSync(path.join(ROOT, '.nojekyll'), '');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/work/', '/services/', '/ship-log/', '/about/', '/contact/', ...projects.map(p => `/work/${p.slug}/`)].map(u => `<url><loc>${site.baseUrl}${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('research/build-stats.json', JSON.stringify({ total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks, longestStreak: year.longestStreak, from: year.from, to: year.to, perRepo, perSlug, monthly: year.monthly }, null, 1));
console.log('built', { total, portfolioTotal, otherN, activeDays, last30, last30Days, weeksActive, totalWeeks });
