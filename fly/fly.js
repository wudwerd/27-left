'use strict';
(() => {
  // Same ordering and UTC calendar as 27 LEFT 98, legends.gd and world_landing.gd.
  const ports = ['Heathrow · 27L', 'Kai Tak · 13', 'St Maarten · 10', 'Barbados · 09'];
  const world = [12,2,17,21,6,11,23,18,4,13,16,25,5,14,19,1,20,7,3,9];
  const weekly = [[9,10],[11,12,13,14],[16,17,18,19,20],[21,22,23,25]];
  // Title, airport, aircraft and flight brief. Live weather (08) cannot be shared.
  const jobs =
  [
    ["Your first landing", 0, 0, "Gear down. Line up with 27L. Score 80 to pass."],
    ["West into the sun", 0, 2, "Land the 747 at Heathrow in the last of the light."],
    ["Speedbird at dawn", 0, 0, "Fly Concorde down the Thames side of the approach."],
    ["After the rain", 0, 2, "Bring the jumbo home over a wet runway."],
    ["Last slot", 0, 0, "Follow the centre lights into 27L."],
    ["Across the runway", 0, 2, "Watch for drift as the wind builds."],
    ["Night freight", 0, 2, "Pick out the touchdown bars in the rain."],
    ["One last pass", 0, 0, "Hold the centreline through a wet sunset."],
    null,
    ["24 October 2003", 0, 0, "Concorde’s final scheduled return from New York."],
    ["Jumbo homecoming", 0, 2, "Return to Heathrow in the colours of an earlier age."],
    ["Kowloon roofs", 1, 2, "Short final. Follow the lights over the rooftops."],
    ["The checkerboard", 1, 2, "Follow the right turn. Line up with runway 13."],
    ["Monsoon", 1, 2, "Get the 747 down in a squall. Watch for drift."],
    ["Neon right", 1, 2, "Take the bend at night. Aim for a smooth landing."],
    ["Harbour departure", 1, 2, "Climb through 1,000 ft with the gear up over the harbour."],
    ["Over the fence", 2, 2, "Cross Maho Beach and put the jumbo on the strip."],
    ["Sunset Beach", 2, 2, "Touch down within 160 m of the aiming point."],
    ["Lagoon wind", 2, 2, "Keep the wheels within 6 m of the centreline."],
    ["Tropical squall", 2, 2, "Land in heavy rain with at least 65 points."],
    ["28 October 2016", 2, 2, "Revisit the last scheduled KLM 747 arrival at Maho."],
    ["Saturday service", 3, 0, "Fly Concorde over the reef to runway 09."],
    ["Atlantic crossing", 3, 0, "Hold Mach 2 for ten seconds, then join final."],
    ["Trade winds", 3, 0, "Touch down within 6 m of the centreline."],
    ["Island departure", 3, 0, "Lift off and climb through 1,000 ft with the gear up."],
    ["Last light", 3, 0, "Land at night within 160 m of the aiming point."]
  ];
  const byId = id => document.getElementById(id);
  const dayMs = 86400000;
  function allowed(day, job) {
    if (!day) return true;
    if (day > Math.floor(Date.now()/dayMs)) return false;
    if (job === 1 + (3*day + 2*Math.floor((day+3)/7)) % 7) return true;
    if (job === world[((day-20805)%world.length + world.length)%world.length]) return true;
    if ((day+5)%7 !== 0) return false;
    const port = jobs[job][1], pool = weekly[port];
    return job === pool[(Math.floor(day/7)+port)%pool.length];
  }
  function parse(code) {
    if (code.length !== 20) return null;
    const m = /^27L1-([0-9]{2})-([0-9]{5})-([0-9]{3})-([0-9]{2})$/.exec(code);
    if (!m) return null;
    const [job, day, score, check] = m.slice(1).map(Number);
    if (!jobs[job] || score < 1 || score > 100 || (job*43 + day*13 + score*7)%97 !== check || !allowed(day,job)) return null;
    return {job,day,score};
  }
  const code = location.hash.slice(1);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (!ios && !/Macintosh/.test(navigator.userAgent)) {
    const browser = document.querySelector('.browser');
    document.querySelector('main').prepend(browser);
    browser.classList.add('featured');
  }
  // Replace the whole view on a second invitation, including any selected text.
  window.addEventListener('hashchange',()=>location.reload());
  const valid = parse(code);
  if (!valid) {
    if (location.hash) byId('invalid').querySelector('h2').textContent = 'This code isn’t valid';
    return;
  }
  const {job,day,score} = valid;
  const [title, port, aircraft, tip] = jobs[job];
  byId('airport').textContent = ports[port];
  byId('title').textContent = title;
  byId('shot').src = port ? 'card'+port+'.jpg' : aircraft ? '../touchdown/hero.jpg' : '../iphone/sunset.jpg';
  byId('plane').textContent = aircraft ? 'Boeing 747-400' : 'Concorde';
  byId('points').textContent = score;
  if (score === 100) byId('goal').textContent = 'Score to match';
  byId('tip').textContent = tip;
  // A shared practice target is a player's own claim. It never selects the
  // controls on another device or sets a score on the world board.
  const params = new URL(location.href).searchParams;
  const one = key => params.getAll(key).length === 1 ? params.get(key) : null;
  const attempt = one('try'), control = one('mode');
  if (!day && one('ct')==='ny-rematch' && ['first','retry'].includes(attempt) && ['sim','assist'].includes(control)) {
    const mode = control==='sim' ? 'Simulation' : 'Assisted';
    byId('peer').textContent = 'Self-reported '+(attempt==='first'?'first go':'retry')+' · '+mode+'. Choose '+mode+' in 27 LEFT to compare.';
    byId('peer').hidden = false;
    const firstDay = Date.UTC(2026,11,30)/dayMs;
    for (let offset=0; offset<7; offset++) {
      const date = firstDay+offset;
      if (world[(date-20805)%world.length]!==job) continue;
      const id = String(new Date(date*dayMs).getUTCDate()).padStart(2,'0');
      byId('reply').href='../christmas/?ct=ny-return&mode='+control+'#day'+id;
      byId('back').hidden = false;
      break;
    }
  }
  if (day) {
    byId('dated').textContent = new Date(day*dayMs).toLocaleDateString('en-GB',{timeZone:'UTC',dateStyle:'medium'})+' · This flight may need the latest version.';
    byId('dated').hidden = false;
    // The public 1.3 build predates the new World rotation. An undated
    // practice code preserves the job and target, never a leaderboard entry.
    const plain = '27L1-'+String(job).padStart(2,'0')+'-00000-'+String(score).padStart(3,'0')+'-'+String((job*43+score*7)%97).padStart(2,'0');
    byId('practice').href='#'+plain;
    byId('older').hidden=false;
  }
  const open=byId('open'), copy=byId('copy'), field=byId('code');
  if (ios) {
    open.href = 'left27://challenge/'+code;
    open.onclick = e => {
      if (location.hash.slice(1)!==code || !parse(code)) e.preventDefault();
    };
    open.className = 'installed';
    open.hidden = false;
  } else copy.className = 'primary';
  field.value = code;
  const select = () => {field.focus(); field.select(); field.setSelectionRange(0, code.length);};
  field.onclick = select;
  copy.onclick = async () => {
    if (location.hash.slice(1)!==code || !parse(code)) return;
    try {
      await navigator.clipboard.writeText(code);
      byId('notice').textContent = 'Copied. Open Flight club and choose Paste challenge.';
    } catch {
      select();
      byId('notice').textContent = 'Copy the selected code using your device’s Copy command.';
    }
  };
  byId('invalid').hidden = true;
  byId('flight').hidden = false;
})();
