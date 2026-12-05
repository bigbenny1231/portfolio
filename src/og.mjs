import { chromium } from 'playwright'; import fs from 'fs';
import { projects, offers } from './data.mjs';
const man = JSON.parse(fs.readFileSync('src/manifest.json','utf8'));
const stats = JSON.parse(fs.readFileSync('research/build-stats.json','utf8'));
fs.mkdirSync('site/og',{recursive:true});
const css = `@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500&display=swap');
body{margin:0;width:1200px;height:630px;background:#0b0b10;color:#f4f1ea;font-family:Inter;overflow:hidden;position:relative}
.g{position:absolute;inset:0}.t{position:absolute;left:64px;top:60px;width:560px}
.k{font:500 18px 'JetBrains Mono';color:#a9a6b5;letter-spacing:.04em;text-transform:uppercase}
h1{font:400 112px/.9 'Instrument Serif';margin:22px 0 20px;letter-spacing:-.03em}h1 em{color:#ff6a3d}
p{font-size:26px;line-height:1.3;color:#d8d5de;margin:0}
.pill{display:inline-block;margin-top:26px;font:500 18px 'JetBrains Mono';padding:10px 16px;border-radius:999px;border:1px solid #34344a}
.f{position:absolute;left:64px;bottom:44px;font:500 18px 'JetBrains Mono';color:#76748a;display:flex;align-items:center;gap:12px}
.m{width:40px;height:40px;border-radius:11px;background:linear-gradient(135deg,#ff6a3d,#ffd166);color:#0b0b10;display:grid;place-items:center;font-weight:700}
.shot{position:absolute;right:-60px;top:70px;width:560px;border-radius:14px;overflow:hidden;border:1px solid #34344a;box-shadow:0 40px 80px rgba(0,0,0,.7);transform:rotate(-3deg)}
.ph{position:absolute;right:300px;top:250px;width:170px;aspect-ratio:390/844;border-radius:26px;padding:6px;background:#2a2a36;box-shadow:0 30px 60px rgba(0,0,0,.8);transform:rotate(5deg)}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:20px}`;
const img = (e) => { const w = Object.keys(e).map(Number).sort((a,b)=>b-a)[0]; return 'data:image/webp;base64,'+fs.readFileSync('site/assets/img/'+e[w][0]).toString('base64'); };
const days = JSON.parse(fs.readFileSync('research/commits-2026.json','utf8')).days;
const heatArt = () => { const by = Object.fromEntries(days.map(d => [d.d, d.t])); const col = n => n === 0 ? '#1d1d28' : n < 4 ? '#5a2a1c' : n < 12 ? '#9a3f22' : n < 30 ? '#e1582f' : '#ffb08f'; let h = ''; const start = new Date('2026-06-28T12:00:00Z'); for (let i = 0; i < 23 * 7; i++) { const d = new Date(start); d.setUTCDate(d.getUTCDate() + i); const k = d.toISOString().slice(0, 10); h += `<i style="background:${k > stats.to ? 'transparent' : col(by[k] || 0)}"></i>`; } return `<div style="position:absolute;right:56px;top:150px;display:grid;grid-template-rows:repeat(7,18px);grid-auto-flow:column;grid-auto-columns:18px;gap:5px;transform:rotate(-3deg)">${h.replace(/<i /g, '<i style="border-radius:4px" ').replace(/style="border-radius:4px" style="/g, 'style="border-radius:4px;')}</div>`; };
const pages = [{ og:'home', accent:'#ff6a3d', html:`<div class="t" style="width:660px"><div class="k">Andrew Garretson · Michigan</div><h1 style="font-size:84px">I design and build complete apps, AI agents and games. <em>Fast.</em></h1><p>${projects.length} products with live links · ${stats.activeDays} build days in 2026 · end-to-end ownership</p></div>
<div class="ph" style="right:250px;top:120px;transform:rotate(-8deg)"><img src="${img(man['onair'].phone)}"></div><div class="ph" style="right:100px;top:90px;transform:rotate(0)"><img src="${img(man['oath-table'].phone)}"></div><div class="ph" style="right:-40px;top:130px;transform:rotate(8deg)"><img src="${img(man['heirloom'].phone)}"></div>` },
 ...[
  ['work', 'Work · Andrew Garretson', 'Seven products. <em>Ready to explore.</em>', `Installable web apps, AI and voice, games and Web3 · each with a live link`, ['sntry', 'civicard']],
  ['services', 'Services · Andrew Garretson', 'What I can <em>build for you.</em>', `${offers.length} packages · fixed quote after a scoping call · weekly demos`, ['driven-grow', 'lastword']],
  ['ship-log', 'Ship log 2026 · Andrew Garretson', 'Consistency <em>you can check.</em>', `${stats.activeDays} build days · ${stats.longestStreak}-day streak · ${stats.total.toLocaleString()} commits in 2026`, null],
  ['about', 'About · Andrew Garretson', 'One builder, <em>start to finish.</em>', 'Michigan, USA · design, code, contracts and launch', ['oath-table', 'heirloom']],
  ['contact', 'Start a project · Andrew Garretson', 'Let’s build <em>it.</em>', 'Tell me the idea, the timeline and a rough budget', ['onair', 'sntry']],
].map(([og, k, h, p, shots]) => ({ og, accent: '#ff6a3d', html: `${shots ? `<div class="shot"><img src="${img(man[shots[0]].card)}" style="width:100%"></div><div class="ph"><img src="${img(man[shots[1]].phone)}"></div>` : heatArt()}<div class="t"><div class="k">${k}</div><h1 style="font-size:96px">${h}</h1><p>${p}</p></div>` })),
 ...projects.map(p => ({ og:p.slug, accent:p.accent, html:`<div class="shot"><img src="${img(man[p.slug].card)}" style="width:100%"></div><div class="ph"><img src="${img(man[p.slug].phone)}"></div><div class="t"><div class="k">Case study · Andrew Garretson</div><h1>${p.name}</h1><p>${p.card || p.tagline}</p><span class="pill">● ${p.status.label}</span></div>` }))];
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport:{ width:1200, height:630 } });
for (const x of pages) {
  await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="g" style="background:radial-gradient(700px 420px at 85% 10%,${x.accent}44,transparent 70%)"></div>${x.html}<div class="f"><span class="m">AG</span>bigbenny1231.github.io/portfolio</div></body></html>`, { waitUntil:'networkidle' });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path:`site/og/${x.og}.png` });
}
// apple touch icon
await pg.setViewportSize({ width:180, height:180 });
await pg.setContent(`<body style="margin:0;width:180px;height:180px;display:grid;place-items:center;background:linear-gradient(135deg,#ff6a3d,#ffd166);font:700 64px monospace;color:#0b0b10">AG</body>`);
await pg.screenshot({ path:'site/assets/apple-touch-icon.png' });
await b.close(); console.log('og done', pages.length);
