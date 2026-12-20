(() => {
  const byId = id => document.getElementById(id)
  const input = [...document.querySelectorAll('input')]
  const images = [...document.querySelectorAll('article img')]
  const names = ['Dubai', 'Kai Tak', 'Heathrow']
  const valid = s => /^(?:100|[1-9]?[0-9])$/.test(s)
  const sum = xs => xs.reduce((a,b) => a+b,0)
  const args = new URL(location.href).searchParams.getAll('scores')
  const scores = args.length === 1 ? args[0].split('-') : []
  const friend = scores.length === 3 && scores.every(valid)
  const goals = friend ? scores.map(Number) : [93,92,95]
  const target = sum(goals)
  const call = target === 300 ? 'match' : 'beat'
  const buttons = [...document.querySelectorAll('button')]
  let caption, complete, total
  if (friend) {
    byId('target').textContent = 'Your mate’s three scores'
    byId('headline').firstChild.nodeValue = 'Can you ' + call + ' '
    byId('headline').lastElementChild.textContent = target + '?'
    // Keep each guide and Kai Tak flight code in step with the shared scorecard.
    document.querySelectorAll('#legs article').forEach((leg, i) => {
      leg.querySelector('.tag span').textContent = goals[i]
      const guide = leg.querySelector('.task a')
      const link = new URL(guide.href)
      link.searchParams.delete('leg')
      link.searchParams.set('beat', goals[i])
      guide.href = link.href
    })
  }
  function update() {
    byId('backup').hidden = true
    byId('copyStatus').textContent = ''
    const raw = input.map(x => x.value.trim())
    const points = raw.map(v => valid(v) ? Number(v) : 0)
    const bad = raw.some(v => v && !valid(v))
    const count = raw.filter(valid).length
    total = sum(points)
    complete = count === 3
    input.forEach((field,i) => {
      const d = points[i] - goals[i]
      field.setAttribute('aria-invalid', String(Boolean(raw[i] && !valid(raw[i]))))
      field.closest('article').querySelector('.diff').textContent = !valid(raw[i]) ? '' : d === 0 ? 'Level' : Math.abs(d) + (d > 0 ? ' ahead' : ' behind')
    })
    buttons.forEach(btn => btn.disabled = bad || (count > 0 && !complete))
    byId('total').textContent = bad ? '?' : total
    let verdict = count ? count + ' of 3 scores in.' : 'One go each.'
    let detail = count ? 'Enter the remaining scores to make your card.' : 'Send the target to a mate or enter your scores above.'
    if (bad) {
      verdict = 'Check your scores.'
      detail = 'Use whole numbers from 0 to 100.'
    } else if (complete) {
      const diff = total - target
      verdict = diff === 0 ? 'Level on ' + target + '.' : Math.abs(diff) + (Math.abs(diff) === 1 ? ' point ' : ' points ') + (diff > 0 ? 'ahead.' : 'short.')
      const delta = points.map((n,i) => n - goals[i])
      const biggest = Math.max(...delta.map(Math.abs))
      const legs = names.filter((_,i) => Math.abs(delta[i]) === biggest)
      detail = biggest === 0 ? 'Exactly the same score on every landing.' : legs.length > 1 ? 'Biggest gaps at ' + legs.join(', ') + '.' : legs[0] + ' made the biggest difference.'
    }
    byId('verdict').textContent = verdict
    byId('detail').textContent = detail
    const result = complete ? points : goals
    const url = 'https://wudwerd.github.io/27-left/280/?ct=mate-280' + (complete || friend ? '&scores=' + result.join('-') : '')
    caption = (complete ? 'I got ' + total + '/300. ' : '') + names.map((name,i) => name + ' ' + result[i]).join(', ') + '. One go each in 27 LEFT. Can you ' + (sum(result) === 300 ? 'match ' : 'beat ') + sum(result) + '? Send me the screenshots.\n' + url
  }
  function card() {
    const c = document.createElement('canvas')
    c.width = 1080
    c.height = 1350
    const g = c.getContext('2d')
    const label = (s,x,y,f,colour='#fffefa',w=976) => {
      g.fillStyle = colour
      g.font = f
      g.fillText(s,x,y,w)
    }
    const gold = '#ffc054'
    g.fillStyle = '#080f21'
    g.fillRect(0,0,c.width,c.height)
    label('27 LEFT',51,110,'italic 1000 78px system-ui')
    label('ONE GO EACH',689,102,'bold 41px monospace',gold)
    label('Three landings.',44,255,'950 118px system-ui')
    images.forEach((im,i) => {
      const x = 52 + i*330
      if (im.naturalWidth) g.drawImage(im,x,312,314,314)
      label(names[i],x,699,'800 50px system-ui')
      label((complete ? input[i].value.trim() : goals[i]) + ' / 100',x,761,'bold 37px monospace',gold)
    })
    label(complete ? 'MY TOTAL   /   PLAYER ENTRY' : 'YOUR TARGET',52,893,'bold 41px monospace',gold)
    label(String(complete ? total : target),34,1164,'950 316px system-ui','#fffefa',630)
    label('/300',703,1160,'900 115px system-ui',gold,330)
    label('27 LEFT ON IPHONE    /    GAMEPLAY ON MAC',54,1260,'bold 34px monospace','#cbd5e3')
    label('© OpenStreetMap contributors · © ESA WorldCover 2021 · CC BY 4.0',54,1312,'24px system-ui','#cbd5e3')
    return c
  }
  function fallback() {
    const b = byId('backup')
    b.hidden = false
    b.value = caption
    b.focus()
    b.select()
    byId('copyStatus').textContent = 'Select and copy the challenge below.'
  }
  byId('cup').onsubmit = e => e.preventDefault()
  byId('interactive').hidden = false
  input.forEach(field => field.addEventListener('input', update))
  byId('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(caption); byId('copyStatus').textContent = 'Challenge copied.' }
    catch { fallback() }
  }
  byId('save').onclick = () => {
    const link = document.createElement('a')
    link.href = card().toDataURL('image/jpeg',.93)
    link.download = '27-LEFT-' + (complete ? total : target) + '-of-300.jpg'
    link.click()
  }
  if (navigator.share) {
    byId('share').hidden = false
    byId('share').onclick = async () => {
      try { await navigator.share({text:caption}) }
      catch (e) { if (e.name !== 'AbortError') fallback() }
    }
  }
  update()
})()
