'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const film = $('film'), W = 1564, H = 720, FPS = 30, LAST = 749;
  const canonical = document.querySelector('link[rel=canonical]').href;
  const params = new URL(location.href).searchParams;
  const valid = typeof runwayFrames !== 'undefined' && runwayFrames.length === LAST + 1;
  const target = params.get('t');
  const single = params.getAll('t').length === 1;
  const goal = valid && single && /^\d{1,3}$/.test(target) && Number(target) <= LAST &&
    runwayFrames[Number(target)][2] ? Number(target) : null;
  const theirMiss = single && target === 'miss';
  const theirRetry = params.get('r') === '1';
  const seconds = frame => (frame / FPS).toFixed(2);
  const limit = (v, min, max) => Math.min(max, Math.max(min, v));
  const lastStill = new Image();
  const still = document.createElement('canvas');
  still.width = W; still.height = H;
  let state = 'intro', generation = 0, frameCallback, timeout, latestFrame, aim;
  let result = null, showingEnd = false, played = false, started = false;
  const count = window.countSpot || (()=>{});
  const invited = goal !== null || theirMiss ||
    (params.getAll('ct').length === 1 && params.get('ct') === 'mate-spot');
  if (valid && invited) {
    // Ignore background previews. Count a visible invitation once per page load.
    const opened = () => {
      if (document.visibilityState !== 'visible' || document.prerendering) return;
      document.removeEventListener('visibilitychange', opened);
      document.removeEventListener('prerenderingchange', opened);
      count('open');
    };
    document.addEventListener('visibilitychange', opened);
    document.addEventListener('prerenderingchange', opened);
    opened();
  }
  const setText = (id, value) => { $(id).textContent = value; };
  const toggle = (id, visible) => { $(id).hidden = !visible; };
  const say = text => { setText('feedback', text); toggle('feedback', !!text); };
  if (goal !== null || theirMiss) {
    setText('invitation', theirMiss ? 'Your mate missed it. Can you find it?' :
      'Time to beat: ' + seconds(goal) + ' s' + (theirRetry ? ' on a retry' : ''));
    toggle('invitation', true);
    setText('startText', 'Take the challenge');
  }
  if (matchMedia('(pointer: coarse)').matches) setText('hint', 'Best played sideways  ·  No download needed');
  if (!valid) {
    setText('error', 'The flight data did not load. Refresh the page to try again.');
    toggle('error', true);
  } else $('start').disabled = false;

  // Score in source coordinates, including on notched, letterboxed and rotated displays.
  // Only visible runs of pixels count. A roof in front of the strip is not tarmac.
  function spans(frame, callback) {
    const [left, top, encoded] = runwayFrames[frame], s = atob(encoded);
    for (let i = 0; i < s.length; i += 3) {
      callback(left + s.charCodeAt(i + 1), top + s.charCodeAt(i), s.charCodeAt(i + 2));
    }
  }
  // In source pixels, about eight CSS pixels on a phone held sideways.
  const allowance = 16;
  function hit(frame, point) {
    if (!point) return false;
    let nearest = Infinity;
    spans(frame, (left, y, size) => {
      const dx = point.x - limit(point.x, left, left + size);
      const dy = point.y - limit(point.y, y, y + 1);
      nearest = Math.min(nearest, dx * dx + dy * dy);
    });
    return nearest <= allowance * allowance;
  }
  function area() {
    const bounds = film.getBoundingClientRect();
    const scale = Math.min(bounds.width / W, bounds.height / H);
    return {scale, x: bounds.left + (bounds.width - W * scale) / 2,
      y: bounds.top + (bounds.height - H * scale) / 2};
  }
  function frameIndex() {
    if (latestFrame != null && Math.abs(latestFrame / FPS - film.currentTime) < .13) return latestFrame;
    return limit(Math.floor(film.currentTime * FPS), 0, LAST);
  }
  function tick() {
    const g = generation;
    const videoTime = typeof film.requestVideoFrameCallback === 'function';
    const update = (_, meta) => {
      if (g !== generation) return;
      if (meta) latestFrame = limit(Math.round(meta.mediaTime * FPS), 0, LAST);
      setText('timer', seconds(frameIndex()) + ' s');
      frameCallback = videoTime ? film.requestVideoFrameCallback(update) : requestAnimationFrame(update);
    };
    update();
  }
  function leave() {
    ++generation;
    clearTimeout(timeout);
    film.pause();
    if (film.cancelVideoFrameCallback) film.cancelVideoFrameCallback(frameCallback);
    else cancelAnimationFrame(frameCallback);
    document.body.classList.remove('flying');
    toggle('stage', false);
    toggle('shell', true);
    toggle('cross', false);
    toggle('wait', false);
    window.scrollTo(0, 0);
  }
  function stop(message) {
    if (state !== 'loading' && state !== 'playing') return;
    if (state === 'playing' || film.currentTime > 0) played = true;
    state = 'intro';
    leave();
    toggle('home', true);
    setText('error', message);
    toggle('error', !!message);
    setText('startText', 'Start again');
    $('start').focus({preventScroll:true});
  }
  function start() {
    if (!valid || state === 'loading' || state === 'playing') return;
    const g = ++generation;
    state = 'loading';
    result = null;
    started = false;
    aim = null; latestFrame = null;
    say('');
    for (const id of ['home','result','install','manual','error','shell']) toggle(id, false);
    toggle('stage', true);
    toggle('wait', true);
    setText('timer', '');
    document.body.classList.add('flying');
    $('touch').focus({preventScroll:true});
    setText('wait', 'Loading flight…');
    film.muted = true;
    if (film.error) film.load();
    film.currentTime = 0;
    tick();
    timeout = setTimeout(() => stop('Loading took too long. Check your connection and try again.'), 25000);
    film.play().catch(() => {
      if (generation === g) stop('The film could not play here. Try opening this link in Safari or Chrome.');
    });
  }
  film.onplaying = () => {
    if (state !== 'loading' && state !== 'playing') return;
    if (film.videoWidth !== W || film.videoHeight !== H || Math.abs(film.duration - 25) > .04) {
      stop('The film has changed. Refresh to get the latest challenge.'); return;
    }
    state = 'playing';
    if (!started) {
      started = true;
      count(played ? 'retry' : 'start', invited);
    }
    clearTimeout(timeout);
    toggle('wait', false);
  };
  film.onwaiting = () => {
    if (state !== 'playing' || film.ended || film.currentTime >= 24.96) return;
    state = 'loading';
    setText('wait', 'Buffering…');
    toggle('wait', true);
    timeout = setTimeout(() => stop('The film stopped loading. Try again.'), 18000);
  };
  film.onerror = () => stop('The film could not load. Check your connection and try again.');
  film.onpause = () => {
    if (state === 'playing' && film.paused && !film.ended && film.currentTime < 24.96) stop('Playback paused. Take another go.');
  };
  film.onended = () => { if (film.ended && state === 'playing') finish(null, LAST); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop('Flight interrupted. Take another go.'); });
  window.addEventListener('pagehide', () => stop(''));
  $('exit').onclick = () => stop('');
  $('start').onclick = $('retry').onclick = start;
  $('touch').addEventListener('pointerdown', event => {
    if (state !== 'playing' || !event.isPrimary || event.button !== 0 || film.paused || film.seeking) return;
    event.preventDefault();
    const a = area(), x = (event.clientX - a.x) / a.scale, y = (event.clientY - a.y) / a.scale;
    if (x >= 0 && x <= W && y >= 0 && y <= H) finish({x,y}, frameIndex());
  });
  // The film disappears on pointerdown. Don't let the same tap activate
  // a share button or store link that has just appeared under the finger.
  $('touch').addEventListener('touchend', event => {
    if (state === 'result' && event.cancelable) event.preventDefault();
  }, {passive:false});
  function moveCross() {
    if (!aim) return;
    const a = area(), box = $('view').getBoundingClientRect();
    $('cross').style.left = a.x - box.left + aim.x * a.scale + 'px';
    $('cross').style.top  = a.y - box.top + aim.y * a.scale + 'px';
    toggle('cross', true);
  }
  window.addEventListener('resize', () => { if (state === 'playing') moveCross(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') stop('');
    if (state !== 'playing' || document.activeElement === $('exit')) return;
    const dir = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if (dir) {
      e.preventDefault();
      aim ||= {x: W/2, y:H/2};
      const step = e.shiftKey ? 6 : 24;
      aim.x = limit(aim.x + dir[0] * step, 0, W);
      aim.y = limit(aim.y + dir[1] * step, 0, H);
      moveCross();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (aim && !e.repeat && !film.seeking) finish(aim, frameIndex());
    }
  });

  function finish(point, frame) {
    if (state !== 'playing') return;
    state = 'result';
    const ok = hit(frame, point);
    result = {point, frame, ok, retry:played};
    played = true;
    count(ok ? 'hit' : point ? 'miss' : 'timeout');
    still.getContext('2d').drawImage(film, 0, 0, W, H);
    leave();
    toggle('result', true);
    toggle('install', true);
    setText('runType', result.retry ? 'Kai Tak · Retry' : 'Kai Tak · First go');
    setText('label', ok ? 'Runway spotted' : point ? 'Off the runway' : 'Time’s up');
    $('label').style.color = ok ? 'var(--mint)' : 'var(--orange)';
    setText('score', ok ? seconds(frame) + ' s' : 'Missed it');
    let verdict;
    if (goal !== null) {
      const difference = goal - frame;
      const margin = Math.abs(Number(seconds(goal)) - Number(seconds(frame))).toFixed(2);
      verdict = !ok ? 'Your mate wins this one.' : !difference ? 'Dead heat. Same frame.' :
        difference > 0 ? 'You beat your mate by ' + margin + ' s.' :
        'Your mate was ' + margin + ' s quicker.';
      verdict += ' Their time was ' + seconds(goal) + ' s.';
    } else if (theirMiss) verdict = ok ? 'You got it. Your mate missed. Send them the result.' : 'You both missed it. Fancy another go?';
    else verdict = ok ? 'You found runway 13. Reckon your mates can beat that?' :
      !point ? 'No tap in 25 seconds. The green area shows where a tap would count.' :
      !runwayFrames[frame][2] ? 'Too early. The runway wasn’t visible yet.' :
      'You tapped at ' + seconds(frame) + ' s. The centre of your tap fell outside the green area.';
    setText('comment', verdict);
    setText('shareText', ok ? 'Share ' + seconds(frame) + ' s' :
      goal !== null || theirMiss ? 'Send result back' : 'Challenge a mate');
    $('showAnswer').checked = false;
    toggle('switchFrame', !!point && frame !== LAST);
    showingEnd = false;
    drawReveal();
    syncShare();
    $('score').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  // Each span is a one-pixel-high rectangle. A round join extends its
  // corners by the same Euclidean distance as hit(). Stroke the union in
  // one pass so overlapping spans don't darken or obscure the runway.
  function paintFrame(ctx, end) {
    const frame = end ? LAST : result.frame;
    const point = !end && result.point;
    ctx.drawImage(end ? lastStill : still, 0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    spans(frame, (x,y,w) => ctx.rect(x,y,w,1));
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2 * allowance;
    ctx.strokeStyle = 'rgba(69,255,178,.62)';
    ctx.stroke();
    ctx.fillStyle = '#baffea';
    ctx.fill();
    if (point) {
      // The centre dot is the scored coordinate, not the edge of the ring.
      ctx.beginPath();ctx.arc(point.x,point.y,21,0,Math.PI*2);
      ctx.lineWidth = 10;ctx.strokeStyle = '#051420cc';ctx.stroke();
      ctx.lineWidth = 6;ctx.strokeStyle = '#ff8752';ctx.stroke();
      ctx.beginPath();ctx.arc(point.x,point.y,5,0,Math.PI*2);
      ctx.lineWidth = 3;ctx.strokeStyle = '#051420';ctx.stroke();
      ctx.fillStyle = '#fff';ctx.fill();
    }
    ctx.restore();
  }
  function drawReveal() {
    if (!result) return;
    const {point,frame} = result;
    const n = showingEnd ? LAST : frame;
    const ctx = $('reveal').getContext('2d');
    toggle('tapKey', !showingEnd && !!point);
    setText('switchFrame', showingEnd ? 'Back to your tap' : 'See final frame');
    if (showingEnd && !lastStill.naturalWidth) {
      toggle('answerWait', true);
      lastStill.onload = drawReveal;
      lastStill.onerror = () => {showingEnd = false;toggle('switchFrame',false);drawReveal();};
      lastStill.src = 'final.jpg';
      return;
    }
    toggle('answerWait', false);
    paintFrame(ctx, showingEnd);
    const visible = !!runwayFrames[n][2];
    toggle('hitKey', visible);
    setText('runwayKey', visible ? 'Hit area' : 'Not visible yet');
    $('reveal').setAttribute('aria-label', (showingEnd ? 'Final frame.' : 'Paused at ' + seconds(frame) + ' seconds.') +
      (visible ? ' Green shows the scoring area around runway 13.' : ' The runway is still hidden.') +
      (!showingEnd && point ? ' Your tap is the white dot inside the orange ring.' : ''));
  }
  $('switchFrame').onclick = () => {showingEnd = !showingEnd;drawReveal();};

  function invite() {
    const url = new URL(canonical);
    url.searchParams.set('ct','mate-spot');
    let text = 'Can you spot the runway at Kai Tak? You’ve got 25 seconds and one tap.';
    // Forward an incoming challenge until the player has a result of their own.
    const targetFrame = result ? (result.ok ? result.frame : 'miss') : (theirMiss ? 'miss' : goal);
    if (targetFrame !== null) {
      url.searchParams.set('t', targetFrame);
      if (result ? result.retry : theirRetry) url.searchParams.set('r', '1');
    }
    if (result) {
      const attempt = result.retry ? ' on a retry' : ' first go';
      text = result.ok ? 'I spotted the runway at Kai Tak in ' + seconds(result.frame) + ' seconds' + attempt + '. Can you beat me?' :
        'I missed the runway at Kai Tak' + attempt + '. Can you spot it in 25 seconds?';
    }
    return {title:'27 LEFT · Spot the runway',text,url:url.href};
  }
  function syncShare() {
    const {text,url} = invite();
    const link = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
    $('whatsapp').href = $('waAgain').href = link;
    setText('message', text);
  }
  function code(url) {
    const qr = qrcode(0,'M');
    qr.addData(url);qr.make();
    const n = qr.getModuleCount(), unit = 10;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = (n+8)*unit;
    const c = canvas.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);
    c.fillStyle='#08131e';
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      if (qr.isDark(y,x)) c.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
    }
    canvas.setAttribute('aria-label','Scan to play');
    return canvas;
  }
  async function send() {
    const data = invite(), hasResult = !!result;
    if (navigator.share) {
      try { await navigator.share(data); count('native',hasResult); return; }
      catch(e) { if (e.name === 'AbortError') return; }
    }
    setText('copied','');
    toggle('copyFallback',false);
    if (typeof qrcode === 'function') $('qrBox').replaceChildren(code(data.url));
    $('sendOptions').showModal();
  }
  async function copy() {
    const modal = $('sendOptions').open, url = invite().url, hasResult = !!result;
    const feedback = message => modal ? setText('copied',message) : say(message);
    try {
      await navigator.clipboard.writeText(url);
      count('copy',hasResult);
      feedback(result?.ok ? 'Link copied with your time of ' + seconds(result.frame) + ' s.' : 'Challenge link copied.');
    } catch {
      const input = $(modal ? 'copyFallback' : 'manualText');
      toggle(modal ? 'copyFallback' : 'manual',true);
      input.value = url;
      input.focus();input.select();input.setSelectionRange(0,url.length);
      feedback('Select the link and copy it.');
    }
  }
  function card() {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;canvas.height = 1350;
    const c = canvas.getContext('2d');
    c.fillStyle='#08131e';c.fillRect(0,0,1080,1350);
    const line=(s,x,y,h,colour='#fff',body=false,max=952)=>{
      c.font = (body?'600 ':'800 ')+h+'px '+(body?'Barlow':'Display')+', sans-serif';
      c.fillStyle=colour;c.fillText(s,x,y,max);
    };
    if ($('showAnswer').checked) {
      // Keep the whole frame, including taps at the edges. Always use
      // the scored frame, even if the player is viewing the final one.
      c.save();
      c.translate(0,132);c.scale(1080/W,1080/W);
      c.beginPath();c.rect(0,0,W,H);c.clip();
      paintFrame(c, false);
      c.restore();
      if (result.point) line('ORANGE   /   YOUR TAP',64,671,30,'#ff8752',true);
      c.textAlign='right';
      const visible = !!runwayFrames[result.frame][2];
      line(visible ? 'GREEN   /   HIT AREA' : 'RUNWAY STILL HIDDEN',1016,671,30,visible?'#84ffd1':'#afc0cd',true);
      c.textAlign='left';
    } else {
      const photo = $('cover');
      if (photo.naturalWidth) c.drawImage(photo,0,-555,1080,1920);
      const shade = c.createLinearGradient(0,0,0,1350);
      shade.addColorStop(0,'#08131ec7');shade.addColorStop(.19,'#08131e00');
      shade.addColorStop(.34,'#08131e00');shade.addColorStop(.56,'#08131eea');shade.addColorStop(.74,'#08131e');
      c.fillStyle=shade;c.fillRect(0,0,1080,1350);
    }
    line('27 LEFT',62,102,67);
    c.textAlign='right';line('HONG KONG   /   KAI TAK',1016,95,34,'#fff',true);
    c.textAlign='left';
    line('SPOT THE RUNWAY    /    '+(result.retry?'RETRY':'FIRST GO'),64,728,40,'#ff8559',true);
    line(result.ok ? seconds(result.frame)+' s' : 'MISSED IT',56,955,252);
    c.fillStyle='#395363';c.fillRect(64,1015,952,2);
    line(result.ok?'CAN YOU BEAT ME?':$('showAnswer').checked?'YOUR TURN':'CAN YOU FIND IT?',62,1143,86,'#ff8054',false,644);
    line('25 seconds. One tap.',64,1214,47,'#fff',true);
    line('wudwerd.github.io/27-left/spot/',64,1284,33,'#c1d1dc',true);
    if (typeof qrcode === 'function') {
      const qr = code(invite().url), size = qr.width * .6;
      c.imageSmoothingEnabled=false;
      c.drawImage(qr,1016-size,1177-size/2,size,size);
    }
    $('picture').src = $('download').href = canvas.toDataURL('image/png');
    $('picture').alt = $('showAnswer').checked
      ? 'Your scorecard with the marked frame and a scannable challenge link'
      : 'Your Kai Tak challenge card with a scannable challenge link';
    if (!$('cardDialog').open) $('cardDialog').showModal();
  }
  $('showAnswer').onchange = card;
  for (const link of [$('whatsapp'),$('waAgain')]) {
    link.addEventListener('click',()=>count('whatsapp',!!result));
  }
  $('download').addEventListener('click',()=>count('card'));
  $('save').onclick = card;
  $('challenge').onclick = $('sendTop').onclick = send;
  $('copy').onclick = $('copyAgain').onclick = copy;
  $('how').onclick = () => $('about').showModal();
  document.querySelectorAll('dialog').forEach(d => {
    d.querySelector('.close').onclick = () => d.close();
    d.onclick = e => {
      if (e.target !== d) return;
      const rect = d.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) d.close();
    };
  });
  syncShare();
})();
