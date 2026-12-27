// The browser can suggest a platform. Only the store can check the chip.
(() => {
  const ua = navigator.userAgent;
  const mac = /Macintosh/.test(ua);
  const mobile = /iPhone|iPad/.test(ua) || (mac && navigator.maxTouchPoints > 0);
  // Safari on iOS 26 can advertise iOS 18. Never use that to rule a device out.
  const old = /iPod|OS (?:[1-9]|1[0-7])[_\.]/.test(ua) && /iPhone|iPad|iPod/.test(ua);
  const platform = old ? 'older' : mobile ? 'apple' : mac ? 'desktop' :
    /Android/i.test(ua) ? 'android' : 'other';
  document.documentElement.dataset.platform = platform;
  if (!document.getElementById('deviceLinks')) return;
  const destination = ['apple','desktop'].includes(platform) ? platform : 'browser';
  // Only follow our fixed links after campaign.js has applied an approved tag.
  if (!new URL(location.href).searchParams.has('choose')) {
    location.replace(document.getElementById(destination).href);
  }
})();
