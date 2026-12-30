import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = file => readFileSync(new URL('../'+file, import.meta.url),'utf8');
const html=read('heathrow/index.html');
const src=read('heathrow/approach.js');
const base='https://wudwerd.github.io/27-left/heathrow/';
const store='https://apps.apple.com/app/apple-store/id6847284000?pt=120290037&ct=heathrow20&mt=8';
function load(search='',navigator={},withQR=true){
  const encoded=[],labels=[];
  const ctx={fillRect(){},fillText(s){labels.push(s)}};
  const item=()=>({
    value:'',checked:false,hidden:true,textContent:'',events:{},getAttribute(k){return this[k]},parentElement:{classList:{add(){}}},
    addEventListener(k,fn){this.events[k]=fn}, setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    focus(){},select(){this.selected=true},click(){this.clicked=true},
    getContext(){return ctx},toDataURL(){return 'data:image/png;base64,example'}
  });
  const ids=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],item()]));
  ids.store.href=store; ids.target.textContent='81';ids.verb.textContent='Beat';
  const document={getElementById:id=>ids[id],createElement:item,
    querySelectorAll:()=>[ids.store],querySelector:()=>null,referrer:''};
  const globals={document,navigator,URL,location:{href:base+search}};
  if(withQR)globals.qrcode=()=>({addData(s){encoded.push(s)},make(){},getModuleCount(){return 33},isDark(){return false}});
  runInNewContext(read('campaign.js'),globals);
  runInNewContext(src,globals);
  return {ids,labels,encoded,click:key=>ids[key].events.click()};
}
test('Heathrow and store links on both homepages, route and rollout instructions',()=>{
  for(const f of ['index.html','iphone/index.html','touchdown/index.html'])
    assert.match(read(f),/href="(?:\.\.\/)?heathrow\//);
  assert.ok(html.includes(store.replaceAll('&','&amp;')));
  for(const term of ['Fly anywhere → Oxford → Final approach','Stay on the runway until you stop','our test flight','Day and Calm']) assert.ok(html.includes(term));
  assert.doesNotMatch(html,/left27:|mailto:/);
  assert.ok(read('scripts/build-render.mjs').includes("'heathrow'"));
});
test('Input is limited to actual landing scores. A blank or failed attempt is never zero',async()=>{
  for(const n of ['','0','00','01','100.0','-1','101','1e1','<script>','none','2 5']){
    const {ids,click}=load(); ids.points.value=n; await click('copy');
    assert.equal(ids.points['aria-invalid'],'true');assert.ok(ids.fallback.hidden);
  }
  const {ids,click}=load();ids['no-score'].checked=true;ids['no-score'].events.change();
  assert.ok(ids.points.disabled); await click('copy');
  assert.equal(ids.fallback.value,base+'?ct=mate27l&beat=none');
  assert.equal(load('?beat=none').ids.verb.textContent,'Can you land it?');
});
test('Every score round trips with its control mode and without personal or source data',async()=>{
  for(const [n,mode] of [['1',''],['81','assisted'],['99','simulation'],['100','simulation']]){
    let sent;
    const {ids,click}=load('?ct=heathrow20&name=example&beat=42#private',{share:async d=>{sent=d}});
    ids.points.value=n;ids.mode.value=mode;await click('share');
    assert.equal(sent.url,base+'?ct=mate27l&beat='+n+(mode?'&mode='+mode:''));
    const result=load(new URL(sent.url).search);
    assert.equal(result.ids.target.textContent,n);
    assert.equal(result.ids.verb.textContent,n==='100'?'Match':'Beat');
    assert.ok(result.ids.credit.textContent.toLowerCase().includes(mode||'unknown'));
    assert.match(result.ids.store.href,/ct=mate27l&/);
    assert.equal(result.encoded[0],result.ids.store.href);
  }
});
test('Malformed URLs, duplicates and untrusted campaign values are ignored',()=>{
  for(const q of ['?beat=0','?beat=101','?beat=1&beat=42','?beat=<img>','?mode=simulation']){
    const {ids}=load(q+'&ct=bad');assert.equal(ids.target.textContent,'81');assert.equal(ids.store.href,store);
  }
  assert.match(load('?beat=72&mode=unknown').ids.credit.textContent,/Mode unknown/);
  assert.match(load('?ct=touch27l').ids.store.href,/ct=touch27l&/);
  assert.equal(load('?ct=touch27l&ct=mate27l').ids.store.href,store);
});
test('Cancellation, clipboard fallback, a blocked clipboard and stale results',async()=>{
  let copied;
  const cancelled=load('',{share:async()=>{throw {name:'AbortError'}},clipboard:{writeText:async x=>{copied=x}}});
  cancelled.ids.points.value='61';await cancelled.click('share');assert.equal(copied,undefined);
  const copiedLink=load('',{clipboard:{writeText:async x=>{copied=x}}});
  copiedLink.ids.points.value='65';await copiedLink.click('copy');assert.equal(copied,base+'?ct=mate27l&beat=65');
  const blocked=load('',{},false);blocked.ids.points.value='72';await blocked.click('share');
  assert.equal(blocked.ids.fallback.selected,true);assert.ok(blocked.ids.save.hidden);
  blocked.ids.points.events.input();assert.ok(blocked.ids.fallback.hidden);assert.equal(blocked.ids.fallback.value,'');
});
test('Scorecard QR opens the exact challenge and clears after edits',()=>{
  const {ids,click,encoded,labels}=load();ids.points.value='85';ids.mode.value='simulation';click('save');
  assert.ok(ids.file.clicked);assert.equal(encoded[1],base+'?ct=mate27l&beat=85&mode=simulation');
  assert.ok(labels.includes('85'));assert.match(ids.file.download,/85\.png$/);
  ids.mode.events.change();assert.ok(ids.file.hidden);assert.equal(ids.file.href,undefined);
});
