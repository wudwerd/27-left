'use strict';
const $ = id => document.getElementById(id);
const code = location.hash.slice(1);
const ports = ['Heathrow 27L','Kai Tak 13','St Maarten 10','Barbados 09'];
const names = ['Your first landing','West into the sun','Speedbird at dawn','After the rain','Last slot','Across the runway','Night freight','One last pass',null,'24 October 2003','Jumbo homecoming','Kowloon roofs','The checkerboard','Monsoon','Neon right',null,'Over the fence','Sunset Beach','Lagoon wind','Tropical squall','28 October 2016','Saturday service',null,'Trade winds',null,'Last light'];
const clock = s => Math.floor(s/60) + ':' + String(Math.floor(s)%60).padStart(2,'0');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
window.addEventListener('hashchange',()=>location.reload());
function message(title, body, retry=false) {
  $('status').textContent=title;
  $('why').textContent=body;
  $('retry').hidden=!retry;
  $('retry').onclick=()=>location.reload();
  $('alternatives').hidden=false;
  $('replay').hidden=true;
  $('notice').hidden=false;
}
function expired() {
  message('This replay has expired','Replay links last seven days. Ask the pilot for a new one.');
}
async function init() {
  if (!/^27G1-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{15}$/.test(code)) {
    message('Open a replay link','Ask a pilot to share their landing from 27 LEFT. The full link ends with a 27G1 code.');
    return;
  }
  const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),12000);
  try {
    const r=await fetch('https://club-27-left.onrender.com/v1/watch',{
      method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal,
      headers:{'Content-Type':'text/plain'},body:JSON.stringify({code})});
    if (r.status===404) return message('Replay unavailable','Replay links last seven days. Ask the pilot for a new one.');
    if (r.status===410) return expired();
    if (!r.ok) throw Error();
    const data=await r.json(), t=data.track;
    if (data.v!==1 || !Number.isInteger(data.job) || !names[data.job] || !Number.isInteger(data.score) ||
        data.score<1 || data.score>100 || !Number.isInteger(data.expires) || !Array.isArray(t) ||
        t.length<11 || t.length>1326 || t.some(p=>!Array.isArray(p)||p.length!==3||p.some(n=>!Number.isInteger(n)||Math.abs(n)>24000))) throw Error();
    if (data.expires*1000<=Date.now()) return expired();
    display(data);
  } catch {
    message('Couldn’t load this flight','Check your connection and try again in a moment.',true);
  } finally {clearTimeout(timer);}
}
function display({track,score,job,expires}) {
  const port=ports[job<11?0:job<16?1:job<21?2:3];
  const jet=[0,2,4,7,9,21,23,25].includes(job)?'Concorde':'747-400';
  const rest=jet==='Concorde'?29.15:30.678;
  $('plane').textContent=jet+'   /   '+names[job].toUpperCase();
  $('runway').textContent=port;
  $('score').textContent=score;
  $('code').textContent=code;
  $('expiry').textContent='Available until '+new Date(expires*1000).toUTCString().slice(5,22)+' UTC';
  $('notice').hidden=true;
  $('replay').hidden=false;
  const url='https://wudwerd.github.io/27-left/replay/#'+code;
  const share={title:'27 LEFT | '+port, text:'Can you '+(score===100?'match':'beat')+' '+score+'/100 at '+port+' in 27 LEFT?',url};
  async function copy(item,success,fallback) {
    const tip=$(item===code?'help':'shareStatus');
    try {await navigator.clipboard.writeText(item); tip.textContent=success;}
    catch {
      tip.textContent=fallback;
      // Only select a code for Copy race code. Sharing needs the full URL.
      const selection=getSelection();
      selection.removeAllRanges();
      if (item===code) selection.selectAllChildren($('code'));
    }
  }
  $('copy').onclick=()=>copy(code,'Race code copied. Open 27 LEFT, select Flight club and tap Paste challenge.','Select and copy the code below. In Flight club, tap Paste challenge.');
  $('share').onclick=async()=>{
    if (navigator.share) {
      try {await navigator.share(share);return;}
      catch(e) {if(e.name==='AbortError')return;}
    }
    await copy(url,'Replay link copied. Anyone with the link can watch until it expires.','Copy the full address from your browser to share this replay.');
  };
  const map=$('map'), ctx=map.getContext('2d'), scrub=$('scrub'), play=$('play');
  const last=track.length-1, seconds=last/5;
  const heights=track.map(p=>Math.max(0,(p[1]-Math.round(rest))*3.28084));
  const maxH=Math.max(10,...heights);
  let speed=4, at=0, playing=false, previous=0, frame;
  scrub.max=seconds;
  // Align the actual runway with the horizontal axis. East decreases along final.
  const west=Math.min(0,...track.map(p=>p[0]))-150;
  const east=Math.max(2100,...track.map(p=>p[0]))+250;
  const north=Math.min(570,...track.map(p=>p[2]));
  const south=Math.max(570,...track.map(p=>p[2]));
  function draw() {
    const w=map.clientWidth,h=map.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
    if (!w||!h) return;
    if (map.width!==Math.round(w*dpr)||map.height!==Math.round(h*dpr)){
      map.width=Math.round(w*dpr);map.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const end=h-59, scale=Math.min((w-42)/(east-west),(end-40)/Math.max(1,south-north));
    const X=x=>w/2+((east+west)/2-x)*scale,Y=z=>end/2+(z-(north+south)/2)*scale;
    const point=p=>[X(p[0]),Y(p[2])];
    const mint='#85ffda',coral='#ff805c',white='#f6f8f7';
    const line=(a,b,c,width=1)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();};
    const pos=Math.min(last,at*5),i=Math.min(last-1,Math.floor(pos)),f=pos-i;
    const p=track[i].map((v,k)=>v+(track[i+1][k]-v)*f);
    const agl=heights[i]*(1-f)+heights[i+1]*f;
    $('height').textContent=Math.round(agl).toLocaleString('en-GB');
    $('phase').textContent=at>=seconds?'FINISH':agl<1.5 && p[0]<1402?'ROLLOUT':p[0]<3600?'FINAL':'APPROACH';
    $('time').textContent=clock(at);
    scrub.value=at;
    scrub.setAttribute('aria-valuetext',clock(at)+' of '+clock(seconds));
    const tx=X(1402),ty=Y(570);
    ctx.save();ctx.beginPath();ctx.rect(0,0,w,end);ctx.clip();
    for(let r=1000;r<east-west+4000;r+=1000){
      ctx.beginPath();ctx.arc(tx,ty,r*scale,0,Math.PI*2);ctx.strokeStyle='#ffffff15';ctx.lineWidth=1;ctx.stroke();
    }
    ctx.setLineDash([4,6]);line([0,ty],[tx,ty],'#849baa');ctx.setLineDash([]);
    ctx.fillStyle='#647e8c';ctx.fillRect(tx,ty-8,w-tx,16);
    for(let j=0;j<6;j++){ctx.fillStyle=white;ctx.fillRect(tx+2,ty-6+j*2.2,7,1.2);}
    ctx.setLineDash([7,5]);line([tx+11,ty],[w,ty],white);ctx.setLineDash([]);
    ctx.lineJoin='round';ctx.lineCap='round';
    function trail(n,colour,thick) {
      ctx.beginPath();ctx.moveTo(...point(track[0]));
      for(let j=1;j<=n;j++)ctx.lineTo(...point(track[j]));
      if(n===i) ctx.lineTo(...point(p));
      ctx.strokeStyle=colour;ctx.lineWidth=thick;ctx.stroke();
    }
    trail(last,'#b2d8e557',2);trail(i,mint,3);
    const dir=track[Math.min(last,i+2)],prev=track[Math.max(0,i-1)];
    ctx.translate(...point(p));ctx.rotate(Math.atan2(dir[2]-prev[2],prev[0]-dir[0]));
    const plane=new Path2D('M 15 0 Q 14 -2 10 -2 L 4 -2 L -3 -14 L -6 -14 L -2 -2 L -10 -1.5 L -13 -6 L -15 -6 L -13 0 L -15 6 L -13 6 L -10 1.5 L -2 2 L -6 14 L -3 14 L 4 2 L 10 2 Q 14 2 15 0 Z');
    ctx.strokeStyle='#082034';ctx.lineWidth=3;ctx.stroke(plane);ctx.fillStyle=coral;ctx.fill(plane);ctx.restore();
    const base=h-9,x=j=>17+(w-34)*j/last,y=v=>base-v/maxH*35;
    line([17,base],[w-17,base],'#7ba2b3');
    ctx.beginPath();
    for(let j=0;j<=last;j++)ctx.lineTo(x(j),y(heights[j]));
    ctx.lineWidth=1.7;ctx.strokeStyle=mint;ctx.stroke();
    line([x(pos),end+5],[x(pos),base+3],coral,1.5);
    ctx.beginPath();ctx.arc(x(pos),y(agl),4,0,Math.PI*2);ctx.fillStyle=coral;ctx.fill();
  }
  function tick(ms){
    if(previous)at=Math.min(seconds,at+(ms-previous)*.001*speed);
    previous=ms;draw();
    if(at===seconds)setPlay(false);else if(playing)frame=requestAnimationFrame(tick);
  }
  function setPlay(on){
    cancelAnimationFrame(frame);playing=on;previous=0;
    if(on){if(at===seconds)at=0;frame=requestAnimationFrame(tick);}
    play.textContent=on?'Pause':at===seconds?'Replay':'Play';
  }
  play.onclick=()=>setPlay(!playing);
  $('speed').onclick=()=>{speed=speed===4?1:4;$('speed').textContent=speed+'×';};
  scrub.oninput=()=>{at=Number(scrub.value);setPlay(false);draw();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlay(false);});
  window.addEventListener('resize',draw);
  draw();setPlay(!reduced);
}
init();
