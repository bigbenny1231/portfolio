import { chromium } from 'playwright'; import fs from 'fs';
import { projects, offers } from './data.mjs';
const man = JSON.parse(fs.readFileSync('src/manifest.json','utf8'));
const stats = JSON.parse(fs.readFileSync('research/build-stats.json','utf8'));
fs.mkdirSync('site/og',{recursive:true});
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync('src/static/fonts/' + f).toString('base64');
const css = `@font-face{font-family:B;src:url(${font('bricolage-var.woff2')}) format('woff2');font-weight:200 800;font-stretch:75% 100%}
@font-face{font-family:M;src:url(${font('jbmono-sub.woff2')}) format('woff2')}
body{margin:0;width:1200px;height:630px;background:#EEEAE2;color:#121014;font-family:B;overflow:hidden;position:relative}
body.dk{background:#0F0F13;color:#ECE8E0}
.g{position:absolute;inset:0}.t{position:absolute;left:96px;top:70px;width:560px}
.k{font:500 18px M;color:#5C564D;letter-spacing:.02em;display:flex;align-items:center;gap:12px}.dk .k{color:#a9a49a}
.k b{color:#2B3BFF;font-weight:500}.dk .k b{color:#8f99ff}
h1{font-size:104px;line-height:.9;font-weight:790;font-stretch:78%;margin:24px 0 22px;letter-spacing:-.032em}h1 em{font-style:normal;color:#2B3BFF}.dk h1 em{color:var(--acc,#8f99ff)}
p{font-size:25px;line-height:1.3;color:#5C564D;margin:0;font-stretch:100%;font-weight:430}.dk p{color:#c9c4ba}
.pill{display:inline-block;margin-top:26px;font:500 18px M;padding:10px 16px;border-radius:999px;border:1.5px solid currentColor}
.f{position:absolute;left:96px;bottom:46px;font:500 18px M;color:#5C564D;display:flex;align-items:center;gap:12px}.dk .f{color:#a9a49a}
.m{width:40px;height:40px;border-radius:9px;background:#121014;color:#EEEAE2;display:grid;place-items:center;font:600 15px M;position:relative}.m:before{content:"";position:absolute;left:-5px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:#2B3BFF}
.dk .m{background:#ECE8E0;color:#0F0F13}
.rail{position:absolute;left:52px;top:0;bottom:0;width:3px;background:#121014}.dk .rail{background:#3a3a44}
.node{position:absolute;left:44px;width:19px;height:19px;border-radius:50%;background:#EEEAE2;border:3px solid #121014;box-sizing:border-box}.dk .node{background:#0F0F13;border-color:#ECE8E0}.node.b{background:#2B3BFF;border-color:#2B3BFF}
.shot{position:absolute;right:-60px;top:70px;width:560px;border-radius:14px;overflow:hidden;border:1px solid rgba(0,0,0,.18);box-shadow:0 40px 80px rgba(0,0,0,.35);transform:rotate(-3deg)}
.ph{position:absolute;right:300px;top:250px;width:170px;aspect-ratio:390/844;border-radius:26px;padding:6px;background:#121014;box-shadow:0 30px 60px rgba(0,0,0,.45);transform:rotate(5deg)}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:20px}`;
const img = (e) => { const w = Object.keys(e).map(Number).sort((a,b)=>b-a)[0]; return 'data:image/webp;base64,'+fs.readFileSync('site/assets/img/'+e[w][0]).toString('base64'); };
const days = JSON.parse(fs.readFileSync('research/commits-2026.json','utf8')).days;
const ringArt = () => { const max = Math.max(...days.map(d => d.t)); let l = ''; days.forEach((d, i) => { const a = (i / days.length) * Math.PI * 2 - Math.PI / 2, r0 = 70, L = d.t ? 18 + 150 * Math.sqrt(d.t / max) : 6; const x1 = Math.cos(a) * r0, y1 = Math.sin(a) * r0, x2 = Math.cos(a) * (r0 + L), y2 = Math.sin(a) * (r0 + L); l += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${d.t ? '#2B3BFF' : '#cfc9bc'}" stroke-width="2.2" stroke-linecap="round" opacity="${d.t ? 0.35 + 0.65 * Math.min(1, d.t / 40) : 1}"/>`; }); return `<svg viewBox="-250 -250 500 500" style="position:absolute;right:20px;top:40px;width:540px;height:540px">${l}<text x="0" y="8" text-anchor="middle" font-family="B" font-weight="790" font-stretch="78%" font-size="44" fill="#121014">${stats.total.toLocaleString()}</text><text x="0" y="34" text-anchor="middle" font-family="M" font-size="13" fill="#5C564D">commits in 2026</text></svg>`; };
const pages = [{ og:'home', accent:'#2B3BFF', html:`<div class="t" style="width:640px"><div class="k"><b>main</b> Andrew Garretson · Michigan, USA</div><h1 style="font-size:90px">I design and build complete apps, AI agents and games. <em>Fast.</em></h1><p>${projects.length} products with live links · ${stats.activeDays} build days in 2026 · end-to-end ownership</p></div>
<div class="ph" style="right:250px;top:120px;transform:rotate(-8deg)"><img src="${img(man['onair'].phone)}"></div><div class="ph" style="right:100px;top:90px;transform:rotate(0)"><img src="${img(man['oath-table'].phone)}"></div><div class="ph" style="right:-40px;top:130px;transform:rotate(8deg)"><img src="${img(man['heirloom'].phone)}"></div>` },
 ...[
  ['work', 'Work · Andrew Garretson', 'Seven products. <em>Ready to explore.</em>', `Installable web apps, AI and voice, games and Web3 · each with a live link`, ['sntry', 'civicard']],
  ['services', 'Services · Andrew Garretson', 'What I can <em>build for you.</em>', `${offers.length} packages · fixed quote after a scoping call · weekly demos`, ['driven-grow', 'lastword']],
  ['ship-log', 'Ship log 2026 · Andrew Garretson', 'Consistency <em>you can check.</em>', `${stats.activeDays} build days · ${stats.longestStreak}-day streak · ${stats.total.toLocaleString()} commits in 2026`, null],
  ['about', 'About · Andrew Garretson', 'One builder, <em>start to finish.</em>', 'Michigan, USA · design, code, contracts and launch', ['oath-table', 'heirloom']],
  ['contact', 'Start a project · Andrew Garretson', 'Let’s build <em>it.</em>', 'Tell me the idea, the timeline and a rough budget', ['onair', 'sntry']],
].map(([og, k, h, p, shots]) => ({ og, accent: '#2B3BFF', html: `${shots ? `<div class="shot"><img src="${img(man[shots[0]].card)}" style="width:100%"></div><div class="ph"><img src="${img(man[shots[1]].phone)}"></div>` : ringArt()}<div class="t"><div class="k"><b>main</b> ${k}</div><h1 style="font-size:96px">${h}</h1><p>${p}</p></div>` })),
 ...projects.map(p => ({ og:p.slug, accent:p.accent, dark:true, html:`<div class="shot"><img src="${img(man[p.slug].card)}" style="width:100%"></div><div class="ph"><img src="${img(man[p.slug].phone)}"></div><div class="t" style="--acc:${p.accent}"><div class="k"><b style="color:${p.accent}">case study</b> Andrew Garretson</div><h1>${p.name}</h1><p>${p.card || p.tagline}</p><span class="pill">● ${p.status.label}</span></div>` }))];
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome' });
const pg = await b.newPage({ viewport:{ width:1200, height:630 } });
for (const x of pages) {
  await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="${x.dark ? 'dk' : ''}"><div class="g" style="background:${x.dark ? `radial-gradient(700px 420px at 85% 10%,${x.accent}40,transparent 70%)` : 'none'}"></div><div class="rail"></div><div class="node" style="top:78px"></div><div class="node b" style="top:540px"></div>${x.html}<div class="f"><span class="m">AG</span>bigbenny1231.github.io/portfolio</div></body></html>`, { waitUntil:'load' });
  await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(150);
  await pg.screenshot({ path:`site/og/${x.og}.png` });
}
// apple touch icon
await pg.setViewportSize({ width:180, height:180 });
await pg.setContent(`<body style="margin:0;width:180px;height:180px;display:grid;place-items:center;background:#121014;font:600 60px monospace;color:#EEEAE2;position:relative">AG<i style="position:absolute;left:22px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:50%;background:#2B3BFF"></i></body>`);
await pg.screenshot({ path:'site/assets/apple-touch-icon.png' });
await b.close(); console.log('og done', pages.length);
