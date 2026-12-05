import { chromium } from 'playwright';
const sites = [["sntry","https://www.sntry.fun/"],["apex","https://www.sntry.fun/protocol"],["onair","https://bigbenny1231.github.io/onair/?nosting"],["oathtable","https://oathtable-waitlist.vercel.app/"],["heirloom","https://heirloomqore.vercel.app/"],["lastword","https://lastwordvault.vercel.app/"],["drivengrow","https://driven-grow.vercel.app/"],["civicard","https://civicard-zeta.vercel.app/"],["onair-room","https://bigbenny1231.github.io/onair/?nosting#/live/botball"],["civicard-person","https://civicard-zeta.vercel.app/search"]];
const only = process.argv[2] ? process.argv[2].split(',') : null;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--disable-blink-features=AutomationControlled'] });
for (const [name, url] of sites) {
  if (only && !only.includes(name)) continue;
  for (const [kind, opts] of [['desktop', {viewport:{width:1440,height:900}, deviceScaleFactor:1, userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'}], ['mobile', {viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'}]]) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.setItem('onair.onboarded','1'); sessionStorage.setItem('onair.sting','1'); } catch(e){} });
    const p = await ctx.newPage();
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await p.waitForTimeout(8000);
      for (const sel of ['button:has-text("Skip")','button:has-text("Accept")','button:has-text("Got it")']) { const el = p.locator(sel).first(); if (await el.isVisible().catch(()=>false)) { await el.click().catch(()=>{}); await p.waitForTimeout(1500); } }
      await p.screenshot({ path: `shots/${name}-${kind}.png` });
      await p.mouse.wheel(0, opts.viewport.height*0.9); await p.evaluate(h=>window.scrollBy(0,h), opts.viewport.height*0.9); await p.waitForTimeout(2500);
      await p.screenshot({ path: `shots/${name}-${kind}-2.png` });
      console.log('ok', name, kind, p.url());
    } catch (e) { console.log(`!! ${name} ${kind} ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
}
await b.close();
