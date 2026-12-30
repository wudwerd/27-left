// No server, storage or identity. A challenge is a hand-entered result.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const params = new URL(location.href).searchParams;
  const once = key => params.getAll(key).length === 1 ? params.get(key) : '';
  const numeric = value => /^(?:[1-9][0-9]?|100)$/.test(value);
  const modeName = mode => mode === 'assisted' ? 'Assisted' : mode === 'simulation' ? 'Simulation' : '';
  const instruction = value => value === 'none' ? 'Can you land it?' :
    'Can you ' + (value === '100' ? 'match ' : 'beat ') + value + '/100?';
  const incoming = once('beat');
  if (numeric(incoming) || incoming === 'none') {
    const missing = incoming === 'none';
    const mode = modeName(once('mode'));
    el('verb').textContent = missing ? 'Can you land it?' : incoming === '100' ? 'Match' : 'Beat';
    el('target').textContent = missing ? '' : incoming;
    if (missing) el('verb').parentElement.classList.add('try');
    el('credit').textContent = (missing ? 'Your mate reported no score.' : 'Your mate entered this score.') +
      (mode ? ' Use ' + mode + ' controls.' : ' Mode unknown.');
    document.title = instruction(incoming) + ' Heathrow 27L | 27 LEFT';
  }
  function makeQR(url) {
    const qr = qrcode(0,'M');
    qr.addData(url);
    qr.make();
    return qr;
  }
  function drawQR(ctx,qr,x,y,step) {
    const n = qr.getModuleCount();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x,y,(n+8)*step,(n+8)*step);
    ctx.fillStyle = '#081520';
    for (let row=0;row<n;row++) for (let col=0;col<n;col++) {
      if (qr.isDark(row,col)) ctx.fillRect(x+(col+4)*step,y+(row+4)*step,step,step);
    }
  }
  if (typeof qrcode === 'function') {
    try {
      const qr = makeQR(el('store').href);
      const canvas = el('qr');
      canvas.width = canvas.height = (qr.getModuleCount()+8)*6;
      drawQR(canvas.getContext('2d'),qr,0,0,6);
      el('scan').hidden = false;
      el('save').hidden = false;
    } catch { /* The direct App Store link always works without a QR code. */ }
  }
  const input = el('points'), mode = el('mode'), none = el('no-score');
  const status = el('status'), manual = el('fallback'), file = el('file');
  let revision = 0;
  function clear() {
    revision++;
    status.textContent = '';
    input.removeAttribute('aria-invalid');
    manual.hidden = file.hidden = true;
    manual.value = '';
    file.removeAttribute('href');
  }
  function entry() {
    clear();
    const value = none.checked ? 'none' : input.value.trim();
    if (!none.checked && !numeric(value)) {
      status.textContent = 'Enter a whole number from 1 to 100, or tick “I didn’t get a score”.';
      input.setAttribute('aria-invalid','true');
      input.focus();
      return null;
    }
    const label = modeName(mode.value);
    const target = new URL('https://wudwerd.github.io/27-left/heathrow/');
    target.searchParams.set('ct','mate27l');
    target.searchParams.set('beat',value);
    if (label) target.searchParams.set('mode',mode.value);
    const result = value === 'none' ? 'I didn’t get a score' : 'I scored ' + value + '/100';
    const text = result + ' on my first go at Heathrow in 27 LEFT. ' +
      'Cessna 172S, runway 27L, three miles out.' + (label ? ' ' + label + ' controls.' : '') +
      ' ' + instruction(value);
    return {value, label, text, url:target.href, version:revision};
  }
  function showLink(data) {
    if (data.version !== revision) return;
    manual.hidden = false;
    manual.value = data.url;
    manual.focus();
    manual.select();
    status.textContent = 'Copy the selected link to send your challenge.';
  }
  async function share(native) {
    const data = entry();
    if (!data) return;
    const {url,text,version} = data;
    if (native && navigator.share) {
      try { await navigator.share({title:'One go at Heathrow | 27 LEFT',text,url}); return; }
      catch (error) { if (error.name === 'AbortError' || revision !== version) return; }
    }
    try {
      await navigator.clipboard.writeText(native ? text + '\n' + url : url);
      if (version === revision) status.textContent = native ? 'Challenge copied. Paste it into a chat.' : 'Link copied.';
    } catch { showLink(data); }
  }
  function saveCard() {
    const data = entry();
    if (!data) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      const draw = (text, x, y, size, colour='#fffdf5', family='sans-serif') => {
        ctx.fillStyle = colour;
        ctx.font = 'bold ' + size + 'px ' + family;
        ctx.fillText(text,x,y,924);
      };
      ctx.fillStyle='#081520';
      ctx.fillRect(0,0,1080,1350);
      const mint='#8cf7d1', amber='#ff9e67', grey='#bfd1dc';
      draw('27 LEFT',76,125,66);
      draw('EGLL  /  27L',683,118,41,amber,'monospace');
      ctx.fillStyle='#476276';
      ctx.fillRect(76,180,928,3);
      draw('HEATHROW',76,307,106);
      draw('CESSNA 172S    /    FIRST GO',80,387,42,grey,'monospace');
      if (data.value === 'none') draw('NO SCORE',70,670,164,mint);
      else {
        draw(data.value,60,705,338,mint);
        draw('/100',666,702,120,grey);
      }
      draw((data.label || 'Mode unknown') + '   /   Player entered',80,810,42,grey);
      ctx.fillStyle='#476276';
      ctx.fillRect(76,873,928,3);
      draw('Three miles out.',78,1000,60);
      draw(instruction(data.value),78,1086,48,mint);
      draw('Scan to fly free',80,1213,44);
      draw('on iPhone or iPad',80,1270,40,grey);
      const qr = makeQR(data.url), count = qr.getModuleCount()+8;
      const step = Math.floor(318/count);
      drawQR(ctx,qr,1004-count*step,1270-count*step,step);
      file.href = canvas.toDataURL('image/png');
      file.download = '27-LEFT-Heathrow-' + data.value + '.png';
      file.hidden = false;
      status.textContent = 'Scorecard ready. The QR code opens your challenge.';
      file.click();
    } catch { showLink(data); }
  }
  input.addEventListener('input',clear);
  mode.addEventListener('change',clear);
  function toggle() {
    input.disabled = none.checked;
    if (none.checked) input.value = '';
    clear();
  }
  none.addEventListener('change',toggle);
  toggle();
  el('share').addEventListener('click',()=>share(true));
  el('copy').addEventListener('click',()=>share(false));
  el('save').addEventListener('click',saveCard);
  el('score').hidden = el('jump').hidden = false;
})();
