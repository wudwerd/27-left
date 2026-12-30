(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const film = $('video'), screen = $('screen'), freeze = $('freeze'), main = $('primary');
  const track = (action, context) => window.countTouchdown?.(action,context);
  const fps = 60, marker = 193, last = 257;
  const url = 'https://wudwerd.github.io/27-left/touchdown/?ct=mate-touchdown';
  const motion = $('heading').innerHTML;
  const instruction = $('instruction').textContent;
  const firstFrame = new Image();
  firstFrame.src = 'mark.jpg';
  const incoming = /^#1\.(-?\d{1,3})\.(f|r)$/.exec(location.hash);
  let rival = incoming && +incoming[1] >= -marker && +incoming[1] <= last-marker
    ? {delta:+incoming[1],first:incoming[2]==='f'} : null;
  let invited = !!rival, opened = false;
  window.addEventListener('hashchange',()=>location.reload());
  let phase, round = 0, firstTap, best, result, target, sentence, showedMarker;
  let history = [], handle, timer, blockClick = false;
  const frames = n => Math.abs(n) + (Math.abs(n) === 1 ? ' frame' : ' frames');
  const call = n => n === 0 ? 'Dead on' : frames(n) + (n < 0 ? ' early' : ' late');
  const loading = () => phase === 'loading' || phase === 'buffering';
  const inFlight = () => phase === 'live' || loading();
  const setPhase = value => {
    phase = value;
    $('challenge').dataset.phase = value;
    document.body.classList.toggle('playing',inFlight());
  };
  function button(label, symbol, action=label) {
    $('label').textContent = label;
    $('symbol').textContent = symbol;
    screen.setAttribute('aria-label', action);
  }
  function display(visible) {
    for (const el of [$('cover'),film,freeze]) el.hidden = el !== visible;
  }
  function note(text='') { $('note').textContent = text; }
  function ready(message='') {
    setPhase('ready');
    $('topStore').href = $('iphone').href;
    display($('cover'));
    $('cover').src = 'hero.jpg';
    $('tag').textContent = 'LHR  /  27L';
    $('counter').textContent = '747-400';
    $('heading').innerHTML = motion;
    $('instruction').textContent = instruction;
    $('kicker').textContent = 'Heathrow  /  4 seconds';
    $('review').hidden = $('results').hidden = $('sharing').hidden = $('retry').hidden = $('fallback').hidden = true;
    $('sharing').open = false;
    $('rival').hidden = !rival;
    if (rival) $('rival').textContent = (invited ? 'Your mate' : 'Last player') + '  ·  ' + call(rival.delta) + (rival.first ? ' on the first go' : ' on a retry');
    $('hint').textContent = 'Free in your browser  ·  No sign-up';
    button(rival ? (rival.delta ? 'Beat that' : 'Match that') : 'Play now','▶','Start the landing');
    note(message);
  }
  function stop() {
    clearTimeout(timer);
    if (handle != null) film.cancelVideoFrameCallback?.(handle);
    handle = undefined;
    film.pause();
  }
  function cancel(reason) {
    if (!inFlight()) return;
    stop();
    ready(reason);
  }
  function visibility() {
    if (document.hidden || document.prerendering) cancel('Flight interrupted. Try again.');
    else if (invited && !opened) { opened = true; track('open'); }
  }
  document.addEventListener('visibilitychange',visibility);
  document.addEventListener('prerenderingchange',visibility);
  window.addEventListener('pagehide',()=>cancel('Flight interrupted. Try again.'));
  function watchFrame(_,info) {
    history.push([info.expectedDisplayTime, Math.round(info.mediaTime*fps)]);
    if (history.length > 10) history.shift();
    if (inFlight()) handle = film.requestVideoFrameCallback(watchFrame);
  }
  function waitForFilm(state) {
    setPhase(state);
    button('Loading…','','Loading the landing');
    $('counter').textContent = 'LOADING';
    timer = setTimeout(()=>cancel('The film is taking a while. Check your connection and try again.'),15000);
  }
  function play() {
    if (phase !== 'ready') ready();
    note();
    waitForFilm('loading');
    history = [];
    if (film.error) film.load();
    film.muted = true;
    if (film.currentTime !== 0) film.currentTime = 0;
    display(film);
    if (film.requestVideoFrameCallback) handle = film.requestVideoFrameCallback(watchFrame);
    film.play().catch(e => { if (e.name !== 'AbortError') cancel('Tap Play to try loading the landing again.'); });
  }
  film.addEventListener('playing',()=>{
    if (!loading()) return;
    const resumed = phase === 'buffering';
    clearTimeout(timer);
    setPhase('live');
    if (!resumed) track(round ? 'retry' : 'start',invited);
    button('Tap at touchdown','●');
    $('counter').textContent = 'PLAYING';
    $('hint').textContent = 'Tap anywhere on the film or press Space.';
  });
  film.addEventListener('waiting',()=>{
    // Leave playback running so the browser can resume the same attempt.
    if (phase !== 'live' || film.ended || film.readyState >= film.HAVE_FUTURE_DATA) return;
    history = [];
    waitForFilm('buffering');
  });
  film.addEventListener('error',()=>cancel('Couldn’t load the flight. Try again.'));
  film.addEventListener('ended',()=>{
    if (phase !== 'live' && phase !== 'buffering') return;
    stop();
    track('timeout',invited);
    round++;
    ready('Missed it. Tap once before the film ends.');
    button('Try again','▶');
  });
  function review(markerView) {
    showedMarker = markerView;
    if (markerView) $('cover').src = firstFrame.src;
    display(markerView ? $('cover') : freeze);
    $('tag').textContent = markerView ? 'Touchdown' : 'Your tap';
    $('counter').textContent = 'Frame ' + (markerView ? marker : marker+result);
    const action = markerView ? 'Show my tap' : 'Show touchdown';
    $('swap').textContent = action;
    screen.setAttribute('aria-label',action);
  }
  function finish(event) {
    const time = event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
    const shown = history.slice().reverse().find(([at])=>at<=time);
    const frame = Math.max(0,Math.min(last,shown ? shown[1] : Math.round(film.currentTime * fps)));
    setPhase('result');
    $('topStore').href = $('resultStore').href;
    stop();
    result = frame - marker;
    round++;
    track(Math.abs(result)<=3 ? 'hit' : 'miss',invited);
    const canvas = freeze.getContext('2d');
    canvas.drawImage(film,0,0,freeze.width,freeze.height);
    // Seek the paused film back to the presented frame on devices with input lag.
    if (film.readyState>=2 && Math.abs(film.currentTime*fps-frame)>.5) {
      const attempt = round;
      film.addEventListener('seeked',()=>{
        if (phase==='result' && round===attempt && Math.abs(film.currentTime*fps-frame)<1)
          canvas.drawImage(film,0,0,freeze.width,freeze.height);
      },{once:true});
      film.currentTime = (frame+.2)/fps;
    }
    if (round===1) firstTap=result;
    if (best==null || Math.abs(result)<Math.abs(best)) best = result;
    const diff = rival && Math.abs(rival.delta)-Math.abs(result);
    $('kicker').textContent = (round===1 ? 'First go' : 'Go '+round)+'  /  '+(rival ? (diff===0 ? 'Draw' : diff>0 ? 'You won' : 'You lost') : Math.abs(result)<=3 ? 'On target' : 'Heathrow');
    $('heading').innerHTML = (result ? frames(result) : 'Dead')+' <br><em>'+(result ? (result<0 ? 'early' : 'late') : 'on')+'</em>';
    $('instruction').textContent = rival ? (diff===0 ? 'Level. Time for a rematch?' : (diff>0 ? 'You were closer by ' : 'They were closer by ')+frames(diff)+'.') :
      (result===0 ? 'You caught the first puff of tyre smoke. Can a mate match it?' : 'That’s '+Math.round(Math.abs(result)*1000/fps)+' ms from touchdown. Can a mate get closer?');
    $('hint').textContent = (round>1 ? 'First go · '+(firstTap==null?'Missed':call(firstTap))+' · ' : '')+'Best · '+call(best);
    $('coach').textContent = result===0 ? 'Exactly on the smoke. Can you land the 747 yourself?' :
      result<0 ? 'Early. Wait for the first puff of smoke from the main wheels.' :
      'Late. Watch the main wheels and tap as the first smoke appears.';
    $('pass').textContent = navigator.maxTouchPoints ? 'Pass to a mate →' : 'Let a mate try here →';
    $('review').hidden = $('results').hidden = $('sharing').hidden = $('retry').hidden = false;
    $('pin').style.left = (50+48*result/Math.max(12,Math.abs(result)))+'%';
    button('Challenge a mate','↗');
    review(false);
    target = url+'#1.'+result+'.'+(round===1?'f':'r');
    sentence = (result ? 'I was '+call(result) : 'I called the exact frame')+' at Heathrow '+(round===1 ? 'first go' : 'on a retry')+'. Can you '+(result ? 'get closer' : 'match it')+'?';
    $('whatsapp').href = 'https://wa.me/?text='+encodeURIComponent(sentence+'\n'+target);
    note();
  }
  function tap(e) {
    if (phase !== 'live') return;
    blockClick = true;
    finish(e);
  }
  for (const el of [screen,main]) {
    el.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      // Releasing a tap that began on a frozen frame must not score after resume.
      blockClick = loading();
      if (phase!=='live') return;
      e.preventDefault();
      tap(e);
    });
    // A scoring touch changes the layout before release. Stop its synthetic
    // click landing on a newly exposed action under the player's finger.
    el.addEventListener('touchend',e=>{
      if (blockClick && e.cancelable) e.preventDefault();
    },{passive:false});
    el.addEventListener('click',e=>{
      if (e.detail && blockClick) { blockClick = false; return; }
      if (phase==='live') tap(e);
      else if (phase==='ready') play();
      else if (phase==='result') el===main ? share() : review(!showedMarker);
    });
  }
  document.addEventListener('keydown',e=>{
    if (e.code!=='Space' || document.querySelector('dialog[open]') || e.target.tagName==='TEXTAREA') return;
    if (phase==='result' && e.target!==document.body) return;
    if (phase==='ready' && ![document.body,main,screen].includes(e.target)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (phase==='live') tap(e);
    else if (!loading()) play();
  });
  $('retry').onclick = play;
  $('swap').onclick = ()=>review(!showedMarker);
  $('pass').onclick = ()=>{
    rival = {delta:result,first:round===1};
    round = 0; firstTap = best = null;
    invited = false;
    ready();
    main.focus({preventScroll:true});
    screen.scrollIntoView({block:'nearest'});
  };
  async function copy() {
    const text = sentence+'\n'+target;
    try {
      await navigator.clipboard.writeText(text);
      track('copy',true);
      note('Challenge copied. Paste it into a chat.');
    } catch {
      $('fallback').value = text;
      $('fallback').hidden = false;
      $('fallback').select();
      note('Select the text and copy it.');
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({title:'27 LEFT · Call the touchdown',text:sentence,url:target});
        track('native',true);
        return;
      } catch (e) { if (e.name==='AbortError') return; }
    }
    await copy();
  }
  $('copy').onclick = copy;
  $('whatsapp').onclick = ()=>track('whatsapp',true);
  $('downloadCard').onclick = ()=>track('card');
  // campaign.js has already applied the incoming tag to the original store link.
  // Use the same destinations and anonymous tap events on the score itself.
  for(const [id,shortcut] of [['mac','resultMac'],['iphone','resultStore']]) {
    // Keep paid, creator and referral attribution. Split only untagged web results.
    $(shortcut).href = id==='iphone' ? $(id).href.replace('ct=web-touchdown&','ct=web-touch-result&') : $(id).href;
    $(shortcut).onclick = $(id).onclick = ()=>track(id);
  }
  $('topStore').onclick = ()=>track('iphone');
  $('openFlight').href = $('fly').href;
  const mac = /Macintosh/.test(navigator.userAgent);
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (mac && navigator.maxTouchPoints>1)) {
    document.getElementById('top').hidden=false;
    $('fly').hidden = $('installed').hidden = false;
  } else if (mac) {
    $('resultMac').hidden = false;
  }
  $('flight').onclick = async ()=>{
    const guide='In 27 LEFT, choose Flight club → Paste challenge → Fly the challenge. The gold target is 90/100.';
    const code=$('manual');
    try {
      await navigator.clipboard.writeText(code.value);
      code.hidden=true;
      $('flyNote').textContent='Flight copied. '+guide;
    } catch {
      code.hidden=false;
      code.select();
      $('flyNote').textContent='Copy the code below. '+guide;
    }
  };
  $('save').onclick = ()=>{
    const card = document.createElement('canvas');
    card.width=1080; card.height=1350;
    const c=card.getContext('2d');
    function rect(x,y,w,h,colour) { c.fillStyle=colour;c.fillRect(x,y,w,h); }
    function line(text,x,y,font,colour,w=960) { c.fillStyle=colour;c.font=font;c.fillText(text,x,y,w); }
    const bg='#0a1522', ink='#fffdf6', mint='#8af6ce', orange='#ff9765';
    rect(0,0,1080,1350,bg);
    c.drawImage(freeze,0,0,1080,608);
    rect(0,608,1080,8,orange);
    rect(42,42,205,64,bg);
    line('27 LEFT',64,88,'italic 900 38px Arial',ink);
    line('LHR  /  27L     ·     747-400     ·     '+(round===1?'FIRST GO':'RETRY'),60,715,'bold 33px monospace',orange);
    line(call(result).toUpperCase(),53,890,'800 172px Flight, sans-serif',mint);
    line('WHEN DO THE',56,1060,'800 94px Flight, sans-serif',ink,620);
    line('WHEELS TOUCH?',56,1150,'800 94px Flight, sans-serif',ink,620);
    line('Scan to play the same landing.',60,1263,'600 37px Barlow, sans-serif',mint,620);
    if (!window.qrcode) { note('The card couldn’t load. Use Copy link instead.'); return; }
    const qr = qrcode(0,'M');
    qr.addData(target);
    qr.make();
    const n=qr.getModuleCount(), scale=Math.floor(330/(n+8)), side=(n+8)*scale;
    rect(1020-side,1285-side,side,side,'#fff');
    for (let i=0;i<n;i++) for (let j=0;j<n;j++) if (qr.isDark(i,j))
      rect(1020-side+(4+j)*scale,1285-side+(4+i)*scale,scale,scale,bg);
    $('image').src = $('downloadCard').href = card.toDataURL('image/png');
    $('card').showModal();
  };
  for (const id of ['rules','credits']) $(id).onclick = ()=>{
    cancel('Ready to start again.');
    $('sources').open = id==='credits';
    $('help').showModal();
    $('help').scrollTop = 0;
    if (id==='credits') $('sources').scrollIntoView({block:'nearest'});
  };
  ready();
  visibility();
})();
