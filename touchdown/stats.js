// Only aggregate flags leave this page. No session, device or link IDs.
(() => {
  'use strict';
  const toggle = document.getElementById('counts');
  const pref = '27left.touchdown.off';
  const prefix = '27left.touchdown.day.';
  const keys = ['players', 'sharers', 'opens', 'invited'];
  const fromGame = location.origin === 'https://wudwerd.github.io' && location.pathname.startsWith('/27-left/touchdown/');
  const check = navigator.webdriver || new URLSearchParams(location.search).get('check') === '1';
  const endpoint = 'https://club-27-left.onrender.com/v1/touchdown/' + (check ? 'check' : 'count');
  const stopped = navigator.globalPrivacyControl || navigator.doNotTrack === '1';
  const temporary = new Map();
  let disabled = false, generation = 0;
  const pending = new Map();
  // Private mode or blocked storage falls back to the current page only.
  function read(key) {
    if (temporary.has(key)) return temporary.get(key);
    if (!check || key === pref) {
      try { return localStorage.getItem(key); } catch {}
    }
    return null;
  }
  function write(key, value) {
    if (!check || key === pref) {
      try {
        if (value) localStorage.setItem(key,value); else localStorage.removeItem(key);
        temporary.delete(key);
        return;
      } catch {}
    }
    if (value) temporary.set(key,value); else temporary.delete(key);
  }
  function update() {
    const off = !!stopped || read(pref) === '1';
    if (off && !disabled) generation++;
    disabled = off;
    toggle.textContent = disabled ? 'Stats off' : 'Stats on';
    toggle.setAttribute('aria-pressed',String(!disabled));
    toggle.disabled = !!stopped;
    toggle.title = stopped ? 'Off in your browser privacy settings' :
      'Anonymous play and share counts. Tap to turn ' + (disabled ? 'on' : 'off') + '.';
    toggle.hidden = false;
  }
  toggle.onclick = () => {
    if (stopped) return;
    write(pref, disabled ? null : '1');
    if (!disabled) keys.forEach(key => write(prefix+key,null));
    update();
  };
  window.addEventListener('storage',e=>{if (!e.key || e.key===pref) update();});
  window.addEventListener('pageshow',update);
  update();

  // Never persist a flag on a rejected or undelivered event. A change of
  // consent also invalidates outstanding requests, including delayed retries.
  function active(token) {
    return token === generation && !disabled && read(pref) !== '1';
  }
  async function send(body, token) {
    for (let attempt = 0; attempt < 2 && active(token); attempt++) {
      try {
        const r = await fetch(endpoint, {method:'POST',body,keepalive:true,credentials:'omit',
          mode:'cors',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
        if (r.status < 500) return r.status === 204;
      } catch {}
      if (!attempt && active(token)) await new Promise(resolve=>setTimeout(resolve,1600));
    }
    return false;
  }

  // Read and commit a single category in order, across tabs when supported.
  // The page queue also covers browsers with disabled or missing Web Locks.
  async function serial(key, task) {
    const previous = pending.get(key);
    const job = (async () => {
      if (previous) await previous;
      let entered = false;
      try {
        if (navigator.locks && !check) {
          await navigator.locks.request(prefix + key, () => {
            entered = true;
            return task();
          });
          return;
        }
      } catch { if (entered) return; }
      await task();
    })().catch(()=>{});
    pending.set(key,job);
    await job;
    if (pending.get(key) === job) pending.delete(key);
  }

  window.countTouchdown = (action, context) => {
    if (!fromGame || disabled) return;
    try {
      const token = generation;
      const run = action === 'start' || action === 'retry';
      const share = ['copy','native','whatsapp'].includes(action);
      const key = run ? 'players' : share ? 'sharers' : action === 'open' ? 'opens' : '';
      // Fresh per event. Reuse only if this one request needs a network retry.
      const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
        n=>n.toString(16).padStart(2,'0')).join('');
      if (!key) {
        const source = context && ['hit','miss','timeout'].includes(action) ? 'challenge' : '';
        void send(JSON.stringify([id,action,'',source]),token);
        return;
      }
      void serial(key,async () => {
        if (!active(token)) return;
        const day = new Date().toISOString().slice(0,10);
        function flag(name) {
          const previous = read(prefix + name);
          return previous === day ? 'seen' : previous ? 'today' : 'first';
        }
        const kind = flag(key);
        const invited = run && context;
        const source = invited ? flag('invited') : share ? (context ? 'result' : 'intro') : '';
        const ok = await send(JSON.stringify([id,action,kind,source]),token);
        if (!ok || !active(token)) return;
        if (kind !== 'seen') write(prefix + key,day);
        if (invited && source !== 'seen') write(prefix + 'invited',day);
      });
    } catch { /* A counter must never interrupt the flight. */ }
  };
})();
