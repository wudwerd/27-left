// Run after build-render.mjs with Playwright and its Chromium browser installed.
// Test local static files in isolation, with no real traffic to the stores or counters.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const render = 'https://two7-left.onrender.com/';
const pages = 'https://wudwerd.github.io/27-left/';
const types = {'.css':'text/css','.js':'text/javascript','.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.gif':'image/gif'};
async function serve(route) {
  const url = new URL(route.request().url());
  const host = url.href.startsWith(pages) ? pages : url.href.startsWith(render) ? render : null;
  if (!host || route.request().resourceType() === 'media') return route.abort();
  const file = url.pathname.slice(new URL(host).pathname.length) + (url.pathname.endsWith('/')?'index.html':'');
  const local = path.join(root, host === render ? 'dist' : '', file);
  if (!fs.existsSync(local)) return route.fulfill({status:404, body:'Not found'});
  return route.fulfill({path:local,contentType:types[path.extname(local)] || 'application/octet-stream'});
}
async function check(page, url, selector, tag) {
  await page.goto(url);
  const target = page.locator(selector).first();
  const link = new URL(await target.getAttribute('href'));
  assert.equal(link.origin, 'https://apps.apple.com');
  assert.ok(link.pathname.endsWith('/id6847284000'));
  assert.equal(link.searchParams.get('pt'),'120290037');
  assert.equal(link.searchParams.get('ct'), tag);
  if (url.includes('country=gb')) assert.ok(link.pathname.startsWith('/gb/'));
  if (url.includes('beat=96')) assert.match(await page.locator('h1').innerText(), /96/);
  if (await page.locator('a[href="#cessna"]').count()) await page.locator('a[href="#cessna"]').first().click();
  const image = page.locator('#cessna img').first();
  await image.scrollIntoViewIfNeeded();
  await image.evaluate(el=>el.decode());
  assert.equal(await image.evaluate(el=>el.naturalWidth),1758);
  assert.ok(await page.locator('#cessna a[href$="cessna-LICENSE.txt"]').isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Overflow on '+url);
  if (process.env.CHECK_SHOTS && page.viewportSize().width === 390 && url.startsWith(render)) {
    const label = url.includes('/press/')?'press':url.includes('support.html')?'home':'iphone';
    await page.locator('#cessna').screenshot({path:path.join(process.env.CHECK_SHOTS,label+'-cessna.png')});
    if (label==='iphone') {
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:path.join(process.env.CHECK_SHOTS,'iphone-top.png')});
    }
  }
}
(async()=>{
  const browser = await chromium.launch();
  try {
    for (const [width,height] of [[320,640],[390,844],[844,390],[820,1180],[1440,900]]) {
      const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      await page.route('**/*',serve);
      for (const host of [pages, render]) {
        await check(page,host+'iphone/?country=gb&beat=96&ct=yt-profile','#cessna .download','yt-profile');
        await check(page,host+(host===render?'support.html':''),'#cessna .btn','web-cessna');
        await check(page,host+'press/?ct=press-kit26#cessna','[data-store]','press-kit26');
      }
      await check(page,render+'?country=gb','#cessna .download','web-cessna');
      assert.ok((await page.locator('#store').getAttribute('href')).includes('ct=web-iphone'));
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'x'+height+' | 7 landing and press routes | campaign, country, shared score, image, credits and width');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
