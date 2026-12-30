'use strict';
(() => {
  // Flight club job IDs from 1.4 (96). Dates use the same UTC boundary as Daily landing.
  const schedule = [
    [21,'Saturday service','Barbados','09','Concorde','../fly/card3.jpg','Cross the reef and line up with runway 09.'],
    [6,'Night freight','Heathrow','27L','747-400','../touchdown/hero.jpg','It’s dark and raining. Pick out the touchdown bars on 27L.'],
    [11,'Kowloon roofs','Kai Tak','13','747-400','../fly/card1.jpg','Beat the Pilot. You’re on short final over Kowloon. Follow the lights and keep your first score.'],
    [23,'Trade winds','Barbados','09','Concorde','../fly/card3.jpg','Christmas Eve. The crosswind is pushing you sideways. Touch down within 6 metres of the centreline.'],
    [18,'Lagoon wind','St Maarten','10','747-400','../fly/card2.jpg','Christmas Day. Pass the phone round after lunch. There’s a crosswind over Maho Beach. Land within 6 metres of the centreline.'],
    [4,'Last slot','Heathrow','27L','Concorde','../iphone/sunset.jpg','Boxing Day. Follow the centre lights and bring Concorde home to 27L at night.'],
    [13,'Monsoon','Kai Tak','13','747-400','../fly/card1.jpg','The squall can push you off line over Kowloon. Can you score 90 at Kai Tak on your first go?'],
    [16,'Over the fence','St Maarten','10','747-400','../fly/card2.jpg','The runway starts just beyond Maho Beach. Who can put the 747 down closest to the centreline?'],
    [25,'Last light','Barbados','09','Concorde','../fly/card3.jpg','Bring Concorde in after dark. Aim to touch down within 160 metres of the aiming point.'],
    [5,'Across the runway','Heathrow','27L','747-400','../touchdown/hero.jpg','The crosswind builds as you come in over London. Watch the centreline on 27L.'],
    [14,'Neon right','Kai Tak','13','747-400','../fly/card1.jpg','Can you beat 75? Turn right over Kowloon at night and line up with runway 13.'],
    [19,'Tropical squall','St Maarten','10','747-400','../fly/card2.jpg','First landing of the year. Try to score 90 in heavy rain over Maho Beach.'],
    [1,'West into the sun','Heathrow','27L','747-400','../touchdown/hero.jpg','Fly into the setting sun. Keep the 747 lined up with runway 27L.'],
    [20,'28 October 2016','St Maarten','10','747-400','../fly/card2.jpg','Bring the 747 in over Maho Beach. The runway starts just beyond the fence.'],
    [7,'One last pass','Heathrow','27L','Concorde','../iphone/sunset.jpg','Bring Concorde into Heathrow at sunset in the rain.'],
    [3,'After the rain','Heathrow','27L','747-400','../touchdown/hero.jpg','Finish the week on a wet runway. How close can you get to the centreline?']
  ];
  const $ = name => document.getElementById(name);
  const root = 'https://wudwerd.github.io/27-left/';
  const dayLength = 86400000, first = Date.UTC(2026,11,21);
  const dayIndex = () => Math.floor((Date.now()-first)/dayLength);
  const dates = schedule.map((_,i) => {
    const date = new Date(first+i*dayLength);
    const label = month => date.toLocaleDateString('en-GB',{day:'numeric',month,timeZone:'UTC'});
    return {id:String(date.getUTCDate()).padStart(2,'0'), short:label('short'), full:label('long'), year:date.getUTCFullYear()};
  });
  const tags = new URL(location.href).searchParams.getAll('ct');
  const launch = tags.length===1 ? tags[0] : '';
  const days = [...document.querySelectorAll('#calendar a')];
  const inviteToPilots = $('ask').textContent;
  const meetup = $('meet').textContent;
  let selected, current, picked = null, timer, invitation;
  // Undated invites replay the same job without impersonating a world entry.
  function code(job,score) {
    const pad = n => String(n).padStart(2,'0');
    return '27L1-'+pad(job)+'-00000-'+String(score).padStart(3,'0')+'-'+pad((job*43+score*7)%97);
  }
  function prepare() {
    $('notice').textContent='';
    $('fallback').hidden=true;
    $('fallback').value='';
    const raw=$('score').value.trim();
    const [job,title,place,,plane]=schedule[selected];
    const {id:date,full}=dates[selected], mode=$('mode').value;
    const action = $('share');
    const retry = $('attempt').value==='Retry';
    $('attempt').disabled=!raw;
    const valid = raw==='' || /^(?:[1-9][0-9]?|100)$/.test(raw);
    $('score').setAttribute('aria-invalid',String(!valid));
    action.disabled=$('copy').disabled=!valid;
    $('whatsapp').hidden=!valid;
    if (!valid) {
      invitation=null;
      $('whatsapp').removeAttribute('href');
      $('explain').textContent='Enter a whole number from 1 to 100, or leave it blank to invite a mate.';
      $('notice').textContent='Check your score.';
      return;
    }
    const who = plane==='Concorde' ? plane : 'the '+plane;
    const label = title+' at '+place;
    if (raw) {
      const question = raw==='100'?'Can you match it?':retry?'Can you beat it?':'Can you beat it first go?';
      const url = root+'fly/?ct=ny-rematch&mode='+(mode==='Simulation'?'sim':'assist')+'&try='+(retry?'retry':'first')+'#'+code(job,Number(raw));
      const text = 'I scored '+raw+'/100 at '+place+(retry?' on a retry':' first go')+'. '+question+'\n27 LEFT · '+title+' · '+plane+' · '+mode;
      invitation={text,url};
      $('explain').textContent='You entered '+raw+'/100 for '+title+'. Your mate gets the same approach for practice. Scores here are self-reported. The world board keeps your best posted score.';
    } else {
      const pilot = selected===2 && mode==='Assisted' && current<=2;
      const what = pilot?'Beat the Pilot at Kai Tak on 23 December. Fly any time that day. The group slot is 19:00 GMT.':selected===10?'Can you beat 75 at Kai Tak on Neon right?':'Fancy a go at '+label+'?';
      const when = current>selected ? 'Use the practice link.' : 'Choose Daily landing on '+full+' (GMT).';
      const url = root+'christmas/?ct='+(pilot?'pilot26#pilot':selected<9?'xmas'+date+'#day'+date:
        'ny-invite&mode='+(mode==='Simulation'?'sim':'assist')+'#day'+date);
      const text=what+' Fly '+who+' in 27 LEFT on '+mode+'. '+when+' One go each.';
      invitation={text,url};
      $('explain').textContent='Send the flight and your choice of controls. Add your own score to send a practice challenge instead. Compare first attempts in the same mode.';
    }
    action.textContent=raw?'Share score ↗':'Share invite ↗';
    $('whatsapp').href='https://wa.me/?text='+encodeURIComponent(invitation.text+'\n'+invitation.url);
  }
  function draw() {
    const previous=selected;
    current=dayIndex();
    selected=picked ?? Math.max(0,Math.min(schedule.length-1,current));
    const [job,title,place,runway,plane,picture,brief]=schedule[selected];
    const {id:date,short,full,year}=dates[selected];
    const live=current===selected;
    const past=current>selected;
    if (previous!==selected) {
      $('score').value='';
      $('mode').value='Assisted';
      $('attempt').value='First go';
    }
    $('pilot').hidden = current>2 && selected!==2;
    if (selected<9) $('archive').open=true;
    $('scoring').textContent=(place==='Kai Tak'?'For gold, fly the turn yourself and score at least 90. Turn assist caps the medal at silver. ':'')+'Practice flights stay off the world board.';
    $('season').textContent=current<0?'Starts 21 Dec · 00:00 GMT':current>=schedule.length?'Practice flights only':'Today · '+dates[current].short+' GMT';
    const today=schedule[current];
    if(today) {
      $('cover-jet').src=today[5];
      $('cover-jet').alt=today[4]+' in 27 LEFT, '+today[2];
    }
    const next = schedule[current+1];
    $('tomorrow').hidden=!live || !next;
    if(today && next) {
      $('tomorrow').textContent='Tomorrow at '+next[2]+' · '+next[4]+' →';
      $('tomorrow').href='#day'+dates[current+1].id;
    }
    $('hook').textContent=current===4?'Land the 747 over Maho Beach. Pass the phone round after lunch. Lowest score does the washing up.':
      today?today[2]+' · '+today[4]+'. '+today[6]+' One go each, same controls.':'Pick a landing and see who gets closest to the centreline. One go each.';
    $('start').textContent=today?'Open 27 LEFT → Daily landing → Fly now':'Pick a flight below for practice.';
    days.forEach((a,i)=>{
      a.classList.toggle('today',i===current);
      if (i===selected) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
      a.setAttribute('aria-label', dates[i].full+', '+schedule[i][2]+', '+schedule[i][4]+(i===current?', today':''));
    });
    $('when').textContent=short+' '+year+'   /   RWY '+runway;
    $('port').textContent=place;
    $('plane').textContent=plane;
    $('aircraft').src=picture;
    $('status').textContent=live?'Today · ends 00:00 GMT':past?'Practice only':'Opens '+short+' · 00:00 GMT';
    $('title').textContent=title;
    $('brief').textContent=brief;
    $('how').textContent=past?'The daily board has closed. Fly this approach for practice or challenge a mate.':
      (live?'In':'On '+full+', in')+' 27 LEFT choose Home → Daily landing → Fly now. After a successful landing, choose Post score to join the world board. It keeps your best posted score.';
    $('rules').hidden=selected!==2 || current>2;
    $('practise').href='../fly/?ct=xmas'+date+'#'+code(job,selected===10?75:90);
    $('chosen').textContent=short+' · '+title+' · '+place;
    $('meet').textContent=current>2?'The 23 December board has closed. You can still fly Kowloon roofs for practice.':meetup;
    $('pilot-steps').hidden=current>2;
    $('pilot-invite').hidden=current>2;
    $('ask').textContent=current>2?'Share your recording with a mate.':inviteToPilots;
    $('selected').hidden=false;
    prepare();
  }
  function sync() {
    const today=dayIndex();
    if (today!==current) {
      // Keep an unfinished invitation tied to its original flight at midnight.
      if ($('score').value || $('mode').value!=='Assisted') picked=selected;
      draw();
    }
    clearTimeout(timer);
    timer=setTimeout(sync, dayLength-Date.now()%dayLength+50);
  }
  function navigate(initial) {
    const hash=location.hash;
    const anchor=dates.findIndex(d=>hash==='#day'+d.id);
    const campaign=dates.findIndex(d=>launch==='xmas'+d.id);
    if (anchor!==-1) picked=anchor;
    else if (hash==='#pilot') picked=2;
    else if (!hash || initial) picked=campaign!==-1?campaign:launch==='pilot26'?2:null;
    if (hash==='#pilot' && $('mode').value!=='Assisted') {
      $('score').value='';
      $('mode').value='Assisted';
      $('attempt').value='First go';
    }
    draw();
    const params = new URL(location.href).searchParams;
    if (initial && ['ny-return','ny-invite'].includes(launch) && anchor>=9 && params.getAll('mode').length===1 && params.get('mode')==='sim') {
      $('mode').value='Simulation';
      prepare();
    }
  }
  $('pilot-invite').onclick=()=>{
    picked=2;
    $('score').value='';
    $('mode').value='Assisted';
    draw();
  };
  $('score').addEventListener('input',prepare);
  $('mode').addEventListener('change',prepare);
  $('attempt').addEventListener('change',prepare);
  async function copy(item) {
    const value=item.text+'\n'+item.url;
    try {
      await navigator.clipboard.writeText(value);
      if (item===invitation) $('notice').textContent='Copied. Send the invitation to a mate.';
    } catch {
      if (item!==invitation) return;
      $('fallback').value=value;
      $('fallback').hidden=false;
      $('fallback').select();
      $('notice').textContent='Copy the selected invitation.';
    }
  }
  $('copy').onclick=()=>{sync();if(invitation) copy(invitation);};
  $('share').onclick=async ()=>{
    sync();
    const item=invitation;
    if (!item) return;
    if (navigator.share) {
      try { await navigator.share({title:'27 LEFT | Seven New Year Landings',...item}); return; }
      catch(e) { if(e.name==='AbortError') return; }
    }
    await copy(item);
  };
  window.addEventListener('hashchange',()=>navigate(false));
  window.addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',sync);
  navigate(true);
  sync();
})();
