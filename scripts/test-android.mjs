import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const target = 'https://wudwerd.github.io/27-left/android/';
function page(suffix = '', navigator = {}) {
  const fields = {};
  for (const [,id] of read('android/index.html').matchAll(/\bid="([^"]+)"/g)) {
    fields[id] = {hidden:true, textContent:'', select() { this.selected = true; }};
  }
  fields.subject.textContent = '27 LEFT Android';
  fields.email.textContent = 'chris@kw-pr.com';
  runInNewContext(read('android/test.js'), {URL, location:new URL(target + suffix), navigator,
    document:{getElementById:id=>fields[id]}});
  return fields;
}
test('Android requests are private, require the published price and link to the right clip', () => {
  const html = read('android/index.html');
  for (const s of ['£4.99 UK', '$4.99 US', 'closed test', '14 days', 'phone model', 'Play Store country',
    'chris@kw-pr.com', '27-LEFT-Android.mp4', 'Assisted flight on Mac', 'href="#invite"']) assert.ok(html.includes(s),s);
  assert.doesNotMatch(html, /mailto:|type="email"|play\.google\.com\/store/);
  assert.ok(read('sitemap.xml').includes('<loc>' + target + '</loc>'));
  assert.ok(read('sitemap.txt').includes(target));
});
test('Only known sources affect the suggested subject. Shares omit private URL data.',async () => {
  const writes = [];
  const f = page('?via=dubai&unknown=ignore#never-copy',{clipboard:{writeText:async str=>writes.push(str)}});
  assert.equal(f.subject.textContent, '27 LEFT Android (Dubai)');
  assert.equal(page('?via=yt&via=home').subject.textContent,'27 LEFT Android');
  assert.equal(page('?via=untrusted').subject.textContent,'27 LEFT Android');
  assert.equal(writes.length,0);
  await f.copy.onclick();
  await f.share.onclick();
  assert.deepEqual(writes,['chris@kw-pr.com', target+'?via=mate']);
  const fallback = page();
  await fallback.share.onclick();
  assert.equal(fallback.manual.value,target+'?via=mate');
  assert.equal(fallback.manual.selected,true);
  let shared;
  const native = page('?via=ig#private',{share:async data=>{shared=data;}});
  await native.share.onclick();
  assert.equal(shared.url,target+'?via=mate');
  assert.match(shared.text,/£4.99/);
});
test('Entrances keep Apple links and select an Android invitation without redirecting',()=>{
  for (const dir of ['','iphone/','dubai/','kai-tak/','spot/','touchdown/','christmas/','280/','concorde/','concorde-flight-simulator/','fly/','press/']) {
    const html = read(dir+'index.html');
    const via = html.match(/href="(?:\.\.\/)?android\/\?via=([a-z0-9]+)"/)?.[1];
    assert.ok(via, dir);
    assert.ok(page('?via='+via).subject.textContent.includes('('),dir);
    assert.ok(html.includes('id6847284000'),dir);
  }
  for (const [agent,expected] of [['Mozilla Android 16',true],['iPhone',false],['Macintosh',false]]) {
    const names = new Set();
    runInNewContext(read('android/links.js'),{navigator:{userAgent:agent},document:{documentElement:{classList:names}}});
    assert.equal(names.has('on-android'), expected);
  }
});
