import fs from 'fs'; import path from 'path';
import { site, categories, projects, milestones, offers } from './data.mjs';
const ROOT = path.resolve('site');
const man = JSON.parse(fs.readFileSync('src/manifest.json', 'utf8'));
const commits = JSON.parse(fs.readFileSync('research/commit_dates.json', 'utf8'));
try { site.elevenAgentId = JSON.parse(fs.readFileSync('research/agent.json', 'utf8')).agentId; } catch {}
const BUILD = new Date();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const repoOf = { 'sntry': 'sntryteam', 'apex-fun': 'apex.fun', 'onair': 'onair', 'oath-table': 'Oathtable', 'heirloom': 'Heirloom', 'lastword': 'Will-wallet', 'driven-grow': 'Driven-grow', 'civicard': 'Civicard' };
const nyDate = iso => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso));
const fmt = (d, o = { month: 'short', day: 'numeric', year: 'numeric' }) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));

// ---- ship log data ----
const perDay = {}; const perRepo = {};
for (const [slug, repo] of Object.entries(repoOf)) {
  const ds = commits[repo] || []; perRepo[slug] = { n: ds.length, last: ds[0] };
  ds.forEach(iso => { const d = nyDate(iso); perDay[d] = (perDay[d] || 0) + 1; });
}
const total = Object.values(perRepo).reduce((a, b) => a + b.n, 0);
const start = new Date('2026-06-01T12:00:00Z'); // Monday
const today = new Date(nyDate(BUILD.toISOString()) + 'T12:00:00Z');
const days = []; for (let d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
const lvl = n => n === 0 ? 0 : n < 4 ? 1 : n < 12 ? 2 : n < 30 ? 3 : 4;
const activeDays = days.filter(d => perDay[d]).length;
const last30 = days.slice(-30).reduce((a, d) => a + (perDay[d] || 0), 0);
const heat = days.map(d => `<i data-l="${lvl(perDay[d] || 0)}" title="${fmt(d, { month: 'short', day: 'numeric' })}: ${perDay[d] || 0} commit${perDay[d] === 1 ? '' : 's'}"></i>`).join('');
const weeks = Math.ceil(days.length / 7);
let months = ''; for (let w = 0; w < weeks; w++) { const d = days[w * 7]; const prev = days[(w - 1) * 7]; months += `<span>${!prev || d.slice(5, 7) !== prev.slice(5, 7) ? fmt(d, { month: 'short' }) : ''}</span>`; }
const maxN = Math.max(...Object.values(perRepo).map(r => r.n));

// ---- shared bits ----
const icon = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L1.6 2h6.8l4.7 6.2L18.9 2Zm-1.2 18h1.7L7.4 3.9H5.6L17.7 20Z"/></svg>',
  gh: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
};
const xUrl = site.personalX || site.fallbackX;
const xLabel = site.personalX ? 'DM me on X' : 'DM on X (@SntryFun)';
function contactButtons(rel, big = false) {
  const cls = big ? 'btn' : 'btn btn-sm';
  const out = [];
  if (site.bookingUrl) out.push(`<a class="${cls} btn-primary" href="${esc(site.bookingUrl)}" target="_blank" rel="noopener">${icon.cal} Book a call</a>`);
  if (site.email) out.push(`<a class="${cls} ${site.bookingUrl ? 'btn-ghost' : 'btn-primary'}" href="mailto:${esc(site.email)}?subject=Project%20inquiry">${icon.mail} Email me</a>`);
  out.push(`<a class="${cls} ${out.length ? 'btn-ghost' : 'btn-primary'}" href="${esc(xUrl)}" target="_blank" rel="noopener">${icon.x} ${xLabel}</a>`);
  out.push(`<a class="${cls} btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} GitHub</a>`);
  return out.join('');
}
const pic = (e, sizes, alt, cls = '', eager = false) => {
  const ws = Object.keys(e).map(Number).sort((a, b) => b - a); const big = e[ws[0]];
  const srcset = ws.map(w => `${e[w][0]}?v=1 ${e[w][1]}w`).join(', ');
  return { html: (rel) => `<img ${cls ? `class="${cls}"` : ''} src="${rel}assets/img/${big[0]}" srcset="${ws.map(w => `${rel}assets/img/${e[w][0]} ${e[w][1]}w`).join(', ')}" sizes="${sizes}" width="${big[1]}" height="${big[2]}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` };
};
function head({ title, desc, rel, url, og, accent = '#ff6a3d' }) {
  return `<!doctype html><html lang="en" class="no-js"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#0b0b10">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site.baseUrl}/og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${site.baseUrl}/og/${og}.png">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${rel}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="${rel}assets/style.css?v=${BUILD.getTime()}">
<style>:root{--accent:${accent}}</style>
</head><body><a class="skip" href="#main">Skip to content</a><div class="grain" aria-hidden="true"></div>
<header class="nav"><div class="wrap"><a class="brand" href="${rel || './'}" aria-label="Andrew Garretson, home"><span class="mono-mark">AG</span><span>Andrew Garretson</span></a>
<nav class="nav-links" aria-label="Primary"><a href="${rel}#work">Work</a><a href="${rel}#shiplog">Ship log</a><a href="${rel}#offers">Offers</a><a href="${rel}#ask">Ask my portfolio</a></nav>
<a class="btn btn-sm btn-primary" href="${rel}#contact">Hire me</a></div></header>`;
}
const agentEmbed = () => site.elevenAgentId ? `<elevenlabs-convai agent-id="${site.elevenAgentId}" action-text="Ask my portfolio" start-call-text="Start talking" expand-text="Ask my portfolio"></elevenlabs-convai><script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>` : '';
const foot = (rel) => `<footer><div class="wrap"><span>© 2026 Andrew Garretson · Michigan, USA</span><span>Built and shipped solo. Snapshot of GitHub activity taken ${fmt(nyDate(BUILD.toISOString()))}.</span></div></footer>
${agentEmbed()}<script src="${rel}assets/app.js?v=${BUILD.getTime()}" defer></script></body></html>`;

// ---- card ----
function card(p, rel) {
  const m = man[p.slug];
  const d = pic(m.card, '(min-width:820px) 480px, 80vw', `${p.name} on desktop`).html(rel);
  const ph = pic(m.phone, '120px', `${p.name} on a phone`).html(rel);
  return `<a class="card rv" href="${rel}work/${p.slug}/" data-cats="${p.cats.join(' ')}" style="--accent:${p.accent}">
<div class="card-media"><div class="browser"><div class="bar3"><i></i><i></i><i></i></div>${d}</div><div class="phone">${ph}</div><span class="pill ${p.status.tone}">${esc(p.status.label)}</span></div>
<div class="card-body"><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p>
<div class="tags">${p.stack.slice(0, 5).map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="card-foot"><span>Read the case study →</span><span>${esc(p.when.split(' · ')[0])}</span></div></div></a>`;
}

// ---- index ----
function index() {
  const rel = '';
  const fan = ['onair', 'oath-table', 'heirloom'].map((s, i) => `<div class="phone p${i + 1}">${pic(man[s].phone, '200px', `${projects.find(p => p.slug === s).name} on a phone`, '', i === 1).html(rel)}</div>`).join('');
  const counts = Object.fromEntries(categories.map(c => [c.id, projects.filter(p => p.cats.includes(c.id)).length]));
  const bars = projects.map(p => ({ p, r: perRepo[p.slug] })).sort((a, b) => b.r.n - a.r.n).map(({ p, r }) => `<a class="bar" href="work/${p.slug}/"><span>${esc(p.name)}</span><span class="track"><span class="fill" style="--w:${(r.n / maxN).toFixed(3)};background:${p.accent}"></span></span><span class="n">${r.n.toLocaleString()}</span>${r.last ? `<span class="last" data-ago="${r.last}">last commit ${fmt(nyDate(r.last))}</span>` : ''}</a>`).join('');
  const tl = milestones.map(([d, n, t]) => `<li class="${d > nyDate(BUILD.toISOString()) ? 'future' : ''}"><time datetime="${d}">${fmt(d)}</time><strong>${esc(n)}</strong> <span>${esc(t)}</span></li>`).join('');
  const honest = [['live', 'Live', 'Running in production on a public URL. Sntry.Fun is on Monad mainnet.'], ['test', 'Testnet / devnet', 'Real contracts on a test network. Heirloom (QoreChain), LastWord (NEAR), Onair (Solana devnet, fictional demo data).'], ['soon', 'Opening soon', 'Oath Table’s waitlist is live; the doors open Fri, Dec 11, 2026 at 7 PM ET.'], ['beta', 'In development', 'Civicard is live and still being built. Driven Grow is a private, invite-only internal app.']];
  return head({ title: site.title, desc: site.description, rel, url: site.baseUrl + '/', og: 'home' }) + `
<main id="main">
<section class="hero" aria-labelledby="h"><div class="hero-glow" aria-hidden="true"></div><div class="wrap hero-grid">
<div><span class="eyebrow"><span class="dot" aria-hidden="true"></span>Solo product engineer · Michigan · Open to work</span>
<h1 id="h" class="display">I ship complete products. <em>Solo.</em> Fast.</h1>
<p class="lede">Contracts, front end, AI and launch, end to end. Eight products across Monad, Solana, NEAR and QoreChain, voice AI, games and business apps. Every one has a link you can tap right now.</p>
<div class="cta-row"><a class="btn btn-primary" href="#work">See the work</a><a class="btn btn-ghost" href="#ask" data-open-agent>${icon.mic} Ask my portfolio</a></div>
<div class="stats" role="list">
<div class="stat" role="listitem"><b>8</b><span>products, each with a live link</span></div>
<div class="stat" role="listitem"><b>6</b><span>new products in 7 weeks</span><small>Oct 15 – Dec 4, 2026</small></div>
<div class="stat" role="listitem"><b>${total.toLocaleString()}</b><span>commits since June 1</span><small>across these 8 repos</small></div>
<div class="stat" role="listitem"><b>4</b><span>chains shipped on</span><small>Monad · Solana · NEAR · QoreChain</small></div>
</div></div>
<div class="fan" aria-hidden="false">${fan}<span class="fan-tag">Onair · Oath Table · Heirloom, on a phone</span></div>
</div></section>

<section id="shiplog" aria-labelledby="sl"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Ship log</p><h2 id="sl" class="h2">Proof, <em>not adjectives.</em></h2></div>
<p class="sec-sub">Every square is a day of commits across these eight projects, pulled from GitHub. Commit messages from private repos stay private; the counts and dates are real.</p></div>
<div class="log rv">
<div class="log-top"><div><b>${total.toLocaleString()}</b> commits <span class="m">· ${activeDays} active days since Jun 1 · ${last30.toLocaleString()} in the last 30 days</span></div><span class="m">Snapshot ${fmt(nyDate(BUILD.toISOString()))}</span></div>
<div class="heat-scroll" tabindex="0" aria-label="Commit heatmap, June to December 2026"><div class="heat-months" aria-hidden="true" style="grid-template-columns:repeat(${weeks},13px)">${months}</div><div class="heat" role="img" aria-label="${activeDays} active days and ${total} commits since June 1, 2026">${heat}</div></div>
<div class="legend" aria-hidden="true">Less <i style="background:#1d1d28"></i><i style="background:#5a2a1c"></i><i style="background:#9a3f22"></i><i style="background:#e1582f"></i><i style="background:#ffb08f"></i> More</div>
<div class="log-grid"><div><p class="kicker" style="margin-bottom:14px">Commits since Jun 1, by project</p><div class="bars">${bars}</div></div>
<div><p class="kicker" style="margin-bottom:14px">Milestones</p><ol class="timeline">${tl}</ol></div></div>
</div></div></section>

<section id="work" aria-labelledby="wk"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Selected work</p><h2 id="wk" class="h2">Eight products. <em>All shipped.</em></h2></div>
<p class="sec-sub">Filter by what you need built. Each case study covers the problem, what I built, the stack and honest status, with a link you can try.</p></div>
<div class="filters" role="group" aria-label="Filter projects"><button class="chip" data-filter="all" aria-pressed="true">All <span class="c">${projects.length}</span></button>${categories.map(c => `<button class="chip" data-filter="${c.id}" aria-pressed="false">${esc(c.short)} <span class="c">${counts[c.id]}</span></button>`).join('')}</div>
<p id="filter-status" class="sr" aria-live="polite" style="position:absolute;left:-9999px"></p>
<div class="cards">${projects.map(p => card(p, rel)).join('')}</div>
</div></section>

<section aria-labelledby="cp" style="padding-top:0"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Range</p><h2 id="cp" class="h2">What I can <em>build for you.</em></h2></div></div>
<div class="caps">${categories.map(c => `<div class="cap rv"><h3>${esc(c.label)}</h3><p>${esc(c.blurb)}</p><ul>${projects.filter(p => p.cats.includes(c.id)).map(p => `<li><a href="work/${p.slug}/">${esc(p.name)}</a></li>`).join('')}</ul></div>`).join('')}</div>
</div></section>

<section id="offers" aria-labelledby="of"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Work with me</p><h2 id="of" class="h2">Packages with <em>clear outcomes.</em></h2></div>
<p class="sec-sub">Fixed scope, a live link at the end, and you own all the code. Not sure which fits? Tell me the idea and the deadline.</p></div>
<div class="offers">${offers.map(o => `<article class="offer rv"><h3>${esc(o.name)}</h3><p class="pitch">${esc(o.pitch)}</p><ul>${o.outcomes.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="proof">${esc(o.proof)}</p><div class="offer-foot"><span class="price">${o.price ? esc(o.price) : 'Pricing on request'}</span><a class="btn btn-sm btn-ghost" href="#contact">Start a project →</a></div></article>`).join('')}</div>
</div></section>

<section id="ask" aria-labelledby="ak" style="padding-top:0"><div class="wrap"><div class="ask rv">
<div><p class="kicker">Ask my portfolio</p><h2 id="ak" class="h2" style="margin:12px 0 16px">Talk to my work.</h2>
<p class="lede" style="margin-bottom:8px">A voice AI that knows these eight projects. Ask how something works, or describe what you want built and it will point you to the closest thing I’ve shipped.</p>
<div class="prompts" aria-label="Things to ask"><span>“How does Heirloom survive Q-Day?”</span><span>“Have you built voice AI?”</span><span>“I need a token launch site in 2 weeks.”</span><span>“What’s live vs testnet?”</span></div>
${site.elevenAgentId ? `<button class="btn btn-primary" data-open-agent>${icon.mic} Start a voice chat</button><p class="fine">Uses the orb in the bottom-right corner. Voice or text. Built with ElevenLabs Agents. It is an AI and can be wrong; conversations may be recorded by the provider.</p>` : `<p class="fine">Voice agent coming soon.</p>`}
</div><div class="orb" aria-hidden="true"></div></div></div></section>

<section aria-labelledby="hn" style="padding-top:0"><div class="wrap">
<div class="sec-head"><div><p class="kicker">Straight answers</p><h2 id="hn" class="h2">Honest labels, <em>every time.</em></h2></div>
<p class="sec-sub">Technical clients can tell a demo from a product. Every project here says exactly what it is.</p></div>
<div class="honest">${honest.map(([t, l, d]) => `<div class="hcard rv"><span class="pill ${t}">${l}</span><p>${esc(d)}</p></div>`).join('')}</div>
<div class="socials">${projects.filter(p => p.x).map(p => `<a class="btn btn-sm btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>`).join('')}<a class="btn btn-sm btn-ghost" href="${site.github}" target="_blank" rel="noopener">${icon.gh} bigbenny1231</a></div>
</div></section>

<section id="contact" class="contact" aria-labelledby="ct"><div class="wrap">
<p class="kicker">Have an idea?</p><h2 id="ct" class="display">Let’s ship it.</h2>
<p class="lede" style="margin:0 auto 28px">Tell me what you want built, when you need it, and roughly what you can spend. I’ll reply with a plan and the closest thing I’ve already shipped.</p>
<div class="cta-row">${contactButtons(rel, true)}</div>
</div></section>
</main>` + foot(rel);
}

// ---- case study ----
function caseStudy(p, i) {
  const rel = '../../'; const m = man[p.slug];
  const prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length];
  const heroImg = pic(m.hero, '(min-width:960px) 860px, 100vw', `${p.name} on desktop`, '', true).html(rel);
  const phoneImg = pic(m.phone, '300px', `${p.name} on a phone`).html(rel);
  const phone = m.embed
    ? `<div class="phone-demo"><div class="phone">${phoneImg}<button class="tap" data-embed="${esc(m.embed)}" data-title="${esc(p.name)} live demo"><span class="play">${icon.play}</span>Tap to try it live<small>loads the real app in this phone</small></button></div></div>`
    : `<div class="phone-demo"><div class="phone">${phoneImg}<a class="tap" href="${esc(p.live)}" target="_blank" rel="noopener"><span class="play">${icon.arrow}</span>Open it on your phone<small>${esc(p.liveLabel)}</small></a></div></div>`;
  const gallery = m.gallery.map(g => `<figure class="${g.kind === 'd' ? 'wide' : ''}">${pic(g.img, g.kind === 'd' ? '(min-width:820px) 600px, 100vw' : '(min-width:820px) 280px, 50vw', g.cap).html(rel)}<figcaption>${esc(g.cap)}</figcaption></figure>`).join('');
  const video = fs.existsSync(`site/assets/video/${p.video}.mp4`) && p.video ? `<div class="block"><h2>In motion</h2><div class="vid"><video muted loop playsinline preload="none" data-autoplay data-src="${rel}assets/video/${p.video}.mp4" poster="${rel}assets/video/${p.video}.jpg" width="960" height="540" aria-label="${esc(p.name)} launch clip"></video></div><p class="fine">10-second launch clip made for ${p.x ? '@' + p.x : 'the project'} on X.</p></div>` : '';
  const links = [[`Try it live`, p.live], ...(p.extraLinks || []), ...(p.x ? [[`@${p.x} on X`, `https://x.com/${p.x}`]] : []), ...(p.repo ? [['Source code', p.repo]] : [])];
  const r = perRepo[p.slug];
  return head({ title: `${p.name} — case study · Andrew Garretson`, desc: `${p.tagline} ${p.status.label}. Built solo by Andrew Garretson.`, rel, url: `${site.baseUrl}/work/${p.slug}/`, og: p.slug, accent: p.accent }) + `
<main id="main" style="--accent:${p.accent}">
<section class="cs-hero"><div class="hero-glow" aria-hidden="true" style="background:radial-gradient(600px 360px at 75% 20%,color-mix(in srgb,${p.accent} 30%,transparent),transparent 70%)"></div><div class="wrap">
<p class="crumbs"><a href="${rel}#work">← All work</a> / ${esc(p.cats.map(c => categories.find(x => x.id === c).short).join(' · '))}</p>
<span class="pill ${p.status.tone}">${esc(p.status.label)}</span>
<h1 class="cs-title">${esc(p.name)}</h1>
<p class="lede">${esc(p.tagline)}</p>
<div class="cta-row"><a class="btn btn-primary" href="${esc(p.live)}" target="_blank" rel="noopener">Try it live ${icon.arrow}</a>${p.x ? `<a class="btn btn-ghost" href="https://x.com/${p.x}" target="_blank" rel="noopener">${icon.x} @${p.x}</a>` : ''}${p.repo ? `<a class="btn btn-ghost" href="${p.repo}" target="_blank" rel="noopener">${icon.gh} Code</a>` : ''}</div>
<dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div class="showcase" style="margin-top:36px"><div class="browser-lg"><div class="bar3"><i></i><i></i><i></i><span>${esc(p.liveLabel)}</span></div>${heroImg}</div>${phone}</div>
</div></section>
<div class="wrap"><div class="cs-body">
<aside class="cs-side">
<div><h4>Timeline</h4><div>${esc(p.when)}</div>${r && r.last ? `<div class="fine" data-ago="${r.last}" style="margin-top:4px">last commit ${fmt(nyDate(r.last))}</div>` : ''}</div>
<div><h4>Stack</h4><div class="tags">${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div></div>
<div><h4>Links</h4><div class="links">${links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(l)}</span><span>↗</span></a>`).join('')}</div></div>
<div><h4>Code</h4><div class="fine" style="margin:0">${esc(p.repoNote)}</div></div>
</aside>
<div class="cs-main">
<div class="block rv"><h2>The problem</h2><p>${esc(p.problem)}</p></div>
<div class="block rv"><h2>What I built</h2><ol class="built">${p.built.map(b => `<li>${esc(b)}</li>`).join('')}</ol></div>
${video}
<div class="block"><h2>Screens</h2><div class="gallery">${gallery}</div><p class="fine">Screenshots of the live site taken ${fmt(nyDate(BUILD.toISOString()))} unless marked as a launch graphic.</p></div>
<div class="block rv"><h2>Want something like this?</h2><p style="margin-bottom:20px">I can build you a product like ${esc(p.name)}: scoped, shipped and live.</p><div class="cta-row">${contactButtons(rel)}</div></div>
<nav class="nextprev" aria-label="More projects"><a href="${rel}work/${prev.slug}/"><small>← Previous</small><b>${esc(prev.name)}</b></a><a href="${rel}work/${next.slug}/"><small>Next →</small><b>${esc(next.name)}</b></a></nav>
</div></div></div>
</main>` + foot(rel);
}

// ---- write ----
fs.mkdirSync(path.join(ROOT, 'assets'), { recursive: true });
for (const f of ['style.css', 'app.js']) fs.copyFileSync(`src/static/${f}`, path.join(ROOT, 'assets', f));
fs.writeFileSync(path.join(ROOT, 'assets', 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6a3d"/><stop offset="1" stop-color="#ffd166"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="41" font-family="monospace" font-weight="700" font-size="24" text-anchor="middle" fill="#0b0b10">AG</text></svg>`);
fs.writeFileSync(path.join(ROOT, 'index.html'), index());
projects.forEach((p, i) => { const d = path.join(ROOT, 'work', p.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), caseStudy(p, i)); });
fs.writeFileSync(path.join(ROOT, '404.html'), head({ title: 'Not found · Andrew Garretson', desc: site.description, rel: '/portfolio/', url: site.baseUrl + '/', og: 'home' }) + `<main id="main"><section class="contact"><div class="wrap"><p class="kicker">404</p><h1 class="display">Nothing shipped here.</h1><div class="cta-row"><a class="btn btn-primary" href="/portfolio/">Back to the work</a></div></div></section></main>` + foot('/portfolio/'));
fs.writeFileSync(path.join(ROOT, '.nojekyll'), '');
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...projects.map(p => `/work/${p.slug}/`)].map(u => `<url><loc>${site.baseUrl}${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('research/build-stats.json', JSON.stringify({ total, activeDays, last30, perRepo }, null, 1));
console.log('built', { total, activeDays, last30 });
