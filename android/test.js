(() => {
  const get = id => document.getElementById(id);
  const url = 'https://wudwerd.github.io/27-left/android/';
  // Suggest a source in the subject without storing or sending any visitor data.
  const sources = new Map([
    ['home','Home'],['iphone','iPhone'],['dubai','Dubai'],['christmas','Christmas'],
    ['kai','Kai Tak'],['spot','Spot'],['touchdown','Touchdown'],['press','Press'],
    ['280','280'],['concorde','Concorde'],['flight','Flight club'],['github','GitHub'],
    ['tt','TikTok'],['ig','Instagram'],['yt','YouTube'],['protech','Protech'],['mate','Friend'],
    ['ytpost','YouTube post'],['ytshort','YouTube Short'],['ytprofile','YouTube profile']
  ]);
  const via = new URL(location.href).searchParams.getAll('via');
  if (via.length === 1 && sources.has(via[0])) get('subject').textContent += ' (' + sources.get(via[0]) + ')';

  if (navigator.clipboard?.writeText) {
    for (const [button, field, label] of [['copy','email','Address'],['copy-subject','subject','Subject']]) {
      get(button).hidden = false;
      get(button).onclick = async () => {
        try {
          await navigator.clipboard.writeText(get(field).textContent);
          get('copied').textContent = label + ' copied. Paste it into your email.';
        } catch {
          get('copied').textContent = 'Select the ' + label.toLowerCase() + ' above to copy it.';
        }
      };
    }
  }

  const share = get('share');
  share.hidden = false;
  if (!navigator.share) share.textContent = 'Copy test link';
  share.onclick = async () => {
    const link = url + '?via=mate';
    get('shared').textContent = '';
    get('manual').hidden = true;
    if (navigator.share) {
      try {
        await navigator.share({title:'27 LEFT for Android', text:'Fancy testing 27 LEFT on Android? It’s £4.99 UK or $4.99 US on Google Play. Stay opted in for 14 days and try a few flights.', url:link});
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      get('shared').textContent = 'Test link copied.';
    } catch {
      get('manual').value = link;
      get('manual').hidden = false;
      get('manual').select();
      get('shared').textContent = 'Copy the selected link.';
    }
  };

  const player = get('player'), film = get('film');
  if (player.showModal) {
    get('watch').onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      player.showModal();
      film.play().catch(() => {});
    };
    player.onclose = () => film.pause();
    get('film-invite').onclick = () => player.close();
  }
})();
