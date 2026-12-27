import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const root = 'https://wudwerd.github.io/27-left/';
function follow(ua, touches, search, referrer = '') {
  let target;
  const html = read('go/index.html');
  const links = new Map([...html.matchAll(/<a id="(\w+)" href="([^"]+)"/g)]
    .map(([,id,href]) => [id,{href:new URL(href,root+'go/').href,getAttribute:()=>href}]));
  const document = {referrer,documentElement:{dataset:{}}, querySelector:()=>null,
    querySelectorAll:()=>links.values(),getElementById:id=>id==='deviceLinks'||links.get(id)};
  const context = {URL,document,navigator:{userAgent:ua,maxTouchPoints:touches},
    location:{href:root+'go/'+search,replace:url=>{target=url;}}};
  runInNewContext(read('campaign.js'),context);
  runInNewContext(read('go/route.js'),context);
  return target;
}
test('Apple, iPad desktop mode, Mac preview, older phones and non-Apple browser play',()=>{
  const app = 'https://apps.apple.com/app/id6847284000';
  for(const [ua,touches,path] of [
    ['iPhone CPU iPhone OS 18_6 like Mac OS X',5,app],['iPad',5,app],['Macintosh',5,app],
    ['Macintosh',0,root+'#mac'],['iPhone OS 16_7',5,root+'spot/'],['iPod',1,root+'spot/'],
    ['Android',5,root+'spot/'],['Windows',0,root+'spot/'],['',0,root+'spot/']
  ]) assert.equal(follow(ua,touches,'?next=evil&email=private#score'),path);
  assert.equal(follow('iPhone',5,'?choose=1'),undefined);
});
test('preserve only approved campaigns across the fixed redirects',()=>{
  const app='https://apps.apple.com/app/id6847284000';
  for (const tag of ['ig-profile','yt-profile','tt-profile']) {
    const query='?ct='+tag+'&email=private#score';
    assert.equal(follow('iPhone',5,query),app+'?pt=120290037&ct='+tag+'&mt=8');
    assert.equal(follow('Android',5,query),root+'spot/?ct='+tag);
    assert.equal(follow('Macintosh',0,query),root+'?ct='+tag+'#mac');
  }
  for (const query of ['?ct=unknown','?ct=yt-profile&ct=ig-profile']) {
    assert.equal(follow('iPhone',5,query),app);
  }
  assert.equal(follow('iPhone',5,'','https://m.youtube.com/shorts/private'),app+'?pt=120290037&ct=yt-web&mt=8');
});
test('one correct banner per game and no native form submissions',()=>{
  for (const slug of ['spot','touchdown','concorde']) {
    const html=read(slug+'/index.html');
    assert.equal(html.match(/name="apple-itunes-app"/g).length,1);
    assert.ok(html.includes('content="app-id=6847284000'));
    if (slug==='concorde') continue;
    assert.ok(html.includes("form-action 'none'"));
    assert.ok(html.includes('https://club-27-left.onrender.com/v1/interest'));
    assert.ok(html.includes('data-game="'+slug+'"'));
    assert.ok(html.indexOf('go/route.js')<html.indexOf('go/results.js'));
  }
  assert.ok(read('privacy.html').includes('id="alerts"'));
});
test('the challenge targets survive both game pages and match the Flight Club checksum',()=>{
  for (const [slug,job,target] of [['spot',12,91],['touchdown',3,92]]) {
    const checksum=(job*43+target*7)%97;
    const code='27L1-'+String(job).padStart(2,'0')+'-00000-0'+target+'-'+checksum;
    const html=read(slug+'/index.html');
    if (slug==='spot') assert.ok(html.includes('../fly/#'+code));
    else {
      assert.ok(html.includes('left27://challenge/'+code));
      assert.ok(html.includes('>'+code+'</textarea>'));
    }
  }
});
test('the Heathrow film opens its own browser game or a tagged store page',()=>{
  for (const channel of ['tt','ig','yt']) {
    const tag=channel+'-heathrow98';
    const params='?ct='+tag+'&next=wrong#private';
    assert.equal(follow('Android',4,params),root+'touchdown/?ct='+tag);
    assert.equal(follow('iPhone',5,params),'https://apps.apple.com/app/id6847284000?pt=120290037&ct='+tag+'&mt=8');
  }
  assert.equal(follow('Android',5,'?ct=yt-heathrow98&ct=bad'),root+'spot/');
});
