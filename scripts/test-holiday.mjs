import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const root = 'https://wudwerd.github.io/27-left/';
function christmas(day, hash='') {
  const fields = {};
  for (const [,name] of read('christmas/index.html').matchAll(/\bid="([^"]+)"/g)) {
    fields[name] = Object.assign(new EventTarget(), {
      value: '', classList: {toggle(){}}, setAttribute(){}, removeAttribute(key){ delete this[key]; }
    });
  }
  const days = [21,22,23,24,25,26].map(d=>fields['day'+d]);
  const document = Object.assign(new EventTarget(), {
    getElementById: name=>fields[name], querySelectorAll:()=>days
  });
  let now = Date.UTC(2026,11,day,23,59,59);
  class Clock extends Date {static now(){return now;}}
  runInNewContext(read('christmas/christmas.js'),{
    document,location:new URL(root+'christmas/'+hash),window:new EventTarget(),URL,
    Date:Clock,setTimeout(){},clearTimeout(){}
  });
  return {fields, roll(){now+=86400000;document.dispatchEvent(new Event('visibilitychange'));}};
}

test('Six UTC flights match the game. Only practice codes are shared.',()=>{
  const {fields,roll} = christmas(21);
  for(const [day,job] of [[21,21],[22,6],[23,11],[24,23],[25,18],[26,4]]){
    assert.match(fields.status.textContent,/Today/);
    const code = '27L1-'+String(job).padStart(2,'0')+'-00000-090-'+String((43*job+7*90)%97).padStart(2,'0');
    assert.equal(fields.practise.href,'../fly/?ct=xmas'+day+'#'+code);
    roll();
  }
  assert.match(fields.status.textContent,/Practice/);
});
test('A pilot invite is pinned to Kai Tak. Invalid scores cannot be shared.',()=>{
  const {fields,roll} = christmas(21,'?ct=pilot26#pilot');
  const share = ()=>new URL(fields.whatsapp.href).searchParams.get('text');
  assert.equal(fields.title.textContent,'Kowloon roofs');
  assert.ok(share().includes('pilot26#pilot'));
  const enter=value=>{fields.score.value=value;fields.score.dispatchEvent(new Event('input'));};
  enter('101');
  assert.ok(fields.share.disabled && fields.copy.disabled && fields.whatsapp.hidden);
  enter('94');
  assert.ok(!fields.share.disabled && share().includes('#27L1-11-00000-094-64'));
  roll();
  assert.equal(fields.score.value,'94');
  assert.equal(christmas(22,'#day25').fields.title.textContent,'Lagoon wind');
});
test('Store tags survive both hosts. Unknown and repeated tags cannot replace them.',()=>{
  for (const base of [root,'https://two7-left.onrender.com/']) {
    for (const tag of ['ig-pilot26','xmas25','unknown','pilot26&ct=other']) {
      const a={href:'https://apps.apple.com/app/apple-store/id6847284000?ct=christmas26',getAttribute(){return this.href;}};
      const document={querySelectorAll:()=>[a],querySelector:()=>null};
      runInNewContext(read('campaign.js'),{document,location:new URL(base+'christmas/?ct='+tag),URL});
      assert.equal(new URL(a.href).searchParams.get('ct'),['ig-pilot26','xmas25'].includes(tag)?tag:'christmas26');
    }
  }
});
