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
  const days = [21,22,23,24,25,26,27,28,29,30,31,"01","02","03","04","05"].map(d=>fields['day'+d]);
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

test('Sixteen UTC flights match the game. Only practice codes are shared.',()=>{
  const {fields,roll} = christmas(21);
  for(const [day,job] of [[21,21],[22,6],[23,11],[24,23],[25,18],[26,4],[27,13],[28,16],[29,25],[30,5],[31,14],['01',19],['02',1],['03',20],['04',7],['05',3]]){
    assert.match(fields.status.textContent,/Today/);
    const aim=day===31?75:90;
    const code = '27L1-'+String(job).padStart(2,'0')+'-00000-'+String(aim).padStart(3,'0')+'-'+String((43*job+7*aim)%97).padStart(2,'0');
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
    for (const tag of ['ig-pilot26','xmas25','xmas27','xmas01','ig-xmas26','tt-xmas26','yt-xmas26','unknown','pilot26&ct=other']) {
      const a={href:'https://apps.apple.com/app/apple-store/id6847284000?ct=christmas26',getAttribute(){return this.href;}};
      const document={querySelectorAll:()=>[a],querySelector:()=>null};
      runInNewContext(read('campaign.js'),{document,location:new URL(base+'christmas/?ct='+tag),URL});
      assert.equal(new URL(a.href).searchParams.get('ct'),['ig-pilot26','xmas25','xmas27','xmas01','ig-xmas26','tt-xmas26','yt-xmas26'].includes(tag)?tag:'christmas26');
    }
  }
});

test('January invites, New Year rollover, finished boards and composed scores',()=>{
  const january=christmas(31,'?ct=xmas01#day01');
  const {fields,roll}=january;
  const invite=()=>new URL(fields.whatsapp.href).searchParams.get('text');
  assert.match(fields.when.textContent,/1 Jan 2027/);
  assert.match(fields.status.textContent,/Opens 1 Jan/);
  assert.match(invite(),/1 January .*ny-invite&mode=assist#day01/s);
  roll();
  assert.match(fields.status.textContent,/Today/);
  assert.equal(fields.title.textContent,'Tropical squall');
  assert.match(fields.practise.href,/xmas01#27L1-19-/);
  roll();
  assert.match(fields.status.textContent,/Practice/);
  assert.match(fields.start.textContent,/Daily landing/);
  const dec=christmas(31);
  dec.fields.score.value='97';
  dec.roll();
  assert.match(dec.fields.whatsapp.href,/27L1-14-00000-097/);
  assert.equal(dec.fields.title.textContent,'Neon right');
  assert.equal(christmas(28,'#day27').fields.title.textContent,'Monsoon');
  assert.equal(christmas(28,'?ct=xmas01&ct=xmas27').fields.title.textContent,'Over the fence');
});

test('First call to action and QR go straight to Apple with the correct source and region',()=>{
  for (const page of ['index.html','iphone/index.html','christmas/index.html']) {
    const html=read(page);
    assert.ok(html.indexOf('href="https://apps.apple.com/app/apple-store/id6847284000?')<html.indexOf('href="'+(page==='index.html'?'':'../')+'touchdown/'));
    assert.ok(html.indexOf('campaign.js?')<html.indexOf('install.js?'));
  }
  for (const ct of ['web-home','web-iphone','ig-xmas26','tt-xmas26','yt-paid']) {
    const src='https://apps.apple.com/gb/app/apple-store/id6847284000?pt=120290037&ct='+ct+'&mt=8';
    const headline={},desc={},strip={querySelector:s=>s==='strong'?headline:desc};
    const canvas={getContext(){return {fillRect(){}}}};
    const document=Object.assign(new EventTarget(),{querySelector:()=>({href:src}),getElementById:id=>id==='app-strip'?strip:canvas});
    let now=Date.UTC(2026,11,25),encoded;
    class Clock extends Date {static now(){return now;}}
    const make=runInNewContext(read('spot/qr.js')+';qrcode');
    function qrcode(...args) {
      const qr=make(...args),add=qr.addData;
      qr.addData=value=>{encoded=value;add(value);};
      return qr;
    }
    runInNewContext(read('christmas/install.js'),{URL,Date:Clock,document,qrcode,window:new EventTarget(),setTimeout(){},clearTimeout(){}});
    assert.equal(strip.href,encoded);
    assert.equal(strip.href,ct.startsWith('web-')?src.replace(ct,'web-festive26'):src);
    assert.match(desc.textContent,/Maho/);
    now=Date.UTC(2026,11,31);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.match(desc.textContent,/beat 75/);
    assert.equal(strip.href,ct.startsWith('web-')?src.replace(ct,'web-kaitak75'):src);
    assert.equal(encoded,strip.href);
    now=Date.UTC(2027,0,1);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.match(desc.textContent,/First landing/);
    now+=86400000;
    document.dispatchEvent(new Event('visibilitychange'));
    assert.match(desc.textContent,/sun goes down/);
    assert.equal(strip.href,ct.startsWith('web-')?src.replace(ct,'ny27'):src);
    now=Date.UTC(2027,0,6);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(strip.href,src);
    assert.equal(encoded,src);
    assert.equal(headline.textContent,'27 LEFT · Flight Simulator');
  }
});

function invitation(url) {
  const data = {};
  for (const [,id] of read('fly/index.html').matchAll(/\bid="([^"]+)"/g)) data[id] = {};
  const document = {getElementById: id=>data[id], querySelector:()=>({})};
  runInNewContext(read('fly/fly.js'),{document,location:new URL(url),navigator:{userAgent:'iPhone'},window:new EventTarget(),URL,Date});
  return data;
}

test('All seven first scores, modes and retries return to the correct flight. 100 is a draw target.',()=>{
  for (const [index,id] of ['30','31','01','02','03','04','05'].entries()) {
    for (const mode of ['Simulation','Assisted']) {
      const {fields:f}=christmas(30+index);
      f.mode.value=mode;
      f.score.value=index===6?'100':'86';
      for (const attempt of ['First go','Retry']) {
        f.attempt.value=attempt;
        f.attempt.dispatchEvent(new Event('change'));
        const msg=new URL(f.whatsapp.href).searchParams.get('text');
        const url=msg.split('\n').at(-1);
        const view=invitation(url);
        assert.equal(view.title.textContent,f.title.textContent);
        assert.equal(view.points.textContent,Number(f.score.value));
        assert.ok(view.peer.textContent.includes(mode));
        assert.ok(view.peer.textContent.includes(attempt.toLowerCase()));
        assert.ok(view.open.href.endsWith(view.code.value));
        assert.match(url,/\?ct=ny-rematch&mode=(assist|sim)&try=(first|retry)#27L1-/);
        if(index===6) assert.match(msg,/match it/);
        const reply=new URL(view.reply.href,url);
        assert.equal(reply.hash,'#day'+id);
        const back=christmas(33,reply.search+reply.hash).fields;
        assert.equal(back.title.textContent,f.title.textContent);
        assert.equal(back.mode.value,mode);
        assert.equal(back.score.value,'');
        assert.equal(back.attempt.value,'First go');
        assert.equal(invitation(url.replace('&mode=', '&mode=sim&mode=')).peer.textContent,undefined);
      }
    }
  }
});

test('End of event and legacy links do not silently switch the score target',()=>{
  const {fields,roll} = christmas(35);
  assert.equal(fields.tomorrow.href,'#day05');
  roll();
  assert.ok(fields.tomorrow.hidden);
  assert.equal(fields.title.textContent,'After the rain');
  roll();
  assert.match(fields.status.textContent,/Practice/);
  assert.match(fields.start.textContent,/practice/);
  assert.equal(christmas(36,'#day25').fields.title.textContent,'Lagoon wind');
  assert.match(christmas(31).fields.scoring.textContent,/silver/);
});

test('Attribution for a new invitation coexists with paid and established channels',()=>{
  for (const tag of ['ny-rematch','ny-invite','ny27','ny-return','ny-press','xmas05','tt-paid','webbrowser-games','indie-radar','fs-elite','indie-news']) {
    const a={href:'https://apps.apple.com/app/apple-store/id6847284000?ct=web-home',getAttribute(){return this.href;}};
    const document={querySelectorAll:()=>[a],querySelector:()=>null};
    runInNewContext(read('campaign.js'),{document,location:new URL(root+'fly/?ct='+tag+'&mode=sim&try=first#private'),URL});
    const target=new URL(a.href);
    assert.equal(target.searchParams.get('ct'),tag);
    assert.equal(target.hash,'');
    assert.equal(target.searchParams.size,3);
  }
});

test('New Year’s Eve aligns the shared flight and the home page for one day only',()=>{
  const fields={};
  const document=Object.assign(new EventTarget(),{getElementById:id=>fields[id]??={}});
  let now=Date.UTC(2026,11,31);
  class Clock extends Date {static now(){return now;}}
  runInNewContext(read('daily.js'),{document,window:new EventTarget(),Date:Clock,setTimeout(){}});
  assert.equal(fields['daily-play'].textContent,'Beat 75');
  assert.match(fields['daily-play'].href,/27L1-14-00000-075-60$/);
  const f=christmas(31).fields;
  assert.equal(fields['daily-play'].href.split('#')[1],f.practise.href.split('#')[1]);
  assert.match(new URL(f.whatsapp.href).searchParams.get('text'),/beat 75/);
  now+=86400000;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.match(fields['daily-play'].href,/27L1-19-00000-090/);
  assert.equal(fields['daily-play'].textContent,'Try for 90');
});

test('Partner links keep their sources after the New Year update',()=>{
  for (const [path,tag] of [['iphone/?utm_source=indiegames.gg','web-indiegames'],['android/?via=protech','yt-protech'],['android/?via=protech&ct=yt-paid','yt-paid']]) {
    const a={href:'https://apps.apple.com/app/apple-store/id6847284000?ct=web-home',getAttribute(){return this.href;}};
    const document={querySelectorAll:()=>[a],querySelector:()=>null};
    runInNewContext(read('campaign.js'),{document,location:new URL(root+path),URL});
    assert.equal(new URL(a.href).searchParams.get('ct'),tag);
  }
});
