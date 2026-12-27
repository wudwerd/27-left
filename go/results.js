'use strict';
(() => {
  const get = id => document.getElementById(id);
  const access = get('playerAccess');
  const source = access.dataset.game;
  const spot = source === 'spot';
  const score = get(spot ? 'result' : 'results');
  const platform = document.documentElement.dataset.platform;
  const apple = platform === 'apple';
  const mac = platform === 'desktop';
  const android = platform === 'android';
  const old = platform === 'older';
  const button = (label, link) => {
    const a = document.createElement('a');
    a.className = 'access-link';
    a.href = link.href;
    a.textContent = label;
    access.append(a);
  };

  if (spot) {
    if (apple) button('Fly the 747 into Kai Tak free on the App Store ↗', get('app'));
    if (mac) button('Fly Kai Tak in the free Mac preview · 1.33 GB ZIP ↓', get('maczip'));
    if (android) button('Join the Android closed test →', document.querySelector('.downloads .play-invite'));
  } else {
    if (document.documentElement.dataset.flight === 'heathrow98') {
      const code = '27L1-03-00000-098-39';
      get('manual').value = code;
      get('targetScore').textContent = '98/100';
      get('openFlight').href = get('fly').href = 'left27://challenge/' + code;
    }
    // Keep the original tap counters and the secondary platform links below.
    get('resultStore').hidden = !apple;
    get('resultMac').hidden = !mac;
    get('installed').hidden = get('top').hidden = get('fly').hidden = !apple;
    score.querySelector('.play-invite').hidden = !android;
    access.before(get('resultStore'), get('resultMac'), get('installed'));
  }
  if (apple || old || platform === 'other') {
    const requirement = document.createElement('small');
    requirement.textContent = 'OS 26 or later · iPhone with A17 Pro or later, or iPad with M-series or A17 Pro.';
    if (old) requirement.textContent = 'You can keep playing here. The full game needs OS 26 or later on a compatible device.';
    if (!apple && !old) requirement.textContent = 'Keep playing in your browser or try the full game on iPhone or iPad.';
    access.append(requirement);
  }
  // A separate form for optional email. Never share an address in a URL or score.
  const endpoint = 'https://club-27-left.onrender.com/v1/interest';
  const panel = document.createElement('details');
  panel.hidden = true;
  panel.open = !apple && !mac;
  panel.innerHTML = `
    <summary>Android release and weekly challenges</summary>
    <form method="post" autocomplete="off">
      <label for="playerEmail">Email address</label>
      <input id="playerEmail" type="email" required maxlength="254" inputmode="email"
        autocapitalize="none" spellcheck="false" placeholder="you@example.com">
      <label><input type="checkbox" id="androidAlert">Email me when the paid Android game launches</label>
      <label><input type="checkbox" id="weeklyAlert">Send me a Kai Tak challenge each week</label>
      <button type="submit">Request emails</button>
      <small>From 27 LEFT. Choose either or both. Stop at any time. <a href="../privacy.html#alerts">Privacy and opt-out</a></small>
    </form>
    <div role="status" aria-live="polite"></div>`;
  access.append(panel);
  const form = panel.querySelector('form');
  const status = panel.querySelector('[role=status]');
  const controls = form.querySelectorAll('input,button');
  const email = get('playerEmail');
  if (apple) panel.querySelector('summary').textContent = 'Can’t install? Get a weekly challenge';
  let checked = false, pending = null;
  async function request(options, signal) {
    const response = await fetch(endpoint, {
      credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer', signal, ...options
    });
    if (!response.ok) throw Error('Unavailable');
    return response.json();
  }
  async function check() {
    if (checked || score.hidden || location.origin !== 'https://wudwerd.github.io') return;
    checked = true;
    try {
      const info = await request({}, AbortSignal.timeout(6000));
      panel.hidden = info.available !== true;
    } catch { checked = false; }
  }
  function clear() {
    pending?.abort();
    pending = null;
    form.reset();
    form.hidden = false;
    for (const input of controls) input.disabled = false;
    status.textContent = '';
    panel.open = !apple && !mac;
  }
  // Clear private input on retry, handover to a mate or back-forward cache.
  new MutationObserver(() => score.hidden ? clear() : check())
    .observe(score, {attributes:true, attributeFilter:['hidden']});
  window.addEventListener('pagehide', clear);
  check();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || panel.hidden || score.hidden || form.hidden) return;
    const android = get('androidAlert').checked;
    const weekly = get('weeklyAlert').checked;
    if (!android && !weekly) {
      status.textContent = 'Choose what you’d like to receive.';
      get('androidAlert').focus();
      return;
    }
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 9000);
    for (const input of controls) input.disabled = true;
    status.textContent = 'Sending your request…';
    try {
      const data = await request({method:'POST', headers:{'Content-Type':'text/plain'},
        body:JSON.stringify({email:email.value.trim(), android, weekly, source, notice:'2026-12-27'})
      }, controller.signal);
      if (pending !== controller) return;
      if (data.received !== true) throw Error('Unconfirmed');
      form.reset();
      form.hidden = true;
      status.textContent = 'Request received. You can play again or share your score.';
    } catch {
      if (pending === controller) status.textContent = 'We couldn’t confirm your request. Check your email address and try again.';
    } finally {
      clearTimeout(timer);
      if (pending === controller) {
        pending = null;
        for (const input of controls) input.disabled = false;
      }
    }
  });
})();
