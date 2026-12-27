import { drawOrb } from './render.js'
import { branches, upgrades, comparison, stats, forms, price, buy, canBuy } from './upgrades.js'
import { selectStage, canAscend } from './save.js'
import { stageTitle, modifiers } from './structures.js'
import { lettering } from './lettering.js'
import { shareText, shareResult } from './share.js'
import { track } from './telemetry.js'

const $ = id => document.getElementById(id)
const tips = [
  'Slice bright eaves. Grind through dark walls.',
  'Burst the shell. Slice green repair bots for +15.',
  'Cut cyan relays and dodge red rings.',
  'Slash minions to zap the Kaiju. Ignite pink fuses.',
  'Break the shields. Survive all three phases.'
]
export const tip = stage => stage>5 ? modifiers(stage).join(' · ') : tips[stage-1]
export const stageName = n => (n>5 ? 'Tier ' : 'Stage ')+String(n>5 ? n-5 : n).padStart(2,'0')
export const count = n => n<10000 ? n : n<1e6 ? Math.floor(n/1000)+'K' : Math.floor(n/1e6)+'M'

export class Hub {
  constructor(onBuy,onSelect) {
    this.onBuy = onBuy
    this.dialog = $('hub')
    this.preview = $('orbPreview').getContext('2d')
    this.buttons = {}
    $('share').onclick = () => this.share()
    $('closeCopy').onclick = () => $('copyResult').close()
    $('stageSelect').onchange = () => {
      const select = $('stageSelect')
      let n = Number(select.value)
      if (select.value==='jump') {
        select.value = String(this.save.stage)
        const tier = Number(window.prompt('Enter an Endless tier from 1 to '+(this.save.maxUnlockedStage-5)))
        if (!Number.isSafeInteger(tier) || tier<1) return
        n = tier+5
      }
      if (selectStage(this.save,n)) {
        this.route()
        onSelect()
      }
    }
    for (const branch of branches) {
      const column = document.createElement('div')
      column.dataset.branch = branch
      column.innerHTML = '<h3>'+branch+'</h3>'
      for (const [id,u] of Object.entries(upgrades)) {
        if (u.branch!==branch) continue
        const b = document.createElement('button')
        b.className = 'purchase'
        b.innerHTML = `<svg class="glyph" viewBox="0 0 22 22"><path fill="currentColor" fill-rule="evenodd" d="${u.icon}"/></svg>
          <strong>${u.name}</strong>
          <span class="cost"><svg class="gem"><use href="#gem"/></svg><b></b></span>
          <span class="detail"></span><span class="levels"></span>`
        b.title = u.hint
        b.onclick = () => {
          if (!buy(this.save,id)) return
          track('upgrade_buy',{id,level:this.save.levels[id],branch:u.branch})
          this.onBuy()
          this.refresh()
          const n = this.save.levels[id]
          $('purchaseNote').textContent = u.name+' · Lv '+n+' equipped'
          $('purchaseNote').classList.toggle('equipped',true)
          b.animate?.([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:320})
        }
        if (id==='crit') b.classList.toggle('mastery',true)
        else column.append(b)
        this.buttons[id] = b
      }
      $('shop').append(column)
    }
    $('shop').append(this.buttons.crit)
  }

  async share() {
    const report = this.report
    if (!report) return
    const text = shareText(report,this.save.stars)
    const status = await shareResult(text)
    if (!this.dialog.open || report!==this.report) return
    if (status==='manual') {
      $('resultText').value = text
      $('copyResult').showModal()
      $('resultText').select()
    } else if (status==='copied') {
      clearTimeout(this.copyTimer)
      $('shareLabel').textContent = 'Copied ✓'
      this.copyTimer = setTimeout(()=>{ $('shareLabel').textContent = 'Share' },1800)
    }
  }

  refresh() {
    const save = this.save
    const {form,orbLevel:power,sawRadius} = stats(save)
    this.form = form
    this.radius = sawRadius
    // Reduced-motion mode has no animation loop to update the preview.
    this.draw(0)
    $('formName').textContent = forms[this.form]+' · Lv '+power
    $('purchaseNote').classList.toggle('equipped',false)
    $('purchaseNote').textContent = 'Cut and Burst evolve your saw.'
    lettering($('wallet'),count(save.bank))
    $('wallet').title = save.bank+' shards'
    const choices = Object.keys(upgrades).filter(id=>canBuy(save,id))
    $('affordable').textContent = choices.length
    for (const [id,u] of Object.entries(upgrades)) {
      const b = this.buttons[id]
      const n = save.levels[id], maxed = n===u.max
      const cost = price(id,n)
      const next = comparison(u,n)
      b.disabled = !canBuy(save,id)
      b.classList.toggle('maxed',maxed)
      b.classList.toggle('unlock',Boolean(!n && u.unlock))
      b.querySelector('.detail').textContent = next
      b.querySelector('.cost b').textContent = maxed ? 'MAX' : cost
      b.querySelector('.levels').innerHTML = '<em>Lv '+n+'</em>'+
        Array.from({length:u.max},(_,i)=>i<n?'<i class="lit"></i>':'<i></i>').join('')
      b.title = u.hint
      b.setAttribute('aria-label',u.name+', level '+n+'. '+b.title+' '+(maxed?'Max level':next+' for '+cost+' shards'))
    }
  }
  draw(t) {
    const c = this.preview
    c.resetTransform()
    c.clearRect(0,0,112,112)
    c.setTransform(12,0,0,12,56,56)
    drawOrb(c,{x:0,y:0},t,this.radius,this.form)
  }
  route() {
    const {stage,maxUnlockedStage,breach,bestPercent} = this.save
    if ($('report').hidden) $('runId').textContent = stageName(stage)+' · '+stageTitle(stage)
    const select = $('stageSelect')
    // Avoid building an unbounded list from an imported Endless profile.
    const large = maxUnlockedStage>500
    const first = large ? Math.max(6,stage-40) : 6
    const last = large ? Math.min(maxUnlockedStage,first+80) : maxUnlockedStage
    const options = []
    const option = n=>options.push('<option value="'+n+'">'+stageName(n)+' · '+stageTitle(n)+'</option>')
    for (let n=1;n<=Math.min(maxUnlockedStage,5);n++) option(n)
    for (let n=first;n<=last;n++) option(n)
    if (last<maxUnlockedStage) option(maxUnlockedStage)
    if (large) options.push('<option value="jump">Jump to Endless tier…</option>')
    select.innerHTML = options.join('')
    select.value = String(stage)
    $('nextStage').textContent = 'Stage select · Best '+(bestPercent[stage] || 0)+'%'
    $('hint').textContent = breach[stage] ? 'Armor cracked · −'+breach[stage]+'% boss HP on retry' : tip(stage)
    $('hint').classList.toggle('cracked',!!breach[stage])
  }
  show(save,report) {
    this.save = save
    this.report = report
    clearTimeout(this.copyTimer)
    $('shareLabel').textContent = 'Share'
    $('report').hidden = !report
    if (report) {
      $('runId').textContent = 'Run '+save.runs+' · '+stageTitle(report.stage)+(report.pct===100 ? ' · '+report.seconds.toFixed(2)+'s' : '')
      $('summary').textContent = report.pct+'%'
      $('newBest').hidden = !report.record
      $('earned').textContent = '+'+report.earned.toLocaleString('en-US')
      $('maxCombo').textContent = '×'+report.combo
    }
    this.route()
    $('ascend').hidden = !canAscend(save)
    $('stars').hidden = !save.stars
    $('stars').textContent = '★ '+save.stars+' · '+stats(save).relic+'×'
    $('stars').title = 'Permanent damage and shard multiplier'
    this.refresh()
    this.dialog.showModal()
    this.dialog.querySelector('section').scrollTop = 0
    $('next').focus({preventScroll:true})
  }
}
