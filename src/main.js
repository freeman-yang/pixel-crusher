import { perks } from './surge.js'
import { phaseNames } from './encounters.js'
import { upgrades } from './upgrades.js'
import { Game } from './game.js'
import { Hub, stageName, count, tip } from './hub.js'
import { setupTransfer, showRecords } from './transfer.js'
import { Renderer, layout } from './render.js'
import { lettering } from './lettering.js'
import { ascend, load, newSave, persist, settle } from './save.js'
import { Synth } from './audio.js'
import { feedbackUrl } from './share.js'
import { initTelemetry, track } from './telemetry.js'

const $ = id => document.getElementById(id)
const app = $('app'), field = $('playfield')
const hub = $('hub'), menu = $('menu'), confirm = $('confirm')
const surge = $('surge'), prestige = $('prestige')
const renderer = new Renderer($('scene'),field)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const compact = matchMedia('(max-height:500px) and (orientation:landscape)')
let save = load()
initTelemetry(save)
const sound = new Synth(save.muted)
const shop = new Hub(() => {
  sound.play('buy')
  store()
  lettering($('bank'),count(save.bank))
},()=>{
  updateFeedback()
  store()
})
let game, state, previous, outro, pointer, lastCombo, report, elapsed = 0
for (const tag of document.querySelectorAll('.ink')) {
  if (tag.textContent) lettering(tag,tag.textContent)
}
function setState(value) {
  app.dataset.state = state = value
  const available = value==='ready' && (save.bank>0 || save.runs>0)
  $('openShop').disabled = !available
  $('openShop').title = available ? 'Open Upgrade Hub' : 'Shards'
  $('start').hidden = state !== 'ready'
  $('burst').hidden = $('drive').hidden = !['playing','paused','surge'].includes(state)
  app.classList.toggle('active',!$('burst').hidden)
}
function store() {
  const ok = persist(save)
  $('notice').textContent = ok ? '' : 'Storage unavailable. Export a code to keep progress.'
  $('saveStatus').textContent = ok ? 'AUTO-SAVED ✓' : 'SESSION ONLY'
  $('saveStatus').classList.toggle('failed',!ok)
  return ok
}
function resize() {
  const {width:w,height:h,top:y} = field.getBoundingClientRect()
  const margin = Math.max(16,Math.min(38,h*.035))
  const min = compact.matches ? 12 : document.querySelector('.hud').offsetHeight + margin
  const max = compact.matches ? h-28 :
    Math.max(min+60,document.querySelector('.actions').getBoundingClientRect().top - y - Math.min(55,h*.06))
  const view = layout(w,h,min,max,game.model,Math.min(2,devicePixelRatio || 1),compact.matches)
  renderer.resize(view,game.model)
  if (state === 'ready') {
    game.orb.x = -Math.min(game.model.width*.5+game.sawRadius+1,w*.5/view.unit-game.sawRadius-.6)
    game.orb.y = game.model.height*.55
    game.positionDrones()
  }
  draw()
}
function draw() {
  renderer.draw(game,reduced.matches ? 0 : elapsed,state==='ready',save.shake && !reduced.matches)
}
function hud() {
  const time = (Math.ceil(game.time*10)/10).toFixed(1)
  lettering($('time'),time)
  $('clock').classList.toggle('low',game.time<=5)
  lettering($('bank'),count(save.bank+(app.classList.contains('active') ? game.visibleScore : 0)))
  const combo = Math.max(1,game.combo)
  if (combo !== lastCombo) {
    lettering($('combo'),'×'+combo)
    $('streak').classList.toggle('bump',combo>=5 && Math.floor(combo/5)%2===1)
    lastCombo = combo
  }
  const pct = game.percent+'%'
  if ($('percent').textContent !== pct) {
    $('fill').style.width = pct
    $('percent').textContent = pct
  }
  const drive = Math.floor(100*(game.golden ? game.fever/game.feverSpan : game.heat))
  const value = game.golden ? game.fever.toFixed(1)+'s' : drive+'%'
  if ($('driveValue').textContent!==value) {
    $('drive').classList.toggle('golden',game.golden)
    $('driveTitle').textContent = game.golden ? 'Golden · 2× shards' : 'Overdrive'
    $('driveValue').textContent = value
  }
  $('drive').style.setProperty('--drive',drive+'%')
  const phase = game.encounter.phase
  const {stage,mods,breach} = game.model
  const warning = game.stagger ? 'STAGGERED · −1.2s' : game.encounter.rings.length ? 'Dodge the red ring!' : ''
  const status = phase ? 'Phase '+phase+'/3 · '+phaseNames[phase] :
    stage>5 ? mods.join(' · ') : ['', '', 'Armor · Repair drones', 'Shields · Hazard rings', 'Swarm · Fuse lines'][stage]
  const battle = warning ? (phase ? 'Phase '+phase+'/3 · ' : '')+warning :
    status+(breach ? ' · −'+breach+'% HP' : '')
  if ($('battle').textContent!==battle) {
    $('battle').textContent = battle
    $('battle').classList.toggle('danger',!!warning)
  }
  $('battle').hidden = !battle
  const ready = game.charge>=1 && !game.stagger
  const charge = Math.floor(game.charge*100)+'%'
  const label = game.stagger ? 'Stunned' : ready ? 'Ready' : charge
  if ($('charge').textContent !== label) {
    $('burst').disabled = !ready
    $('burst').style.setProperty('--charge',charge)
    $('charge').textContent = label
  }
}
function settings() {
  document.body.classList.toggle('muted',save.muted)
  const label = save.muted ? 'Unmute sound' : 'Mute sound'
  $('sound').title = label
  $('sound').setAttribute('aria-label',label)
  $('audio').textContent = save.muted ? 'Off' : 'On'
  $('audio').setAttribute('aria-pressed',String(!save.muted))
  $('motion').setAttribute('aria-pressed',String(save.shake && !reduced.matches))
  $('motion').textContent = reduced.matches ? 'Reduced' : save.shake ? 'On' : 'Off'
  $('motion').disabled = reduced.matches
}
function prepare() {
  game = new Game(save,sound)
  setState('ready')
  $('loadout').hidden = true
  $('loadout').textContent = ''
  $('stage').textContent = stageName(save.stage)+(save.stars ? ' · ★'+save.stars : '')
  $('personal').textContent = 'Best '+(save.bestPercent[save.stage] || 0)+'%'
  $('playfield').setAttribute('aria-label',game.model.name+'. '+tip(save.stage)+' Move to cut. Tap, click or press Space to burst.')
  lettering($('monument'),game.model.name)
  $('celebrate').hidden = true
  $('pause').setAttribute('aria-label','Settings')
  $('pause').title = 'Settings'
  settings()
  hud()
  resize()
}
function start() {
  if (state !== 'ready') return
  track('run_start',{stage:save.stage,runs:save.runs,stars:save.stars})
  sound.unlock()
  sound.play('start')
  setState('playing')
  $('pause').setAttribute('aria-label','Pause and settings')
  $('pause').title = 'Pause and settings'
  // Begin in reach even when the start button is below the structure.
  const b = game.nearest(game.orb,Infinity)
  game.orb.x = b.x-Math.min(1.1,game.sawRadius*.75)
  game.orb.y = b.y
  game.resetMotion()
  game.positionDrones()
  previous = performance.now()
  document.activeElement?.blur()
}
function endRun() {
  setState('outro')
  $('loadout').hidden = true
  pointer = undefined
  report = settle(save,game)
  const {stage,pct,earned,combo,seconds} = report
  track('run_end',{stage,pct,cleared:game.cleared,shards:earned,combo,seconds})
  if (game.cleared) {
    track('stage_clear',{stage,seconds,runs:save.runs})
    $('celebrate').hidden = false
    $('bonus').textContent = '+'+game.bonus+' BONUS SHARDS'
  }
  store()
  outro = game.cleared ? 1.95 : .65
  hud()
}

function openHub() {
  setState('hub')
  updateFeedback()
  $('celebrate').hidden = true
  shop.show(save,report)
}

function presentSurge() {
  setState('surge')
  if (pointer && field.hasPointerCapture(pointer.id)) field.releasePointerCapture(pointer.id)
  pointer = undefined
  $('surgeAt').textContent = game.surge.at+'% demolished'
  $('cards').replaceChildren()
  for (const [i,id] of game.surge.cards.entries()) {
    const perk = perks[id], b = document.createElement('button')
    b.style.setProperty('--accent',perk.color)
    b.innerHTML = `<kbd>${i+1}</kbd>
      <svg viewBox="0 0 22 22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${upgrades[perk.icon].icon}"/></svg>
      <strong>${perk.name}</strong><span>${perk.effect}</span>`
    b.onclick = () => pick(i)
    $('cards').append(b)
  }
  if (!surge.open) surge.showModal()
}
function pick(index) {
  if (state!=='surge') return
  const {at,cards} = game.surge
  if (!game.choose(index)) return
  track('surge_pick',{stage:game.model.stage,threshold:at,perk:cards[index]})
  if (game.surge) return presentSurge()
  surge.close()
  document.activeElement?.blur()
  $('loadout').textContent = game.perks.map(id=>perks[id].name).join('  +  ')
  $('loadout').hidden = false
  setState('playing')
  previous = performance.now()
  hud()
}
surge.oncancel = event => event.preventDefault()

function frame(now) {
  const dt = Math.min(.05,Math.max(0,(now-(previous ?? now))/1000))
  previous = now
  if (state==='hub' && !document.hidden && !menu.open && !reduced.matches) {
    elapsed += dt
    shop.draw(elapsed)
  } else if (state!=='paused' && state!=='hub' && state!=='surge' && !menu.open && !document.hidden) {
    elapsed += dt
    if (state === 'playing') {
      game.tick(dt)
      if (game.over) endRun()
      else {
        hud()
        if (game.surge) presentSurge()
      }
    } else if (state === 'outro') {
      outro -= dt
      game.tick(dt * (game.cleared && outro>1 ? .28 : 1))
      if (outro<=0) openHub()
    }
    if (state !== 'hub') draw()
  }
  requestAnimationFrame(frame)
}

function aim(event) {
  const box = field.getBoundingClientRect()
  const x = Math.max(0,Math.min(box.width,event.clientX-box.left))
  const y = Math.max(0,Math.min(box.height,event.clientY-box.top))
  game.moveTo(renderer.coords(x,y))
}
field.addEventListener('pointerdown',event => {
  if (event.button !== 0 || pointer || !event.isPrimary) return
  if (state !== 'playing') return
  sound.unlock()
  field.setPointerCapture(event.pointerId)
  pointer = {id:event.pointerId, x:event.clientX, y:event.clientY, start:event.timeStamp, moved:false}
  aim(event)
  // Lifting the finger and touching down elsewhere is not a swipe.
  if (event.pointerType!=='mouse') game.resetMotion()
  if (event.pointerType==='mouse') game.burst()
})
field.addEventListener('pointermove',event => {
  if (state !== 'playing' || !event.isPrimary) return
  if (pointer?.id === event.pointerId) {
    if (Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>10) pointer.moved = true
  } else if (event.pointerType!=='mouse') return
  aim(event)
})
field.addEventListener('pointerup',event => {
  if (pointer?.id !== event.pointerId) return
  if (state==='playing' && event.pointerType!=='mouse' && !pointer.moved && event.timeStamp-pointer.start<350) {
    aim(event)
    game.burst()
  }
  pointer = undefined
})
function release(event) {
  if (pointer?.id===event.pointerId) pointer = undefined
}
field.addEventListener('lostpointercapture',release)
field.addEventListener('pointercancel',release)
function pause() {
  if (!['playing','ready','hub'].includes(state) || menu.open || confirm.open) return
  showRecords(save)
  updateFeedback()
  for (const id of ['totalBlocks','totalShards','bestComboEver','clears']) {
    $(id).textContent = save[id].toLocaleString('en-US')
  }
  $('records').open = false
  if (state==='playing') setState('paused')
  pointer = undefined
  $('menuTitle').textContent = state==='paused' ? 'Run paused' : 'Settings'
  lettering($('backLabel'),state==='paused' ? 'Resume' : 'Back')
  menu.showModal()
  menu.scrollTop = 0
  $('back').focus({preventScroll:true})
}
function resume() {
  menu.close()
  if (state==='paused') setState('playing')
  previous = performance.now()
  document.activeElement?.blur()
}
function toggleAudio() {
  save.muted = !save.muted
  sound.setMuted(save.muted)
  sound.play('buy')
  settings()
  store()
}

function updateFeedback() {
  const href = feedbackUrl(save)
  $('menuFeedback').href = $('hubFeedback').href = href
}
for (const link of [$('menuFeedback'),$('hubFeedback')]) {
  link.onclick = () => {
    updateFeedback()
    track('feedback_click')
  }
}

const fullscreen = $('fullscreen')
function syncFullscreen() {
  const active = !!document.fullscreenElement
  fullscreen.hidden = !document.fullscreenEnabled
  fullscreen.title = active ? 'Exit fullscreen' : 'Enter fullscreen'
  fullscreen.setAttribute('aria-label',fullscreen.title)
  fullscreen.setAttribute('aria-pressed',String(active))
}
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    fullscreen.hidden = true
  }
}
document.addEventListener('fullscreenchange',syncFullscreen)
syncFullscreen()

$('start').onclick = start
$('burst').onclick = () => { if (state==='playing') game.burst() }
$('hubSettings').onclick = $('pause').onclick = pause
$('back').onclick = resume
$('sound').onclick = $('audio').onclick = toggleAudio
$('motion').onclick = () => { save.shake = !save.shake; settings(); store() }
$('reset').onclick = () => confirm.showModal()
$('cancel').onclick = () => confirm.close()
function replaceSave(data) {
  confirm.close()
  menu.close()
  hub.close()
  save = data
  sound.setMuted(save.muted)
  prepare()
  if (store()) {
    $('notice').textContent = 'Local save updated ✓'
    setTimeout(() => {
      if ($('notice').textContent==='Local save updated ✓') $('notice').textContent = ''
    },2400)
  }
}
setupTransfer(()=>save,replaceSave)
$('ascend').onclick = () => {
  $('starBonus').textContent = (1+save.stars*.5)+'× → '+(1.5+save.stars*.5)+'× damage and shards forever'
  prestige.showModal()
  $('stay').focus()
}
$('stay').onclick = () => prestige.close()
$('ascendNow').onclick = () => {
  if (!ascend(save)) return
  track('ascend',{stars:save.stars})
  prestige.close()
  sound.play('win')
  replaceSave(save)
}
$('erase').onclick = () => replaceSave(newSave({muted:save.muted,shake:save.shake}))
$('openShop').onclick = () => {
  if (state!=='ready') return
  report = null
  store()
  openHub()
}
$('next').onclick = () => {
  hub.close()
  prepare()
  start()
}
menu.oncancel = event => { event.preventDefault(); resume() }
hub.oncancel = event => {
  event.preventDefault()
  hub.close()
  prepare()
}
window.addEventListener('keydown',event => {
  if (event.repeat || hub.open || confirm.open || menu.open || event.altKey || event.metaKey || event.ctrlKey) return
  if (surge.open) {
    const key = /^(?:Digit|Numpad)([123])$/.exec(event.code)
    if (key) {
      event.preventDefault()
      pick(Number(key[1])-1)
    }
    return
  }
  if (event.code === 'Space') {
    if (state==='ready' && document.activeElement.matches('button')) return
    event.preventDefault()
    if (state==='ready') start()
    else if (state==='playing') game.burst()
  }
  if (event.code==='Escape' || event.code==='KeyP') { event.preventDefault(); pause() }
  if (event.code==='KeyM') toggleAudio()
})
document.addEventListener('visibilitychange',() => {
  if (document.hidden && state==='playing') pause()
})
window.addEventListener('blur',() => { if (state==='playing') pause() })
window.addEventListener('resize',resize)
window.addEventListener('resize',updateFeedback)
reduced.addEventListener('change',settings)
prepare()
requestAnimationFrame(frame)
