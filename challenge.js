// A shared link carries only the target, never a name or the sender's campaign.
(() => {
  const byId = id => document.getElementById(id);
  // Put something playable first, without redirecting or hiding either edition.
  const phone = byId('app'), mac = byId('maczip');
  const spot = document.querySelector('.quick a[href*="spot/"]');
  const ua = navigator.userAgent;
  if (phone && mac && spot && /Android|Windows NT|CrOS|Linux/i.test(ua)) {
    const play = spot.cloneNode(false);
    play.className = 'btn';
    play.textContent = 'Spot the runway in 25 seconds';
    play.style.flexBasis = '100%';
    phone.className = 'outline';
    phone.before(play);
    spot.textContent = 'Play free in your browser. No download needed.';
  } else if (phone && mac && /Macintosh/i.test(ua) && !navigator.maxTouchPoints) {
    mac.className = 'btn';
    phone.className = 'outline';
    phone.before(mac);
  }
  const query = new URL(location.href).searchParams;
  const values = query.getAll('beat');
  // The second leg of the 280 challenge has a different benchmark from the solo film.
  const secondLeg = !values.length && query.get('leg') === '280';
  const fromMate = byId('target') && values.length === 1 && /^(0|[1-9][0-9]?|100)$/.test(values[0]);
  const score = fromMate ? Number(values[0]) : secondLeg ? 92 : 91;
  const ask = score === 100 ? 'Match 100' : 'Beat ' + score;
  if (fromMate || secondLeg) {
    byId('target').textContent = ask;
    byId('brief').textContent = secondLeg
      ? 'Second landing of three. Aim for 92 at Kai Tak, then enter your score on the 280 card.'
      : 'Your mate set the target by hand. Take one go at the right turn over Kowloon. Send back your score out of 100.';
    document.title = ask + ' at Kai Tak | 27 LEFT';
  }
  const player = byId('player'), film = byId('film');
  const open = byId('watch');
  if (typeof player.showModal === 'function') {
    open.addEventListener('click', event => {
      event.preventDefault();
      player.showModal();
      film.play().catch(() => {}); // Native controls remain available in low power mode.
    });
    player.addEventListener('close', () => film.pause());
    player.addEventListener('click', event => {
      if (event.target === player && (event.clientX < player.getBoundingClientRect().left ||
        event.clientX > player.getBoundingClientRect().right)) player.close();
    });
  }
  const share = byId('send'), fallback = byId('manual'), status = byId('status');
  const copyFlight = byId('flightCopy');
  const code = copyFlight && typeof kaiCode === 'function' ? kaiCode(score) : '';
  // An explicit tap, never a redirect. Keep copy available if an app browser blocks the scheme.
  if (code && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))) {
    const direct = document.createElement('a');
    direct.href = 'left27://challenge/' + code;
    direct.textContent = 'Installed? Open this flight ↗';
    copyFlight.before(direct);
  }
  if (code) {
    copyFlight.hidden = byId('pasteHint').hidden = false;
    copyFlight.addEventListener('click', async () => {
      fallback.hidden = true;
      try {
        await navigator.clipboard.writeText(code);
        status.textContent = 'Copied ' + code + '. Open 27 LEFT to fly.';
      } catch {
        fallback.value = code;
        fallback.hidden = false;
        fallback.select();
        status.textContent = 'Copy the selected flight code above.';
      }
    });
  }
  share.hidden = false;
  share.addEventListener('click', async () => {
    const url = 'https://wudwerd.github.io/27-left/kai-tak/?ct=27mates' + (fromMate || secondLeg ? '&beat='+score : '');
    const text = 'One go. A 747 into Kai Tak. Can you ' + ask.toLowerCase() + ' out of 100?' +
      (code ? '\n27 LEFT → Flight club → Paste challenge\n' + code : '');
    status.textContent = '';
    fallback.hidden = true;
    if (navigator.share) {
      try { await navigator.share({title:'27 LEFT | Kai Tak',text,url}); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const message = text+'\n'+url;
    try { await navigator.clipboard.writeText(message); status.textContent = 'Challenge copied. Paste it into your group chat.'; }
    catch { fallback.value = message; fallback.hidden = false; fallback.select(); status.textContent = 'Copy the challenge above.'; }
  });
})();
