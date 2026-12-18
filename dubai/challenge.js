(() => {
  const el = id => document.getElementById(id)
  const canvas = el('card'), ctx = canvas.getContext('2d')
  const player = el('score'), status = el('status'), backup = el('backup')
  const tags = new URL(location.href).searchParams.getAll('beat')
  const valid = s => /^(?:100|[1-9]?\d)$/.test(s)
  const mate = tags.length === 1 && valid(tags[0])
  const target = mate ? Number(tags[0]) : 93
  const goal = target === 100 ? 'Match' : 'Beat'
  if (mate) {
    el('headline').firstChild.nodeValue = goal + ' '
    el('headline').lastElementChild.textContent = target + '.'
    el('benchmark').textContent = 'Your mate put down ' + target + '/100. The assisted flight in the film scored 93. What can you manage?'
  }
  let caption, file
  const image = new Image()
  function draw() {
    const raw = player.value, played = valid(raw), bad = raw.length > 0 && !played
    const score = played ? Number(raw) : target
    status.textContent = bad ? 'Enter a whole number from 0 to 100.' : ''
    backup.hidden = true
    file = null
    for (const b of el('entry').querySelectorAll('button')) b.disabled = bad
    const challenge = 'https://wudwerd.github.io/27-left/dubai/?ct=mate-dxb93' + (played || mate ? '&beat=' + score : '')
    const line = played ? (score ? 'I got ' + score + '/100. Your go.' : 'I didn’t land it. Your go.') : goal + ' ' + score + ' on your first go.'
    caption = line + ' A380 into Dubai at night. Open 27 LEFT, choose A380 / Dubai, then Last flight home. Send the screenshot.\n' + challenge
    canvas.setAttribute('aria-label', (played ? 'Player score ' : 'Target ') + score + ' out of 100. Last flight home.')
    ctx.fillStyle = '#081326'
    ctx.fillRect(0, 0, 1080, 1350)
    if (image.naturalWidth) ctx.drawImage(image, 0, 220, 1080, 608)
    const fade = ctx.createLinearGradient(0, 220, 0, 828)
    for (const [at, colour] of [[0,'#081326'],[.32,'#08132600'],[.63,'#08132600'],[1,'#081326']]) fade.addColorStop(at, colour)
    ctx.fillStyle = fade
    ctx.fillRect(0, 219, 1080, 611)
    const ink = '#fffdfa', amber = '#ffbc50'
    function type(txt,x,y,font,colour=ink,width=958) {
      ctx.font = font
      ctx.fillStyle = colour
      ctx.fillText(txt,x,y,width)
    }
    type('27 LEFT',62,114,'italic 1000 80px system-ui')
    type('DXB   /   30L',681,108,'bold 40px monospace',amber)
    type('Last flight home',58,252,'900 102px system-ui')
    type(played ? 'MY SCORE   /   PLAYER ENTRY' : 'SCORE TO ' + goal.toUpperCase(),64,790,'bold 34px monospace',amber)
    type(String(score),48,1062,'950 336px system-ui',ink,630)
    type('/ 100',705,1055,'bold 99px system-ui',amber,310)
    ctx.fillStyle = '#435375'
    ctx.fillRect(64,1122,952,2)
    type('A380  /  DUBAI  /  12 KT CROSSWIND',62,1213,'bold 42px monospace',ink)
    type('FREE ON IPHONE   /   GAME CAPTURE ON MAC',62,1292,'bold 31px monospace','#ccdaeb')
    const key = caption
    canvas.toBlob(blob => {
      if (blob && key === caption) file = new File([blob], '27-LEFT-Dubai-'+score+'.jpg', {type:'image/jpeg'})
    }, 'image/jpeg', .93)
  }
  image.onload = draw
  image.src = 'night.jpg'
  el('entry').hidden = false
  el('entry').onsubmit = e => e.preventDefault()
  player.oninput = draw
  function fallback() {
    backup.hidden = false
    backup.value = caption
    backup.focus()
    backup.select()
    status.textContent = 'Select and copy the challenge below.'
  }
  el('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(caption); status.textContent = 'Challenge copied.' }
    catch { fallback() }
  }
  el('save').onclick = () => {
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/jpeg', .93)
    link.download = '27-LEFT-Dubai-' + (player.value || target) + '.jpg'
    link.click()
  }
  if (navigator.share) {
    el('share').hidden = false
    el('share').onclick = async () => {
      try {
        const payload = {text:caption}
        if (file && navigator.canShare?.({files:[file]})) payload.files = [file]
        await navigator.share(payload)
      } catch (err) { if (err.name !== 'AbortError') fallback() }
    }
  }
  draw()
})()
