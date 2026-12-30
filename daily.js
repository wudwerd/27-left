// Match the offline daily landing rotation in the Mac preview. The link
// deliberately uses an undated friend invitation, so iPhone 1.3 can fly too.
(() => {
  const rotation = [12,2,17,21,6,11,23,18,4,13,16,25,5,14,19,1,20,7,3,9];
  const title = [null,'West into the sun','Speedbird at dawn','After the rain','Last slot','Across the runway','Night freight','One last pass',null,'24 October 2003','Jumbo homecoming','Kowloon roofs','The checkerboard','Monsoon','Neon right',null,'Over the fence','Sunset Beach','Lagoon wind','Tropical squall','28 October 2016','Saturday service',null,'Trade winds',null,'Last light'];
  const $ = id=>document.getElementById(id);
  let current, text, url;
  function update() {
    const ms=Date.now(), day=Math.floor(ms/86400000);
    if (day===current) return;
    current=day;
    const job=rotation[((day-20805)%rotation.length+rotation.length)%rotation.length];
    const name=title[job], place=job<11?'Heathrow':job<16?'Kai Tak':job<21?'St Maarten':'Barbados';
    const jet=[2,4,7,9,21,23,25].includes(job)?'Concorde':'the 747';
    const target=day===Date.UTC(2026,11,31)/86400000?75:90;
    const code='27L1-'+String(job).padStart(2,'0')+'-00000-'+String(target).padStart(3,'0')+'-'+String((job*43+target*7)%97).padStart(2,'0');
    url='https://wudwerd.github.io/27-left/fly/#'+code;
    text=(target===75?'Can you beat 75 at ':'Can you score 90 at ')+place+' first go? Fly '+jet+' in 27 LEFT. Choose '+name+'.';
    $('today').textContent='Today’s flight  /  '+new Date(ms).toLocaleDateString('en-GB',{timeZone:'UTC',month:'long',day:'numeric'});
    $('daily-heading').textContent=name;
    $('daily-intro').textContent='Land '+jet+' at '+place+(target===75?'. Can you beat 75 first go?':'. Aim for 90 out of 100 on your first go. Closest to the centreline wins a tie.');
    $('daily-play').textContent=target===75?'Beat 75':'Try for 90';
    $('daily-play').href='fly/?ct=daily-flight#'+code;
    $('daily-manual').hidden=true;
    $('daily-status').textContent='';
    $('daily').hidden=false;
  }
  $('daily-share').onclick=async()=>{
    update();
    const tip=$('daily-status'), field=$('daily-manual'), content=text+'\n'+url;
    field.hidden=true;
    tip.textContent='';
    if (navigator.share) {
      try { await navigator.share({title:'27 LEFT | Today’s flight',text,url});return; }
      catch(e) { if (e.name==='AbortError') return; }
    }
    try { await navigator.clipboard.writeText(content);tip.textContent='Challenge copied. Send it to a mate.'; }
    catch { field.value=content;field.hidden=false;field.select();tip.textContent='Copy the selected challenge to share.'; }
  };
  function schedule() {
    update();
    setTimeout(schedule,86400000-(Date.now()%86400000)+100);
  }
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',update);
  schedule();
})();
