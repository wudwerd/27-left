// Preserve only approved campaign names. No storage or visitor IDs.
(() => {
  const approved = new Set('tt-261214-trailer ig-261214-trailer yt-261214-trailer tt-261215-footage tt-261215-rain747 tt-261215-rain747-ad ig-261215-rain747 yt-261215-rain747 tt-261215-live tt-261215-live-ad tt-261215-score95 tt-261215-score95-ad ig-261215-score95 yt-261215-score95 tt-261216-kaitak ig-261216-kaitak yt-261216-kaitak tt-261216-lonnyc ig-261216-lonnyc yt-261216-lonnyc tt-261216-go ig-261216-go yt-261217-barbados tt-profile ig-profile yt-profile rd-261216-kai-flightsim rd-261216-kai-gamedevscreens rd-261216-kai-iosgaming rd-261216-kai-mobilegaming 27mates 27pub concorde-london 747-heathrow concorde-guide web-iphone web-kaitak tt-web ig-web yt-web rd-web web-dxb93 mate-dxb93 qr-dxb93 yt-261218-dxb93 yt-post-dxb93 ig-dxb93 tt-dxb93 rd-dxb93 kit-dxb93 web-280 mate-280 yt-poll-280 qr-280 kit-280 web-spot mate-spot qr-spot ig-spot yt-spot tt-spot rd-spot web-home web-ipad web-replay web-support gh-home fb-web yt-261218-carrier yt-261219-maho yt-261220-jfk tt-261220-bank91 tt-261220-wheels91 ig-261220-bank91 ig-261220-wheels91 yt-261220-bank91 yt-261220-wheels91 fb-261220-bank91 fb-261220-wheels91 tt-261220-bank91-ad ig-261220-bank91-ad tt-261220-spot-ad ig-261220-spot-ad web-spot-result web-touchdown mate-touchdown tt-touchdown ig-touchdown yt-touchdown press-touchdown mate-flight daily-flight christmas26 pilot26 xmas21 xmas22 xmas23 xmas24 xmas25 xmas26 xmas27 xmas28 xmas29 xmas30 xmas31 xmas01 web-festive26 yt-xmas26 ig-xmas26 tt-xmas26 yt-pilot26 ig-pilot26 tt-pilot26 press-kit26 wa-261222 li-261222 yt-paid tt-paid yt-protech web-indiegames ig-shitlandings xmas-family xmas02 xmas03 xmas04 xmas05 ny27 ny-rematch ny-invite ny-return ny-press web-touch-result webbrowser-games indie-radar fs-elite indie-news web-kaitak75 heathrow20 mate27l touch27l yt-261228-heathrow81'.split(' '));
  const current = new URL(location.href);
  const tags = current.searchParams.getAll('ct');
  let tag = tags.length === 1 && approved.has(tags[0]) ? tags[0] : '';
  // Attribute the existing partner links without accepting arbitrary visitor data.
  if (!tags.length) {
    const page = current.pathname.replace(/^\/27-left\//, '/').replace(/\/$/, '');
    const source = current.searchParams.getAll('utm_source');
    const via = current.searchParams.getAll('via');
    if (page === '/iphone' && source.length === 1 && source[0] === 'indiegames.gg') tag = 'web-indiegames';
    if (page === '/android' && via.length === 1 && via[0] === 'protech') tag = 'yt-protech';
  }
  // Paid adverts arrive with utm tags. Count them apart from ordinary visits.
  if (!tag && !tags.length && /^(paid|promotion|cpc)/.test(current.searchParams.get('utm_medium') || '')) {
    tag = {youtube:'yt-paid', tiktok:'tt-paid'}[current.searchParams.get('utm_source')] || '';
  }
  // Referrers can suggest a platform, never an individual video.
  if (!tag && !tags.length && document.referrer) {
    const from = new URL(document.referrer);
    const sources = {'tiktok.com':'tt-web','instagram.com':'ig-web','youtube.com':'yt-web','youtu.be':'yt-web','reddit.com':'rd-web','redd.it':'rd-web','facebook.com':'fb-web'};
    const host = Object.keys(sources).find(h => from.hostname === h || from.hostname.endsWith('.'+h));
    if (host) tag = sources[host];
  }
  if (!tag) return;
  const paths = ['','iphone/','concorde/','concorde-flight-simulator/','kai-tak/','dubai/','280/','spot/','touchdown/','fly/','christmas/','press/','heathrow/'];
  const isRender = current.hostname === 'two7-left.onrender.com';
  const pages = paths.map(p=>(isRender ? '/' : '/27-left/')+p);
  if (isRender) pages.push('/support.html', '/support');
  const games = new Set(['/27-left/touchdown/', '/27-left/spot/']);
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.getAttribute('href').startsWith('#')) continue;
    const link = new URL(a.href);
    if (link.origin === 'https://apps.apple.com' && link.pathname.endsWith('/id6847284000')) {
      link.searchParams.set('pt','120290037');
      link.searchParams.set('ct',tag);
      link.searchParams.set('mt','8');
    } else if ((link.origin === current.origin && pages.includes(link.pathname)) ||
               (isRender && link.origin === 'https://wudwerd.github.io' && games.has(link.pathname))) {
      link.searchParams.set('ct',tag);
    } else continue;
    a.href = link.href;
  }
  const banner = document.querySelector('meta[name="apple-itunes-app"]');
  if (banner) banner.content = 'app-id=6847284000, affiliate-data=pt=120290037&ct='+tag+'&mt=8';
})();
