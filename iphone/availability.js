'use strict';
(() => {
  const id = 6847284000;
  const bundle = 'games.concorde.london.airshow.pacific';
  const status = document.getElementById('status');
  const details = document.getElementById('details');
  const store = document.getElementById('store');
  const film = document.getElementById('film');
  async function check() {
    store.hidden = true; film.classList.remove('small');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const result = await fetch('https://itunes.apple.com/lookup?id=' + id + '&country=gb&entity=software', {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
      });
      if (!result.ok) throw new Error('Store unavailable');
      const data = await result.json();
      if (data.resultCount === 0 && Array.isArray(data.results) && data.results.length === 0) {
        status.textContent = 'Coming soon  /  UK App Store';
        details.textContent = 'The iPhone download will be here at launch.';
        return;
      }
      const game = data.results.find(item => item.trackId === id && item.bundleId === bundle && item.kind === 'software');
      if (!game) throw new Error('No matching iPhone app');
      status.textContent = 'UK App Store';
      details.textContent = 'See Apple for availability and device compatibility.';
      film.classList.add('small');
      store.hidden = false;
    } catch (_) {
      status.textContent = 'UK App Store';
      details.textContent = 'We couldn’t check availability. Search for 27 LEFT in the UK App Store.';
    } finally {
      clearTimeout(timer);
    }
  }
  check();
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
})();
