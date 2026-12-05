import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:8765/portfolio/';
const out = process.argv[3] || 'review';
const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome' });
for (const [kind, o] of [['desktop',{viewport:{width:1440,height:900}}],['mobile',{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]) {
  const c = await b.newContext(o); const p = await c.newPage(); const errs=[];
  p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text()) });
  for (const [n,u] of [['home',''],['cs-onair','work/onair/'],['cs-heirloom','work/heirloom/']]) {
    await p.goto(base+u,{waitUntil:'networkidle'}); await p.waitForTimeout(1500);
    await p.screenshot({path:`shots/${out}-${n}-${kind}.png`});
    if (n==='home') { await p.evaluate(()=>document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))); await p.waitForTimeout(900); await p.screenshot({path:`shots/${out}-${n}-${kind}-full.png`, fullPage:true}); }
    if (n==='cs-onair') { await p.evaluate(()=>document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'))); await p.waitForTimeout(900); await p.screenshot({path:`shots/${out}-${n}-${kind}-full.png`, fullPage:true}); }
    const ow = await p.evaluate(()=>document.documentElement.scrollWidth - innerWidth);
    console.log(kind, n, 'overflowX=', ow);
  }
  console.log(kind,'errors', JSON.stringify(errs.slice(0,5)));
  await c.close();
}
await b.close();
