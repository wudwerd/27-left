// Play the local films with Chrome. No public requests. By default use mock
// responses, or set TEST_CLUB_PORT for a temporary loopback Flight club server.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const site = 'https://wudwerd.github.io/27-left/';
const endpoint = 'https://club-27-left.onrender.com/v1/interest';
const headers = {'Access-Control-Allow-Origin':'https://wudwerd.github.io'};
const target = process.env.TEST_CLUB_PORT;
if (target) assert.match(target,/^[1-9]\d{0,4}$/);
const types = {'.css':'text/css','.js':'text/javascript','.html':'text/html','.mp4':'video/mp4',
  '.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.webp':'image/webp'};
async function local(route) {
  const url = new URL(route.request().url());
  if (!url.href.startsWith(site)) return route.abort();
  const file = path.join(root,url.pathname.slice('/27-left/'.length)+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
  const contentType = types[path.extname(file)];
  const range = route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/);
  if (!range) return route.fulfill({path:file,contentType});
  const buf = fs.readFileSync(file), from = Number(range[1]), to = range[2]?Number(range[2]):buf.length-1;
  return route.fulfill({status:206,body:buf.subarray(from,to+1),contentType,
    headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+from+'-'+to+'/'+buf.length}});
}
async function play(browser,name,userAgent,width,height,game,scenario) {
  const page = await browser.newPage({viewport:{width,height}, userAgent,hasTouch:name==='ipad'});
  page.setDefaultTimeout(6500);
  const errors=[], sent=[];
  const spot = game==='spot';
  let checks=0, fail=scenario==='submit';
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const req = route.request();
    if (req.url().includes('example.org') || (req.url()!==endpoint && req.postData()?.includes('example.org'))) errors.push('Email escaped form');
    if (req.url()!==endpoint) return local(route);
    assert.equal(req.headers().origin,headers['Access-Control-Allow-Origin']);
    if (req.method()==='GET') checks++;
    else {
      assert.equal(req.method(),'POST');
      assert.equal(req.headers()['content-type'],'text/plain');
      sent.push(JSON.parse(req.postData()));
    }
    if (scenario==='unavailable'|| (req.method()==='POST' && fail)) return route.fulfill({status:503,headers,json:{}});
    if (target) {
      const res=await fetch('http://127.0.0.1:'+target+'/v1/interest',{method:req.method(),
        headers:{Origin:req.headers().origin,'Content-Type':'text/plain'},body:req.postData()||undefined});
      return route.fulfill({status:res.status,headers:{'Access-Control-Allow-Origin':res.headers.get('Access-Control-Allow-Origin')},json:await res.json()});
    }
    return route.fulfill({headers,json:req.method()==='GET'?{available:true}:{received:true}});
  });
  try {
    const el=selector=>page.locator(selector);
    const rematch = name==='android' && !spot;
    await page.goto(site+game+'/?ct='+(rematch?'tt-heathrow98':'yt-profile')+'&ignored=123#private',{waitUntil:'domcontentloaded'});
    assert.equal(checks,0);
    await el(spot?'#start':'#primary').click();
    await page.waitForFunction(id=>document.querySelector(id).currentTime>.22,spot?'#film':'#video');
    await el(spot?'#touch':'#screen').click();
    await el(spot?'#result':'#results').waitFor();
    if(spot) assert.match(await el('.access-score').getAttribute('href'),/fly\/\?ct=yt-profile#27L1-12-00000-091-86$/);
    else {
      const code=rematch?'27L1-03-00000-098-39':'27L1-03-00000-092-94';
      assert.equal(await el('#manual').inputValue(),code);
      assert.equal(await el('#openFlight').getAttribute('href'),'left27://challenge/'+code);
      assert.equal(await el('#targetScore').textContent(),rematch?'98/100':'92/100');
    }
    const panel=el('#playerAccess details');
    if (scenario==='unavailable') {
      await page.waitForTimeout(150);
      assert.equal(await panel.isVisible(),false);
    } else await panel.waitFor();
    assert.equal(checks,1);
    assert.equal(sent.length,0);
    if (name==='iphone'||name==='ipad') {
      const link=el(spot?'.access-link':'#resultStore');
      assert.ok(await link.isVisible());
      assert.match(await link.getAttribute('href'),/id6847284000\?pt=120290037&ct=yt-profile&mt=8$/);
    } else if (name==='mac') {
      assert.match(await el(spot?'.access-link':'#resultMac').getAttribute('href'),/mac-1.4-96\/.+\.zip$/);
    } else {
      assert.equal(await el('#resultStore').isVisible(),false);
      if (name==='android') assert.equal(await el(spot?'.access-link':'#results .play-invite').isVisible(),true);
    }
    if (scenario!=='unavailable') {
      assert.equal(await el('#androidAlert').isChecked(),false);
      assert.equal(await el('#weeklyAlert').isChecked(),false);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow on '+name+' '+game);
    if(process.env.CHECK_SHOTS) await page.screenshot({path:path.join(process.env.CHECK_SHOTS,name+'-'+game+'.png'),fullPage:true});
    if (scenario==='submit'||scenario==='handover') {
      const address = game+'@example.org';
      await el('#playerEmail').fill(address);
      const submit=el('#playerAccess button');
      await submit.click();
      assert.equal(sent.length,0);
      await el('#weeklyAlert').check();
      if (scenario==='handover') {
        await el('#sharing summary').click();
        await el('#pass').click();
        assert.equal(await el('#playerEmail').inputValue(),'');
        assert.equal(await el('#weeklyAlert').isChecked(),false);
        assert.equal(sent.length,0);
      } else {
        if(spot) await el('#androidAlert').check();
        await submit.click();
        await page.getByText(/couldn’t confirm/).waitFor();
        fail=false;
        await submit.click();
        await page.getByText(/Request received/).waitFor();
        assert.equal(await el('#playerEmail').inputValue(),'');
        assert.equal(sent.length,2);
        assert.deepEqual(sent[1],{email:address,android:spot,weekly:true,source:game,notice:'2026-12-27'});
        await el('#retry').click();
        await el(spot?'#result':'#results').waitFor({state:'hidden'});
        assert.equal(await el('#weeklyAlert').isChecked(),false);
      }
    }
    if (name==='iphone') {
      const code = spot ? '27L1-12-00000-091-86' : '27L1-03-00000-092-94';
      if (spot) await el('.access-score').click();
      else await page.goto(site+'fly/#'+code);
      await el('#open').waitFor();
      assert.equal(await el('#code').inputValue(),code);
      assert.equal(await el('#title').textContent(),spot?'The checkerboard':'After the rain');
      assert.equal(await el('#points').textContent(),spot?'91':'92');
      assert.equal(await el('#open').getAttribute('href'),'left27://challenge/'+code);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',name,game,width+'x'+height,scenario);
  } finally { await page.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const profiles=[
      ['iphone','iPhone OS 18_6 like Mac OS X',390,844,'normal'],
      ['ipad','Macintosh; Intel Mac OS X',820,1180,'normal'],
      ['mac','Macintosh; Intel Mac OS X',1280,860,'normal'],
      ['windows','Windows NT 10.0',1024,768,'unavailable'],
      ['old','iPhone OS 16_3 like Mac OS X',320,640,'normal'],
      ['android','Android 15',390,844,'submit'],
      ['landscape','Windows NT 10.0',844,390,'handover']
    ];
    for (const [name,ua,w,h,scenario] of profiles) {
      for (const game of ['spot','touchdown']) {
        if (scenario==='handover' && game==='spot') continue;
        await play(browser,name,ua,w,h,game,scenario);
      }
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
