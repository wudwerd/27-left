'use strict';
(() => {
  const id = 6847284000;
  const bundle = 'games.concorde.london.airshow.pacific';
  const status = document.getElementById('status');
  const details = document.getElementById('details');
  const store = document.getElementById('store');
  const film = document.getElementById('film');
  const country = document.getElementById('country');
  const markets = new Map([['gb','UK'], ['us','US'], ['ca','Canada'], ['au','Australia']]);
  const url = new URL(window.location.href);
  const requested = (url.searchParams.get('country') || '').toLowerCase();
  let preferred;
  try {
    preferred = new Intl.Locale(navigator.language).region?.toLowerCase();
  } catch (_) { /* The selector is also available without Intl.Locale. */ }
  country.value = markets.has(requested) ? requested : markets.has(preferred) ? preferred : 'gb';
  document.getElementById('market').hidden = false;
  let pending;
  async function check() {
    if (pending) pending.abort();
    const code = country.value;
    const name = markets.get(code);
    store.hidden = true;
    store.removeAttribute('href');
    film.classList.remove('small');
    if (!name) return;
    status.textContent = 'App Store / ' + name;
    details.textContent = 'Checking availability with Apple…';
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const result = await fetch('https://itunes.apple.com/lookup?id=' + id + '&country=' + code + '&entity=software', {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
      });
      if (!result.ok) throw new Error('Store unavailable');
      const data = await result.json();
      if (pending !== controller || country.value !== code) return;
      if (data.resultCount === 0 && Array.isArray(data.results) && data.results.length === 0) {
        status.textContent = 'Coming soon / ' + name;
        details.textContent = 'The iPhone download will be here at launch.';
        return;
      }
      const game = data.results.find(item => item.trackId === id && item.bundleId === bundle && item.kind === 'software');
      if (!game) throw new Error('No matching iPhone app');
      store.href = 'https://apps.apple.com/' + code + '/app/id' + id;
      details.textContent = 'See Apple for availability and device compatibility.';
      film.classList.add('small');
      store.hidden = false;
    } catch (_) {
      if (pending !== controller || country.value !== code) return;
      details.textContent = 'We couldn’t check availability. Search for 27 LEFT in your App Store.';
    } finally {
      clearTimeout(timer);
    }
  }
  country.addEventListener('change', () => {
    url.searchParams.set('country', country.value);
    try { window.history.replaceState(null, '', url.href); } catch (_) { /* Embedded browser. */ }
    check();
  });
  check();
  window.addEventListener('pageshow', event => { if (event.persisted) check(); });
})();
