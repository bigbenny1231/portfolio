import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:8765/portfolio/'; const tag = process.argv[3] || 'sec';
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome' });
for (const [kind, o] of [['d',{viewport:{width:1440,height:900}}],['m',{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]) {
  const c = await b.newContext(o); const p = await c.newPage();
  await p.goto(base,{waitUntil:'networkidle'});
  console.log(kind,'overflow', await p.evaluate(()=>{const w=innerWidth;return [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>w+1 && !e.closest('.heat-scroll,.filters')).slice(0,5).map(e=>e.className||e.tagName)}));
  for (const s of ['#shiplog','#work','#offers','#ask','#contact']) {
    await p.evaluate(s=>document.querySelector(s).scrollIntoView(), s); await p.waitForTimeout(1600);
    await p.screenshot({path:`shots/${tag}-${kind}-${s.slice(1)}.png`});
  }
  await c.close();
}
await b.close();
