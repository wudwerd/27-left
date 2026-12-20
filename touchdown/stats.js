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
  let disabled = false;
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
    disabled = !!stopped || read(pref) === '1';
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

  function flag(key) {
    const day = new Date().toISOString().slice(0,10);
    const previous = read(prefix + key);
    if (previous === day) return 'seen';
    write(prefix + key,day);
    return previous ? 'today' : 'first';
  }
  async function send(body, retry) {
    if (disabled) return;
    try {
      const r = await fetch(endpoint, {method:'POST',body,keepalive:true,credentials:'omit',
        mode:'cors',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
      if (r.status < 500) return;
    } catch {}
    if (retry && !disabled) setTimeout(()=>send(body,false),1600);
  }

  window.countTouchdown = (action, context) => {
    if (!fromGame || disabled) return;
    try {
      // Fresh per event. Reuse only if this one request needs a network retry.
      const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
        n=>n.toString(16).padStart(2,'0')).join('');
      let kind = '', source = '';
      if (action === 'open') kind = flag('opens');
      if (action === 'start' || action === 'retry') {
        kind = flag('players');
        if (context) source = flag('invited');
      }
      if (['copy','native','whatsapp'].includes(action)) {
        kind = flag('sharers');
        source = context ? 'result' : 'intro';
      }
      if (context && ['hit','miss','timeout'].includes(action)) source = 'challenge';
      void send(JSON.stringify([id,action,kind,source]),true);
    } catch { /* A counter must never interrupt the flight. */ }
  };
})();
