// Use the validated Apple link already on the page. No redirects or client storage.
(() => {
  const store = document.querySelector('#store, #app');
  const strip = document.getElementById('app-strip');
  if (!store) return;
  const destination = new URL(store.href);
  if (destination.origin !== 'https://apps.apple.com' || !destination.pathname.endsWith('/id6847284000')) return;
  const tag = destination.searchParams.get('ct');
  const direct = tag === 'web-home' || tag === 'web-iphone';
  const flights = [
    'Land a 747 over Maho Beach. Lowest score does the washing up.',
    'Bring Concorde into Heathrow after dark.',
    'Can you score 90 in a 747 at Kai Tak in a squall?',
    'Land the 747 just beyond the fence at Maho Beach.',
    'Bring Concorde into Barbados at night.',
    'Keep the 747 on the centreline at Heathrow.',
    'Can you beat 75 in the 747 at Kai Tak? Play free before midnight GMT. Home → Daily landing → Fly now.',
    'First landing of the year. A 747 in a tropical squall.',
    'Land a 747 at Heathrow as the sun goes down.',
    'Bring the 747 over Maho Beach at St Maarten.',
    'Land Concorde at Heathrow in the rain.',
    'One go in the 747 on a wet runway at Heathrow.'
  ];
  const start = Date.UTC(2026,11,25), day = 86400000;
  let last, timer;
  function refresh() {
    const now = Date.now();
    const index = Math.floor((now-start)/day);
    clearTimeout(timer);
    timer = setTimeout(refresh,day-(now%day)+100);
    if (index===last) return;
    last=index;
    const target = new URL(destination);
    if (strip) {
      if (flights[index] && direct) target.searchParams.set('ct',index===6?'web-kaitak75':index>=5?'ny27':'web-festive26');
      strip.href=target.href;
      strip.querySelector('strong').textContent=flights[index]?'Today’s landing in 27 LEFT':'27 LEFT · Flight Simulator';
      strip.querySelector('span').textContent=flights[index]||'Five aircraft. Free, with no ads.';
    }
    const canvas=document.getElementById('app-qr');
    if (!canvas || typeof qrcode!=='function') return;
    const qr=qrcode(0,'M');
    qr.addData(target.href);
    qr.make();
    const count=qr.getModuleCount(), unit=6;
    canvas.width=canvas.height=(count+8)*unit;
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#081421';
    for(let y=0;y<count;y++) for(let x=0;x<count;x++)
      if(qr.isDark(y,x)) ctx.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
    canvas.hidden=false;
  }
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',refresh);
  refresh();
})();
